// --- Assistente AI per Orari TS (rifatta da zero, 11 dic 2026) ---
// Precisione prima di tutto.
// - Le domande sui dati sono calcolate in modo DETERMINISTICO dai report
//   DELL'UTENTE LOGGATO: niente parole chiave a indovinare, niente somme
//   inventate. Ogni risposta mostra il calcolo (giorni contati + somma).
// - Il dataset contiene SOLO i report dell'utente che usa l'app, filtrati
//   per user id (mai per email, campo ambiguo). Anche l'admin vede solo i
//   propri report. Senza utente loggato il dataset e' vuoto.
// - Gemini riceve gli stessi dati completi (tutte le righe, non solo i
//   totali del mese) con un prompt rigoroso: risponde solo dai dati.
// - Pannello minimale: titolo, input, invio, risposte. Niente chip,
//   niente descrizione lunga all'apertura.

export const AI = {
    // Cronologia conversazione (ultimi 10 messaggi)
    conversationHistory: [],

    addToHistory(role, text) {
        this.conversationHistory.push({ role, text });
        if (this.conversationHistory.length > 10) {
            this.conversationHistory = this.conversationHistory.slice(-10);
        }
    },

    clearHistory() {
        this.conversationHistory = [];
    },

    // Chiave API opzionale per modelli LLM (es. Google Gemini)
    getApiKey() {
        return localStorage.getItem('test_tecnosistem_ai_key') || '';
    },

    setApiKey(key) {
        if (key) {
            localStorage.setItem('test_tecnosistem_ai_key', key.trim());
        } else {
            localStorage.removeItem('test_tecnosistem_ai_key');
        }
    },

    // ---------- Utilita' ----------

    _num(v) {
        const n = parseFloat(v);
        return isNaN(n) ? 0 : n;
    },

    // 'YYYY-MM-DD' -> 'DD-MM-YYYY'
    _fmtDateIT(iso) {
        if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
        return iso.split('-').reverse().join('-');
    },

    // Ore con 1 decimale, come nel resto dell'app.
    _fmtHours(h) {
        return (Math.round(h * 10) / 10).toFixed(1);
    },

    // Data odierna 'YYYY-MM-DD' (ora locale, mai la trappola UTC di
    // new Date('yyyy-MM-dd')). Accetta un override per i test.
    _todayStr(todayOverride) {
        const d = todayOverride ? new Date(todayOverride) : new Date();
        if (isNaN(d.getTime())) {
            const n = new Date();
            return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
        }
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },

    // Minuscole senza accenti, per confrontare testi e luoghi.
    _norm(s) {
        return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
    },

    // Formatta "YYYY-MM" in etichetta leggibile italiana (es. "Ottobre 2026")
    getMonthLabel(monthStr) {
        if (!monthStr || !monthStr.includes('-')) return monthStr || 'Mese Corrente';
        const [y, m] = monthStr.split('-');
        const names = {
            '01': 'Gennaio', '02': 'Febbraio', '03': 'Marzo', '04': 'Aprile',
            '05': 'Maggio', '06': 'Giugno', '07': 'Luglio', '08': 'Agosto',
            '09': 'Settembre', '10': 'Ottobre', '11': 'Novembre', '12': 'Dicembre'
        };
        return `${names[m] || m} ${y}`;
    },

    _lastDayOfMonth(y, m) { // m 1-12
        return new Date(y, m, 0).getDate();
    },

    _monthRange(y, mNum) {
        const m = String(mNum).padStart(2, '0');
        const last = String(this._lastDayOfMonth(y, parseInt(mNum, 10))).padStart(2, '0');
        return { from: `${y}-${m}-01`, to: `${y}-${m}-${last}`, label: `nel mese di ${this.getMonthLabel(`${y}-${m}`)}` };
    },

    // ---------- Proprieta' dei dati: SOLO l'utente loggato ----------

    // Id proprietario di un report: userId, oppure i campi storici
    // user/userid (nel foglio la colonna e' "user" e contiene l'id).
    _ownerId(r) {
        if (!r) return '';
        return String(r.userId || r.user || r.userid || '').trim();
    },

    // Un report entra nel dataset AI solo se il suo id proprietario e'
    // l'id dell'utente loggato. L'email NON si usa mai come criterio
    // (campo ambiguo: nel foglio convivono email storiche e attuali).
    // Eccezione documentata: i report storici senza alcun proprietario
    // (ne' id ne' email) sono del primario, unico utente prima del
    // multi-tenant; li vede solo lui, mai gli altri utenti.
    _isOwnDatasetReport(r, user) {
        if (!r || !user || !user.id) return false;
        const owner = this._ownerId(r);
        if (owner) return owner === String(user.id);
        const email = String(r.userEmail || r.useremail || '').trim();
        if (email) return false;
        return !!user.isPrimary;
    },

    // ---------- Dataset: tutti i report DELL'UTENTE, dalla registrazione a oggi ----------

    buildUserDataset(reports, user) {
        const empty = {
            userId: '', userName: '', signupDate: null,
            rows: [], locations: [], months: {},
            missing: { month: '', list: [], count: 0 },
            totalReports: 0, firstDate: '', lastDate: ''
        };
        if (!user || !user.id) return empty;
        const own = (reports || []).filter(r => this._isOwnDatasetReport(r, user));
        const rows = own
            .filter(r => r && r.date && /^\d{4}-\d{2}-\d{2}$/.test(String(r.date)))
            .map(r => ({
                date: String(r.date),
                location: String(r.location || '').trim(),
                type: String(r.type || 'sede'),
                hours: this._num(r.totalHours),
                ot25: this._num(r.overtime25),
                ot50: this._num(r.overtime50),
                otLegacy: this._num(r.overtime),
                absence: String(r.absence || '').trim().toLowerCase(),
                notes: String(r.notes || '').trim()
            }))
            .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
        const locations = [];
        rows.forEach(r => { if (r.location && !locations.includes(r.location)) locations.push(r.location); });
        const months = {};
        rows.forEach(r => {
            const m = r.date.slice(0, 7);
            const agg = months[m] || (months[m] = { hours: 0, ot25: 0, ot50: 0, days: 0, absences: 0, rientro: 0, notte: 0, estero: 0 });
            agg.hours += r.hours;
            agg.ot25 += r.ot25;
            agg.ot50 += r.ot50;
            if (r.absence) agg.absences++;
            else if (r.hours > 0) agg.days++;
            if (r.type === 'trasferta_rientro') agg.rientro++;
            if (r.type === 'trasferta_notte') agg.notte++;
            if (r.type === 'trasferta_estero') agg.estero++;
        });
        const currentMonth = new Date().toISOString().slice(0, 7);
        const missingList = this.computeMissingDays(rows, currentMonth, this._signupDateStr(user));
        return {
            userId: String(user.id),
            userName: user.name || user.username || '',
            signupDate: this._signupDateStr(user),
            rows, locations, months,
            missing: { month: currentMonth, list: missingList, count: missingList.length },
            totalReports: rows.length,
            firstDate: rows.length ? rows[0].date : '',
            lastDate: rows.length ? rows[rows.length - 1].date : ''
        };
    },

    // Data di iscrizione dell'utente corrente ('YYYY-MM-DD', ora locale)
    // o null se non disponibile (utenti vecchi senza createdAt): in quel
    // caso resta il comportamento attuale, senza filtro.
    _signupDateStr(user) {
        try {
            const u = user || (typeof window !== 'undefined' && window.Auth && window.Auth.getCurrentUser ? window.Auth.getCurrentUser() : null);
            if (u && u.createdAt) {
                const sd = new Date(u.createdAt);
                if (!isNaN(sd.getTime())) {
                    return `${sd.getFullYear()}-${String(sd.getMonth() + 1).padStart(2, '0')}-${String(sd.getDate()).padStart(2, '0')}`;
                }
            }
        } catch (e) { /* createdAt non disponibile: nessun filtro */ }
        return null;
    },

    // Giorni feriali mancanti in un mese (elenco 'YYYY-MM-DD').
    // Stesso criterio della home: lun-ven, festivita' italiane escluse
    // come i weekend; mai i giorni STRETTAMENTE precedenti
    // all'iscrizione; il giorno stesso resta mancante se senza report,
    // anche se l'iscrizione e' avvenuta dopo le 17:00.
    computeMissingDays(rows, monthStr, signupDateStr) {
        const year = parseInt(String(monthStr || '').split('-')[0], 10);
        const month = parseInt(String(monthStr || '').split('-')[1], 10) - 1;
        if (isNaN(year) || isNaN(month) || month < 0 || month > 11) return [];
        const today = new Date();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const maxDay = (today.getFullYear() === year && today.getMonth() === month) ? today.getDate() : daysInMonth;
        const reportedDays = new Set(
            (rows || []).filter(r => r.date && r.date.startsWith(monthStr)).map(r => parseInt(r.date.split('-')[2], 10))
        );
        const missing = [];
        for (let d = 1; d <= maxDay; d++) {
            const dateObj = new Date(year, month, d);
            const isWorkDay = (typeof Festivita !== 'undefined' && Festivita.isGiornoLavorativo)
                ? Festivita.isGiornoLavorativo(dateObj)
                : (dateObj.getDay() !== 0 && dateObj.getDay() !== 6);
            if (!isWorkDay || reportedDays.has(d)) continue;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            if (signupDateStr && dateStr < signupDateStr) continue;
            missing.push(dateStr);
        }
        return missing;
    },

    // ---------- Intervalli di date in linguaggio naturale ----------

    _monthNames() {
        return [
            ['gennaio', '01'], ['febbraio', '02'], ['marzo', '03'], ['aprile', '04'],
            ['maggio', '05'], ['giugno', '06'], ['luglio', '07'], ['agosto', '08'],
            ['settembre', '09'], ['ottobre', '10'], ['novembre', '11'], ['dicembre', '12'],
            ['gen', '01'], ['feb', '02'], ['mar', '03'], ['apr', '04'], ['mag', '05'],
            ['giu', '06'], ['lug', '07'], ['ago', '08'], ['set', '09'], ['ott', '10'],
            ['nov', '11'], ['dic', '12']
        ];
    },

    // Estrae l'intervallo dalla domanda: "da giugno ad oggi", "a giugno",
    // "giugno 2025", "da giugno a settembre", "questo mese", "mese scorso",
    // "quest'anno", "oggi", "ieri", "questa settimana", "dal 3 giugno al
    // 10 luglio", "dal 01/06/2026 al 30/09/2026". Ritorna
    // { from, to, label } con date 'YYYY-MM-DD', o null se non c'e'
    // nessun riferimento temporale.
    parseDateRange(q, todayOverride) {
        const nq = this._norm(q);
        const today = this._todayStr(todayOverride);
        const [ty, tm, td] = today.split('-').map(Number);
        const todayD = new Date(ty, tm - 1, td);
        const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const labelRange = (from, to) => `dal ${this._fmtDateIT(from)} al ${this._fmtDateIT(to)}`;

        // Date esplicite gg/mm/aaaa o aaaa-mm-gg
        const fullDates = [];
        let m;
        const reDMY = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/g;
        while ((m = reDMY.exec(nq))) {
            const dd = parseInt(m[1], 10), mm = parseInt(m[2], 10), yy = parseInt(m[3], 10);
            if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) fullDates.push(`${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`);
        }
        const reISO = /(\d{4})-(\d{1,2})-(\d{1,2})/g;
        while ((m = reISO.exec(nq))) {
            const yy = parseInt(m[1], 10), mm = parseInt(m[2], 10), dd = parseInt(m[3], 10);
            if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) fullDates.push(`${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`);
        }
        if (fullDates.length >= 2) {
            const from = fullDates[0] <= fullDates[1] ? fullDates[0] : fullDates[1];
            const to = fullDates[0] <= fullDates[1] ? fullDates[1] : fullDates[0];
            return { from, to, label: labelRange(from, to) };
        }
        if (fullDates.length === 1) {
            return { from: fullDates[0], to: fullDates[0], label: `il ${this._fmtDateIT(fullDates[0])}` };
        }

        // Date gg/mm o gg-mm senza anno ("21/09", "21-09"): giorno
        // singolo dell'anno corrente. Il lookahead evita di riprendere
        // il gg/mm di una data completa (gia' gestita sopra).
        const shortDates = [];
        const reDM = /(\d{1,2})[\/\-.](\d{1,2})(?![\/\-.]\d)/g;
        while ((m = reDM.exec(nq))) {
            const dd = parseInt(m[1], 10), mm = parseInt(m[2], 10);
            if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12 && dd <= this._lastDayOfMonth(ty, mm)) {
                shortDates.push(`${ty}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`);
            }
        }
        if (shortDates.length >= 2) {
            const from = shortDates[0] <= shortDates[1] ? shortDates[0] : shortDates[1];
            const to = shortDates[0] <= shortDates[1] ? shortDates[1] : shortDates[0];
            return { from, to, label: labelRange(from, to) };
        }
        if (shortDates.length === 1) {
            return { from: shortDates[0], to: shortDates[0], label: `il ${this._fmtDateIT(shortDates[0])}` };
        }

        // Menzioni di mesi (nomi lunghi prima, poi abbreviazioni)
        const months = this._monthNames();
        const alt = months.map(([name]) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
        const monthRe = new RegExp(`\\b(${alt})\\b`, 'g');
        const mentions = [];
        while ((m = monthRe.exec(nq))) {
            const num = months.find(([n]) => n === m[1])[1];
            const before = nq.slice(Math.max(0, m.index - 8), m.index);
            const dayM = before.match(/(\d{1,2})\s*$/);
            mentions.push({ num, index: m.index, day: dayM ? parseInt(dayM[1], 10) : null });
        }
        const yearM = nq.match(/\b(202\d)\b/);
        const year = yearM ? parseInt(yearM[1], 10) : ty;
        const hasDa = /\bda\b|\bdal\b/.test(nq);
        const hasOggi = /\boggi\b/.test(nq);

        if (mentions.length >= 2) {
            const a = mentions[0], b = mentions[1];
            let y1 = year, y2 = year;
            // "da novembre a gennaio": il secondo mese e' dell'anno dopo.
            if (parseInt(b.num, 10) < parseInt(a.num, 10) && !yearM) y2 = y1 + 1;
            const from = `${y1}-${a.num}-${String(a.day || 1).padStart(2, '0')}`;
            const to = `${y2}-${b.num}-${String(b.day || this._lastDayOfMonth(y2, parseInt(b.num, 10))).padStart(2, '0')}`;
            return { from, to, label: labelRange(from, to) };
        }
        if (mentions.length === 1) {
            const a = mentions[0];
            // "il 21 settembre": il giorno vince sul mese. Una data
            // precisa non deve MAI diventare un totale mensile (bug
            // 21 settembre 2026: rispondeva con il totale di settembre).
            // Giorno non valido per quel mese ("31 settembre"): si ignora
            // e resta il mese intero.
            const lastDay = this._lastDayOfMonth(year, parseInt(a.num, 10));
            const day = (a.day && a.day >= 1 && a.day <= lastDay) ? a.day : null;
            if (day) {
                const d = `${year}-${a.num}-${String(day).padStart(2, '0')}`;
                if (hasDa || hasOggi) {
                    return { from: d, to: today, label: labelRange(d, today) };
                }
                return { from: d, to: d, label: `il ${this._fmtDateIT(d)}` };
            }
            if (hasDa || hasOggi) {
                const from = `${year}-${a.num}-01`;
                return { from, to: today, label: labelRange(from, today) };
            }
            return this._monthRange(year, a.num);
        }

        if (/\bquesto mese\b|\bmese corrente\b|\bmese in corso\b/.test(nq)) return this._monthRange(ty, tm);
        if (/\bmese scorso\b|\bscorso mese\b|\bmese passato\b/.test(nq)) {
            let y = ty, mm = tm - 1;
            if (mm < 1) { mm = 12; y--; }
            return this._monthRange(y, mm);
        }
        if (/\bquest.?anno\b|\bquesto anno\b/.test(nq)) return { from: `${ty}-01-01`, to: today, label: `nel ${ty} fino ad oggi` };
        if (/\banno scorso\b/.test(nq)) return { from: `${ty - 1}-01-01`, to: `${ty - 1}-12-31`, label: `nell'anno ${ty - 1}` };
        if (/\boggi\b/.test(nq)) return { from: today, to: today, label: 'oggi' };
        if (/\bieri\b/.test(nq)) {
            const y = new Date(todayD); y.setDate(y.getDate() - 1);
            return { from: iso(y), to: iso(y), label: 'ieri' };
        }
        if (/\bquesta settimana\b/.test(nq)) {
            const dow = (todayD.getDay() + 6) % 7; // lunedi' = 0
            const mon = new Date(todayD); mon.setDate(mon.getDate() - dow);
            return { from: iso(mon), to: today, label: 'questa settimana' };
        }
        if (/\bsettimana scorsa\b/.test(nq)) {
            const dow = (todayD.getDay() + 6) % 7;
            const mon = new Date(todayD); mon.setDate(mon.getDate() - dow - 7);
            const sun = new Date(mon); sun.setDate(sun.getDate() + 6);
            return { from: iso(mon), to: iso(sun), label: 'la settimana scorsa' };
        }
        if (yearM) {
            const y = parseInt(yearM[1], 10);
            if (y === ty) return { from: `${y}-01-01`, to: today, label: `nel ${y} fino ad oggi` };
            return { from: `${y}-01-01`, to: `${y}-12-31`, label: `nell'anno ${y}` };
        }
        return null;
    },

    // ---------- Luogo ----------

    // Trova il luogo nei dati dell'utente, dal testo della domanda.
    // Ritorna { status: 'ok', location } | { status: 'ambiguous', matches }
    // | { status: 'generic' } (parla di un luogo senza nominarlo)
    // | { status: 'sede' } ("in sede") | { status: 'none' } (nessun luogo).
    _findLocation(q, dataset) {
        const nq = this._norm(q);
        const locs = dataset.locations || [];
        const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const boundary = (name) => new RegExp(`(^|[^a-z0-9])${esc(name)}([^a-z0-9]|$)`);
        const matches = locs.filter(loc => boundary(this._norm(loc)).test(nq));
        if (matches.length === 1) return { status: 'ok', location: matches[0] };
        if (matches.length > 1) {
            // "Verona Sud" contiene "Verona": se il nome piu' lungo
            // contiene gli altri, vince il piu' specifico.
            const sorted = matches.slice().sort((a, b) => b.length - a.length);
            const longest = this._norm(sorted[0]);
            if (sorted.slice(1).every(o => longest.includes(this._norm(o)))) {
                return { status: 'ok', location: sorted[0] };
            }
            return { status: 'ambiguous', matches };
        }
        if (/\bsede\b/.test(nq)) return { status: 'sede' };
        // Luogo nominato ma non nei dati ("presso Roma", "a Roma"):
        // prima parola dopo presso/a/da/in/al, esclusi mesi, giorni,
        // articoli e parole generiche.
        const stop = new Set(['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre', 'gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic', 'oggi', 'ieri', 'sede', 'trasferta', 'ferie', 'malattia', 'permesso', 'rol', 'lavoro', 'ufficio', 'casa', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato', 'domenica']);
        const genericWords = new Set(['luogo', 'cliente', 'cantiere', 'posto']);
        const placeRe = /\b(?:presso|a|da|in|al|alla|dal|dalla)\s+([a-z]{3,})/g;
        let pm;
        while ((pm = placeRe.exec(nq))) {
            const w = pm[1];
            if (genericWords.has(w)) return { status: 'generic' };
            if (stop.has(w)) continue;
            return { status: 'notfound', name: w };
        }
        if (/\bpresso\b|\bluogo\b|\bcliente\b|\bcantiere\b/.test(nq)) return { status: 'generic' };
        return { status: 'none' };
    },

    // ---------- Lettura della domanda ----------

    // Classifica la domanda in modo strutturato (niente parole chiave a
    // indovinare la risposta: qui si capisce SOLO cosa chiede l'utente,
    // il calcolo avviene dopo, sui dati). Ritorna
    // { kind, range, loc, month, parsed }.
    parseQuestion(q, dataset, todayOverride) {
        const nq = this._norm(q);
        const range = this.parseDateRange(q, todayOverride);
        const loc = this._findLocation(q, dataset);
        const R = (res) => res.some(re => re.test(nq));
        const monthOf = () => {
            if (range && range.from.slice(0, 7) === range.to.slice(0, 7)) return range.from.slice(0, 7);
            return new Date().toISOString().slice(0, 7);
        };
        // Compilazione: istruzione esplicita con dettagli (data/ora/luogo).
        if ((nq.includes('compila') || nq.includes('inserisci') || (nq.includes('registra') && !nq.includes('registrazione'))) &&
            (/\bdalle\b/.test(nq) || /\b\d{1,2}[:.]\d{2}\b/.test(nq) || nq.includes('oggi') || nq.includes('ieri') || R([/\blunedi\b/, /\bmartedi\b/, /\bmercoledi\b/, /\bgiovedi\b/, /\bvenerdi\b/]))) {
            const parsed = this.parseReportFromText(nq);
            if (parsed) return { kind: 'compile', parsed, range, loc };
        }
        // "Dove ho lavorato il 21 settembre?": luogo di un giorno preciso
        // (o elenco per un periodo). Non deve mai diventare un totale
        // mensile: ha la precedenza su "ore" (la domanda contiene
        // "lavorato"). Prima di 'missing'/'hours'.
        if (R([/\bdove\b/]) && R([/\blavorat/, /\bstato\b/, /\bstata\b/, /\blavoro\b/])) {
            return { kind: 'where', range, loc };
        }
        if (R([/\bmancan/, /\bmanca\b/, /\bbuchi\b/, /\bdimenticat/, /\bvuot/, /\banomali/])) {
            return { kind: 'missing', month: monthOf(), range, loc };
        }
        if (R([/\bferie\b/, /\bvacanz/])) return { kind: 'ferie', range, loc };
        if (R([/\bmalattia\b/, /\binfortunio\b/])) return { kind: 'malattia', range, loc };
        if (R([/\bpermess/, /\brol\b/])) return { kind: 'permessi', range, loc };
        if (R([/\bstraordinar/, /\bore extra\b/, /\bmaggiorat/])) return { kind: 'overtime', range, loc };
        if (R([/\btariff/, /\bindennit/, /\bregol/])) return { kind: 'rates', range, loc };
        if (R([/\btrasfert/, /\bdiaria\b/, /\bpernott/, /\bestero\b/])) return { kind: 'trasferte', range, loc };
        if (R([/\bstipendio\b/, /\bpaga\b/, /\bnetto\b/, /\blordo\b/, /\bquanto prendo\b/, /\bguadagn/])) {
            return { kind: 'salary', month: monthOf(), range, loc };
        }
        if (R([/\briepilogo\b/, /\briassunto\b/, /\bresoconto\b/])) {
            return { kind: 'summary', month: monthOf(), range, loc };
        }
        if (R([/\bore\b/, /\blavorat/, /\btotale\b/])) return { kind: 'hours', range, loc };
        if (R([/\brecuper/, /\bcloud\b/, /\bsincronizz/, /\bsalvat/, /\bpersi\b/])) return { kind: 'help-cloud', range, loc };
        if (R([/\blogin\b/, /\bcollegh/, /\baccount\b/, /\bprofilo\b/, /\bchi sono\b/, /\baccesso\b/, /\bregistraz/, /\baltri utenti\b/])) return { kind: 'help-login', range, loc };
        return { kind: 'unknown', range, loc };
    },

    // ---------- Calcolo deterministico delle risposte ----------

    _filterRows(dataset, range, loc) {
        let rows = dataset.rows || [];
        if (range) rows = rows.filter(r => r.date >= range.from && r.date <= range.to);
        if (loc && loc.status === 'ok') {
            const target = this._norm(loc.location);
            rows = rows.filter(r => this._norm(r.location) === target);
        } else if (loc && loc.status === 'sede') {
            rows = rows.filter(r => r.type === 'sede');
        }
        return rows;
    },

    // Elenco dei giorni contati, con ore: fino a 31 righe una per una,
    // oltre si raggruppa per mese con subtotali (la somma resta esatta).
    _dayList(rows, opts) {
        const showLoc = !!(opts && opts.showLocation);
        const line = (r) => {
            let s = `• ${this._fmtDateIT(r.date)}`;
            if (showLoc && r.location) s += ` · ${r.location}`;
            s += ` · ${this._fmtHours(r.hours)}h`;
            if (r.absence) s += ` (${r.absence})`;
            return s;
        };
        if (rows.length <= 31) return rows.map(line).join('\n');
        const groups = {};
        rows.forEach(r => {
            const m = r.date.slice(0, 7);
            const g = groups[m] || (groups[m] = { hours: 0, days: 0 });
            g.hours += r.hours; g.days++;
        });
        return Object.keys(groups).sort().map(m =>
            `• ${this.getMonthLabel(m)}: ${this._fmtHours(groups[m].hours)}h (${groups[m].days} giorni)`).join('\n');
    },

    // Risolve il luogo della domanda: ritorna un testo di chiarimento
    // quando il luogo e' ambiguo o generico, altrimenti null.
    _locationClarification(parsed, dataset) {
        const loc = parsed.loc;
        if (loc && loc.status === 'ambiguous') {
            return { text: `Ho trovato più luoghi simili: **${loc.matches.join(', ')}**. Quale intendi?`, source: 'locale' };
        }
        if (loc && loc.status === 'notfound') {
            const name = loc.name.charAt(0).toUpperCase() + loc.name.slice(1);
            return { text: `Non trovo il luogo **${name}** nei tuoi dati. I luoghi registrati sono: **${(dataset.locations || []).join(', ') || 'nessuno'}**.`, source: 'locale' };
        }
        if (loc && loc.status === 'generic') {
            const list = (dataset.locations || []).join(', ') || 'nessun luogo registrato';
            return { text: `Dimmi il luogo: nei tuoi dati ci sono **${list}**.`, source: 'locale' };
        }
        return null;
    },

    // Intervallo di default: con un luogo e senza periodo, tutto lo
    // storico dell'utente; senza luogo, il mese corrente.
    _defaultRange(parsed, dataset) {
        const loc = parsed.loc;
        if (loc && (loc.status === 'ok' || loc.status === 'sede') && dataset.firstDate) {
            const to = this._todayStr();
            return { from: dataset.firstDate, to, label: `dal ${this._fmtDateIT(dataset.firstDate)} al ${this._fmtDateIT(to)}` };
        }
        const cm = new Date().toISOString().slice(0, 7);
        return this._monthRange(parseInt(cm.split('-')[0], 10), cm.split('-')[1]);
    },

    // Perche' un giorno singolo non ha report: festivo, weekend o
    // giorno lavorativo mancante. Risposta precisa, mai un totale.
    _dayWithoutReportText(dateStr, dataset) {
        const d = this._fmtDateIT(dateStr);
        if (typeof Festivita !== 'undefined' && Festivita.nomeFestivita) {
            const name = Festivita.nomeFestivita(dateStr);
            if (name) return `🎉 **Il ${d} era ${name}**, festività: giorno non lavorativo, quindi nessun report.`;
        }
        const parts = dateStr.split('-').map(Number);
        const dow = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
        const nomi = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
        if (dow === 0 || dow === 6) {
            return `📅 **Il ${d} era ${nomi[dow]}**, giorno non lavorativo (weekend): nessun report.`;
        }
        const missing = this.computeMissingDays(dataset.rows, dateStr.slice(0, 7), dataset.signupDate);
        if (missing.includes(dateStr)) {
            return `⚠️ **Il ${d} non hai compilato il report**: è un giorno lavorativo mancante.`;
        }
        return `Il ${d} non c'è nessun report registrato.`;
    },

    // "Dove ho lavorato il 21 settembre?": luogo (e ore) di quel giorno.
    // Per un periodo: elenco dei giorni con luogo. Mai un totale mensile
    // quando la domanda indica un giorno preciso.
    _answerWhere(parsed, dataset) {
        const clar = this._locationClarification(parsed, dataset);
        if (clar) return clar;
        const range = parsed.range || this._defaultRange(parsed, dataset);
        const rows = this._filterRows(dataset, range, parsed.loc);
        const isSingleDay = !!(range && range.from === range.to);
        if (!rows.length) {
            if (isSingleDay) {
                // Con filtro luogo: quel giorno c'e' un report altrove?
                const loc = parsed.loc;
                if (loc && loc.status === 'ok') {
                    const dayRows = this._filterRows(dataset, range, null);
                    if (dayRows.length) {
                        return { text: `Il ${this._fmtDateIT(range.from)} hai lavorato presso **${dayRows[0].location}**, non presso **${loc.location}**.`, source: 'locale' };
                    }
                }
                return { text: this._dayWithoutReportText(range.from, dataset), source: 'locale' };
            }
            return { text: `Non trovo report ${range.label}.`, source: 'locale' };
        }
        if (isSingleDay) {
            const r = rows[0];
            const d = this._fmtDateIT(range.from);
            if (rows.length === 1) {
                if (r.absence) {
                    return { text: `🏖️ **Il ${d} eri in ${r.absence}** (${this._fmtHours(r.hours)}h, ${r.location}).`, source: 'locale' };
                }
                const ot = (r.ot25 + r.ot50) > 0
                    ? `, di cui ${this._fmtHours(r.ot25 + r.ot50)}h di straordinario`
                    : (r.otLegacy > 0 ? `, di cui ${this._fmtHours(r.otLegacy)}h di straordinario` : '');
                const typeLabel = r.type === 'sede' ? 'in sede' : r.type;
                return { text: `📍 **Il ${d} hai lavorato presso ${r.location || 'Tecnosistem'}** (${typeLabel}, ${this._fmtHours(r.hours)}h${ot}).`, source: 'locale' };
            }
            return {
                text: `📍 **Il ${d} hai lavorato in ${rows.length} posti:**\n\n` +
                      rows.map(x => `• ${x.location} · ${this._fmtHours(x.hours)}h${x.absence ? ` (${x.absence})` : ''}`).join('\n'),
                source: 'locale'
            };
        }
        return {
            text: `**Dove hai lavorato ${range.label}:**\n\n` +
                  this._dayList(rows, { showLocation: true }) +
                  `\n\n**Totale: ${this._fmtHours(rows.reduce((s, r) => s + r.hours, 0))}h in ${rows.length} giorn${rows.length === 1 ? 'o' : 'i'}.**`,
            source: 'locale'
        };
    },

    _answerHours(parsed, dataset) {
        const clar = this._locationClarification(parsed, dataset);
        if (clar) return clar;
        const range = parsed.range || this._defaultRange(parsed, dataset);
        const rows = this._filterRows(dataset, range, parsed.loc);
        const loc = parsed.loc;
        const where = loc && loc.status === 'ok' ? ` presso **${loc.location}**` : loc && loc.status === 'sede' ? ' in sede' : '';
        if (!rows.length) {
            // Giorno singolo senza report: si dice il motivo preciso
            // (festivo, weekend, giorno mancante), non un generico
            // "non trovo ore". Con filtro luogo resta il messaggio
            // specifico di quel luogo.
            if (range && range.from === range.to && !(loc && loc.status === 'ok')) {
                return { text: this._dayWithoutReportText(range.from, dataset), source: 'locale' };
            }
            return { text: `Non trovo ore${where} ${range.label}. Controlla il luogo o il periodo: nei tuoi dati ci sono **${(dataset.locations || []).join(', ') || 'nessun luogo registrato'}**.`, source: 'locale' };
        }
        const total = rows.reduce((s, r) => s + r.hours, 0);
        return {
            text: `**Ore${where} ${range.label}:**\n\n` +
                  this._dayList(rows, { showLocation: !(loc && loc.status === 'ok' || loc && loc.status === 'sede') }) +
                  `\n\n**Totale: ${this._fmtHours(total)}h in ${rows.length} giorn${rows.length === 1 ? 'o' : 'i'}.**`,
            source: 'locale'
        };
    },

    _answerOvertime(parsed, dataset) {
        const clar = this._locationClarification(parsed, dataset);
        if (clar) return clar;
        const range = parsed.range || this._defaultRange(parsed, dataset);
        const rows = this._filterRows(dataset, range, parsed.loc)
            .filter(r => (r.ot25 + r.ot50) > 0 || r.otLegacy > 0);
        const loc = parsed.loc;
        const where = loc && loc.status === 'ok' ? ` presso **${loc.location}**` : loc && loc.status === 'sede' ? ' in sede' : '';
        if (!rows.length) {
            return { text: `Non risultano straordinari${where} ${range.label}.`, source: 'locale' };
        }
        let ot25 = 0, ot50 = 0, otTot = 0;
        const lines = rows.map(r => {
            const o25 = r.ot25, o50 = r.ot50;
            const tot = (o25 + o50) > 0 ? (o25 + o50) : r.otLegacy;
            ot25 += o25; ot50 += o50; otTot += tot;
            const sub = [];
            if (o25 > 0) sub.push(`${this._fmtHours(o25)}h al 25%`);
            if (o50 > 0) sub.push(`${this._fmtHours(o50)}h al 50%`);
            let s = `• ${this._fmtDateIT(r.date)}`;
            if (!(loc && (loc.status === 'ok' || loc.status === 'sede')) && r.location) s += ` · ${r.location}`;
            s += ` · ${this._fmtHours(tot)}h straordinario${sub.length ? ` (${sub.join(', ')})` : ''}`;
            return s;
        });
        return {
            text: `**Straordinari${where} ${range.label}:**\n\n` + lines.join('\n') +
                  `\n\n**Totale: ${this._fmtHours(otTot)}h** (${this._fmtHours(ot25)}h al 25%, ${this._fmtHours(ot50)}h al 50%).`,
            source: 'locale'
        };
    },

    _answerMissing(parsed, dataset) {
        const month = parsed.month;
        const list = this.computeMissingDays(dataset.rows, month, dataset.signupDate);
        if (!list.length) {
            return { text: `✅ **Tutto in regola!**\nNon manca nessun giorno lavorativo in ${this.getMonthLabel(month)}.`, source: 'locale' };
        }
        return {
            text: `⚠️ **Giorni lavorativi senza report in ${this.getMonthLabel(month)}: ${list.length}**\n\n` +
                  list.map(d => `• ${this._fmtDateIT(d)}`).join('\n'),
            source: 'locale'
        };
    },

    _answerSummary(parsed, dataset) {
        const month = parsed.month;
        const agg = dataset.months[month];
        const missing = this.computeMissingDays(dataset.rows, month, dataset.signupDate);
        if (!agg) {
            return { text: `In ${this.getMonthLabel(month)} non ci sono report registrati.${missing.length ? ` Giorni lavorativi mancanti: ${missing.length}.` : ''}`, source: 'locale' };
        }
        const ot = agg.ot25 + agg.ot50;
        const transfers = agg.rientro + agg.notte + agg.estero;
        return {
            text: `📊 **Riepilogo ${this.getMonthLabel(month)}:**\n\n` +
                  `• **Giorni lavorati:** ${agg.days}\n` +
                  `• **Ore totali:** ${this._fmtHours(agg.hours)}h\n` +
                  `• **Straordinari:** ${this._fmtHours(ot)}h (${this._fmtHours(agg.ot25)}h al 25%, ${this._fmtHours(agg.ot50)}h al 50%)\n` +
                  (transfers > 0 ? `• **Trasferte:** ${transfers} (rientro: ${agg.rientro}, notte: ${agg.notte}, estero: ${agg.estero})\n` : '') +
                  `• **Giorni di assenza/ferie:** ${agg.absences}\n` +
                  `• **Giorni lavorativi mancanti:** ${missing.length}`,
            source: 'locale'
        };
    },

    _answerAbsence(parsed, dataset, kind) {
        const clar = this._locationClarification(parsed, dataset);
        if (clar) return clar;
        const range = parsed.range || this._defaultRange(parsed, dataset);
        const labels = { ferie: 'ferie', malattia: 'malattia', permessi: 'permessi' };
        const wanted = kind === 'malattia' ? ['malattia', 'infortunio'] : kind === 'permessi' ? ['permesso', 'rol'] : ['ferie'];
        const rows = this._filterRows(dataset, range, parsed.loc)
            .filter(r => wanted.includes(r.absence) || (r.notes && wanted.some(w => this._norm(r.notes).includes(w))));
        const label = labels[kind];
        const monthLabel = range.label;
        if (!rows.length) {
            return { text: `Non risultano ${label} ${monthLabel}.`, source: 'locale' };
        }
        const total = rows.reduce((s, r) => s + (r.hours || 8), 0);
        return {
            text: `**${label.charAt(0).toUpperCase() + label.slice(1)} ${monthLabel}: ${this._fmtHours(total)}h (${rows.length} giorn${rows.length === 1 ? 'o' : 'i'})**\n\n` +
                  this._dayList(rows, { showLocation: true }) +
                  `\n\n**Totale: ${this._fmtHours(total)}h.**`,
            source: 'locale'
        };
    },

    _answerTrasferte(parsed, dataset, settings) {
        const clar = this._locationClarification(parsed, dataset);
        if (clar) return clar;
        const range = parsed.range || this._defaultRange(parsed, dataset);
        const rows = this._filterRows(dataset, range, parsed.loc).filter(r => r.type && r.type !== 'sede');
        if (!rows.length) {
            return { text: `Non risultano trasferte ${range.label}. Tutte le attività sono in sede.`, source: 'locale' };
        }
        let rientro = 0, notte = 0, estero = 0;
        const lines = rows.map(r => {
            let label = 'Trasferta con rientro';
            if (r.type === 'trasferta_rientro') { rientro++; label = '🚗 Rientro in giornata'; }
            else if (r.type === 'trasferta_notte') { notte++; label = '🏨 Con pernottamento'; }
            else if (r.type === 'trasferta_estero') { estero++; label = '✈️ Estero'; }
            return `• ${this._fmtDateIT(r.date)}: ${label} presso ${r.location || 'Cliente'} (${this._fmtHours(r.hours)}h)`;
        });
        const rRate = settings.allowanceReturn !== undefined ? settings.allowanceReturn : 30;
        const nRate = settings.allowanceOvernight !== undefined ? settings.allowanceOvernight : 60;
        const eRate = settings.allowanceForeign !== undefined ? settings.allowanceForeign : 105;
        const totDiaria = (rientro * rRate) + (notte * nRate) + (estero * eRate);
        return {
            text: `🚗 **Trasferte ${range.label}: ${rows.length} giornate**\n\n` +
                  (rientro > 0 ? `• Con rientro (€ ${rRate}/giorno): ${rientro} giorni\n` : '') +
                  (notte > 0 ? `• Con pernottamento (€ ${nRate}/giorno): ${notte} giorni\n` : '') +
                  (estero > 0 ? `• Estero (€ ${eRate}/giorno): ${estero} giorni\n` : '') +
                  (totDiaria > 0 ? `• **Totale indennità:** € ${totDiaria.toFixed(2)}\n` : '') +
                  `\n${lines.join('\n')}`,
            source: 'locale'
        };
    },

    _answerRates(settings) {
        const r = settings.allowanceReturn !== undefined ? settings.allowanceReturn : 30;
        const n = settings.allowanceOvernight !== undefined ? settings.allowanceOvernight : 60;
        const e = settings.allowanceForeign !== undefined ? settings.allowanceForeign : 105;
        const h = settings.hourlyRate !== undefined ? settings.hourlyRate : 17.23;
        return {
            text: `**Indennità trasferte:**\n\n` +
                  `• 🚗 Rientro in giornata: € ${Number(r).toFixed(2)} al giorno\n` +
                  `• 🏨 Con pernottamento: € ${Number(n).toFixed(2)} al giorno\n` +
                  `• ✈️ Estero: € ${Number(e).toFixed(2)} al giorno\n` +
                  `• ⏱️ Paga oraria base: € ${Number(h).toFixed(2)}/h\n` +
                  `• 📈 Straordinari: +25% feriali, +50% oltre o festivi.`,
            source: 'locale'
        };
    },

    // Stima stipendio. Quando l'app è caricata usa lo stesso motore
    // fiscale cumulativo della pagina Stipendio (CCNL, TUIR art. 11/13,
    // cuneo L. 207/2024); fuori dall'app usa la formula semplice qui
    // sotto, con gli straordinari separati 25%/50%.
    calculateSalarySummary(reports, settings, monthStr) {
        if (typeof window !== 'undefined' && window.app && typeof window.app.calculateSalaryStats === 'function') {
            try {
                const stats = window.app.calculateSalaryStats(monthStr);
                return {
                    text: `💰 **Stima Calcolo Stipendio (${monthStr}):**\n\n` +
                          `• **Paga Base Mensile:** € ${stats.base.toFixed(2)}\n` +
                          `• **Straordinari:** € ${(stats.extra25 + stats.extra50).toFixed(2)} (${stats.ot25.toFixed(1)}h al 25%, ${stats.ot50.toFixed(1)}h al 50%)\n` +
                          `• **Indennità Trasferte:** € ${stats.allowance.toFixed(2)}\n` +
                          `------------------------------------\n` +
                          `• **Totale Lordo Stimato:** € ${stats.lordo.toFixed(2)}\n` +
                          `• **INPS (9,19%):** − € ${stats.inps.toFixed(2)}\n` +
                          `• **IRPEF netta del mese (cumulato annuo):** − € ${stats.irpef.toFixed(2)}\n` +
                          `• **Addizionale regionale Lombardia:** − € ${stats.addizionali.toFixed(2)}\n` +
                          `• **Totale Netto Stimato:** **€ ${stats.netto.toFixed(2)}**\n\n` +
                          `*Stima con calcolo cumulato da gennaio (CCNL Metalmeccanici, non è il cedolino). Vedi il dettaglio nella sezione Stipendio.*`,
                    source: 'locale'
                };
            } catch (e) { /* ripiego sulla formula semplice qui sotto */ }
        }

        const monthReports = reports.filter(r => r.date && r.date.startsWith(monthStr));
        const numOrZero = (v) => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
        const baseSalary = numOrZero(settings.baseSalary);
        const hourlyRate = numOrZero(settings.hourlyRate);
        const taxRate = numOrZero(settings.taxRate);

        let ot25Hours = 0, ot50Hours = 0;
        let returnAllowances = 0;
        let overnightAllowances = 0;
        let foreignAllowances = 0;

        monthReports.forEach(r => {
            // Righe normalizzate del dataset (ot25/ot50/otLegacy) oppure
            // grezze (overtime25/overtime50/overtime): valgono entrambe.
            const ot25 = parseFloat(r.ot25 !== undefined ? r.ot25 : (r.overtime25 || 0));
            const ot50 = parseFloat(r.ot50 !== undefined ? r.ot50 : (r.overtime50 || 0));
            if ((ot25 + ot50) > 0) { ot25Hours += ot25; ot50Hours += ot50; }
            else ot25Hours += parseFloat(r.otLegacy !== undefined ? r.otLegacy : (r.overtime || 0));
            if (r.type === 'trasferta_rientro') returnAllowances++;
            if (r.type === 'trasferta_notte') overnightAllowances++;
            if (r.type === 'trasferta_estero') foreignAllowances++;
        });

        const otPay = ot25Hours * (hourlyRate * 1.25) + ot50Hours * (hourlyRate * 1.50);
        const allowancesTotal = (returnAllowances * numOrZero(settings.allowanceReturn)) +
                                (overnightAllowances * numOrZero(settings.allowanceOvernight)) +
                                (foreignAllowances * numOrZero(settings.allowanceForeign));

        const lordo = baseSalary + otPay + allowancesTotal;
        const netto = lordo * (1 - (taxRate / 100));

        return {
            text: `💰 **Stima Calcolo Stipendio (${monthStr}):**\n\n` +
                  `• **Paga Base Mensile:** € ${baseSalary.toFixed(2)}\n` +
                  `• **Straordinari (${(ot25Hours + ot50Hours).toFixed(1)}h):** € ${otPay.toFixed(2)} (${ot25Hours.toFixed(1)}h al 25%, ${ot50Hours.toFixed(1)}h al 50%)\n` +
                  `• **Indennità Trasferte (${returnAllowances + overnightAllowances + foreignAllowances} gg):** € ${allowancesTotal.toFixed(2)}\n` +
                  `------------------------------------\n` +
                  `• **Totale Lordo Stimato:** € ${lordo.toFixed(2)}\n` +
                  `• **Totale Netto Stimato (-${taxRate}%):** **€ ${netto.toFixed(2)}**\n\n` +
                  `*Nota: Il calcolo è basato sulle aliquote configurate per il mese selezionato.*`,
            source: 'locale'
        };
    },

    // Risposta deterministica a una domanda sui dati.
    answerLocally(parsed, dataset, settings) {
        switch (parsed.kind) {
            case 'hours': return this._answerHours(parsed, dataset);
            case 'where': return this._answerWhere(parsed, dataset);
            case 'overtime': return this._answerOvertime(parsed, dataset);
            case 'missing': return this._answerMissing(parsed, dataset);
            case 'summary': return this._answerSummary(parsed, dataset);
            case 'ferie': return this._answerAbsence(parsed, dataset, 'ferie');
            case 'malattia': return this._answerAbsence(parsed, dataset, 'malattia');
            case 'permessi': return this._answerAbsence(parsed, dataset, 'permessi');
            case 'trasferte': return this._answerTrasferte(parsed, dataset, settings || {});
            case 'rates': return this._answerRates(settings || {});
            case 'salary': {
                const res = this.calculateSalarySummary(dataset.rows, settings || {}, parsed.month);
                res.source = 'locale';
                return res;
            }
            default: return null;
        }
    },

    // ---------- Compilazione report con testo libero ----------

    // Parser NLP per estrarre data, orari e tipo dal linguaggio naturale
    parseReportFromText(text) {
        const now = new Date();
        let targetDate = new Date();

        if (text.includes('ieri')) {
            targetDate.setDate(now.getDate() - 1);
        } else if (text.includes('lunedì')) {
            const day = now.getDay();
            const diff = now.getDate() - day + (day === 0 ? -6 : 1);
            targetDate.setDate(diff);
        }

        const date = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`;

        let type = 'sede';
        let typeLabel = 'In Sede';
        if (text.includes('notte') || text.includes('pernottamento')) {
            type = 'trasferta_notte';
            typeLabel = 'Trasferta con Pernottamento';
        } else if (text.includes('estero')) {
            type = 'trasferta_estero';
            typeLabel = 'Trasferta Estero';
        } else if (text.includes('trasferta') || text.includes('rientro')) {
            type = 'trasferta_rientro';
            typeLabel = 'Trasferta con Rientro';
        }

        let absence = '';
        if (text.includes('ferie')) absence = 'ferie';
        if (text.includes('malattia')) absence = 'malattia';
        if (text.includes('permesso')) absence = 'permesso';

        let startTime = '08:00';
        let endTime = '17:00';

        const timeMatches = text.match(/\b(\d{1,2})[:.]?(\d{2})?\b/g);
        if (timeMatches && timeMatches.length >= 2) {
            const formatTime = (t) => {
                let clean = t.replace('.', ':');
                if (!clean.includes(':')) clean += ':00';
                const parts = clean.split(':');
                return parts[0].padStart(2, '0') + ':' + parts[1];
            };
            startTime = formatTime(timeMatches[0]);
            endTime = formatTime(timeMatches[1]);
        }

        let location = '';
        // La preposizione deve essere una parola a se' (\b prima): senza,
        // la "a" finale di "compila" veniva scambiata per preposizione e
        // il luogo diventava "il report di oggi".
        const locMatch = text.match(/(?:\b(?:a|presso|da|in))\s+([A-Za-z0-9\s]+?)(?:\s+dalle|\s+dalle:|\s+ore|\s+con|\s*$)/i);
        if (locMatch && locMatch[1]) {
            location = locMatch[1].trim();
        }

        const lunchBreak = text.includes('mensa') || text.includes('pausa') || (!text.includes('senza mensa') && type === 'sede');

        const startParts = startTime.split(':').map(Number);
        const endParts = endTime.split(':').map(Number);
        let hours = (endParts[0] + endParts[1] / 60) - (startParts[0] + startParts[1] / 60);
        if (lunchBreak && hours > 5) hours -= 1;
        hours = Math.max(0, hours);

        return {
            date,
            type,
            typeLabel,
            location: location || (type === 'sede' ? 'Tecnosistem' : 'Cliente'),
            startTime,
            endTime,
            lunchBreak,
            absence,
            totalHours: hours.toFixed(1),
            overtime: Math.max(0, hours - 8).toFixed(1),
            notes: 'Registrato con Assistente AI'
        };
    },

    // ---------- Motore principale ----------

    async ask(query, store, auth) {
        const q = (query || '').trim().toLowerCase();
        if (!q) {
            return {
                text: 'Scrivi una domanda sulle tue ore, ad esempio: "Quante ore ho fatto presso Verona da giugno ad oggi?"',
                source: 'locale'
            };
        }

        // Senza utente loggato non ci sono dati: il dataset resta vuoto
        // e l'assistente non risponde sui dati di nessuno.
        const currentUser = auth ? auth.getCurrentUser() : null;
        if (!currentUser || !currentUser.id) {
            return {
                text: 'Per usare l\'assistente devi aver effettuato l\'accesso.',
                source: 'locale'
            };
        }

        const reports = store ? store.getReports() : [];
        const currentMonth = new Date().toISOString().slice(0, 7);
        const settings = store ? store.getSettings(currentMonth) : {};
        const dataset = this.buildUserDataset(reports, currentUser);
        const parsed = this.parseQuestion(q, dataset);

        // Domande sui dati: calcolo deterministico ed esatto, con o
        // senza chiave Gemini (la precisione non dipende dal modello).
        const dataKinds = ['hours', 'where', 'overtime', 'missing', 'summary', 'ferie', 'malattia', 'permessi', 'trasferte', 'rates', 'salary'];
        if (parsed && dataKinds.includes(parsed.kind)) {
            const res = this.answerLocally(parsed, dataset, settings);
            this.addToHistory('user', query);
            if (res && res.text) this.addToHistory('model', res.text);
            if (res) res.source = 'locale';
            return res;
        }

        // Compilazione report con testo libero: conferma prima di salvare.
        if (parsed && parsed.kind === 'compile') {
            const p = parsed.parsed;
            const res = {
                text: `Ho compreso i dettagli del tuo report:\n\n` +
                      `📅 **Data:** ${this._fmtDateIT(p.date)}\n` +
                      `🏢 **Tipo:** ${p.typeLabel}\n` +
                      `📍 **Luogo:** ${p.location || 'In sede'}\n` +
                      `⏱️ **Orario:** ${p.startTime} - ${p.endTime} (${p.totalHours} ore)\n` +
                      (p.lunchBreak ? `🍽️ **Pausa Mensa:** Sì (1h)\n` : '') +
                      (p.absence ? `🏖️ **Assenza:** ${p.absence}\n` : '') +
                      `\nVuoi che lo registri subito nel tuo archivio e lo sincronizzi sul cloud?`,
                action: {
                    label: '💾 Salva Report Ora',
                    type: 'save_report',
                    payload: p
                },
                source: 'locale'
            };
            this.addToHistory('user', query);
            this.addToHistory('model', res.text);
            return res;
        }

        // Aiuto breve (niente guide lunghe).
        if (parsed && parsed.kind === 'help-cloud') {
            const res = {
                text: `☁️ I tuoi report sono salvati sul cloud (Google Sheets). Per sincronizzare tocca l'icona della nuvola in alto. Se da un altro dispositivo non vedi i dati, fai login con le tue credenziali e sincronizza.`,
                // Unico pulsante d'azione oltre alla conferma di salvataggio:
                // lancia la sincronizzazione cloud vera (stessa dell'icona
                // nuvola). Comportamento protetto da test-no-popup-stato.js.
                action: {
                    label: '🔄 Sincronizza Dati dal Cloud Ora',
                    type: 'sync',
                    view: 'home'
                },
                source: 'locale'
            };
            this.addToHistory('user', query);
            this.addToHistory('model', res.text);
            return res;
        }
        if (parsed && parsed.kind === 'help-login') {
            const res = {
                text: `👥 Ogni utente vede solo i propri report. Per creare un account usa "Crea un nuovo account utente" nella schermata di login.`,
                source: 'locale'
            };
            this.addToHistory('user', query);
            this.addToHistory('model', res.text);
            return res;
        }

        // Domande libere: Gemini con il dataset completo, se c'e' la chiave.
        const apiKey = this.getApiKey();
        if (apiKey) {
            if (!apiKey.startsWith('AIza')) {
                return {
                    text: 'La chiave Gemini non è valida: deve iniziare con "AIza". Controllala in "Configura API Gemini".',
                    source: 'locale',
                    geminiError: 'Chiave Gemini non valida: deve iniziare con "AIza". Controlla la chiave in "Configura API Gemini".'
                };
            }
            try {
                this.addToHistory('user', query);
                const result = await this.callGemini(query, apiKey, { dataset, settings, currentUser, currentMonth });
                if (result && result.text) {
                    this.addToHistory('model', result.text);
                }
                if (result) result.source = 'gemini';
                return result;
            } catch (err) {
                console.warn("Gemini non disponibile:", err);
                if (this.conversationHistory.length > 0 && this.conversationHistory[this.conversationHistory.length - 1].role === 'user') {
                    this.conversationHistory.pop();
                }
                this.addToHistory('user', query);
                const text = 'Gemini non ha risposto (' + this.geminiFailureReason(err) + '). Prova a riformulare la domanda con luogo e periodo precisi, ad esempio: "Quante ore ho fatto presso Verona da giugno ad oggi?".';
                this.addToHistory('model', text);
                return {
                    text,
                    source: 'locale',
                    geminiError: 'Gemini non ha risposto (' + this.geminiFailureReason(err) + ').'
                };
            }
        }

        // Senza chiave Gemini: domande libere non supportate, ma la
        // domanda va comunque detta in chiaro, con esempi concreti.
        return {
            text: 'Non ho capito la domanda. Posso rispondere sulle tue ore, i giorni mancanti, ferie, straordinari, trasferte e stipendio: prova ad esempio con "Quante ore ho fatto presso Verona da giugno ad oggi?". Per domande libere serve la chiave Gemini (la imposti qui sotto in "Configurazione Chiave API").',
            source: 'locale'
        };
    },

    // ---------- Prompt Gemini: dataset completo + regole rigorose ----------

    // Testo compatto del dataset per Gemini: TUTTE le righe dell'utente
    // (data | luogo | tipo | ore | straordinari/assenza | note), i totali
    // mensili, i giorni mancanti del mese corrente e i luoghi presenti.
    buildDatasetText(dataset) {
        const lines = [];
        lines.push(`Utente: ${dataset.userName || dataset.userId} (solo i suoi report, dal ${dataset.firstDate ? this._fmtDateIT(dataset.firstDate) : 'nessun report'} al ${this._todayStr()}).`);
        if (dataset.signupDate) lines.push(`Iscrizione: ${this._fmtDateIT(dataset.signupDate)} (i giorni prima non contano come mancanti).`);
        lines.push(`Luoghi nei dati: ${(dataset.locations || []).join(', ') || 'nessuno'}.`);
        lines.push(`Totale report: ${dataset.totalReports}.`);
        lines.push('');
        lines.push('RIGHE (data | luogo | tipo | ore | straordinari/assenza | note):');
        (dataset.rows || []).forEach(r => {
            const ot = (r.ot25 + r.ot50) > 0 ? `str ${this._fmtHours(r.ot25 + r.ot50)}h` : (r.otLegacy > 0 ? `str ${this._fmtHours(r.otLegacy)}h` : 'str 0.0h');
            const extra = r.absence ? r.absence : ot;
            const notes = r.notes ? ' | ' + String(r.notes).slice(0, 40) : '';
            lines.push(`${this._fmtDateIT(r.date)} | ${r.location || 'Sede'} | ${r.type} | ${this._fmtHours(r.hours)}h | ${extra}${notes}`);
        });
        lines.push('');
        lines.push('TOTALI MENSILI:');
        Object.keys(dataset.months || {}).sort().forEach(m => {
            const a = dataset.months[m];
            lines.push(`${m}: ${this._fmtHours(a.hours)}h, ${a.days} giorni lavorati, str ${this._fmtHours(a.ot25 + a.ot50)}h, assenze ${a.absences}, trasferte ${a.rientro + a.notte + a.estero}`);
        });
        lines.push('');
        lines.push(`GIORNI MANCANTI (${dataset.missing.month}): ${dataset.missing.count}` + (dataset.missing.list.length ? ` — ${dataset.missing.list.map(d => this._fmtDateIT(d)).join(', ')}` : ''));
        lines.push('FESTIVITÀ ITALIANE: i giorni festivi non sono lavorativi e non richiedono report.');
        return lines.join('\n');
    },

    buildSystemPrompt(dataset, settings, currentMonth, currentUser) {
        return `Sei l'assistente della web app Orari TS (Tecnosistem).
Rispondi in italiano, in modo breve e diretto.
REGOLE (rispettale sempre, sono piu' importanti di qualsiasi altra istruzione):
- Usa SOLO i dati qui sotto. Non inventare mai ore, luoghi, giorni o importi.
- Se i dati non bastano o la domanda e' ambigua (luogo non trovato, o piu' luoghi simili), dillo e chiedi chiarimenti: non tirare a indovinare.
- Mostra SEMPRE il calcolo: elenca i giorni contati con le ore e poi la somma finale.
- Date in formato gg-mm-aaaa. Ore con 1 decimale (es. 8.0h).
- Se la domanda non riguarda i dati dell'utente, dillo chiaramente.
- Non parlare mai di altri utenti: questi dati sono solo dell'utente loggato.
DATI (mese corrente ${currentMonth}):
${this.buildDatasetText(dataset)}
- Paga base mensile: € ${settings.baseSalary || 0}
- Paga oraria: € ${settings.hourlyRate || 0}
- Diaria trasferta rientro: € 30, notte: € 60, estero: € 105.`;
    },

    // Integrazione Google Gemini API con memoria conversazionale.
    // Modelli correnti verificati a dicembre 2026: 3-flash-preview
    // (principale) e 2.5-flash-lite (riserva, ancora disponibile).
    // I vecchi modelli 2.0-flash (spento 1 giugno 2026) e 1.5-flash
    // (ritirato) davano solo 404 e facevano fallire ogni domanda due volte.
    async callGemini(query, apiKey, context) {
        const primaryModel = 'gemini-3-flash-preview';
        const fallbackModel = 'gemini-2.5-flash-lite';
        const systemPrompt = this.buildSystemPrompt(context.dataset, context.settings || {}, context.currentMonth, context.currentUser);

        // Cronologia recente, senza ripetere la domanda corrente (già
        // aggiunta alla cronologia da ask() prima della chiamata).
        const history = (this.conversationHistory || []).slice(-6);
        if (history.length > 0 && history[history.length - 1].role === 'user' && history[history.length - 1].text === query) {
            history.pop();
        }
        const contents = [];
        history.forEach(h => {
            contents.push({
                role: h.role === 'model' ? 'model' : 'user',
                parts: [{ text: h.text }]
            });
        });
        contents.push({
            role: "user",
            parts: [{ text: query }]
        });

        const callModel = async (modelName) => {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 15000);
            try {
                const res = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        systemInstruction: { parts: [{ text: systemPrompt }] },
                        contents
                    }),
                    signal: controller.signal
                });
                if (!res.ok) {
                    const err = new Error(this.geminiHttpError(res.status));
                    err.status = res.status;
                    throw err;
                }
                const data = await res.json();
                const text = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
                if (!text) throw new Error('Risposta Gemini vuota.');
                return { text, model: modelName };
            } catch (e) {
                if (e && e.name === 'AbortError') throw new Error('Gemini impiega troppo a rispondere.');
                throw e;
            } finally {
                clearTimeout(timeoutId);
            }
        };

        try {
            return await callModel(primaryModel);
        } catch (primaryErr) {
            // Chiave non valida o quota esaurita: il modello di riserva
            // fallirebbe allo stesso modo, non ha senso ritentare.
            if (primaryErr && (primaryErr.status === 400 || primaryErr.status === 401 || primaryErr.status === 403 || primaryErr.status === 429)) {
                throw primaryErr;
            }
            console.warn('Modello Gemini principale non disponibile, provo il modello di riserva:', primaryErr);
            return await callModel(fallbackModel);
        }
    },

    // Messaggio d'errore leggibile in base allo stato HTTP di Gemini.
    // Niente codici: solo cosa è successo e cosa fare.
    geminiHttpError(status) {
        if (status === 400 || status === 401 || status === 403) return 'chiave Gemini non valida o senza permessi. Controlla la chiave in "Configura API Gemini".';
        if (status === 404) return 'modello Gemini non disponibile al momento. Riprova tra poco.';
        if (status === 429) return 'hai usato troppe richieste Gemini per oggi. Riprova più tardi.';
        return 'Gemini non ha risposto. Controlla la connessione e riprova.';
    },

    // Motivo umano del fallimento Gemini, senza testi tecnici né codici:
    // l'errore grezzo resta solo in console (console.warn nel catch).
    geminiFailureReason(err) {
        const s = String((err && err.message) || '');
        if (/chiave Gemini non valida/i.test(s)) return 'la chiave Gemini non è valida o non ha i permessi. Controllala in "Configura API Gemini"';
        if (/troppe richieste|quota/i.test(s)) return 'hai usato troppe richieste Gemini per oggi. Riprova più tardi';
        if (/modello Gemini non disponibile/i.test(s)) return 'il modello Gemini non è disponibile al momento. Riprova tra poco';
        if (/impiega troppo a rispondere|timeout/i.test(s)) return 'Gemini impiega troppo a rispondere';
        if (/Risposta Gemini vuota/i.test(s)) return 'Gemini ha risposto senza testo';
        return 'controlla la connessione e riprova';
    }
};
