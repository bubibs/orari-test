// Frase motivazionale del giorno — Quotable (gratis, senza chiave) + traduzione in italiano.
// https://api.quotable.io
//
// Tag legati al lavoro, verificati sui documenti ufficiali dell'API
// (parametro "tags", pipe = OR). Tag confermati esistenti dalle fonti
// ufficiali: motivational, success, wisdom. Non si usano tag non
// verificati (es. "business", "perseverance"): se un tag non esistesse,
// l'API risponderebbe senza risultati e scatterebbe il fallback sotto.
//
// Regole (richieste da Fabio):
// - Una frase al giorno: memorizzata in locale con la data, stabile per
//   tutta la giornata, cambia il giorno dopo.
// - Niente ripetizioni nell'anno: gli ID gia' mostrati nell'anno corrente
//   sono tenuti in locale e scartati (max 8 tentativi); se il bacino si
//   esaurisce, si ricomincia dalla meno recente (fetch per ID).
// - Frasi in ITALIANO: la frase inglese di Quotable viene tradotta con
//   servizi online gratuiti (MyMemory, poi Google gtx) e la traduzione
//   viene memorizzata insieme alla frase del giorno: una frase gia'
//   tradotta non viene ritradotta. La frase inglese NON viene mai
//   mostrata all'utente.
// - Se la traduzione fallisce: si mostra la citazione italiana fornita
//   dal backend cloud (Apps Script: frase del giorno zenquotes tradotta
//   con LanguageApp, sincronizzata in locale da Store); poi, se esiste,
//   la frase italiana del giorno precedente. NESSUNA frase scritta nel
//   codice come ripiego.
// - Se non c'e' proprio nessuna frase disponibile: getDailyQuote()
//   restituisce null e il chiamante mostra un testo neutro.
//
// Limiti onesti dei servizi gratuiti (verificati dal vivo il 9/12/2026):
// api.quotable.io risponde con "Empty reply from server" e Google gtx
// restituisce una pagina di blocco; MyMemory risponde ma con la quota
// gratuita giornaliera per IP spesso esaurita. Per questo le fonti e le
// traduzioni sono a catena: se Quotable non risponde si passa a
// DummyJSON e a Type.fit (entrambi raggiungibili e gratuiti), e se
// MyMemory e Google falliscono si prova la traduzione lato server con
// LanguageApp (azione ?action=translate del backend Apps Script, attiva
// dopo il redeploy). Il ripiego generico del cloud NON viene mai
// memorizzato come frase del giorno: ogni apertura riprova il percorso
// della frase di lavoro, e se arriva in ritardo aggiorna la frase
// mostrata con l'evento 'quote-updated'.
(function () {
    'use strict';

    // Solo tag confermati esistenti e coerenti col mondo del lavoro.
    var TAGS = 'motivational|success|wisdom';
    var MAX_ATTEMPTS = 8;
    var MAX_LENGTH = 180;
    var KEY_DAILY = 'test_tecnosistem_quote_daily';
    var KEY_SEEN_PREFIX = 'test_tecnosistem_quote_seen_';
    // Citazione italiana del cloud (Apps Script), salvata in locale da
    // Store.mergeCloudData durante la sincronizzazione (chiave non
    // namespaced per utente: la frase del giorno e' uguale per tutti).
    var KEY_SERVER_QUOTE = 'test_tecnosistem_quote';
    var API_BASE = 'https://api.quotable.io';
    var DUMMYJSON_BASE = 'https://dummyjson.com';
    var TYPEFIT_URL = 'https://type.fit/api/quotes';
    var TRANSLATE_TIMEOUT_MS = 8000;
    // Traduzione lato server (Apps Script, LanguageApp): il backend a
    // freddo puo' impiegare anche un minuto, quindi timeout lungo.
    var SERVER_TRANSLATE_TIMEOUT_MS = 75000;
    // Parole legate al lavoro: servono a preferire, tra le frasi delle
    // fonti generiche, quelle coerenti col mondo del lavoro.
    var WORK_WORDS = /work|job|success|goal|effort|dream|future|action|achiev|persever|discipline|ambition|career|learn|grow|challenge|opportunit|leader|team|believe|possible|change|create|build|start|today|morning|labour|labor|business|diligence|practice|progress|purpose|vision|focus|commitment/i;
    // L'aggiornamento in background (frase di lavoro arrivata dopo il
    // ripiego) parte al massimo una volta per caricamento pagina.
    var upgradeStarted = false;

    function todayStr(d) {
        d = d || new Date();
        return d.getFullYear() + '-' +
            String(d.getMonth() + 1).padStart(2, '0') + '-' +
            String(d.getDate()).padStart(2, '0');
    }

    function readJSON(key) {
        try {
            var raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function writeJSON(key, val) {
        try {
            localStorage.setItem(key, JSON.stringify(val));
        } catch (e) { /* storage non disponibile: la frase resta solo in memoria */ }
    }

    function getSeen() {
        var list = readJSON(KEY_SEEN_PREFIX + new Date().getFullYear());
        return Array.isArray(list) ? list.filter(function (x) { return typeof x === 'string'; }) : [];
    }

    // Segna un ID come mostrato (in coda = il piu' recente).
    function markSeen(id) {
        var seen = getSeen().filter(function (x) { return x !== id; });
        seen.push(id);
        if (seen.length > 400) seen = seen.slice(-400);
        writeJSON(KEY_SEEN_PREFIX + new Date().getFullYear(), seen);
    }

    function isUsable(data) {
        return !!(data && data._id && data.content);
    }

    async function fetchRandom() {
        var url = API_BASE + '/random?tags=' + encodeURIComponent(TAGS) +
            '&maxLength=' + MAX_LENGTH;
        var res = await fetch(url);
        if (!res.ok) throw new Error('Quotable HTTP ' + res.status);
        return await res.json();
    }

    async function fetchById(id) {
        try {
            var res = await fetch(API_BASE + '/quotes/' + encodeURIComponent(id));
            if (!res.ok) return null;
            var data = await res.json();
            return isUsable(data) ? data : null;
        } catch (e) {
            return null;
        }
    }

    // --- Traduzione en -> it (servizi online gratuiti, senza chiave) ---

    function fetchWithTimeout(url, ms) {
        if (typeof AbortController === 'undefined') return fetch(url);
        var ctrl = new AbortController();
        var timer = setTimeout(function () {
            try { ctrl.abort(); } catch (e) { /* noop */ }
        }, ms || TRANSLATE_TIMEOUT_MS);
        return fetch(url, { signal: ctrl.signal }).then(function (res) {
            clearTimeout(timer);
            return res;
        }, function (err) {
            clearTimeout(timer);
            throw err;
        });
    }

    // Pulisce e valida una traduzione: null se vuota, se e' un messaggio
    // di errore del servizio o se e' identica all'originale inglese
    // (traduzione non avvenuta: l'inglese non deve mai essere mostrato).
    function cleanTranslation(t, original) {
        if (!t || typeof t !== 'string') return null;
        var s = t.trim();
        if (!s) return null;
        if (/MYMEMORY WARNING/i.test(s) || /QUERY LENGTH LIMIT/i.test(s)) return null;
        if (original && s === original.trim()) return null;
        return s;
    }

    // MyMemory: https://api.mymemory.translated.net/get?q=...&langpair=en|it
    // Risposta: { responseData: { translatedText }, responseStatus: 200 }.
    // A quota esaurita risponde 429 o responseStatus 429 con avviso nel testo.
    async function translateMyMemory(text) {
        var url = 'https://api.mymemory.translated.net/get?q=' +
            encodeURIComponent(text) + '&langpair=en|it';
        var res = await fetchWithTimeout(url);
        if (!res.ok) return null;
        var data = await res.json();
        if (!data || data.responseStatus !== 200 || !data.responseData) return null;
        return cleanTranslation(data.responseData.translatedText, text);
    }

    // Google translate web (client gtx, senza chiave):
    // risposta [[["traduzione","originale",...]],...].
    async function translateGoogle(text) {
        var url = 'https://translate.googleapis.com/translate_a/single' +
            '?client=gtx&sl=en&tl=it&dt=t&q=' + encodeURIComponent(text);
        var res = await fetchWithTimeout(url);
        if (!res.ok) return null;
        var data = await res.json();
        if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
        var parts = [];
        for (var i = 0; i < data[0].length; i++) {
            var seg = data[0][i];
            if (seg && typeof seg[0] === 'string') parts.push(seg[0]);
        }
        return cleanTranslation(parts.join(''), text);
    }

    // Traduzione lato server con LanguageApp (azione ?action=translate del
    // backend Apps Script, attiva dopo il redeploy). Se il backend vecchio
    // risponde "Unknown action" o non risponde in tempo, ritorna null.
    async function translateViaServer(text) {
        try {
            var endpoint = (typeof window !== 'undefined' && window.API && window.API.ENDPOINT) ? window.API.ENDPOINT : null;
            if (!endpoint || !text) return null;
            var url = endpoint + '?action=translate&sl=en&tl=it&text=' + encodeURIComponent(text);
            var res = await fetchWithTimeout(url, SERVER_TRANSLATE_TIMEOUT_MS);
            if (!res.ok) return null;
            var data = await res.json();
            if (!data || data.success === false || !data.translatedText) return null;
            return cleanTranslation(data.translatedText, text);
        } catch (e) {
            return null;
        }
    }

    // Catena di traduzione: prima MyMemory, poi Google gtx, poi il server
    // (LanguageApp, affidabile ma lento a freddo). null se falliscono tutte.
    async function translateToItalian(text) {
        if (!text) return null;
        try {
            var t = await translateMyMemory(text);
            if (t) return t;
        } catch (e) { /* prossimo tentativo */ }
        try {
            var g = await translateGoogle(text);
            if (g) return g;
        } catch (e) { /* prossimo tentativo */ }
        try {
            return await translateViaServer(text);
        } catch (e) {
            return null;
        }
    }

    // --- Fonti alternative (Quotable a volte non risponde: "Empty reply
    // from server", verificato dal vivo). Entrambe gratuite, senza chiave,
    // raggiungibili. Le frasi sono generiche: si preferiscono quelle con
    // parole legate al lavoro, senza mai scrivere frasi nel codice. ---

    function isWorkRelated(text) {
        return !!(text && WORK_WORDS.test(text));
    }

    // DummyJSON: GET /quotes/random -> { id, quote, author }.
    async function fetchDummyJsonQuote() {
        try {
            var res = await fetchWithTimeout(DUMMYJSON_BASE + '/quotes/random');
            if (!res.ok) return null;
            var data = await res.json();
            if (!data || !data.quote) return null;
            return { _id: 'dummyjson-' + data.id, content: data.quote, author: data.author || '' };
        } catch (e) {
            return null;
        }
    }

    // Type.fit: GET /api/quotes -> [{ text, author }, ...] (lista intera).
    // Si sceglie per giorno dell'anno tra quelle legate al lavoro, cosi'
    // la frase e' stabile in giornata senza dipendere dal caso.
    async function fetchTypeFitQuote() {
        try {
            var res = await fetchWithTimeout(TYPEFIT_URL);
            if (!res.ok) return null;
            var list = await res.json();
            if (!Array.isArray(list) || list.length === 0) return null;
            var dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
            var work = list.filter(function (q) { return q && q.text && isWorkRelated(q.text); });
            var pool = work.length > 0 ? work : list;
            var pick = pool[dayOfYear % pool.length];
            if (!pick || !pick.text) return null;
            return { _id: 'typefit-' + dayOfYear, content: pick.text, author: pick.author || '' };
        } catch (e) {
            return null;
        }
    }

    // Frase di lavoro online: Quotable (tag di lavoro) e, se non risponde,
    // DummyJSON (fino a 6 tentativi per trovarne una legata al lavoro) e
    // Type.fit (scelta del giorno). Restituisce { _id, content, author }.
    async function fetchWorkQuote(seen) {
        try {
            var q = await fetchFreshQuote(seen);
            if (q) return q;
        } catch (e) { /* prossima fonte */ }
        for (var i = 0; i < 6; i++) {
            try {
                var d = await fetchDummyJsonQuote();
                if (d && isWorkRelated(d.content) && seen.indexOf(d._id) === -1) return d;
                if (d && i === 5) return d; // all'ultimo tentativo accetta anche generica
            } catch (e) { break; }
        }
        try {
            var t = await fetchTypeFitQuote();
            if (t) return t;
        } catch (e) { /* nessuna fonte disponibile */ }
        return null;
    }

    // Citazione italiana fornita dal backend cloud (Apps Script: frase del
    // giorno zenquotes tradotta con LanguageApp), salvata in locale da
    // Store durante la sincronizzazione. E' italiana e online, ma generica
    // (non filtrata per lavoro): usata solo come ripiego quando la
    // traduzione della frase di lavoro fallisce.
    function getServerQuote() {
        var raw = readJSON(KEY_SERVER_QUOTE);
        if (raw && raw.text && typeof raw.text === 'string' && raw.text.trim()) {
            return { text: raw.text.trim(), author: raw.author || '' };
        }
        return null;
    }

    // Pesca una frase nuova (non vista quest'anno). Se dopo MAX_ATTEMPTS
    // arrivano solo duplicati, il bacino e' esaurito: si ricomincia dalla
    // meno recente (il primo ID dell'elenco dell'anno).
    async function fetchFreshQuote(seen) {
        for (var attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            var data = await fetchRandom();
            if (!isUsable(data)) continue;
            if (seen.indexOf(data._id) === -1) return data;
        }
        if (seen.length > 0) {
            return await fetchById(seen[0]);
        }
        return null;
    }

    // Prova in background a sostituire il ripiego generico con una frase
    // di lavoro tradotta (la traduzione lato server puo' impiegare anche
    // un minuto: non blocca la home). Se riesce, salva la frase del
    // giorno e avvisa l'app con l'evento 'quote-updated'.
    async function upgradeInBackground() {
        if (upgradeStarted) return;
        upgradeStarted = true;
        try {
            var today = todayStr();
            var seen = getSeen();
            var fresh = await fetchWorkQuote(seen);
            if (!fresh) return;
            var it = await translateToItalian(fresh.content);
            if (!it) return;
            var quote = {
                date: today,
                id: fresh._id,
                content: fresh.content,
                contentIt: it,
                author: fresh.author || '',
                source: 'work'
            };
            writeJSON(KEY_DAILY, quote);
            markSeen(fresh._id);
            if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
                window.dispatchEvent(new CustomEvent('quote-updated', { detail: quote }));
            }
        } catch (e) { /* resta il ripiego mostrato */ }
    }

    async function getDailyQuote() {
        var today = todayStr();
        var stored = readJSON(KEY_DAILY);

        // Stessa frase per tutta la giornata, ma SOLO se e' una frase di
        // lavoro tradotta (source 'work'). Il ripiego generico del cloud
        // NON blocca piu' i tentativi: ogni apertura riprova il percorso
        // della frase di lavoro (prima era memorizzato come frase del
        // giorno e restava quello per tutto il giorno, identico alla
        // vecchia app).
        if (stored && stored.date === today && stored.contentIt && stored.source !== 'server') {
            return stored;
        }

        var seen = getSeen();
        try {
            var fresh = await fetchWorkQuote(seen);
            if (fresh) {
                // Traduci in italiano: la frase inglese non viene mai mostrata.
                var it = await translateToItalian(fresh.content);
                if (it) {
                    var quote = {
                        date: today,
                        id: fresh._id,
                        content: fresh.content,
                        contentIt: it,
                        author: fresh.author || '',
                        source: 'work'
                    };
                    writeJSON(KEY_DAILY, quote);
                    markSeen(fresh._id);
                    return quote;
                }
                // Traduzione fallita: si passa ai ripieghi sotto.
            }
        } catch (e) {
            // Servizio non raggiungibile: si passa al ripiego sotto.
        }

        // Ripiego 1: citazione italiana del cloud (se presente). NON viene
        // memorizzata come frase di oggi: resta solo mostrata, e intanto
        // parte in background il tentativo di sostituirla con una frase di
        // lavoro tradotta (anche via server, che e' lento a freddo).
        var server = getServerQuote();
        if (server) {
            upgradeInBackground();
            return {
                date: today,
                id: null,
                content: null,
                contentIt: server.text,
                author: server.author,
                source: 'server'
            };
        }

        // Ripiego 2: frase italiana del giorno precedente, se esiste.
        if (stored && stored.contentIt) {
            upgradeInBackground();
            return stored;
        }

        // Niente disponibile: il chiamante mostra un testo neutro.
        upgradeInBackground();
        return null;
    }

    // Espone il servizio all'app (bundle) e ai test.
    var api = {
        getDailyQuote: getDailyQuote,
        tags: TAGS,
        _internals: {
            todayStr: todayStr,
            getSeen: getSeen,
            markSeen: markSeen,
            fetchFreshQuote: fetchFreshQuote,
            fetchWorkQuote: fetchWorkQuote,
            isWorkRelated: isWorkRelated,
            translateToItalian: translateToItalian,
            translateViaServer: translateViaServer,
            getServerQuote: getServerQuote
        }
    };

    if (typeof window !== 'undefined') {
        window.QuoteService = api;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})();
