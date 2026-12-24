// --- Promemoria report a orario configurabile (default 18:00) ---
// Due livelli, in ordine di completezza:
//
// 1) PROMEMORIA LOCALE (funziona gia' ora, senza nient'altro):
//    quando l'app e' aperta, alle 18:00 dei giorni lavorativi (lun-ven)
//    controlla se il report di oggi e' compilato e, se manca, mostra una
//    notifica dal service worker. Se l'app viene aperta dopo le 18:00, il
//    controllo scatta subito all'avvio. Toccare la notifica apre l'app
//    direttamente sulla compilazione del report di oggi.
//    Limite onesto: se l'app e' chiusa, nessun timer gira e la notifica
//    locale non puo' partire.
//
// 2) PUSH VERA (app chiusa): serve il pezzo server, vedi NOTIFICHE_PUSH.md:
//    - una chiave pubblica VAPID qui sotto (PUSH_VAPID_PUBLIC_KEY),
//    - il deploy di Apps Script con savePushSubscription (gia' nel repo),
//    - il relay Cloudflare worker/push-relay.js con le chiavi VAPID,
//    - il trigger giornaliero ore 18:00 in Apps Script.
//    Finche' la chiave VAPID e' vuota, la sottoscrizione push non viene
//    creata: il promemoria locale resta attivo e niente viene inventato.
//
// Su iPhone le notifiche web (anche push) arrivano solo se Orari TS e'
// aggiunta alla schermata Home (Safari 16.4+); da Safari normale non
// arrivano. Su Android e desktop funzionano dal browser.
const PushReminder = {
    // Chiave pubblica VAPID (base64url, 65 byte, punto P-256 non compresso).
    // Si genera con: npx web-push generate-vapid-keys
    // La chiave PRIVATA non va mai nel codice: va nei segreti del Worker.
    // Finche' e' vuota, niente sottoscrizione push: solo promemoria locale.
    VAPID_PUBLIC_KEY: 'BD3lMzo3MjM6xDQROtDwwV5T4P9NxklddNLl4N3M6XGZA2i3IXowGt4G83ndTP5OuimiSGVENnkSelccOYKmE4E',

    DEFAULT_REMINDER_TIME: '18:00',
    CHECK_INTERVAL_MS: 5 * 60 * 1000,

    _timer: null,
    _interval: null,
    _swRegistration: null,

    // --- Utilita' date (ora locale del telefono) ---
    todayStr(date) {
        const d = date || new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    },

    // yyyy-MM-dd -> dd-mm-yyyy, solo per il testo visibile della notifica.
    // Le chiavi interne (confronto report, URL, data) restano yyyy-MM-dd.
    displayDate(dateStr) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || '');
        return m ? `${m[3]}-${m[2]}-${m[1]}` : (dateStr || '');
    },

    todayMonthStr(date) {
        return this.todayStr(date).slice(0, 7);
    },

    isWorkDay(date) {
        // Giorno lavorativo = lun-ven e non festivo italiano (Festivita,
        // come i weekend: le festivita' non richiedono compilazione e il
        // promemoria 18:00 non parte). Fallback lun-ven se il modulo
        // festivita' non e' caricato.
        if (typeof Festivita !== 'undefined' && Festivita.isGiornoLavorativo) {
            return Festivita.isGiornoLavorativo(date || new Date());
        }
        const day = (date || new Date()).getDay(); // 0=dom, 6=sab
        return day >= 1 && day <= 5;
    },

    hasReportForDate(dateStr) {
        try {
            const reports = (window.Store && typeof window.Store.getReports === 'function')
                ? window.Store.getReports() : [];
            return reports.some(r => r && r.date === dateStr);
        } catch (e) {
            return false;
        }
    },

    _currentUserId() {
        try {
            const u = (window.Auth && window.Auth.getCurrentUser) ? window.Auth.getCurrentUser() : null;
            return (u && u.id) ? String(u.id) : 'anon';
        } catch (e) {
            return 'anon';
        }
    },

    _shownKey(dateStr) {
        // Suffisso _18: conta solo la notifica serale (>=18:00). La
        // vecchia chiave senza suffisso poteva essere marcata da una
        // notifica mattutina (bug 14 dic 2026) e sopprimeva quella
        // delle 18:00 dello stesso giorno.
        return `test_tecnosistem_reminder_shown_18_${this._currentUserId()}_${dateStr}`;
    },

    wasShownToday(dateStr) {
        try {
            return localStorage.getItem(this._shownKey(dateStr || this.todayStr())) === '1';
        } catch (e) {
            return false;
        }
    },

    markShownToday(dateStr) {
        try {
            localStorage.setItem(this._shownKey(dateStr || this.todayStr()), '1');
        } catch (e) { /* storage non disponibile: il promemoria puo' ripetersi */ }
    },

    // Marcatore CONDIVISO con il service worker (Cache API, stessa
    // origine): il service worker non puo' leggere localStorage, quindi
    // senza questo la push delle 18:00 ad app chiusa e il promemoria
    // locale all'apertura dell'app (18:05) partivano entrambi (bug
    // 16 dic 2026). Chi mostra per primo la notifica del giorno scrive
    // il marcatore; chi arriva dopo lo trova e tace, in entrambi gli
    // ordini (push poi apertura, o apertura poi push in ritardo).
    // Se la push non arriva affatto, nessun marcatore: il promemoria
    // locale resta il ripiego, come prima.
    SHOWN_CACHE: 'orari-reminder-shown',

    _shownCacheUrl(dateStr) {
        return new URL(`reminder-shown/${dateStr || this.todayStr()}`, window.location.href).href;
    },

    async _cacheWasShown(dateStr) {
        try {
            if (typeof caches === 'undefined') return false;
            const cache = await caches.open(this.SHOWN_CACHE);
            return !!(await cache.match(this._shownCacheUrl(dateStr)));
        } catch (e) {
            return false;
        }
    },

    async _cacheMarkShown(dateStr) {
        try {
            if (typeof caches === 'undefined') return;
            const cache = await caches.open(this.SHOWN_CACHE);
            await cache.put(this._shownCacheUrl(dateStr), new Response('1'));
        } catch (e) { /* best-effort: resta il marcatore localStorage */ }
    },

    // --- Supporto e permesso ---
    isSupported() {
        return (typeof window !== 'undefined')
            && ('serviceWorker' in navigator)
            && ('PushManager' in window)
            && ('Notification' in window);
    },

    permission() {
        try {
            return Notification.permission; // 'granted' | 'denied' | 'default'
        } catch (e) {
            return 'denied';
        }
    },

    isIOS() {
        return /iPad|iPhone|iPod/.test(navigator.userAgent || '')
            || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    },

    // --- Impostazione (salvata per utente, come le altre impostazioni) ---
    currentSettings() {
        try {
            return (window.Store && typeof window.Store.getSettings === 'function')
                ? window.Store.getSettings(this.todayMonthStr()) : {};
        } catch (e) {
            return {};
        }
    },

    isEnabled() {
        return this.currentSettings().reminderReport18 === true;
    },

    // Orario scelto dall'utente (impostazioni, salvato sul cloud per
    // utente), formato "HH:MM" ora Europe/Rome/telefono. Default
    // 18:00 per tutti; valori invalidi ricadono sul default.
    reminderTime() {
        const v = String(this.currentSettings().reminderTime || '').trim();
        const m = /^(\d{1,2}):(\d{2})$/.exec(v);
        if (!m) return this.DEFAULT_REMINDER_TIME;
        const h = +m[1], min = +m[2];
        if (h > 23 || min > 59) return this.DEFAULT_REMINDER_TIME;
        return String(h).padStart(2, '0') + ':' + m[2];
    },

    _reminderMinutes() {
        const [h, min] = this.reminderTime().split(':').map(Number);
        return h * 60 + min;
    },

    // --- Service worker ---
    async ensureServiceWorker() {
        if (!('serviceWorker' in navigator)) return null;
        if (this._swRegistration) return this._swRegistration;
        try {
            // 'sw.js' relativo alla pagina: su GitHub Pages risolve in
            // /orari-test/sw.js, con scope /orari-test/.
            this._swRegistration = await navigator.serviceWorker.register('sw.js');
            return this._swRegistration;
        } catch (e) {
            console.warn('Registrazione service worker fallita:', e);
            return null;
        }
    },

    async requestPermission() {
        if (!('Notification' in window)) return 'denied';
        try {
            return await Notification.requestPermission();
        } catch (e) {
            return 'denied';
        }
    },

    // --- Sottoscrizione push (solo se la chiave VAPID e' configurata) ---
    _urlBase64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
        const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
        const rawData = atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
        return outputArray;
    },

    async getSubscription() {
        try {
            const reg = await this.ensureServiceWorker();
            if (!reg || !reg.pushManager) return null;
            return await reg.pushManager.getSubscription();
        } catch (e) {
            return null;
        }
    },

    // Crea (o recupera) la sottoscrizione push e la invia al cloud.
    // Con forceRenew (solo pulsante "Attiva notifiche", gesto utente):
    // cancella la sottoscrizione esistente e ne crea una nuova, cosi'
    // la ri-registrazione e' vera e non riusa un endpoint morto.
    // init() chiama subscribe() senza opzioni: re-sync senza cancellare.
    // Ritorna { ok, reason, cloudOk, renewed }.
    async subscribe(options) {
        const forceRenew = !!(options && options.forceRenew);
        if (!this.isSupported()) return { ok: false, reason: 'unsupported' };
        if (this.permission() !== 'granted') return { ok: false, reason: 'no-permission' };
        if (!this.VAPID_PUBLIC_KEY) return { ok: false, reason: 'no-vapid' };
        try {
            const reg = await this.ensureServiceWorker();
            if (!reg) return { ok: false, reason: 'failed' };
            let sub = await reg.pushManager.getSubscription();
            let renewed = false;
            if (forceRenew && sub) {
                try { await sub.unsubscribe(); renewed = true; } catch (e) { /* best effort: si prova comunque a ricreare */ }
                sub = null;
            }
            // Rotazione chiave VAPID: una sottoscrizione creata con la
            // chiave vecchia non puo' ricevere push firmate con la nuova
            // (Apple risponde 403). Se la chiave salvata differisce,
            // cancella la vecchia sottoscrizione e ricreala con la nuova.
            if (sub && sub.options && sub.options.applicationServerKey) {
                const current = new Uint8Array(sub.options.applicationServerKey);
                const wanted = this._urlBase64ToUint8Array(this.VAPID_PUBLIC_KEY);
                const same = current.length === wanted.length && current.every((b, i) => b === wanted[i]);
                if (!same) {
                    try { await sub.unsubscribe(); } catch (e) { /* ricrea comunque */ }
                    sub = null;
                }
            }
            if (!sub) {
                sub = await reg.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: this._urlBase64ToUint8Array(this.VAPID_PUBLIC_KEY)
                });
            }
            // Salva in locale (per utente) e prova a inviarla al cloud.
            // Il backend vecchio non ha l'azione savePushSubscription e
            // risponde 'Unknown action': in quel caso la sottoscrizione
            // resta in locale e verra' inviata dopo il deploy Apps Script.
            // La chiave e' quella namespaced del test app (Store.KEYS).
            try {
                const key = (window.Store && window.Store.getUserKey && window.Store.KEYS)
                    ? window.Store.getUserKey(window.Store.KEYS.PUSH_SUBSCRIPTION)
                    : 'test_tecnosistem_push_subscription';
                localStorage.setItem(key, JSON.stringify(sub));
            } catch (e) { /* ignora */ }
            let cloudOk = false;
            try {
                if (window.API && typeof window.API.savePushSubscription === 'function') {
                    const r = await window.API.savePushSubscription(sub.toJSON ? sub.toJSON() : sub);
                    cloudOk = !r || r.success !== false;
                }
            } catch (e) { console.warn('Sync sottoscrizione push cloud fallita:', e); }
            return { ok: true, reason: 'subscribed', cloudOk, renewed };
        } catch (e) {
            console.warn('Sottoscrizione push fallita:', e);
            return { ok: false, reason: 'failed' };
        }
    },

    // Attiva il promemoria: registra il service worker e chiede il
    // permesso (deve partire da un gesto dell'utente, es. il pulsante
    // "Attiva notifiche"). Ritorna false senza permesso, altrimenti
    // l'esito { ok, reason, cloudOk, renewed } della ri-registrazione.
    async setEnabled(on) {
        if (!on) return true;
        if (!this.isSupported()) return false;
        await this.ensureServiceWorker();
        const perm = await this.requestPermission();
        if (perm !== 'granted') return false;
        // Pulsante "Attiva notifiche": ri-registrazione VERA
        // (unsubscribe esistente + nuova subscription + salvataggio
        // cloud). Ritorna l'esito per il toast; nessun dato toccato.
        const result = await this.subscribe({ forceRenew: true });
        this.schedule();
        return result;
    },

    // --- Invio del promemoria locale ---
    async showNotification(dateStr) {
        const d = dateStr || this.todayStr();
        const title = 'Orari TS — Report di oggi';
        const body = `Non hai ancora compilato il report di oggi (${this.displayDate(d)}). Tocca qui per compilarlo.`;
        const url = `index.html?open=report&date=${d}`;
        const options = {
            body,
            icon: 'img/TS.png',
            badge: 'img/TS.png',
            // Tag con data + renotify: mai sostituzione silenziosa
            // della notifica di un giorno precedente (18 dic 2026).
            tag: `orari-report-reminder-${d}`,
            renotify: true,
            data: { date: d, url }
        };
        try {
            const reg = await this.ensureServiceWorker();
            if (reg && typeof reg.showNotification === 'function') {
                await reg.showNotification(title, options);
                return true;
            }
        } catch (e) { /* ripiego sotto */ }
        try {
            // Ripiego senza service worker (app aperta).
            // eslint-disable-next-line no-new
            new Notification(title, options);
            return true;
        } catch (e) {
            return false;
        }
    },

    // Controlla se oggi serve il promemoria e, se si', lo mostra.
    // Ritorna: 'sent' | 'disabled' | 'no-permission' | 'not-workday' |
    // 'too-early' (prima dell'orario scelto) | 'done' (report gia' compilato) |
    // 'already' (gia' mostrato oggi) | 'unsupported' | 'failed'.
    async checkAndNotify(now) {
        const date = now || new Date();
        const dateStr = this.todayStr(date);
        if (!this.isEnabled()) return 'disabled';
        if (!this.isSupported()) return 'unsupported';
        if (this.permission() !== 'granted') return 'no-permission';
        if (!this.isWorkDay(date)) return 'not-workday';
        // Mai prima dell'orario scelto: init() e l'intervallo di 5 minuti
        // chiamano questo controllo a qualsiasi ora (recupero dopo le
        // 18:00), quindi la guardia oraria deve stare qui. Senza, aprendo
        // l'app la mattina di un giorno lavorativo con il report ancora
        // da compilare la notifica partiva subito (bug 14 dic 2026).
        if (date.getHours() * 60 + date.getMinutes() < this._reminderMinutes()) return 'too-early';
        if (this.hasReportForDate(dateStr)) return 'done';
        if (this.wasShownToday(dateStr)) {
            // Allinea anche il marcatore condiviso, cosi' una push in
            // ritardo dello stesso giorno non duplica.
            await this._cacheMarkShown(dateStr);
            return 'already';
        }
        // La push delle 18:00 e' gia' arrivata ad app chiusa? Il
        // service worker ha scritto il marcatore condiviso: niente
        // seconda notifica all'apertura.
        if (await this._cacheWasShown(dateStr)) {
            this.markShownToday(dateStr);
            return 'already';
        }
        const shown = await this.showNotification(dateStr);
        if (shown) {
            this.markShownToday(dateStr);
            await this._cacheMarkShown(dateStr);
            return 'sent';
        }
        return 'failed';
    },

    _msUntilNextReminder(from) {
        const now = from || new Date();
        const [h, min] = this.reminderTime().split(':').map(Number);
        const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min, 0, 0);
        if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
        return target.getTime() - now.getTime();
    },

    // Programma il controllo: alle 18:00 in punto (se l'app e' aperta)
    // piu' un controllo ogni 5 minuti per recuperare l'apertura dopo
    // le 18:00. Idempotente: richiamarlo riprogramma da capo.
    schedule() {
        if (typeof window === 'undefined') return;
        if (this._timer) { clearTimeout(this._timer); this._timer = null; }
        if (this._interval) { clearInterval(this._interval); this._interval = null; }
        if (!this.isEnabled()) return;
        this._timer = setTimeout(() => {
            this.checkAndNotify();
            this.schedule();
        }, this._msUntilNextReminder());
        this._interval = setInterval(() => { this.checkAndNotify(); }, this.CHECK_INTERVAL_MS);
    },

    // Avvio: registra il service worker, fa subito un controllo di
    // recupero (app aperta dopo le 18:00) e programma i successivi.
    async init() {
        if (!this.isSupported()) return;
        try { await this.ensureServiceWorker(); } catch (e) { /* ignora */ }
        // Re-sync sottoscrizione push esistente: dopo il cambio di
        // namespace dello storage ('test_...') la copia locale della
        // sottoscrizione va persa. Se il permesso e' gia' concesso e nel
        // browser esiste ancora una sottoscrizione, la si rilegge e la si
        // rimanda al cloud (best-effort, una sola volta: dopo il primo
        // re-sync la copia locale esiste e non si ripete). Se il permesso
        // non c'e', non si chiede nulla qui: serve il pulsante
        // "Attiva notifiche" (gesto dell'utente).
        try {
            if (this.permission() === 'granted' && this.VAPID_PUBLIC_KEY) {
                const localKey = (window.Store && window.Store.getUserKey && window.Store.KEYS)
                    ? window.Store.getUserKey(window.Store.KEYS.PUSH_SUBSCRIPTION)
                    : null;
                // Re-sync a OGNI avvio: endpoint cloud vecchio/gone si aggiorna.
                await this.subscribe();
            }
        } catch (e) { /* best-effort: il promemoria locale resta attivo */ }
        try { await this.checkAndNotify(); } catch (e) { /* ignora */ }
        this.schedule();
    },

    // Stato leggibile per la schermata impostazioni.
    getStatus() {
        return {
            supported: this.isSupported(),
            permission: this.permission(),
            enabled: this.isEnabled(),
            time: this.reminderTime(),
            vapidConfigured: !!this.VAPID_PUBLIC_KEY,
            isIOS: this.isIOS()
        };
    }
};

if (typeof window !== 'undefined') window.PushReminder = PushReminder;
