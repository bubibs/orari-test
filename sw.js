// Service worker Orari TS — notifiche push (promemoria report ore 18:00).
// Ambito: /orari-test/ su GitHub Pages (sw.js alla radice del sito).
// CACHE APP SHELL (23/12/2026, richiesta Fabio: banner oro + codice
// versione, doppia conferma): index/bundle/css vengono serviti dalla
// cache di QUESTA versione, cosi' un publish nuovo NON si assorbe in
// silenzio all'apertura: resta la versione vecchia, js/update-check.js
// vede version.json nuovo e mostra il banner oro; solo il tocco di
// Fabio attiva il nuovo SW (messaggio orari-skip-waiting) e ricarica.
// version.json e le API non vengono MAI messi in cache. La push resta
// invariata: finche' il nuovo SW aspetta, risponde quello attivo, che
// ha gia' la logica push corretta (mostra sempre).
// - 'push': il server (relay Cloudflare) invia { title, body, date, url };
//   qui viene mostrata la notifica, anche ad app chiusa.
// - 'notificationclick': apre (o riporta in primo piano) l'app sulla
//   compilazione del report del giorno indicato.
// - 'message' { type: 'orari-show-notification', ... }: la pagina aperta
//   puo' chiedere al service worker di mostrare il promemoria locale.
// Tag CON DATA: se la notifica di un giorno precedente e' ancora nel
// Centro Notifiche, quella di oggi non la sostituisce in silenzio
// (18 dic 2026: tag uguale + renotify false = nessun banner/suono).
function notificationTag(date) { return `orari-report-reminder-${date}`; }
const DEFAULT_ICON = 'img/TS.png';

// Marcatore CONDIVISO con la pagina (Cache API, stessa origine): il
// service worker non puo' leggere localStorage. Chi mostra per primo la
// notifica del giorno (push 18:00 ad app chiusa, o promemoria locale
// all'apertura) scrive il marcatore; chi arriva dopo tace. Senza questo,
// il 16 dic 2026 Fabio ha ricevuto la push alle 18:00 e una seconda
// notifica alle 18:05 aprendo l'app.
const SHOWN_CACHE = 'orari-reminder-shown';

function shownCacheUrl(date) {
    return new URL(`reminder-shown/${date}`, self.registration.scope).href;
}

async function alreadyShown(date) {
    try {
        const cache = await caches.open(SHOWN_CACHE);
        return !!(await cache.match(shownCacheUrl(date)));
    } catch (e) {
        return false;
    }
}

async function markShown(date) {
    try {
        const cache = await caches.open(SHOWN_CACHE);
        await cache.put(shownCacheUrl(date), new Response('1'));
    } catch (e) { /* best-effort */ }
}

async function showReminderOnce(p, force) {
    // La push del server mostra SEMPRE: se il promemoria locale era
    // gia' uscito aprendo l'app dopo le 18:00, il marcatore condiviso
    // sopprimeva la push in silenzio (test 23/12/2026 18:35 e 18:47:
    // sent:1 ma nessuna notifica ad app chiusa). Il tag con data
    // deduplica nel Centro Notifiche (stessa notifica, renotify).
    // Il marcatore resta per il percorso locale: se la push e' gia'
    // arrivata, aprendo l'app non esce la seconda.
    if (!force && await alreadyShown(p.date)) return;
    try {
        await self.registration.showNotification(p.title, {
            body: p.body,
            icon: DEFAULT_ICON,
            badge: DEFAULT_ICON,
            tag: notificationTag(p.date),
            renotify: true,
            data: { date: p.date, url: p.url }
        });
    } catch (e) {
        // Ripiego minimale: se icona/badge/renotify fanno rifiutare la
        // notifica (iOS), mostra comunque titolo+testo.
        await self.registration.showNotification(p.title, { body: p.body, tag: notificationTag(p.date) });
    }
    await markShown(p.date);
}

// Versione di questo SW, stampata da build-bundle.js a ogni publish.
const SW_VERSION = 'eb2024338139';
const SHELL_CACHE = 'orari-shell-' + SW_VERSION;
const SHELL_FILES = [
    './',
    'index.html',
    'js/bundle.js?v=' + SW_VERSION,
    'css/style.css?v=' + SW_VERSION
];

// Shell con banner oro rotto (26/12/2026): Versione 2026.12.26.1
// (5e2e59cb7e4f) e .2 (322fdd6b331a) si rompono in checkNow proprio
// quando rilevano l'aggiornamento, quindi il banner non esce mai e
// il messaggio orari-skip-waiting non parte: deadlock, il nuovo SW
// resta in attesa per sempre ad app sospesa in background iOS.
// SOLO se una di queste shell e' in cache, il nuovo SW si attiva
// subito (skipWaiting) e ricarica i client sulla shell nuova.
// In tutti gli altri casi niente skipWaiting: resta il banner oro
// tap-to-update scelto da Fabio.
const BROKEN_BANNER_SHELLS = [
    'orari-shell-5e2e59cb7e4f',
    'orari-shell-322fdd6b331a'
];
let rescueBrokenBanner = false;

// Install: precarica la shell nuova ma NON skipWaiting (tranne
// rescue sopra): il nuovo SW aspetta il tocco sul banner oro
// (o la chiusura di tutte le finestre).
self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        try {
            const keys = await caches.keys();
            rescueBrokenBanner = keys.some((k) => BROKEN_BANNER_SHELLS.includes(k));
        } catch (e) { /* senza lettura cache: comportamento normale */ }
        try {
            const cache = await caches.open(SHELL_CACHE);
            await cache.addAll(SHELL_FILES);
        } catch (e) { /* shell incompleta: fetch ricadra' sulla rete */ }
        if (rescueBrokenBanner) await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        try {
            const keys = await caches.keys();
            await Promise.all(keys
                .filter((k) => k.startsWith('orari-shell-') && k !== SHELL_CACHE)
                .map((k) => caches.delete(k)));
        } catch (e) { /* best-effort */ }
        await self.clients.claim();
        if (rescueBrokenBanner) {
            // La pagina aperta e' ancora quella col banner rotto:
            // ricaricala una volta sulla shell nuova (?v= salta la
            // cache shell e prende index fresco). Solo in rescue.
            try {
                const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
                await Promise.all(clientList.map(async (client) => {
                    try {
                        const url = new URL(client.url);
                        url.searchParams.set('v', SW_VERSION);
                        await client.navigate(url.href);
                    } catch (e) { /* client non navigabile: alla prossima apertura */ }
                }));
            } catch (e) { /* best-effort */ }
        }
    })());
});

// Solo app shell stessa origine: navigazioni, bundle e css.
// Cache-first: e' cio' che impedisce l'aggiornamento silenzioso.
// Con ?v= nella navigazione (tocco banner senza SW in attesa) si va
// in rete e si aggiorna la cache. Tutto il resto: rete, mai cache.
self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    let url;
    try { url = new URL(req.url); } catch (e) { return; }
    if (url.origin !== self.location.origin) return;
    const path = url.pathname;
    const isShell = req.mode === 'navigate'
        || path.endsWith('/js/bundle.js')
        || path.endsWith('/css/style.css');
    if (!isShell) return;
    const bypass = req.mode === 'navigate' && url.searchParams.has('v');
    event.respondWith((async () => {
        const cache = await caches.open(SHELL_CACHE);
        if (!bypass) {
            const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
            if (hit) return hit;
        }
        const res = await fetch(req);
        try { if (res && res.ok) await cache.put(req, res.clone()); } catch (e) { /* ignora */ }
        return res;
    })());
});

function notificationPayload(data) {
    const d = (data && typeof data === 'object') ? data : {};
    const date = d.date || new Date().toISOString().slice(0, 10);
    // La data nel testo visibile e' dd-mm-yyyy; URL e campo date restano yyyy-MM-dd.
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    const displayDate = m ? `${m[3]}-${m[2]}-${m[1]}` : date;
    return {
        title: d.title || 'Orari TS — Report di oggi',
        body: d.body || `Non hai ancora compilato il report di oggi (${displayDate}). Tocca qui per compilarlo.`,
        url: d.url || (`index.html?open=report&date=${date}`),
        date
    };
}

self.addEventListener('push', (event) => {
    let data = {};
    try {
        if (event.data) data = event.data.json();
    } catch (e) {
        try { data = { body: event.data.text() }; } catch (e2) { /* ignora */ }
    }
    const p = notificationPayload(data);
    event.waitUntil((async () => {
        // Ricevuta diagnostica (23/12/2026: Apple 201 ma nessuna
        // notifica visibile): distingue push mai arrivata al SW da
        // showNotification rifiutata da notifica mostrata ma silenziata
        // da iOS. Solo esito/versione/data, nessun dato personale.
        let result = 'shown', error = '';
        try { await showReminderOnce(p, true); }
        catch (e) { result = 'error'; error = String(e && e.message || e).slice(0, 200); }
        try {
            await fetch('https://orari-ts-push.bubibs.workers.dev/push-receipt', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ result, error, date: p.date, swVersion: SW_VERSION })
            });
        } catch (e) { /* best-effort */ }
    })());
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const target = (event.notification.data && event.notification.data.url) || 'index.html';
    const targetUrl = new URL(target, self.registration.scope).href;
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            for (const client of clientList) {
                try {
                    const clientUrl = new URL(client.url);
                    const wanted = new URL(targetUrl);
                    if (clientUrl.origin === wanted.origin && clientUrl.pathname === wanted.pathname) {
                        return client.navigate(targetUrl).then((c) => (c || client).focus());
                    }
                } catch (e) { /* confronta alla prossima */ }
            }
            return clients.openWindow(targetUrl);
        })
    );
});

self.addEventListener('message', (event) => {
    const data = event.data || {};
    if (data.type === 'orari-skip-waiting') { self.skipWaiting(); return; }
    if (data.type !== 'orari-show-notification') return;
    const p = notificationPayload(data);
    event.waitUntil(showReminderOnce(p));
});
