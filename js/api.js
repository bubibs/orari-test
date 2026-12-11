export const API = {
    DEFAULT_ENDPOINT: 'https://script.google.com/macros/s/AKfycbzcDIPBglHHlXuc0oWkpK8s5_fSUIrqNmpsAzci-4TUOLIGFWWp7UTw2t_OOs1a1sdudA/exec',

    // Se l'utente ha configurato un proprio URL Google Apps Script personale, usa quello.
    // Altrimenti usa l'endpoint cloud principale aziendale.
    get ENDPOINT() {
        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        if (user && user.cloudUrl && user.cloudUrl.trim().startsWith('http')) {
            return user.cloudUrl.trim();
        }
        return this.DEFAULT_ENDPOINT;
    },

    // Timeout di ogni chiamata cloud (60 s): Google Apps Script a freddo
    // impiega anche 55-60 s (misurato dal vivo: redirect + avvio a freddo),
    // quindi il vecchio timeout di 30 s abortiva SEMPRE prima della
    // risposta e il login non entrava mai. Con 60 s il primo colpo a
    // freddo arriva in tempo; se abortisce comunque, fetchUsers ritenta
    // una volta da solo (il primo colpo scalda il backend e il secondo
    // trova il servizio gia' attivo e risponde in fretta).
    FETCH_TIMEOUT_MS: 60000,

    // fetch con timeout: abortisce la richiesta oltre il timeout.
    // L'errore e' un AbortError, cosi' chi chiama puo' distinguerlo da
    // un errore di rete e dare un messaggio dedicato.
    // timeoutMs: se passato, sostituisce FETCH_TIMEOUT_MS per la chiamata.
    async _fetchWithTimeout(url, options = {}, timeoutMs) {
        const controller = new AbortController();
        const ms = timeoutMs || this.FETCH_TIMEOUT_MS;
        const timeoutId = setTimeout(() => controller.abort(), ms);
        try {
            return await fetch(url, { ...options, signal: controller.signal });
        } finally {
            clearTimeout(timeoutId);
        }
    },

    async checkHealth() {
        try {
            const response = await this._fetchWithTimeout(this.ENDPOINT + '?action=ping');
            return response.ok;
        } catch (e) {
            console.warn("Health check failed", e);
            return false;
        }
    },

    // Traduce un errore tecnico (di rete, del server o del backend) in un
    // messaggio leggibile: cosa è successo + cosa fare, senza codici né
    // tecnicismi. La forma resta { success:false, error } come prima.
    _humanError(raw) {
        const s = String(raw || '');
        if (!s) return 'Il cloud non ha risposto come previsto. Riprova tra poco.';
        if (/Unknown action/i.test(s)) return 'Il servizio cloud non è aggiornato per questa funzione. Riprova tra poco: se continua, avvisa l\u2019amministratore.';
        if (/AbortError|timeout/i.test(s)) return 'Il cloud impiega troppo a rispondere. Controlla la connessione e riprova.';
        if (/Failed to fetch|NetworkError|Network request failed|Load failed|ERR_/i.test(s)) return 'Non riesco a raggiungere il cloud. Controlla la connessione internet e riprova.';
        if (/HTTP \d+|Server \d+|status \d+/i.test(s)) return 'Il cloud non risponde al momento. Riprova tra poco.';
        return s;
    },

    async _post(action, data) {
        try {
            const user = window.Auth ? window.Auth.getCurrentUser() : null;
            const payload = (typeof data === 'object' && data !== null) ? { ...data } : { value: data };

            // Inietta le informazioni dell'utente nel payload per il cloud
            if (user) {
                payload.userId = user.id;
                payload.userName = user.name;
                payload.userEmail = user.email;
                payload.isPrimary = !!user.isPrimary;
            }

            const response = await this._fetchWithTimeout(this.ENDPOINT + '?action=' + action, {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            if (!response.ok) {
                console.warn(action + ' HTTP ' + response.status);
                return { success: false, error: 'Il cloud non risponde al momento. Riprova tra poco.' };
            }

            // Apps Script risponde 200 anche in caso di errore: il vero esito e' nel body JSON
            let result = null;
            try {
                result = await response.json();
            } catch (e) {
                return { success: true };
            }
            if (result && result.success === false) {
                console.warn(action + ' errore cloud:', result.error);
                return { success: false, error: this._humanError(result.error) };
            }
            return { success: true, ...(result || {}) };
        } catch (error) {
            console.error(action + ' failed:', error);
            return { success: false, error: this._humanError(error && error.message ? error.message : error) };
        }
    },

    saveReport(report) { return this._post('saveReport', report); },
    deleteReport(id) { return this._post('deleteReport', { id }); },
    // Bozza Gmail con PDF allegato (serve il deploy dello script nuovo).
    createEmailDraft(data) { return this._post('createEmailDraft', data); },
    saveContact(contact) { return this._post('saveContact', contact); },
    deleteContact(id) { return this._post('deleteContact', { id }); },
    saveSettings(settings) { return this._post('saveSettings', settings); },

    // --- Gestione Utenti Cloud ---
    saveUser(user) { return this._post('saveUser', user); },
    deleteUser(id) { return this._post('deleteUser', { id }); },

    // --- Gestione Richieste Reset Password Cloud ---
    saveResetRequest(req) { return this._post('saveResetRequest', req); },
    async getResetRequests(status) {
        const url = this.ENDPOINT + '?action=getResetRequests' + (status ? '&status=' + status : '');
        const response = await this._fetchWithTimeout(url);
        if (!response.ok) throw new Error('Non riesco a raggiungere il cloud. Controlla la connessione e riprova.');
        const d = await response.json();
        return d.requests || [];
    },
    updateResetRequest(req) { return this._post('updateResetRequest', req); },

    // --- Sottoscrizioni push (promemoria report ore 18:00) ---
    // Il backend vecchio non ha queste azioni e risponde 'Unknown
    // action': _post lo segnala come { success:false } e chi chiama
    // puo' ignorarlo (la sottoscrizione resta in locale).
    savePushSubscription(sub) { return this._post('savePushSubscription', sub); },
    async getPushSubscriptions(userId) {
        let url = this.ENDPOINT + '?action=getPushSubscriptions';
        if (userId) url += '&userId=' + encodeURIComponent(userId);
        const response = await this._fetchWithTimeout(url);
        if (!response.ok) throw new Error('Non riesco a raggiungere il cloud. Controlla la connessione e riprova.');
        const d = await response.json();
        return d.subscriptions || [];
    },

    // Recupera tutti gli utenti dal cloud (usato da admin e dal login).
    // Secondo tentativo automatico dopo un timeout: il primo colpo a
    // freddo scalda il backend Apps Script e il secondo risponde in
    // fretta. Solo se falliscono entrambi l'errore si propaga.
    async fetchUsers() {
        const attempts = [this.FETCH_TIMEOUT_MS, Math.round(this.FETCH_TIMEOUT_MS * 1.5)];
        let lastError = null;
        for (let i = 0; i < attempts.length; i++) {
            try {
                // Azione leggera getUsers (solo tab Users, ~2 s a caldo
                // invece di ~8 s del getData intero). Se il backend non
                // e' ancora aggiornato risponde 'Unknown action' senza
                // users: ripiego sul getData completo, cosi' il login
                // non si rompe se i due deploy vanno fuori sincrono.
                const response = await this._fetchWithTimeout(this.ENDPOINT + '?action=getUsers', {}, attempts[i]);
                const data = await response.json();
                if (Array.isArray(data.users)) return data.users;
                const fallback = await this._fetchWithTimeout(this.ENDPOINT + '?action=getData', {}, attempts[i]);
                const full = await fallback.json();
                return full.users || [];
            } catch (error) {
                lastError = error;
                // Il timeout si propaga solo dopo l'ultimo tentativo:
                // chi chiama (es. login) puo' dare un messaggio dedicato
                // invece di "Utente non trovato".
                if (error && error.name === 'AbortError' && i + 1 < attempts.length) {
                    console.warn('Fetch users timeout (tentativo ' + (i + 1) + '), ritento: il backend si sta scaldando.');
                    continue;
                }
                if (error && error.name === 'AbortError') throw error;
                console.error('Fetch users failed:', error);
                return [];
            }
        }
        throw lastError;
    },

    async fetchCloudData() {
        try {
            const user = window.Auth ? window.Auth.getCurrentUser() : null;
            let url = this.ENDPOINT + '?action=getData';
            if (user) {
                url += `&userId=${encodeURIComponent(user.id)}&userEmail=${encodeURIComponent(user.email || '')}&isPrimary=${user.isPrimary ? '1' : '0'}`;
            }

            const response = await this._fetchWithTimeout(url);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Fetch failed:', error);
            return null;
        }
    }
};
