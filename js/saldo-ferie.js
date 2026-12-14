// --- Saldo ferie/permessi (12 dic 2026, richiesta Fabio) ---
// Riquadro nella pagina Stipendio: ore residue = ore gia' accantonate
// (inserite dall'utente nelle impostazioni, con il mese di riferimento)
// + ore maturate da quel mese a oggi - ore usate (report con assenza
// ferie/permesso dell'utente loggato, dal mese di riferimento in poi).
// I cinque campi vivono nelle impostazioni per utente sul cloud
// (backend v2.8): cella vuota = campo assente in getData, quindi
// "saldo iniziale non ancora inserito" si distingue da uno 0 esplicito.
// Logica pura, senza DOM: il rendering sta in App.renderLeaveBalance
// (js/app.js). Esposto come globale SaldoFerie, stesso schema di
// Festivita/Calendario per il bundle.
const SaldoFerie = (function () {
    'use strict';

    const FIELDS = [
        'leaveBalanceStartMonth',
        'vacationInitialHours',
        'permitInitialHours',
        'vacationAccrualMonthly',
        'permitAccrualMonthly',
        'vacationPrevYearHours',
        'permitPrevYearHours'
    ];

    // Valori di partenza modificabili per la maturazione mensile
    // (ferie 160h/anno, permessi 72h/anno): NON sono dati del contratto
    // dell'utente, li puo' correggere nelle impostazioni.
    const DEFAULT_ACCRUAL = { ferie: 13.33, permessi: 6 };

    function isMonthKey(s) {
        return typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
    }

    // Mese di riferimento da cloud: il foglio converte "2026-11" in una
    // cella data (1 novembre), quindi getData puo' restituire una data
    // ISO ("2026-10-31T23:00:00.000Z" = 1 nov 00:00 in Italia). Qui si
    // riporta a "YYYY-MM": +12 ore e mese UTC, robusto per CET/CEST
    // (stesso trucco di Store.normalizeMonthKey).
    function normalizeMonthValue(v) {
        if (isMonthKey(v)) return v;
        // Solo date ISO complete dal foglio: un "2026" o un testo
        // qualsiasi restano malformati (invito a inserire il mese).
        if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(v.trim())) return null;
        const d = new Date(v);
        if (isNaN(d.getTime())) return null;
        const midday = new Date(d.getTime() + 12 * 3600 * 1000);
        const key = midday.getUTCFullYear() + '-' + String(midday.getUTCMonth() + 1).padStart(2, '0');
        return isMonthKey(key) ? key : null;
    }

    // Numero da cella cloud/form: null se assente o non valido (mai 0
    // implicito, per distinguere "non inserito" da 0 esplicito).
    function numOrNull(v) {
        if (v === undefined || v === null || v === '') return null;
        const n = parseFloat(String(v).replace(',', '.'));
        return isNaN(n) ? null : n;
    }

    function parseHours(v) {
        if (v === undefined || v === null || v === '') return 0;
        const n = parseFloat(String(v).replace(',', '.'));
        return isNaN(n) ? 0 : n;
    }

    // Mesi dal mese di riferimento incluso al mese corrente incluso.
    // Riferimento nel futuro: 0 mesi maturati (il saldo resta
    // iniziale - usate dal riferimento in poi).
    function monthsAccrued(startMonth, todayMonth) {
        if (!isMonthKey(startMonth) || !isMonthKey(todayMonth)) return 0;
        const [sy, sm] = startMonth.split('-').map(Number);
        const [ty, tm] = todayMonth.split('-').map(Number);
        const diff = (ty - sy) * 12 + (tm - sm) + 1;
        return diff > 0 ? diff : 0;
    }

    // Ore usate: report con assenza del tipo chiesto, dal mese di
    // riferimento in poi. Solo i report passati dal chiamante (gia'
    // isolati per utente da Store.getReports).
    function usedHours(reports, tipo, startMonth) {
        let sum = 0;
        (reports || []).forEach(r => {
            if (!r) return;
            const absence = String(r.absence || '').trim().toLowerCase();
            if (absence !== tipo) return;
            const month = String(r.date || '').slice(0, 7);
            if (!isMonthKey(month) || month < startMonth) return;
            sum += parseHours(r.totalHours);
        });
        return sum;
    }

    function round2(n) {
        return Math.round(n * 100) / 100;
    }

    // Calcolo completo. settings: oggetto con i cinque campi (assenti
    // se mai inseriti). todayMonth: 'YYYY-MM' di oggi.
    // Per ciascun tipo: configurato solo se mese di riferimento valido
    // e ore iniziali presenti (anche 0 esplicito); altrimenti il
    // riquadro invita a inserirle invece di mostrare un numero falso.
    function compute(settings, reports, todayMonth) {
        const s = settings || {};
        const startMonth = normalizeMonthValue(s.leaveBalanceStartMonth);
        const months = startMonth ? monthsAccrued(startMonth, todayMonth) : 0;

        function one(tipo, initialField, accrualField, defaultAccrual, prevYearField) {
            const initial = numOrNull(s[initialField]);
            const accrualSaved = numOrNull(s[accrualField]);
            const accrual = accrualSaved === null ? defaultAccrual : accrualSaved;
            if (!startMonth || initial === null) {
                return { configurato: false, iniziale: initial, maturazioneMensile: accrual };
            }
            const maturate = round2(accrual * months);
            const usate = round2(usedHours(reports, tipo, startMonth));
            const residue = round2(initial + maturate - usate);
            // Scomposizione tipo cedolino (14 dic 2026): Residuo AP
            // (anno precedente, campo dedicato) + Maturato anno
            // corrente - Goduto anno corrente = Saldo. Il saldo NON
            // cambia: e' quello gia' calcolato sopra (iniziale al
            // riferimento + maturate dal riferimento - usate), e il
            // Residuo AP e' gia' dentro l'iniziale, non si somma una
            // seconda volta. Maturato AC = maturazione mensile x mesi
            // da gennaio al mese corrente (se riferimento e oggi sono
            // nello stesso anno); Goduto AC e' la voce di pareggio
            // AP + Maturato AC - Saldo, cosi' le quattro righe del
            // riquadro tornano sempre al centesimo.
            const residuoAP = numOrNull(s[prevYearField]);
            const sameYear = startMonth.slice(0, 4) === String(todayMonth).slice(0, 4);
            const maturatoAC = residuoAP === null ? null
                : round2(accrual * (sameYear ? Number(String(todayMonth).slice(5, 7)) : months));
            const godutoAC = residuoAP === null ? null
                : round2(residuoAP + maturatoAC - residue);
            return {
                configurato: true,
                iniziale: initial,
                maturazioneMensile: accrual,
                mesi: months,
                maturate: maturate,
                usate: usate,
                residue: residue,
                residuoAP: residuoAP,
                maturatoAC: maturatoAC,
                godutoAC: godutoAC
            };
        }

        return {
            startMonth: startMonth,
            mesi: months,
            ferie: one('ferie', 'vacationInitialHours', 'vacationAccrualMonthly', DEFAULT_ACCRUAL.ferie, 'vacationPrevYearHours'),
            permessi: one('permesso', 'permitInitialHours', 'permitAccrualMonthly', DEFAULT_ACCRUAL.permessi, 'permitPrevYearHours')
        };
    }

    // Payload cloud: mai mandare campi assenti/vuoti, altrimenti il
    // backend li scriverebbe (parseNum(null) = 0) azzerando un saldo
    // gia' inserito. Restituisce un oggetto con i soli campi presenti.
    function cloudPayload(settings) {
        const out = {};
        const s = settings || {};
        FIELDS.forEach(k => {
            const v = s[k];
            if (v !== undefined && v !== null && v !== '') out[k] = v;
        });
        return out;
    }

    return {
        FIELDS: FIELDS,
        DEFAULT_ACCRUAL: DEFAULT_ACCRUAL,
        isMonthKey: isMonthKey,
        normalizeMonthValue: normalizeMonthValue,
        numOrNull: numOrNull,
        monthsAccrued: monthsAccrued,
        usedHours: usedHours,
        compute: compute,
        cloudPayload: cloudPayload
    };
})();

if (typeof globalThis !== 'undefined') globalThis.SaldoFerie = SaldoFerie;
