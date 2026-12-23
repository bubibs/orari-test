// Relay push Orari TS — Cloudflare Worker (nessuna dipendenza).
//
// Riceve da Google Apps Script (sendDailyReminders) la lista dei
// promemoria e consegna le notifiche Web Push agli endpoint dei telefoni.
// Serve SOLO per la notifica ad app chiusa: il promemoria locale
// (app aperta) funziona anche senza questo Worker.
//
// ATTIVAZIONE (da fare una volta, con Fabio — vedi NOTIFICHE_PUSH.md):
//   1. Generare le chiavi VAPID:  npx web-push generate-vapid-keys
//   2. wrangler secret put VAPID_PUBLIC_KEY   (chiave pubblica, base64url)
//      wrangler secret put VAPID_PRIVATE_KEY  (chiave privata, base64url)
//      wrangler secret put VAPID_SUBJECT      (es. mailto:bubibs@gmail.com)
//      wrangler secret put RELAY_SECRET       (stringa lunga a piacere)
//   3. Mettere la stessa chiave pubblica in js/push.js
//      (PushReminder.VAPID_PUBLIC_KEY) e gli stessi PUSH_RELAY_URL /
//      PUSH_RELAY_SECRET nelle Proprieta' script di Apps Script.
//   4. Deploy: wrangler deploy (oppure npx wrangler deploy worker/push-relay.js)
//   5. Test con una sottoscrizione reale: il Worker non e' mai stato
//      provato contro un endpoint push vero finche' non lo si attiva.
//
// Endpoint:
//   GET  /            -> "ok" (controllo salute)
//   POST /send        -> { reminders: [{ endpoint, keys: { p256dh, auth },
//                          title, body, url, date }] }
//                       Header: Authorization: Bearer <RELAY_SECRET>
//                       Risposta: { sent, gone, failed, results: [...] }

function b64urlEncode(bytes) {
    let bin = '';
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(str) {
    const b64 = String(str).replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

function concatBytes(...parts) {
    const total = parts.reduce((n, p) => n + p.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const p of parts) { out.set(p, off); off += p.length; }
    return out;
}

// HKDF-Expand con HMAC-SHA256 (RFC 5869). prk: Uint8Array, info: Uint8Array.
async function hkdfExpand(prk, info, length) {
    const key = await crypto.subtle.importKey('raw', prk, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const data = concatBytes(info, new Uint8Array([1]));
    const out = new Uint8Array(await crypto.subtle.sign('HMAC', key, data));
    return out.slice(0, length);
}

// Firma ECDSA P-256 (JWT ES256): la firma WebCrypto e' DER, il JWT vuole
// R||S grezzi (64 byte).
function derToRaw(der) {
    const bytes = new Uint8Array(der);
    let off = 2; // SEQUENCE
    if (bytes[1] & 0x80) off += 1 + (bytes[1] & 0x7f);
    const readInt = () => {
        // off punta a 0x02
        let len = bytes[off + 1];
        let start = off + 2;
        if (len & 0x80) {
            const n = len & 0x7f;
            len = 0;
            for (let i = 0; i < n; i++) len = (len << 8) | bytes[start++];
        }
        let v = bytes.slice(start, start + len);
        while (v.length > 1 && v[0] === 0) v = v.slice(1);
        off = start + len;
        const out = new Uint8Array(32);
        out.set(v, 32 - v.length);
        return out;
    };
    const r = readInt();
    const s = readInt();
    return concatBytes(r, s);
}

async function vapidJwt(endpoint, vapidPublicKeyB64, vapidPrivateKeyB64, subject) {
    const origin = new URL(endpoint).origin;
    const header = b64urlEncode(new TextEncoder().encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
    const payload = b64urlEncode(new TextEncoder().encode(JSON.stringify({
        aud: origin,
        exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
        sub: subject
    })));
    const pub = b64urlDecode(vapidPublicKeyB64);
    const priv = b64urlDecode(vapidPrivateKeyB64);
    if (pub.length !== 65 || priv.length !== 32) {
        throw new Error('Chiavi VAPID non valide (pubblica 65 byte, privata 32 byte in base64url)');
    }
    const jwk = {
        kty: 'EC', crv: 'P-256',
        x: b64urlEncode(pub.slice(1, 33)),
        y: b64urlEncode(pub.slice(33, 65)),
        d: b64urlEncode(priv)
    };
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const data = new TextEncoder().encode(`${header}.${payload}`);
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, data);
    // WebCrypto restituisce gia' la firma grezza R||S (64 byte), non DER:
    // convertirla di nuovo corrompe la firma e Apple risponde 403.
    return `${header}.${payload}.${b64urlEncode(new Uint8Array(sig))}`;
}

// Cifra il payload secondo RFC 8291 (Content-Encoding: aes128gcm).
async function encryptPayload(subscription, plaintext, vapidPublicKeyB64) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const serverKeys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const serverPubRaw = new Uint8Array(await crypto.subtle.exportKey('raw', serverKeys.publicKey)); // 65 byte
    const clientPubRaw = b64urlDecode(subscription.keys.p256dh);
    const authSecret = b64urlDecode(subscription.keys.auth);
    const clientPub = await crypto.subtle.importKey('raw', clientPubRaw, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits(
        { name: 'ECDH', public: clientPub }, serverKeys.privateKey, 256));
    // RFC 8291 sezione 3.4: PRK_key = HKDF-Extract(auth, segreto ECDH);
    // IKM = HKDF-Expand(PRK_key, "WebPush: info"||0x00||ua_pub||as_pub, 32).
    // Poi RFC 8188: PRK = HKDF-Extract(salt, IKM); CEK e nonce da
    // HKDF-Expand(PRK, "Content-Encoding: ..."||0x00, 16/12).
    const hmac = async (keyBytes, data) => {
        const k = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
    };
    const prkKey = await hmac(authSecret, sharedSecret);
    const ikmInfo = concatBytes(
        new TextEncoder().encode('WebPush: info'), new Uint8Array([0]),
        clientPubRaw, serverPubRaw);
    const ikm = await hkdfExpand(prkKey, ikmInfo, 32);
    const prk = await hmac(salt, ikm);
    const cekInfo = concatBytes(new TextEncoder().encode('Content-Encoding: aes128gcm'), new Uint8Array([0]));
    const nonceInfo = concatBytes(new TextEncoder().encode('Content-Encoding: nonce'), new Uint8Array([0]));
    const cek = await hkdfExpand(prk, cekInfo, 16);
    const nonce = await hkdfExpand(prk, nonceInfo, 12);
    const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
    // Padding aes128gcm (RFC 8188): payload + delimitatore 0x02 finale.
    const plain = concatBytes(new TextEncoder().encode(plaintext), new Uint8Array([2]));
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, plain));
    const recordSize = new Uint8Array(4);
    new DataView(recordSize.buffer).setUint32(0, 4096);
    return {
        body: concatBytes(salt, recordSize, new Uint8Array([serverPubRaw.length]), serverPubRaw, ciphertext),
        saltB64: b64urlEncode(salt),
        serverPubB64: b64urlEncode(serverPubRaw)
    };
}

async function sendWebPush(rem, env) {
    const payload = JSON.stringify({
        title: rem.title || 'Orari TS — Report di oggi',
        body: rem.body || 'Non hai ancora compilato il report di oggi.',
        date: rem.date || '',
        url: rem.url || 'index.html'
    });
    const jwt = await vapidJwt(rem.endpoint, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY, env.VAPID_SUBJECT);
    const enc = await encryptPayload(rem, payload, env.VAPID_PUBLIC_KEY);
    const res = await fetch(rem.endpoint, {
        method: 'POST',
        headers: {
            'Content-Encoding': 'aes128gcm',
            'Authorization': `vapid t=${jwt},k=${env.VAPID_PUBLIC_KEY}`,
            'TTL': '3600',
            'Urgency': 'high'
        },
        body: enc.body
    });
    return res.status;
}

export default {
    // Cron ogni minuto (finestra diurna lun-ven, vedi wrangler.toml):
    // ogni utente ha il suo orario promemoria (default 18:00), quindi
    // qui non si decide nulla: si chiama il backend, che seleziona gli
    // utenti in scadenza adesso (ora Europe/Rome), con idempotenza per
    // utente+giorno. ATTENZIONE deploy: questo cron va live SOLO dopo
    // il backend con selezione per orario; col backend vecchio
    // (invio a tutti alla prima chiamata) partirebbe al primo minuto.
    async scheduled(event, env, ctx) {
        if (!env.APPS_SCRIPT_URL || !env.RELAY_SECRET) { console.error('scheduled: secret mancanti'); return; }
        const res = await fetch(env.APPS_SCRIPT_URL + '?action=runDailyReminders', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ secret: env.RELAY_SECRET }), redirect: 'follow'
        });
        const text = await res.text();
        // Log persistenti (observability): esito strutturato senza
        // segreti ne' endpoint. Le chiamate "not-due" sono ~1000/giorno:
        // si logga solo quando qualcuno era in scadenza o in errore,
        // cosi' alla verifica naturale resta la prova di cosa e' partito.
        if (res.status !== 200 || !text.includes('"not-due"')) {
            let outcome = {};
            try {
                const j = JSON.parse(text);
                outcome = {
                    success: j.success, reason: j.reason, sent: j.sent,
                    gone: j.gone, failed: j.failed,
                    skippedAlreadySent: j.skippedAlreadySent,
                    skippedCompiled: j.skippedCompiled, due: j.due,
                    error: j.error ? String(j.error).slice(0, 200) : undefined
                };
            } catch (e) { outcome = { unparsed: text.slice(0, 200) }; }
            console.log('scheduled outcome', JSON.stringify({ http: res.status, ...outcome }));
        }
    },
    async fetch(request, env) {
        const url = new URL(request.url);
        if (request.method === 'GET' && url.pathname === '/') {
            return new Response('orari-ts push relay ok', { status: 200 });
        }
        if (request.method === 'GET' && url.pathname === '/last-send') {
            // Ultimo esito /send con promemoria: solo ora, conteggi,
            // status del push service e hostname. Niente endpoint,
            // chiavi o segreti, quindi leggibile senza auth (il secret
            // del relay non e' recuperabile da wrangler).
            const stored = env.PUSH_OUTCOME ? await env.PUSH_OUTCOME.get('last-send') : null;
            if (!stored) return Response.json({ error: 'nessun invio registrato' }, { status: 404 });
            return new Response(stored, { headers: { 'Content-Type': 'application/json' } });
        }
        if (request.method === 'GET' && url.pathname === '/last-receipt') {
            const stored = env.PUSH_OUTCOME ? await env.PUSH_OUTCOME.get('last-receipt') : null;
            if (!stored) return Response.json({ error: 'nessuna ricevuta registrata' }, { status: 404 });
            return new Response(stored, { headers: { 'Content-Type': 'application/json' } });
        }
        if (request.method === 'POST' && url.pathname === '/push-receipt') {
            // Ricevuta dal service worker dopo una push: solo esito,
            // versione SW e data. Nessun endpoint/segreto/dato personale.
            let b = {};
            try { b = await request.json(); } catch (e) { /* ignora */ }
            const receipt = {
                at: new Date().toISOString(),
                result: String(b.result || '').slice(0, 20),
                error: String(b.error || '').slice(0, 200),
                date: String(b.date || '').slice(0, 10),
                swVersion: String(b.swVersion || '').slice(0, 20)
            };
            console.log('push receipt', JSON.stringify(receipt));
            try { if (env.PUSH_OUTCOME) await env.PUSH_OUTCOME.put('last-receipt', JSON.stringify(receipt)); } catch (e) { /* best-effort */ }
            return Response.json({ ok: true });
        }
        if (request.method !== 'POST' || url.pathname !== '/send') {
            return new Response('Not found', { status: 404 });
        }
        // Auth: Bearer (repo backend) oppure x-push-secret (backend live
        // v13, divergente dal repo dal fix manuale 17/12/2026: mandava
        // x-push-secret e riceveva 401 ogni minuto, sent:0). Stesso
        // secret, confronto a tempo costante su digest SHA-256.
        const presented = request.headers.get('Authorization') === `Bearer ${env.RELAY_SECRET || ''}`
            ? env.RELAY_SECRET
            : (request.headers.get('x-push-secret') || '');
        let authOk = false;
        if (env.RELAY_SECRET && presented) {
            const enc = new TextEncoder();
            const [a, b] = await Promise.all([
                crypto.subtle.digest('SHA-256', enc.encode(presented)),
                crypto.subtle.digest('SHA-256', enc.encode(env.RELAY_SECRET))
            ]);
            const av = new Uint8Array(a), bv = new Uint8Array(b);
            let diff = 0;
            for (let i = 0; i < av.length; i++) diff |= av[i] ^ bv[i];
            authOk = diff === 0;
        }
        if (!authOk) {
            console.log('send auth rejected', JSON.stringify({
                hasBearer: !!request.headers.get('Authorization'),
                hasXPushSecret: !!request.headers.get('x-push-secret')
            }));
            return new Response('Unauthorized', { status: 401 });
        }
        if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_SUBJECT) {
            return Response.json({ error: 'Chiavi VAPID non configurate nel Worker' }, { status: 500 });
        }
        let body;
        try {
            body = await request.json();
        } catch (e) {
            return Response.json({ error: 'Body JSON non valido' }, { status: 400 });
        }
        const reminders = Array.isArray(body.reminders) ? body.reminders : [];
        const results = [];
        let sent = 0, gone = 0, failed = 0;
        for (const rem of reminders) {
            try {
                if (!rem.endpoint || !rem.keys || !rem.keys.p256dh || !rem.keys.auth) {
                    failed++;
                    results.push({ endpoint: rem.endpoint || '', status: 'bad-subscription' });
                    continue;
                }
                const status = await sendWebPush(rem, env);
                if (status === 201 || status === 200) { sent++; results.push({ endpoint: rem.endpoint, status }); }
                else if (status === 404 || status === 410) { gone++; results.push({ endpoint: rem.endpoint, status }); }
                else { failed++; results.push({ endpoint: rem.endpoint, status }); }
            } catch (e) {
                failed++;
                results.push({ endpoint: rem.endpoint || '', status: 'error', error: String(e && e.message || e) });
            }
        }
        // Esito invio nei log persistenti: solo conteggi e status,
        // mai endpoint, chiavi o segreti. In piu' l'ultimo esito con
        // almeno un promemoria va in KV (GET /last-send,
        // stessa auth): i log storici CF non sono leggibili da qui
        // (telemetry 403) e il tail ha perso l'evento /send reale il
        // 23/12/2026, quindi lo status Apple deve restare recuperabile.
        const outcome = {
            at: new Date().toISOString(),
            reminders: reminders.length, sent, gone, failed,
            statuses: results.map(r => r.status),
            hosts: reminders.map(r => { try { return new URL(r.endpoint).hostname; } catch (e) { return ''; } })
        };
        console.log('send outcome', JSON.stringify(outcome));
        if (reminders.length > 0) {
            try {
                // KV, non Cache API: la cache e' per-colo e il 23/12
                // l'outcome scritto ad ATL non si leggeva da qui.
                if (env.PUSH_OUTCOME) await env.PUSH_OUTCOME.put('last-send', JSON.stringify(outcome));
            } catch (e) { /* best-effort */ }
        }
        return Response.json({ sent, gone, failed, results });
    }
};
