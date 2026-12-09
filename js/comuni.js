// --- Addizionale comunale IRPEF: ricerca del Comune (dati MEF) ---
// Dati: data/addizionali-comunali-2026.json, generato dall'elenco ufficiale
// del Dipartimento delle Finanze ("Elenchi generali addizionale comunale
// IRPEF", aggiornati quotidianamente su finanze.gov.it). Il file viene
// caricato solo quando serve (prima ricerca del Comune), non all'avvio.
// Per ogni comune: aliquota 2026 (numero = aliquota unica in %,
// lista [[limite, aliquota], ...] = aliquote progressive sugli scaglioni
// IRPEF, null = delibera 2026 non ancora pubblicata) + soglia di esenzione.
// Se il 2026 manca, viene proposta l'ultima aliquota nota (2025), sempre
// etichettata con l'anno: l'app non applica mai un'aliquota senza dirlo.
// Se il Comune non si trova o i dati non sono interpretabili, la ricerca
// non restituisce nulla e l'aliquota va inserita a mano.
const ComuniService = {
    _data: null,
    _loading: null,
    _index: null,

    _normalize(s) {
        return (s || '').toString().toUpperCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    },

    load() {
        if (this._data) return Promise.resolve(this._data);
        if (this._loading) return this._loading;
        this._loading = fetch('data/addizionali-comunali-2026.json')
            .then(r => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.json();
            })
            .then(json => {
                this._data = json;
                this._index = json.comuni.map(c => ({
                    codice: c[0],
                    nome: c[1],
                    pr: c[2],
                    rates: c[3],
                    esente: c[4] || 0,
                    ratesPrev: c[5],
                    esentePrev: c[6] || 0,
                    norm: this._normalize(c[1])
                }));
                return json;
            })
            .catch(e => {
                this._loading = null;
                throw e;
            });
        return this._loading;
    },

    // Cerca per nome (anche parziale). Restituisce al massimo 8 risultati,
    // prima quelli che iniziano con il testo, poi quelli che lo contengono.
    // Ogni risultato indica l'anno dei dati (2026, oppure 2025 se il 2026
    // non e' pubblicato) e se l'aliquota e' unica o a scaglioni.
    async search(query) {
        const q = this._normalize(query);
        if (!q || q.length < 2) return [];
        await this.load();
        const starts = [];
        const contains = [];
        for (const c of this._index) {
            if (c.norm.indexOf(q) === 0) starts.push(c);
            else if (c.norm.indexOf(q) !== -1) contains.push(c);
            if (starts.length + contains.length >= 40) break;
        }
        const ordered = starts.concat(contains).slice(0, 8);
        return ordered.map(c => this._toResult(c));
    },

    async byCode(codice) {
        await this.load();
        const c = this._index.find(x => x.codice === codice);
        return c ? this._toResult(c) : null;
    },

    _toResult(c) {
        let rates = c.rates;
        let anno = this._data.anno;
        let esente = c.esente;
        let fallback = false;
        if (rates === null || rates === undefined) {
            rates = c.ratesPrev;
            esente = c.esentePrev;
            anno = this._data.annoFallback;
            fallback = true;
        }
        return {
            codice: c.codice,
            nome: c.nome,
            pr: c.pr,
            rates: rates,
            esente: esente,
            anno: anno,
            fallback: fallback,
            multipla: Array.isArray(rates),
            disponibile: rates !== null && rates !== undefined
        };
    }
};

if (typeof window !== 'undefined') window.ComuniService = ComuniService;
