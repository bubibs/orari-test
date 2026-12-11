// Frase filosofica del giorno — mirror community di Quotable + traduzione in italiano.
// https://api.quotable.kurokeita.dev (spec Swagger: /api/quotes/random,
// /api/quotes/{id}, /api/tags)
//
// Perche' questo mirror: api.quotable.io e' morto (dominio non risolve piu',
// verificato dal vivo l'11/12/2026); il mirror ne replica dati e API
// (2.107 citazioni; tag Wisdom 549 + Philosophy 16) ed e' un progetto MIT
// di un singolo sviluppatore: usato come primario con ripiego solido
// (DummyJSON), mai da solo. Tag filosofici, verificati dal vivo sui
// documenti Swagger del mirror (parametro "tags", pipe = OR; nomi con
// maiuscola: Wisdom, Philosophy). Lunghezza massima 100 caratteri: frasi
// corte come quelle del Calendario Filosofico.
//
// Regole (richieste da Fabio):
// - Una frase al giorno: memorizzata in locale con la data, stabile per
//   tutta la giornata, cambia il giorno dopo.
// - SEMPRE NUOVE, mai ripetute: gli ID gia' mostrati sono tenuti in locale
//   in un elenco PERMANENTE (senza scadenza a fine anno; migrazione una
//   tantum dai vecchi elenchi annuali, vedi getSeen). Una frase gia'
//   mostrata non torna finche' il bacino non si esaurisce (mirror ~565
//   frasi + DummyJSON 1.454 come ripiego); se il bacino si esaurisce, si
//   ricomincia dalla meno recente.
// - Frasi in ITALIANO: la frase inglese viene tradotta con servizi online
//   gratuiti (MyMemory, poi Google gtx) e la traduzione viene memorizzata
//   insieme alla frase del giorno: una frase gia' tradotta non viene
//   ritradotta. La frase inglese NON viene mai mostrata all'utente.
//   Traduzione affidabile: lato server con LanguageApp (azione
//   ?action=translate del backend Apps Script, verificata funzionante
//   l'11/12/2026). MyMemory e gtx restano solo tentativi veloci prima del
//   backend, non l'affidamento.
// - Se la traduzione fallisce: si mostra la citazione italiana fornita
//   dal backend cloud (Apps Script: frase del giorno zenquotes tradotta
//   con LanguageApp, sincronizzata in locale da Store); poi, se esiste,
//   la frase italiana del giorno precedente. NESSUNA frase scritta nel
//   codice come ripiego.
// - Se non c'e' proprio nessuna frase disponibile: getDailyQuote()
//   restituisce null e il chiamante mostra un testo neutro.
//
// Catena delle fonti: mirror Quotable (tag Wisdom|Philosophy, max 100) ->
// DummyJSON (filtro: lunghezza <= 120 + parole di saggezza) -> ripiego
// cloud ZenQuotes. Quotable originale e Type.fit sono stati rimossi dalla
// catena (morto il primo, rimaste 5 frasi il secondo). Il ripiego generico
// del cloud NON viene mai memorizzato come frase del giorno: ogni apertura
// riprova il percorso della frase filosofica, e se arriva in ritardo
// aggiorna la frase mostrata con l'evento 'quote-updated'.
(function () {
    'use strict';

    // Solo tag filosofici, confermati esistenti e coerenti col Calendario
    // Filosofico (nomi con maiuscola, verificati dal vivo su /api/tags).
    var TAGS = 'Wisdom|Philosophy';
    var MAX_ATTEMPTS = 8;
    var MAX_LENGTH = 100;
    var MAX_LENGTH_FALLBACK = 120;
    // Elenco permanente dei visti: oltre il bacino del mirror (~565) +
    // DummyJSON (1.454), cosi' non si tronca mai prima dell'esaurimento.
    var MAX_SEEN = 5000;
    var KEY_DAILY = 'test_tecnosistem_quote_daily';
    // Elenco permanente (senza anno): una frase mostrata non torna mai.
    var KEY_SEEN = 'test_tecnosistem_quote_seen';
    // Vecchi elenchi annuali (test_tecnosistem_quote_seen_2026, ...):
    // migrati una tantum nell'elenco permanente e poi rimossi.
    var KEY_SEEN_PREFIX = 'test_tecnosistem_quote_seen_';
    // Citazione italiana del cloud (Apps Script), salvata in locale da
    // Store.mergeCloudData durante la sincronizzazione (chiave non
    // namespaced per utente: la frase del giorno e' uguale per tutti).
    var KEY_SERVER_QUOTE = 'test_tecnosistem_quote';
    var API_BASE = 'https://api.quotable.kurokeita.dev/api';
    var DUMMYJSON_BASE = 'https://dummyjson.com';
    // MyMemory e gtx sono inaffidabili (quota esaurita / blocco): timeout
    // corto, cosi' si passa in fretta al server (LanguageApp).
    var TRANSLATE_TIMEOUT_MS = 5000;
    // Traduzione lato server (Apps Script, LanguageApp): il backend a
    // freddo puo' impiegare anche un minuto, quindi timeout lungo.
    var SERVER_TRANSLATE_TIMEOUT_MS = 75000;
    // Parole di saggezza: servono a preferire, tra le frasi delle fonti
    // generiche (DummyJSON), quelle filosofiche, senza mai scrivere frasi
    // nel codice.
    var WISDOM_WORDS = /wisdom|wise|truth|life|live|mind|heart|soul|peace|courage|patient|learn|know|think|change|time|fear|hope|love|character|virtue|happi|freedom|silence|nature|wonder|purpose|meaning|death|dream|future|believe|possible|create|journey|path|light|dark|kind|forgiv|gratitude|humility|strength|faith|destiny|spirit|justice|power|success|fail|effort|grow|choice|risk|laugh|good|evil|beaut|friend|world|imagin/i;
    // L'aggiornamento in background (frase filosofica arrivata dopo il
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

    // Elenco permanente degli ID gia' mostrati (senza scadenza annuale).
    // Alla prima lettura dopo l'aggiornamento migra una tantum i vecchi
    // elenchi annuali (test_tecnosistem_quote_seen_YYYY) e li rimuove.
    function getSeen() {
        var list = readJSON(KEY_SEEN);
        if (Array.isArray(list)) {
            return list.filter(function (x) { return typeof x === 'string'; });
        }
        var merged = [];
        try {
            var keys = [];
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (k && k.indexOf(KEY_SEEN_PREFIX) === 0) keys.push(k);
            }
            keys.forEach(function (key) {
                var old = readJSON(key);
                if (Array.isArray(old)) {
                    old.forEach(function (x) {
                        if (typeof x === 'string' && merged.indexOf(x) === -1) merged.push(x);
                    });
                }
                try { localStorage.removeItem(key); } catch (e) { /* noop */ }
            });
        } catch (e) { /* storage non disponibile */ }
        if (merged.length > 0) writeJSON(KEY_SEEN, merged);
        return merged;
    }

    // Segna un ID come mostrato (in coda = il piu' recente).
    function markSeen(id) {
        var seen = getSeen().filter(function (x) { return x !== id; });
        seen.push(id);
        if (seen.length > MAX_SEEN) seen = seen.slice(-MAX_SEEN);
        writeJSON(KEY_SEEN, seen);
    }

    function isUsable(data) {
        return !!(data && data._id && data.content);
    }

    // Adatta la risposta del mirror alla forma interna
    // { _id, content, author }.
    // Il mirror risponde { quote: { id, content, author: { name } } };
    // forma difensiva: accetta anche la forma piatta dell'originale
    // Quotable { _id, content, author } e array con limit.
    function normalizeMirrorQuote(data) {
        var q = null;
        if (data && data.quote) q = data.quote;
        else if (Array.isArray(data) && data.length > 0) q = data[0].quote || data[0];
        else if (data && data.content) q = data;
        if (!q || !q.content) return null;
        var author = '';
        if (q.author) author = typeof q.author === 'string' ? q.author : (q.author.name || '');
        var id = q._id || q.id || '';
        if (!id) return null;
        return { _id: 'mirror-' + id, content: q.content, author: author };
    }

    async function fetchRandom() {
        var url = API_BASE + '/quotes/random?tags=' + encodeURIComponent(TAGS) +
            '&maxLength=' + MAX_LENGTH;
        var res = await fetch(url);
        if (!res.ok) throw new Error('Mirror Quotable HTTP ' + res.status);
        var data = await res.json();
        return normalizeMirrorQuote(data);
    }

    // Recupera una frase per ID (percorso di esaurimento del bacino).
    // Il mirror accetta solo UUID in /quotes/{id} e i suoi ID sono
    // nanoid: in quel caso la chiamata darebbe 400, quindi si salta e si
    // lascia che il ripiego DummyJSON copra l'esaurimento. Gli ID
    // DummyJSON passano dall'endpoint /quotes/{n} di DummyJSON.
    async function fetchById(id) {
        try {
            if (typeof id !== 'string') return null;
            var res, data;
            if (id.indexOf('mirror-') === 0) {
                var raw = id.slice('mirror-'.length);
                if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)) return null;
                res = await fetch(API_BASE + '/quotes/' + encodeURIComponent(raw));
                if (!res.ok) return null;
                data = await res.json();
                var q = normalizeMirrorQuote(data);
                return q && isUsable(q) ? q : null;
            }
            if (id.indexOf('dummyjson-') === 0) {
                res = await fetch(DUMMYJSON_BASE + '/quotes/' + encodeURIComponent(id.slice('dummyjson-'.length)));
                if (!res.ok) return null;
                data = await res.json();
                if (!data || !data.quote) return null;
                var d = { _id: 'dummyjson-' + data.id, content: data.quote, author: data.author || '' };
                return isUsable(d) ? d : null;
            }
            return null;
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
    // backend Apps Script). E' la traduzione affidabile (verificata
    // funzionante l'11/12/2026); se il backend vecchio risponde
    // "Unknown action" o non risponde in tempo, ritorna null.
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

    // Catena di traduzione: prima MyMemory, poi Google gtx (tentativi
    // veloci, spesso inaffidabili), poi il server (LanguageApp, affidabile
    // ma lento a freddo). null se falliscono tutte.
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

    // --- Fonte di ripiego (mirror non risponde) ---

    function isWisdomRelated(text) {
        return !!(text && WISDOM_WORDS.test(text));
    }

    function isShortEnough(text) {
        return !!(text && text.trim().length <= MAX_LENGTH_FALLBACK);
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

    // Frase filosofica online: mirror (tag Wisdom|Philosophy, max 100) e,
    // se non risponde, DummyJSON (fino a 6 tentativi per trovarne una corta
    // e legata alla saggezza). Restituisce { _id, content, author }.
    async function fetchWisdomQuote(seen) {
        try {
            var q = await fetchFreshQuote(seen);
            if (q) return q;
        } catch (e) { /* prossima fonte */ }
        for (var i = 0; i < 6; i++) {
            try {
                var d = await fetchDummyJsonQuote();
                if (!d) continue;
                if (seen.indexOf(d._id) !== -1) continue;
                if (isShortEnough(d.content) && isWisdomRelated(d.content)) return d;
                if (i === 5 && isShortEnough(d.content)) return d; // all'ultimo tentativo accetta anche generica, purche' corta
            } catch (e) { break; }
        }
        return null;
    }

    // Citazione italiana fornita dal backend cloud (Apps Script: frase del
    // giorno zenquotes tradotta con LanguageApp), salvata in locale da
    // Store durante la sincronizzazione. E' italiana e online, ma generica
    // (non filtrata per tema): usata solo come ripiego quando la
    // traduzione della frase filosofica fallisce.
    function getServerQuote() {
        var raw = readJSON(KEY_SERVER_QUOTE);
        if (raw && raw.text && typeof raw.text === 'string' && raw.text.trim()) {
            return { text: raw.text.trim(), author: raw.author || '' };
        }
        return null;
    }

    // Pesca una frase nuova (non vista mai, elenco permanente). Se dopo
    // MAX_ATTEMPTS arrivano solo duplicati, il bacino e' esaurito: si
    // ricomincia dalla meno recente (il primo ID dell'elenco).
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
    // filosofica tradotta (la traduzione lato server puo' impiegare anche
    // un minuto: non blocca la home). Se riesce, salva la frase del
    // giorno e avvisa l'app con l'evento 'quote-updated'.
    async function upgradeInBackground() {
        if (upgradeStarted) return;
        upgradeStarted = true;
        try {
            var today = todayStr();
            var seen = getSeen();
            var fresh = await fetchWisdomQuote(seen);
            if (!fresh) return;
            var it = await translateToItalian(fresh.content);
            if (!it) return;
            var quote = {
                date: today,
                id: fresh._id,
                content: fresh.content,
                contentIt: it,
                author: fresh.author || '',
                source: 'wisdom'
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

        // Stessa frase per tutta la giornata, ma SOLO se e' una frase
        // filosofica tradotta (source 'wisdom'). Il ripiego generico del
        // cloud NON blocca piu' i tentativi: ogni apertura riprova il
        // percorso della frase filosofica (prima era memorizzato come
        // frase del giorno e restava quello per tutto il giorno, identico
        // alla vecchia app).
        if (stored && stored.date === today && stored.contentIt && stored.source !== 'server') {
            return stored;
        }

        var seen = getSeen();
        try {
            var fresh = await fetchWisdomQuote(seen);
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
                        source: 'wisdom'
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
        // parte in background il tentativo di sostituirla con una frase
        // filosofica tradotta (anche via server, che e' lento a freddo).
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
            fetchWisdomQuote: fetchWisdomQuote,
            fetchWorkQuote: fetchWisdomQuote,
            isWisdomRelated: isWisdomRelated,
            isWorkRelated: isWisdomRelated,
            isShortEnough: isShortEnough,
            normalizeMirrorQuote: normalizeMirrorQuote,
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
