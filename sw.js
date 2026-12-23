// Service worker Orari TS — notifiche push (promemoria report ore 18:00).
// Ambito: /orari-test/ su GitHub Pages (sw.js alla radice del sito).
// NOTA CACHE: questo service worker NON ha un handler 'fetch' di proposito:
// non mette mai in cache ne' serve copie vecchie di bundle.js, style.css o
// index.html. Gli aggiornamenti arrivano con URL versionati (?v=<hash>)
// e con il controllo in js/update-check.js + version.json.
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
    await self.registration.showNotification(p.title, {
        body: p.body,
        icon: DEFAULT_ICON,
        badge: DEFAULT_ICON,
        tag: notificationTag(p.date),
        renotify: true,
        data: { date: p.date, url: p.url }
    });
    await markShown(p.date);
}

// Nuova versione del service worker attiva subito, senza aspettare
// la chiusura di tutte le finestre (banner oro non sempre visto).
self.addEventListener('install', (event) => { event.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()); });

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
    event.waitUntil(showReminderOnce(p, true));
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
    if (data.type !== 'orari-show-notification') return;
    const p = notificationPayload(data);
    event.waitUntil(showReminderOnce(p));
});
