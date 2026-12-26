// Controllo aggiornamenti dell'app — cache-busting automatico.
//
// Come funziona:
// - A ogni build, build-bundle.js calcola un hash del contenuto di
//   js/bundle.js + css/style.css e lo scrive in version.json e nei
//   riferimenti di index.html (?v=<hash>). Ogni deploy ha URL diversi:
//   il browser scarica i file nuovi senza dover svuotare la cache.
// - Questa classe, all'avvio e poi ogni 2 minuti (e quando la scheda
//   torna in primo piano), scarica version.json con cache: no-store e
//   confronta la versione online con quella in esecuzione
//   (window.ORARI_APP_VERSION, iniettata dalla build).
// - Se c'e' una versione nuova mostra un banner POCO invasivo in basso:
//   "E' disponibile un aggiornamento — tocca per ricaricare".
//   NON ricarica mai da solo: potrebbe perdere dati non salvati in un
//   modulo aperto. Il tocco ricarica la pagina con ?v=<nuova versione>,
//   cosi' anche index.html viene riscaricata fresca. La X chiude il
//   banner solo per quella versione.

const UpdateCheck = {
    // Versione in esecuzione (iniettata dalla build; '' se bundle vecchio
    // o ambiente di test: in quel caso non si mostra mai il banner).
    _version: (typeof window !== 'undefined' && window.ORARI_APP_VERSION) || '',
    _label: (typeof window !== 'undefined' && window.ORARI_VERSION_LABEL) || '',
    _dismissedVersion: null,
    _bannerEl: null,
    _lastCheck: 0,
    _timer: null,

    CHECK_INTERVAL_MS: 2 * 60 * 1000,
    MIN_CHECK_GAP_MS: 30 * 1000,
    FETCH_TIMEOUT_MS: 8000,
    DISMISS_KEY: 'orari_update_dismissed_version',

    // Pura e testabile: vera solo se la versione online e' diversa da
    // quella in esecuzione e non e' stata scartata dall'utente.
    shouldShowUpdate(running, online, dismissed) {
        if (!running || !online) return false;
        if (running === online) return false;
        if (dismissed && dismissed === online) return false;
        return true;
    },

    async init() {
        try { this._dismissedVersion = localStorage.getItem(this.DISMISS_KEY) || null; } catch (e) { this._dismissedVersion = null; }
        this._showVersionLabel();
        this._watchServiceWorker();
        try { await this.checkNow(); } catch (e) { /* i timer sotto devono partire comunque */ }
        try {
            // Ricontrollo poco dopo l'avvio: se al primo giro la rete o la
            // propagazione di version.json non erano pronte, il banner
            // esce comunque entro un minuto senza riaprire l'app.
            setTimeout(() => { this.checkNow(); }, 60 * 1000);
            this._timer = setInterval(() => { this.checkNow(); }, this.CHECK_INTERVAL_MS);
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden && Date.now() - this._lastCheck > this.MIN_CHECK_GAP_MS) this.checkNow();
            });
        } catch (e) { /* ambiente senza document: ignora */ }
    },

    async checkNow() {
        if (typeof fetch === 'undefined') return false;
        this._lastCheck = Date.now();
        let online = '';
        let onlineLabel = '';
        try {
            const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
            const to = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, this.FETCH_TIMEOUT_MS) : null;
            const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
            if (to) clearTimeout(to);
            if (!res || !res.ok) return false;
            const data = await res.json();
            online = (data && data.version) ? String(data.version) : '';
            onlineLabel = (data && data.label) ? String(data.label) : '';
        } catch (e) {
            return false; // offline o errore: silenzioso, riprova al prossimo giro
        }
        if (this.shouldShowUpdate(this._version, online, this._dismissedVersion)) {
            this._showBanner(online, onlineLabel);
            return true;
        }
        return false;
    },

    _showBanner(version, label) {
        try {
            if (this._bannerEl) return; // gia' visibile
            const el = document.createElement('div');
            el.className = 'update-banner';
            el.setAttribute('role', 'status');
            const text = document.createElement('span');
            text.className = 'update-banner-text';
            text.textContent = label
                ? ('Aggiornamento Versione ' + label + ' — tocca per aggiornare')
                : 'È disponibile un aggiornamento — tocca per aggiornare';
            const close = document.createElement('button');
            close.type = 'button';
            close.className = 'update-banner-dismiss';
            close.setAttribute('aria-label', 'Chiudi avviso aggiornamento');
            close.textContent = '✕';
            close.addEventListener('click', (ev) => {
                ev.stopPropagation();
                this._dismiss(version);
            });
            el.appendChild(text);
            el.appendChild(close);
            el.addEventListener('click', () => { this._applyUpdate(version); });
            document.body.appendChild(el);
            this._bannerEl = el;
        } catch (e) { /* DOM non disponibile: ignora */ }
    },

    _showVersionLabel() {
        try {
            const el = document.getElementById('app-version');
            if (el && this._label) el.textContent = 'Versione ' + this._label;
        } catch (e) { /* ignora */ }
    },

    // Se un nuovo service worker e' in attesa, c'e' un aggiornamento:
    // mostra il banner anche se version.json non e' ancora propagato.
    async _watchServiceWorker() {
        try {
            if (!('serviceWorker' in navigator)) return;
            const reg = await navigator.serviceWorker.register('sw.js');
            const checkWaiting = () => {
                if (reg.waiting && navigator.serviceWorker.controller) this.checkNow();
            };
            reg.addEventListener('updatefound', () => {
                const nw = reg.installing;
                if (nw) nw.addEventListener('statechange', checkWaiting);
            });
            checkWaiting();
            reg.update().catch(() => {});
        } catch (e) { /* ignora */ }
    },

    // Tocco sul banner: attiva il service worker in attesa (se c'e')
    // e ricarica SOLO dopo il cambio di controllo; altrimenti ricarica
    // con ?v= per saltare la cache dell'app shell. Mai auto-reload.
    async _applyUpdate(version) {
        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg && reg.waiting) {
                    let reloaded = false;
                    navigator.serviceWorker.addEventListener('controllerchange', () => {
                        if (!reloaded) { reloaded = true; this._reloadWithVersion(version); }
                    });
                    reg.waiting.postMessage({ type: 'orari-skip-waiting' });
                    setTimeout(() => { if (!reloaded) { reloaded = true; this._reloadWithVersion(version); } }, 3000);
                    return;
                }
            }
        } catch (e) { /* ricarica semplice sotto */ }
        this._reloadWithVersion(version);
    },

    _dismiss(version) {
        try { localStorage.setItem(this.DISMISS_KEY, version); } catch (e) { /* ignora */ }
        this._dismissedVersion = version;
        this._hideBanner();
    },

    _hideBanner() {
        try { if (this._bannerEl && this._bannerEl.parentNode) this._bannerEl.parentNode.removeChild(this._bannerEl); } catch (e) { /* ignora */ }
        this._bannerEl = null;
    },

    _reloadWithVersion(version) {
        try {
            const url = new URL(window.location.href);
            url.searchParams.set('v', version);
            window.location.href = url.toString();
        } catch (e) {
            try { window.location.reload(); } catch (e2) { /* ignora */ }
        }
    }
};

if (typeof window !== 'undefined') window.UpdateCheck = UpdateCheck;
if (typeof module !== 'undefined' && module.exports) module.exports = UpdateCheck;
