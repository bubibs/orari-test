export const Store = {
    // Base Keys — namespace 'test_': l'app di prova gira sullo stesso
    // dominio della webapp vecchia (bubibs.github.io) e il localStorage
    // e' per origine, non per percorso. Senza questo prefisso le due app
    // leggerebbero/scriverebbero le stesse chiavi e i dati locali (report,
    // utenti, impostazioni) si mescolerebbero. Con il prefisso il test app
    // parte con storage vuoto e si ripopola solo dal cloud TEST.
    KEYS: {
        SETTINGS: 'test_tecnosistem_settings',
        CONTACTS: 'test_tecnosistem_contacts',
        REPORTS: 'test_tecnosistem_reports',
        DAILY_QUOTE: 'test_tecnosistem_quote',
        QUEUE: 'test_tecnosistem_sync_queue',
        SETTINGS_PENDING: 'test_tecnosistem_settings_pending',
        LAST_SYNC: 'test_tecnosistem_last_sync',
        PUSH_SUBSCRIPTION: 'test_tecnosistem_push_subscription'
    },

    // Calcola la chiave di storage specifica per l'utente loggato.
    // Tutte le chiavi hanno gia' il prefisso 'test_' (vedi KEYS sopra),
    // quindi i dati del test app sono separati da quelli della webapp
    // vecchia anche per l'utente primario. I nuovi utenti ricevono un
    // namespace dedicato e isolato (es. test_tecnosistem_reports_user_abc).
    // Eccezione: la rubrica e' condivisa, tutti usano la stessa chiave contatti.
    getUserKey(key) {
        if (key === this.KEYS.DAILY_QUOTE) return key;
        if (key === this.KEYS.CONTACTS) return key; // Rubrica condivisa per tutti

        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        if (!user || user.isPrimary) {
            return key; // Chiavi originali per Fabio Sandrini
        }
        return `${key}_${user.id}`;
    },

    // Helper to normalize month key to YYYY-MM (e.g. "Thu Oct 01 2026..." -> "2026-10")
    normalizeMonthKey(key, value) {
        if (!key || key === 'default') return 'default';

        // 1. Check if key is already YYYY-MM
        const mIso = String(key).match(/^(\d{4})-(\d{2})$/);
        if (mIso) return `${mIso[1]}-${mIso[2]}`;

        // 1b. Data ISO completa (il foglio converte "2026-11" in cella
        // data e getData la restituisce come "2026-10-31T23:00:00.000Z"):
        // +12 ore e mese UTC, come nel fallback qui sotto.
        if (/^\d{4}-\d{2}-\d{2}T/.test(String(key))) {
            const d = new Date(key);
            if (!isNaN(d.getTime())) {
                const midday = new Date(d.getTime() + 12 * 3600 * 1000);
                return `${midday.getUTCFullYear()}-${String(midday.getUTCMonth() + 1).padStart(2, '0')}`;
            }
        }

        // 2. Check for Date string e.g. "Thu Oct 01 2026 00:00:00..."
        const months = {
            'jan': '01', 'gen': '01',
            'feb': '02',
            'mar': '03',
            'apr': '04',
            'may': '05', 'mag': '05',
            'jun': '06', 'giu': '06',
            'jul': '07', 'lug': '07',
            'aug': '08', 'ago': '08',
            'sep': '09', 'set': '09',
            'oct': '10', 'ott': '10',
            'nov': '11',
            'dec': '12', 'dic': '12'
        };
        const mDate = String(key).match(/([A-Za-z]{3})\s+\d{1,2}\s+(\d{4})/);
        if (mDate) {
            const mName = mDate[1].toLowerCase();
            const year = mDate[2];
            if (months[mName]) {
                return `${year}-${months[mName]}`;
            }
        }

        // 3. Fallback: check value.month if available
        if (value && value.month && value.month !== 'default') {
            const vIso = String(value.month).match(/^(\d{4})-(\d{2})/);
            if (vIso) return `${vIso[1]}-${vIso[2]}`;

            const d = new Date(value.month);
            if (!isNaN(d.getTime())) {
                const midday = new Date(d.getTime() + 12 * 3600 * 1000);
                const y = midday.getUTCFullYear();
                const m = String(midday.getUTCMonth() + 1).padStart(2, '0');
                return `${y}-${m}`;
            }
        }

        return key;
    },

    // --- Settings (Month-Specific, per-utente) ---
    // Regola di risoluzione: per il mese M vale l'ultimo mese esplicito <= M;
    // se non c'e' nessun mese esplicito <= M, vale 'default'; altrimenti i
    // valori di base dell'utente. L'ereditarietà è PER CAMPO (vedi 3b sotto):
    // un campo assente nella riga di M viene preso dall'ultimo mese
    // precedente che lo definisce, così un valore impostato in un mese vale
    // anche per i mesi successivi con riga già esistente. Un cambio di paga
    // per il mese M vale quindi per M e per i mesi successivi, MAI per i
    // mesi precedenti.
    getSettings(monthStr = 'default') {
        const allSettings = this._getSettingsMap();
        const normMonth = this.normalizeMonthKey(monthStr);

        // 1. Mese esplicito: il mese stesso, altrimenti l'ultimo mese
        // esplicito precedente (confronto lessicografico YYYY-MM).
        let settings = allSettings[normMonth] || allSettings[monthStr];
        if (!settings && normMonth && /^\d{4}-\d{2}$/.test(normMonth)) {
            let best = null;
            Object.keys(allSettings).forEach(k => {
                if (/^\d{4}-\d{2}$/.test(k) && k <= normMonth && (best === null || k > best)) {
                    best = k;
                }
            });
            if (best) settings = allSettings[best];
        }

        // 2. Try 'default' if month not found
        if (!settings && allSettings['default']) {
            settings = allSettings['default'];
        }

        // 3. Fallback/Init Defaults
        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        const isPrimary = !user || user.isPrimary;

        // Nuovi utenti partono con paga base/oraria e tasse a 0, ma con le
        // diarie di trasferta già uguali a quelle di Fabio (rientro 30 €,
        // notte 60 €, estero 105 €), presenti in tutti i mesi tramite
        // questi default. L'utente principale mantiene i suoi parametri.
        // Comune di residenza e coniuge a carico: l'utente principale
        // (Fabio, residente ad Azzano Mella, con coniuge a carico) li ha
        // già impostati; i nuovi utenti partono senza (comune vuoto,
        // aliquota comunale 0, coniuge non a carico) e li compilano nelle
        // impostazioni. L'aliquota comunale resta 0 finché l'utente non
        // la conferma dalla ricerca MEF: non si applica mai un'aliquota
        // non confermata.
        // addComunaleScaglioni: aliquote progressive del Comune, codificate
        // come "limite:aliquota;limite:aliquota" (limite vuoto = oltre);
        // stringa vuota = aliquota unica in addComunaleAliquota.
        const defaults = isPrimary ? {
            baseSalary: 3480.76,
            hourlyRate: 17.23,
            allowanceReturn: 30.00,
            allowanceOvernight: 60.00,
            allowanceForeign: 105.00,
            taxRate: 27,
            comune: 'AZZANO MELLA',
            addComunaleAliquota: 0,
            addComunaleEsenzione: 0,
            addComunaleScaglioni: '',
            addComunaleAnno: 0,
            hasDependentSpouse: true,
            // Busta paga (12 dic 2026, valori dalla busta di Fabio):
            // fondo pensione COMETA 2%, patto di non concorrenza 500 €
            // gia' incluso nel lordo, addizionali 2025 in 11 rate
            // (regionale 791,45/anno, comunale 346,55/anno). Valgono
            // finche' Fabio non salva valori diversi sul cloud.
            pensionFund: true,
            pensionFundRate: 2,
            nonCompeteAmount: 500,
            addRegionaleAnnua: 791.45,
            addComunaleAnnua: 346.55,
            // Promemoria report: attivo di default per TUTTI gli
            // utenti alle 18:00 (richiesta Fabio 16 dic 2026); ognuno
            // puo' cambiare orario o spegnerlo dalle impostazioni e
            // attiva le notifiche sul proprio dispositivo con il
            // pulsante "Attiva notifiche" (permesso del telefono).
            reminderReport18: true,
            reminderTime: '18:00'
        } : {
            baseSalary: 0,
            hourlyRate: 0,
            allowanceReturn: 30.00,
            allowanceOvernight: 60.00,
            allowanceForeign: 105.00,
            taxRate: 0,
            comune: '',
            addComunaleAliquota: 0,
            addComunaleEsenzione: 0,
            addComunaleScaglioni: '',
            addComunaleAnno: 0,
            hasDependentSpouse: false,
            // Busta paga: nuovi utenti senza fondo pensione ne' patto,
            // addizionali stimate finche' non inseriscono i totali
            // annui dell'anno precedente.
            pensionFund: false,
            pensionFundRate: 0,
            nonCompeteAmount: 0,
            addRegionaleAnnua: 0,
            addComunaleAnnua: 0,
            reminderReport18: true,
            reminderTime: '18:00'
        };

        // 3b. Ereditarietà PER CAMPO: la riga scelta (mese M, oppure
        // l'ultimo mese esplicito <= M) può non contenere i campi "nuovi"
        // (comune, aliquota/esenzione/anno/scaglioni, coniuge a carico,
        // promemoria 18:00) se è stata creata prima di quei campi. Per
        // ogni campo assente (undefined/null) nella riga, cerca il valore
        // nell'ultimo mese esplicito precedente che lo definisce (o in
        // 'default'); solo dopo si ripiega sui default hardcoded. Così
        // l'aliquota del comune, una volta impostata, vale anche per i
        // mesi successivi con riga già esistente, e un valore esplicito
        // del mese resta sempre prioritario. I mesi precedenti non
        // cambiano mai. La riga in storage non viene modificata (copia).
        if (settings && normMonth && /^\d{4}-\d{2}$/.test(normMonth)) {
            const earlierMonths = Object.keys(allSettings)
                .filter(k => /^\d{4}-\d{2}$/.test(k) && k < normMonth)
                .sort().reverse(); // dal più recente al più vecchio
            const sources = earlierMonths.map(k => allSettings[k]);
            if (allSettings['default']) sources.push(allSettings['default']);
            if (sources.length > 0) {
                const filled = { ...settings };
                Object.keys(defaults).forEach(field => {
                    if (filled[field] === undefined || filled[field] === null) {
                        for (const src of sources) {
                            if (src && src[field] !== undefined && src[field] !== null) {
                                filled[field] = src[field];
                                break;
                            }
                        }
                    }
                });
                settings = filled;
            }
        }

        // If settings found, merge with defaults to ensure all keys exist and are numeric
        if (settings) {
            const merged = { ...defaults, ...settings };
            // Normalizza ogni chiave in base al tipo del default: i numeri
            // restano numeri (NaN -> default), le stringhe restano stringhe
            // e i booleani restano booleani. La vecchia versione forzava
            // tutto a numero e avrebbe azzerato spunta e testi.
            Object.keys(merged).forEach(k => {
                const def = defaults[k];
                const val = merged[k];
                if (typeof def === 'number') {
                    const n = (typeof val === 'number') ? val : parseFloat(val);
                    merged[k] = (typeof n === 'number' && !isNaN(n)) ? n : (def || 0);
                } else if (typeof def === 'boolean') {
                    merged[k] = (val === true || val === 'true' || val === 1);
                } else if (typeof def === 'string') {
                    merged[k] = (val === undefined || val === null) ? def : String(val);
                }
            });
            return merged;
        }

        // Save as default for future if completely empty
        if (Object.keys(allSettings).length === 0) {
            this.saveSettings(defaults, 'default');
        }

        return defaults;
    },

    saveSettings(settings, monthStr = 'default') {
        const allSettings = this._getSettingsMap();
        const normMonth = this.normalizeMonthKey(monthStr);
        allSettings[normMonth] = settings;
        this.set(this.KEYS.SETTINGS, allSettings);
    },

    // Mappa mese -> valori delle impostazioni locali. get() restituisce []
    // quando non c'e' nulla in storage: un array non puo' tenere chiavi mese
    // (JSON.stringify le perderebbe), quindi si normalizza a {}.
    _getSettingsMap() {
        const raw = this.get(this.KEYS.SETTINGS);
        return (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    },

    // Il backend cloud distingue le impostazioni per utente solo se
    // getData risponde con settingsPerUser:true (nuovo Apps Script).
    // Con il backend vecchio le impostazioni sono globali per mese, senza
    // utente: inviarle sovrascriverebbe la riga di un altro utente.
    supportsPerUserSettings() {
        return !!this._cloudSettingsPerUser;
    },

    // Ultima sincronizzazione riuscita (timestamp in ms). Conservata in
    // localStorage: resta visibile anche dopo aver riaperto l'app.
    recordSyncTime(ts = Date.now()) {
        try {
            localStorage.setItem(this.getUserKey(this.KEYS.LAST_SYNC), String(ts));
        } catch (e) {
            console.warn('recordSyncTime failed', e);
        }
        return ts;
    },

    getLastSyncTime() {
        try {
            const raw = localStorage.getItem(this.getUserKey(this.KEYS.LAST_SYNC));
            const ts = raw ? parseInt(raw, 10) : 0;
            return ts > 0 ? ts : 0;
        } catch (e) {
            return 0;
        }
    },

    // { text, title, never } — text: "Ultimo aggiornamento: ore HH:MM"
    // (ora locale) oppure "Mai sincronizzato"; title: data e ora complete.
    formatLastSync(ts) {
        const t = ts || this.getLastSyncTime();
        if (!t) return { text: 'Mai sincronizzato', title: 'Nessuna sincronizzazione ancora effettuata', never: true };
        const d = new Date(t);
        const time = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
        const full = d.toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        return { text: `Ultimo aggiornamento: ore ${time}`, title: `Ultima sincronizzazione: ${full}`, never: false };
    },

    // Tutte le impostazioni locali (mese -> valori), per l'upload in sospeso.
    getAllSettingsRaw() {
        return this._getSettingsMap();
    },

    // Campi saldo ferie/permessi dell'utente loggato: non sono valori
    // "del mese" come lo stipendio, quindi si risolvono per campo
    // dall'ultima riga (mese piu' recente, 'default' per ultima) che li
    // definisce. Campo mai inserito = assente nell'oggetto restituito
    // (diverso da uno 0 esplicito, che resta 0): il riquadro nello
    // Stipendio invita a inserirlo invece di mostrare un numero falso.
    getLeaveSettings() {
        const FIELDS = ['leaveBalanceStartMonth', 'vacationInitialHours',
            'permitInitialHours', 'vacationAccrualMonthly', 'permitAccrualMonthly',
            'vacationPrevYearHours', 'permitPrevYearHours'];
        const all = this._getSettingsMap();
        const months = Object.keys(all)
            .filter(k => /^\d{4}-\d{2}$/.test(k))
            .sort().reverse();
        const sources = months.map(k => all[k]);
        if (all['default']) sources.push(all['default']);
        const out = {};
        FIELDS.forEach(field => {
            for (const src of sources) {
                if (src && src[field] !== undefined && src[field] !== null && src[field] !== '') {
                    out[field] = src[field];
                    break;
                }
            }
        });
        // Residuo anno precedente (cedolino): preset solo per Fabio
        // (primario), ferie 40 h e permessi 51,50 h dal 2025, finche'
        // non salva valori diversi sul cloud. Altri utenti: assente.
        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        if (!user || user.isPrimary) {
            if (out.vacationPrevYearHours === undefined) out.vacationPrevYearHours = 40;
            if (out.permitPrevYearHours === undefined) out.permitPrevYearHours = 51.5;
        }
        return out;
    },

    // Upload in sospeso: vero quando le impostazioni sono state salvate solo
    // in locale perche' il backend non distingue ancora gli utenti.
    hasPendingSettings() {
        try {
            return localStorage.getItem(this.getUserKey(this.KEYS.SETTINGS_PENDING)) === '1';
        } catch (e) {
            return false;
        }
    },

    markSettingsPending() {
        try {
            localStorage.setItem(this.getUserKey(this.KEYS.SETTINGS_PENDING), '1');
        } catch (e) {
            console.warn('markSettingsPending failed', e);
        }
    },

    clearPendingSettings() {
        try {
            localStorage.removeItem(this.getUserKey(this.KEYS.SETTINGS_PENDING));
        } catch (e) {
            console.warn('clearPendingSettings failed', e);
        }
    },

    init() {
        const repKey = this.getUserKey(this.KEYS.REPORTS);
        const conKey = this.getUserKey(this.KEYS.CONTACTS);
        if (!localStorage.getItem(repKey)) localStorage.setItem(repKey, JSON.stringify([]));
        if (!localStorage.getItem(conKey)) localStorage.setItem(conKey, JSON.stringify([]));

        // Settings Migration & Cleanup
        const setKey = this.getUserKey(this.KEYS.SETTINGS);
        const settingsRaw = localStorage.getItem(setKey);
        if (settingsRaw) {
            try {
                let allSettings = JSON.parse(settingsRaw);

                // 1. Convert old flat format to new structure
                if (allSettings.baseSalary !== undefined && !allSettings['default']) {
                    console.log("Migrating settings to new format...");
                    allSettings = { 'default': allSettings };
                }

                // 2. Normalize and migrate any non YYYY-MM keys
                let updated = false;
                Object.keys(allSettings).forEach(k => {
                    if (k !== 'default' && !k.match(/^\d{4}-\d{2}$/)) {
                        const normKey = this.normalizeMonthKey(k, allSettings[k]);
                        if (normKey && normKey !== k) {
                            allSettings[normKey] = { ...(allSettings[normKey] || {}), ...allSettings[k] };
                            delete allSettings[k];
                            updated = true;
                        }
                    }
                });

                if (updated) {
                    this.set(this.KEYS.SETTINGS, allSettings);
                }
            } catch (e) {
                console.error("Settings migration error", e);
            }
        }

        // Migrazione rubrica condivisa: unisci nella chiave condivisa i contatti
        // rimasti nei vecchi namespace per-utente (test_tecnosistem_contacts_<id>).
        // Le vecchie chiavi restano intatte come backup e non vengono piu' lette.
        try {
            const sharedRaw = localStorage.getItem(this.KEYS.CONTACTS);
            const sharedList = sharedRaw ? JSON.parse(sharedRaw) : [];
            const byId = new Map();
            (Array.isArray(sharedList) ? sharedList : []).forEach(c => {
                if (c && c.id !== undefined && c.id !== null) byId.set(String(c.id), c);
            });
            let added = 0;
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.indexOf(this.KEYS.CONTACTS + '_') === 0) {
                    try {
                        const arr = JSON.parse(localStorage.getItem(k) || '[]');
                        (Array.isArray(arr) ? arr : []).forEach(c => {
                            if (c && c.id !== undefined && c.id !== null && !byId.has(String(c.id))) {
                                byId.set(String(c.id), c);
                                added++;
                            }
                        });
                    } catch (e) { /* chiave illeggibile: ignorata */ }
                }
            }
            if (added > 0) {
                localStorage.setItem(this.KEYS.CONTACTS, JSON.stringify(Array.from(byId.values())));
            }
        } catch (e) {
            console.error('Migrazione rubrica condivisa:', e);
        }
    },

    // Defaults
    DEFAULTS: {
        CONTACTS: [],
        REPORTS: [],
        DAILY_QUOTE: null
    },

    // Generic Get/Set (Multi-utente automatico)
    get(key) {
        const userKey = this.getUserKey(key);
        const data = localStorage.getItem(userKey);
        return data ? JSON.parse(data) : (this.DEFAULTS[key.split('_')[1]] || []);
    },

    set(key, value) {
        const userKey = this.getUserKey(key);
        localStorage.setItem(userKey, JSON.stringify(value));
        window.dispatchEvent(new CustomEvent('store-update', { detail: { key, userKey, value } }));
    },

    // Un report appartiene all'utente corrente se il suo userId (o user/userid)
    // o la sua userEmail corrispondono. I report storici senza proprietario
    // sono dell'utente primario (unico utente prima del multi-tenant).
    // Senza utente loggato non si filtra (comportamento invariato).
    _isOwnReport(r, user) {
        if (!r) return false;
        if (!user) return true;
        const rUserId = r.userId || r.user || r.userid;
        const rEmail = r.userEmail || r.useremail;
        if (!rUserId && !rEmail) return !!user.isPrimary;
        if (rUserId && String(rUserId) === String(user.id)) return true;
        if (rEmail && user.email && String(rEmail).toLowerCase() === String(user.email).toLowerCase()) return true;
        return false;
    },

    // Estrae la mappa mese -> valori delle impostazioni DELL'UTENTE CORRENTE
    // dalla risposta cloud. Il backend nuovo restituisce le impostazioni gia'
    // filtrate per l'utente (mappa piatta mese -> valori); se invece arriva
    // la mappa raggruppata per utente, prende solo la voce dell'utente.
    // Restituisce null se non c'e' nessuna impostazione per questo utente.
    _extractOwnSettingsMap(settings, user) {
        if (!settings || typeof settings !== 'object') return null;
        if (user && user.id && settings[user.id] && typeof settings[user.id] === 'object') {
            return settings[user.id];
        }
        const keys = Object.keys(settings);
        const looksGrouped = keys.length > 0 && keys.every(k =>
            k !== 'default' && !/^\d{4}-\d{2}$/.test(k) &&
            settings[k] && typeof settings[k] === 'object' &&
            Object.keys(settings[k]).some(mk => mk === 'default' || /^\d{4}-\d{2}$/.test(mk))
        );
        if (looksGrouped) return {};
        return settings;
    },

    // Legge partenza/arrivo del viaggio dalle colonne cloud
    // traveldep/travelarr (stringhe JSON). Ritorna null se assenti o
    // non validi: i report normali non hanno viaggio.
    _parseTravelLeg(r) {
        try {
            const depRaw = r.traveldep;
            const arrRaw = r.travelarr;
            if (!depRaw || !arrRaw) return null;
            const dep = typeof depRaw === 'string' ? JSON.parse(depRaw) : depRaw;
            const arr = typeof arrRaw === 'string' ? JSON.parse(arrRaw) : arrRaw;
            if (!dep || !arr || !dep.date || !dep.time || !dep.tz || !arr.date || !arr.time || !arr.tz) return null;
            return { dep, arr };
        } catch (e) { return null; }
    },

    mergeCloudData(cloudData) {
        if (!cloudData) return;

        const Auth = window.Auth;
        const user = Auth ? Auth.getCurrentUser() : null;
        const isPrimary = !user || user.isPrimary;

        // -1. Sincronizzazione Utenti Cloud
        if (cloudData.users && Auth && typeof Auth.mergeCloudUsers === 'function') {
            Auth.mergeCloudUsers(cloudData.users);
        }

        // 0. Daily Quote (Cloud wins)
        if (cloudData.quote) {
            this.set(this.KEYS.DAILY_QUOTE, cloudData.quote);
        }

        // 1. Settings (per-utente, dal cloud)
        // Il backend nuovo dichiara settingsPerUser:true e restituisce SOLO
        // le impostazioni dell'utente che richiede (mappa mese -> valori,
        // oppure mappa utente -> mappa mese). Solo allora il cloud e'
        // per-utente e sicuro da applicare a chiunque, primario compreso.
        // Con il backend vecchio (niente settingsPerUser) le impostazioni
        // sono globali per mese, senza utente: le applica solo l'utente
        // primario (comportamento storico: sono le sue); gli altri utenti
        // le ignorano, altrimenti vedrebbero i valori di qualcun altro.
        if (cloudData.settingsPerUser === true) {
            this._cloudSettingsPerUser = true;
            const myMap = this._extractOwnSettingsMap(cloudData.settings, user);
            if (myMap && Object.keys(myMap).length > 0) {
                const current = this._getSettingsMap();
                const cleanSettings = { ...current };
                Object.entries(myMap).forEach(([rawKey, val]) => {
                    if (!val || typeof val !== 'object') return;
                    const normKey = this.normalizeMonthKey(rawKey, val);
                    const parsedVal = {};
                    Object.keys(val).forEach(k => {
                        // addComunaleScaglioni è una stringa codificata
                        // ("15000:0.76;..."): parseFloat la rovinerebbe.
                        // leaveBalanceStartMonth e' un mese "YYYY-MM":
                        // parseFloat lo ridurrebbe all'anno. Il foglio puo'
                        // restituirlo come data ISO: normalizza a YYYY-MM.
                        if (k === 'addComunaleScaglioni') { parsedVal[k] = String(val[k] || ''); return; }
                        if (k === 'reminderTime') { const m = /(\d{1,2}):(\d{2})/.exec(String(val[k] || '')); parsedVal[k] = m ? String(Math.min(23, +m[1])).padStart(2, '0') + ':' + m[2] : '18:00'; return; }
                        if (k === 'leaveBalanceStartMonth') { parsedVal[k] = val[k] ? this.normalizeMonthKey(String(val[k])) : ''; return; }
                        let num = parseFloat(val[k]);
                        parsedVal[k] = isNaN(num) ? val[k] : num;
                    });
                    cleanSettings[normKey] = {
                        ...(cleanSettings[normKey] || {}),
                        ...parsedVal
                    };
                });
                Object.keys(cleanSettings).forEach(k => {
                    if (k !== 'default' && !k.match(/^\d{4}-\d{2}$/)) {
                        delete cleanSettings[k];
                    }
                });
                this.set(this.KEYS.SETTINGS, cleanSettings);
            }
        } else {
            this._cloudSettingsPerUser = false;
            if (cloudData.settings && Object.keys(cloudData.settings).length > 0 && isPrimary) {
                const current = this._getSettingsMap();
                const cleanSettings = { ...current };

                if (cloudData.settings.baseSalary !== undefined && !cloudData.settings['default']) {
                    cleanSettings['default'] = { ...cleanSettings['default'], ...cloudData.settings };
                } else {
                    Object.entries(cloudData.settings).forEach(([rawKey, val]) => {
                        const normKey = this.normalizeMonthKey(rawKey, val);
                        const parsedVal = {};
                        Object.keys(val).forEach(k => {
                            // addComunaleScaglioni è una stringa codificata
                            // ("15000:0.76;..."): parseFloat la rovinerebbe.
                            // leaveBalanceStartMonth e' un mese "YYYY-MM":
                            // parseFloat lo ridurrebbe all'anno. Il foglio puo'
                            // restituirlo come data ISO: normalizza a YYYY-MM.
                            if (k === 'addComunaleScaglioni') { parsedVal[k] = String(val[k] || ''); return; }
                        if (k === 'reminderTime') { const m = /(\d{1,2}):(\d{2})/.exec(String(val[k] || '')); parsedVal[k] = m ? String(Math.min(23, +m[1])).padStart(2, '0') + ':' + m[2] : '18:00'; return; }
                            if (k === 'leaveBalanceStartMonth') { parsedVal[k] = val[k] ? this.normalizeMonthKey(String(val[k])) : ''; return; }
                            let num = parseFloat(val[k]);
                            parsedVal[k] = isNaN(num) ? val[k] : num;
                        });
                        cleanSettings[normKey] = {
                            ...(cleanSettings[normKey] || {}),
                            ...parsedVal
                        };
                    });
                }

                Object.keys(cleanSettings).forEach(k => {
                    if (k !== 'default' && !k.match(/^\d{4}-\d{2}$/)) {
                        delete cleanSettings[k];
                    }
                });

                this.set(this.KEYS.SETTINGS, cleanSettings);
            }
        }

        // 2. Contacts (Merge by ID, rubrica condivisa: tutti vedono tutti i contatti)
        if (cloudData.contacts) {
            const contactsList = cloudData.contacts;

            const local = this.getContacts();
            const cloud = contactsList.map(c => ({
                id: String(c.id),
                company: c.company,
                city: c.city || '',
                street: c.street || (c.address || ''),
                number: c.number || '',
                person: c.person,
                phone: c.phone,
                userId: c.userid || c.userId || ''
            }));

            const map = new Map();
            local.forEach(c => map.set(String(c.id), c));
            cloud.forEach(c => map.set(String(c.id), c));

            this.set(this.KEYS.CONTACTS, Array.from(map.values()));
        }

        // 3. Reports (Merge by ID con partizionamento multi-tenant)
        // Ogni utente, amministratore compreso, riceve solo i propri report.
        if (cloudData.reports) {
            const reportsList = cloudData.reports.filter(r => this._isOwnReport(r, user));

            // Lista grezza (non filtrata): merge e salvataggi non devono mai
            // cancellare dallo storage locale i report di altri utenti.
            const local = this.get(this.KEYS.REPORTS) || [];
            const cloud = reportsList.map(r => {
                const parseNum = (v) => {
                    if (v === undefined || v === null || v === '') return 0;
                    let n = parseFloat(String(v).replace(',', '.'));
                    return isNaN(n) ? 0 : n;
                };

                const getVal = (aliases) => {
                    for (let a of aliases) {
                        const normA = a.toLowerCase().replace(/[^a-z0-9]/g, '');
                        const val = r[normA];
                        if (val !== undefined && val !== null && val !== '') return val;
                    }
                    return undefined;
                };

                return {
                    id: String(r.id || getVal(['id'])),
                    date: getVal(['date', 'data']) ? new Date(getVal(['date', 'data'])).toISOString().split('T')[0] : '',
                    type: r.type || getVal(['tipo', 'lavoro', 'tipolavoro']),
                    location: r.location || getVal(['luogo', 'azienda', 'cliente', 'luogointervento', 'luogodintervento']),
                    startTime: r.starttime || getVal(['inizio', 'start', 'orainizio', 'oraInizio']),
                    endTime: r.endtime || getVal(['fine', 'end', 'orafine', 'oraFine']),
                    totalHours: String(parseNum(r.totalhours || getVal(['ore', 'totale', 'hours', 'totalhours', 'oretotali', 'oreTotali']))),
                    overtime: r.overtime || getVal(['straordinari', 'straord', 'ot', 'overtime', 'orestraordinarie', 'oreStraordinarie']),
                    overtime25: String(parseNum(r.overtime25 || getVal(['overtime25', 'straord25', 'ot25', 'extra25', 'straordinari25', 'overtime25percent']))),
                    overtime50: String(parseNum(r.overtime50 || getVal(['overtime50', 'straord50', 'ot50', 'extra50', 'straordinari50', 'overtime50percent']))),
                    absence: r.absence || getVal(['assenza', 'ferie', 'malattia', 'permesso']),
                    lunchBreak: (r.lunchbreak !== undefined ? r.lunchbreak : getVal(['mensa', 'pausa', 'lunch', 'pausamensa'])) === true || r.lunchbreak === 'true',
                    notes: r.notes || getVal(['note', 'descr', 'descrizione']),
                    userId: r.userid || r.user || r.userId || '',
                    userEmail: r.useremail || r.userEmail || '',
                    userName: r.username || r.userName || '',
                    travelId: r.travelid || '',
                    travelLeg: this._parseTravelLeg(r),
                    synced: true
                };
            });

            const map = new Map();
            const localById = new Map(local.map(r => [String(r.id), r]));
            local.forEach(r => map.set(String(r.id), r));
            cloud.forEach(r => {
                // I dati del viaggio sono campi del report sul cloud. Prima
                // del deploy dello script nuovo il backend vecchio li scarta:
                // il locale resta appoggio temporaneo in attesa di
                // sincronizzazione, quindi si conservano i dati viaggio
                // locali finche' il cloud non li restituisce.
                const prev = localById.get(String(r.id));
                if (prev && prev.travelLeg && !r.travelLeg) {
                    r.travelLeg = prev.travelLeg;
                    r.travelId = prev.travelId || r.travelId;
                }
                map.set(String(r.id), r);
            });

            const sorted = Array.from(map.values()).sort((a, b) => new Date(b.date) - new Date(a.date));
            this.set(this.KEYS.REPORTS, sorted);
        }

        return true;
    },

    // Contacts
    getContacts() {
        return this.get(this.KEYS.CONTACTS) || [];
    },

    addContact(contact) {
        const user = (window.Auth || {}).getCurrentUser();
        if (user) {
            contact.userId = user.id;
        }
        const contacts = this.getContacts();
        contact.id = Date.now().toString();
        contacts.push(contact);
        this.set(this.KEYS.CONTACTS, contacts);
    },

    updateContact(updatedContact) {
        const user = (window.Auth || {}).getCurrentUser();
        if (user && !updatedContact.userId) {
            updatedContact.userId = user.id;
        }
        const contacts = this.getContacts().map(c => c.id === updatedContact.id ? updatedContact : c);
        this.set(this.KEYS.CONTACTS, contacts);
    },

    deleteContact(id) {
        const contacts = this.getContacts().filter(c => c.id !== id);
        this.set(this.KEYS.CONTACTS, contacts);
    },

    // Reports: ogni utente vede solo i propri (amministratore compreso).
    // I report altrui gia' presenti nello storage locale restano invisibili.
    getReports() {
        const reports = this.get(this.KEYS.REPORTS) || [];
        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        if (!user) return reports;
        return reports.filter(r => this._isOwnReport(r, user));
    },

    addReport(report) {
        const user = (window.Auth || {}).getCurrentUser();
        if (user) {
            report.userId = user.id;
            report.userName = user.name;
            report.userEmail = user.email;
        }
        // Lista grezza: l'aggiunta non tocca i report altrui gia' in storage.
        const reports = this.get(this.KEYS.REPORTS) || [];
        report.id = report.id || Date.now().toString();
        report.synced = false;
        reports.unshift(report); // Newest first
        this.set(this.KEYS.REPORTS, reports);
    },

    updateReport(updatedReport) {
        const user = (window.Auth || {}).getCurrentUser();
        if (user && !updatedReport.userId) {
            updatedReport.userId = user.id;
            updatedReport.userName = user.name;
            updatedReport.userEmail = user.email;
        }
        // Lista grezza: non si modifica mai il report di un altro utente.
        const reports = this.get(this.KEYS.REPORTS) || [];
        const existing = reports.find(r => r.id === updatedReport.id);
        if (existing && user && !this._isOwnReport(existing, user)) return;
        const next = reports.map(r => r.id === updatedReport.id ? updatedReport : r);
        this.set(this.KEYS.REPORTS, next);
    },

    deleteReport(id) {
        // Lista grezza: si cancella solo un proprio report, mai quello altrui.
        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        const reports = this.get(this.KEYS.REPORTS) || [];
        const existing = reports.find(r => r.id === id);
        if (existing && user && !this._isOwnReport(existing, user)) return;
        this.set(this.KEYS.REPORTS, reports.filter(r => r.id !== id));
    }
};
