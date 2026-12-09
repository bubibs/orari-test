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
// Limiti onesti dei servizi di traduzione gratuiti: MyMemory ha una quota
// gratuita giornaliera per IP (puo' rispondere 429) e l'endpoint Google
// gtx puo' essere bloccato su alcune reti. Per questo esiste la catena
// di ripiego sopra: la traduzione lato client e' il percorso principale,
// la citazione italiana del cloud e' il ripiego affidabile.
(function () {
    'use strict';

    // Solo tag confermati esistenti e coerenti col mondo del lavoro.
    var TAGS = 'motivational|success|wisdom';
    var MAX_ATTEMPTS = 8;
    var MAX_LENGTH = 180;
    var KEY_DAILY = 'tecnosistem_quote_daily';
    var KEY_SEEN_PREFIX = 'tecnosistem_quote_seen_';
    // Citazione italiana del cloud (Apps Script), salvata in locale da
    // Store.mergeCloudData durante la sincronizzazione (chiave non
    // namespaced per utente: la frase del giorno e' uguale per tutti).
    var KEY_SERVER_QUOTE = 'tecnosistem_quote';
    var API_BASE = 'https://api.quotable.io';
    var TRANSLATE_TIMEOUT_MS = 8000;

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

    // Catena di traduzione: prima MyMemory, poi Google gtx. null se
    // entrambi falliscono.
    async function translateToItalian(text) {
        if (!text) return null;
        try {
            var t = await translateMyMemory(text);
            if (t) return t;
        } catch (e) { /* prossimo tentativo */ }
        try {
            return await translateGoogle(text);
        } catch (e) {
            return null;
        }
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

    async function getDailyQuote() {
        var today = todayStr();
        var stored = readJSON(KEY_DAILY);

        // Stessa frase per tutta la giornata (solo se ha il testo italiano).
        if (stored && stored.date === today && stored.contentIt) {
            return stored;
        }

        var seen = getSeen();
        try {
            var fresh = await fetchFreshQuote(seen);
            if (fresh) {
                // Traduci in italiano: la frase inglese non viene mai mostrata.
                var it = await translateToItalian(fresh.content);
                if (it) {
                    var quote = {
                        date: today,
                        id: fresh._id,
                        content: fresh.content,
                        contentIt: it,
                        author: fresh.author || ''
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

        // Ripiego 1: citazione italiana del cloud (se presente). Viene
        // memorizzata come frase di oggi, cosi' resta stabile in giornata.
        var server = getServerQuote();
        if (server) {
            var serverQuote = {
                date: today,
                id: null,
                content: null,
                contentIt: server.text,
                author: server.author,
                source: 'server'
            };
            writeJSON(KEY_DAILY, serverQuote);
            return serverQuote;
        }

        // Ripiego 2: frase italiana del giorno precedente, se esiste.
        if (stored && stored.contentIt) {
            return stored;
        }

        // Niente disponibile: il chiamante mostra un testo neutro.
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
            translateToItalian: translateToItalian,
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
