// --- Festivita' italiane (giorni rossi) ---
// Festivita' nazionali italiane, fisse + Pasquetta (lunedi' dell'Angelo,
// calcolata dalla Pasqua con il computus gregoriano: deterministico,
// nessun fetch online, valido per qualsiasi anno).
// Un giorno festivo e' un giorno NON lavorativo: non viene mai segnalato
// come mancante (home, AI, promemoria 18:00) e non richiede compilazione.
// La compilazione resta comunque possibile (es. straordinario in un festivo).
// Niente santo patrono: solo festività nazionali.
// Esposto come globale (window/globalThis).Festivita perche' il bundle
// concatena i moduli in un'unica IIFE.
const Festivita = (function () {
    'use strict';

    // Festivita' fisse: [mese (1-12), giorno, nome, annoDa?]
    // annoDa: primo anno di validita' (San Francesco, 4 ottobre, e'
    // festa nazionale dal 2026: legge 151/2025; prima era solo
    // solennita' civile senza astensione dal lavoro).
    const FESTE_FISSE = [
        [1, 1, 'Capodanno'],
        [1, 6, 'Epifania'],
        [4, 25, 'Festa della Liberazione'],
        [5, 1, 'Festa dei Lavoratori'],
        [6, 2, 'Festa della Repubblica'],
        [8, 15, 'Ferragosto'],
        [10, 4, 'San Francesco d\'Assisi', 2026],
        [11, 1, 'Ognissanti'],
        [12, 8, 'Immacolata Concezione'],
        [12, 25, 'Natale'],
        [12, 26, 'Santo Stefano']
    ];

    // Pasqua (domenica) con l'algoritmo gregoriano di Meeus/Butcher.
    // Ritorna una Date locale a mezzanotte. Verificata: 2025-04-20,
    // 2026-04-05, 2027-03-28.
    function pasqua(anno) {
        const a = anno % 19;
        const b = Math.floor(anno / 100);
        const c = anno % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const mese = Math.floor((h + l - 7 * m + 114) / 31); // 3 = marzo, 4 = aprile
        const giorno = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(anno, mese - 1, giorno);
    }

    // Lunedi' dell'Angelo (Pasquetta): il giorno dopo Pasqua.
    function pasquetta(anno) {
        const p = pasqua(anno);
        return new Date(p.getFullYear(), p.getMonth(), p.getDate() + 1);
    }

    // Normalizza l'input a { anno, mese, giorno } (ora locale, niente
    // trappola UTC di new Date('yyyy-MM-dd')). Accetta Date oppure
    // stringa 'yyyy-MM-dd'. Ritorna null se l'input non e' valido.
    function _parti(data) {
        if (data instanceof Date) {
            if (isNaN(data.getTime())) return null;
            return { anno: data.getFullYear(), mese: data.getMonth() + 1, giorno: data.getDate() };
        }
        if (typeof data === 'string') {
            const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(data.trim());
            if (!m) return null;
            return { anno: parseInt(m[1], 10), mese: parseInt(m[2], 10), giorno: parseInt(m[3], 10) };
        }
        return null;
    }

    // Nome della festivita' per la data, o null se non e' festivo.
    function nomeFestivita(data) {
        const p = _parti(data);
        if (!p) return null;
        for (let i = 0; i < FESTE_FISSE.length; i++) {
            const f = FESTE_FISSE[i];
            if (f[3] && p.anno < f[3]) continue;
            if (f[0] === p.mese && f[1] === p.giorno) return f[2];
        }
        const pq = pasquetta(p.anno);
        if (pq.getMonth() + 1 === p.mese && pq.getDate() === p.giorno) return 'Pasquetta';
        return null;
    }

    function isFestivita(data) {
        return nomeFestivita(data) !== null;
    }

    // Festivita' di un anno: [{ data: 'yyyy-MM-dd', nome }], in ordine
    // di data. Usata da PDF (righe festivi senza report) e Storico (card
    // sintetiche dei festivi gia' arrivati): un unico punto per
    // enumerare i festivi, Pasquetta inclusa.
    function festiviAnno(anno) {
        const out = [];
        for (let i = 0; i < FESTE_FISSE.length; i++) {
            const f = FESTE_FISSE[i];
            if (f[3] && anno < f[3]) continue;
            out.push({
                data: anno + '-' + String(f[0]).padStart(2, '0') + '-' + String(f[1]).padStart(2, '0'),
                nome: f[2]
            });
        }
        const pq = pasquetta(anno);
        out.push({
            data: pq.getFullYear() + '-' + String(pq.getMonth() + 1).padStart(2, '0') + '-' + String(pq.getDate()).padStart(2, '0'),
            nome: 'Pasquetta'
        });
        out.sort((a, b) => (a.data < b.data ? -1 : (a.data > b.data ? 1 : 0)));
        return out;
    }

    // Giorno lavorativo = lun-ven e non festivo. E' il criterio unico
    // per i giorni mancanti (home, AI, promemoria 18:00): weekend e
    // festivita' sono trattati allo stesso modo, come giorni in cui
    // non si lavora.
    function isGiornoLavorativo(data) {
        const p = _parti(data);
        if (!p) return false;
        const d = new Date(p.anno, p.mese - 1, p.giorno);
        const dow = d.getDay(); // 0 = dom, 6 = sab
        if (dow === 0 || dow === 6) return false;
        return nomeFestivita(data) === null;
    }

    return {
        FESTE_FISSE: FESTE_FISSE,
        pasqua: pasqua,
        pasquetta: pasquetta,
        festiviAnno: festiviAnno,
        isFestivita: isFestivita,
        nomeFestivita: nomeFestivita,
        isGiornoLavorativo: isGiornoLavorativo
    };
})();

if (typeof globalThis !== 'undefined') globalThis.Festivita = Festivita;
