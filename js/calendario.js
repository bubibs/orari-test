// --- Vista calendario mensile dello Storico ---
// Logica pura di classificazione dei giorni (12 dic 2026, richiesta
// Fabio, anteprima approvata): il calendario e' una vista in piu' dello
// Storico, la lista resta la vista principale e predefinita. Nessun dato
// nuovo salvato: si legge dai report gia' sincronizzati dell'utente
// loggato (Store.getReports li isola gia' per utente, admin incluso) e
// dalle festivita' italiane di js/festivita.js (caricato prima di questo
// modulo nel bundle).
//
// Stati di un giorno:
//   sede / trasferta / smart / assenza : report presente (tipo del report)
//   festivo  : festivita' italiana senza report (giorno rosso)
//   mancante : giorno lavorativo (lun-ven, non festivo) di oggi o passato,
//              dalla registrazione in poi, senza report: stessa regola di
//              home e AI (giorni prima della registrazione mai mancanti,
//              il giorno di registrazione si' se non compilato)
//   weekend  : sabato/domenica senza report (neutro, mai mancante)
//   futuro   : giorno lavorativo futuro senza report (mai mancante)
//   neutro   : giorno lavorativo prima della registrazione (mai mancante)
//
// Esposto come globale (window/globalThis).Calendario perche' il bundle
// concatena i moduli in un'unica IIFE (stesso schema di Festivita).
const Calendario = (function () {
    'use strict';

    // Rilevamento assenza: stessa logica della card in lista
    // (App.renderReportCard in js/app.js), cosi' calendario e lista
    // classificano un report allo stesso modo. Se cambia li', va
    // aggiornata anche qui.
    function isAssenzaReport(r) {
        if (!r) return false;
        const typeNorm = String(r.type || '').trim().toUpperCase();
        const noteLower = String(r.notes || '').toLowerCase();
        let isAbsence = r.absence === true || String(r.absence) === 'true' ||
            (r.absence && r.absence !== '') || typeNorm === 'ASSENZA';
        if (!isAbsence && (noteLower.includes('ferie') || noteLower.includes('malattia') ||
            noteLower.includes('permesso') || noteLower.includes('mutua') ||
            noteLower.includes('lutto') || noteLower.includes('infortunio'))) {
            isAbsence = true;
        }
        return isAbsence;
    }

    // Tipo di un report per il colore del giorno: stessi tipi e stessi
    // colori dei badge della lista (sede blu, trasferta giallo, smart
    // verde, assenza rosso).
    function tipoReport(r) {
        if (isAssenzaReport(r)) return 'assenza';
        const typeNorm = String((r && r.type) || '').trim().toUpperCase();
        if (typeNorm.includes('TRASFERTA')) return 'trasferta';
        if (typeNorm.includes('SMART')) return 'smart';
        return 'sede';
    }

    function _festivita() {
        return (typeof globalThis !== 'undefined' && globalThis.Festivita) ? globalThis.Festivita : null;
    }

    // Classifica un singolo giorno.
    //   dateStr        'yyyy-MM-dd' del giorno
    //   reportsDelGiorno  report dell'utente loggato per quel giorno
    //   oggiStr        'yyyy-MM-dd' di oggi (ora locale)
    //   signupDateStr  'yyyy-MM-dd' di registrazione, o null se ignota
    //                  (utenti vecchi senza createdAt: come in home,
    //                  nessun taglio pre-registrazione)
    // Ritorna { date, giorno, stato, nomeFestivita, isToday, reports }.
    function classificaGiorno(dateStr, reportsDelGiorno, oggiStr, signupDateStr) {
        const parts = String(dateStr || '').split('-').map(Number);
        const anno = parts[0], mese = parts[1], giorno = parts[2];
        const reports = Array.isArray(reportsDelGiorno) ? reportsDelGiorno : [];
        const fest = _festivita();
        const nomeFestivita = (fest && fest.nomeFestivita) ? fest.nomeFestivita(dateStr) : null;
        const dow = new Date(anno, mese - 1, giorno).getDay(); // 0 = dom, 6 = sab
        const isWeekend = (dow === 0 || dow === 6);

        let stato;
        if (reports.length > 0) {
            // Report presente: vince il tipo del report, anche in un
            // festivo o nel weekend (es. straordinario). Con piu' report
            // lo stesso giorno decide il primo; il dettaglio li elenca
            // tutti.
            stato = tipoReport(reports[0]);
        } else if (nomeFestivita) {
            stato = 'festivo';
        } else if (isWeekend) {
            stato = 'weekend';
        } else if (dateStr > oggiStr) {
            stato = 'futuro';
        } else if (signupDateStr && dateStr < signupDateStr) {
            stato = 'neutro';
        } else {
            stato = 'mancante';
        }

        return {
            date: dateStr,
            giorno: giorno,
            stato: stato,
            nomeFestivita: nomeFestivita,
            isToday: dateStr === oggiStr,
            reports: reports
        };
    }

    // Costruisce il mese: settimane da lunedi' a domenica, celle vuote
    // (null) prima del giorno 1 e dopo l'ultimo giorno.
    //   anno, mese     mese da mostrare (mese 1-12)
    //   reports        tutti i report dell'utente loggato (qualsiasi mese)
    //   oggiStr, signupDateStr  come in classificaGiorno
    // Ritorna { anno, mese, settimane: [[cella|null x7], ...] }.
    function costruisciMese(anno, mese, reports, oggiStr, signupDateStr) {
        const prefix = anno + '-' + String(mese).padStart(2, '0') + '-';
        const perGiorno = {};
        (Array.isArray(reports) ? reports : []).forEach(r => {
            if (r && typeof r.date === 'string' && r.date.startsWith(prefix)) {
                if (!perGiorno[r.date]) perGiorno[r.date] = [];
                perGiorno[r.date].push(r);
            }
        });

        const giorniNelMese = new Date(anno, mese, 0).getDate();
        // Colonna del giorno 1 con settimane lun-dom: lunedi' = 0.
        const primoDow = new Date(anno, mese - 1, 1).getDay(); // 0 = dom
        const blanksIniziali = (primoDow + 6) % 7;

        const celle = [];
        for (let i = 0; i < blanksIniziali; i++) celle.push(null);
        for (let g = 1; g <= giorniNelMese; g++) {
            const dateStr = prefix + String(g).padStart(2, '0');
            celle.push(classificaGiorno(dateStr, perGiorno[dateStr] || [], oggiStr, signupDateStr));
        }
        while (celle.length % 7 !== 0) celle.push(null);

        const settimane = [];
        for (let i = 0; i < celle.length; i += 7) {
            settimane.push(celle.slice(i, i + 7));
        }
        return { anno: anno, mese: mese, settimane: settimane };
    }

    return {
        isAssenzaReport: isAssenzaReport,
        tipoReport: tipoReport,
        classificaGiorno: classificaGiorno,
        costruisciMese: costruisciMese
    };
})();

if (typeof globalThis !== 'undefined') globalThis.Calendario = Calendario;
