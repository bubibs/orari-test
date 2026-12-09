// Frase motivazionale del giorno — Quotable (gratis, senza chiave).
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
// - Se il servizio non risponde: resta la frase del giorno precedente,
//   se esiste. NESSUNA frase scritta nel codice come ripiego.
// - Se non c'e' proprio nessuna frase disponibile: getDailyQuote()
//   restituisce null e il chiamante mostra un testo neutro.
//
// Lingua: le frasi sono in inglese (lingua del servizio Quotable).
// La traduzione in italiano richiederebbe un servizio apposito.
(function () {
    'use strict';

    // Solo tag confermati esistenti e coerenti col mondo del lavoro.
    var TAGS = 'motivational|success|wisdom';
    var MAX_ATTEMPTS = 8;
    var MAX_LENGTH = 180;
    var KEY_DAILY = 'tecnosistem_quote_daily';
    var KEY_SEEN_PREFIX = 'tecnosistem_quote_seen_';
    var API_BASE = 'https://api.quotable.io';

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

        // Stessa frase per tutta la giornata.
        if (stored && stored.date === today && stored.id && stored.content) {
            return stored;
        }

        var seen = getSeen();
        try {
            var fresh = await fetchFreshQuote(seen);
            if (fresh) {
                var quote = {
                    date: today,
                    id: fresh._id,
                    content: fresh.content,
                    author: fresh.author || ''
                };
                writeJSON(KEY_DAILY, quote);
                markSeen(fresh._id);
                return quote;
            }
        } catch (e) {
            // Servizio non raggiungibile: si passa al ripiego sotto.
        }

        // Offline: mantieni la frase del giorno precedente, se esiste.
        if (stored && stored.id && stored.content) {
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
            fetchFreshQuote: fetchFreshQuote
        }
    };

    if (typeof window !== 'undefined') {
        window.QuoteService = api;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})();
