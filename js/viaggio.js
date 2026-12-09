// --- Viaggio trasferta estero: partenza/arrivo con fuso orario ---
// Il report normale ha una sola data e solo ora inizio/fine, senza fuso:
// un viaggio che parte la sera e arriva il giorno dopo in un altro
// continente non si poteva segnare giusto. Qui l'utente inserisce
// partenza e arrivo con l'ora del posto in cui si trova; il modulo
// converte tutto sullo stesso riferimento, calcola le ore totali di
// viaggio e le divide da sola sui giorni toccati (ore fino a mezzanotte
// sul primo giorno, resto sul secondo, ecc.). I giorni sono quelli del
// fuso di partenza (di solito l'Italia, la base di Fabio): e' il
// riferimento che usano anche report e stipendio.
// Il fuso serve SOLO per il viaggio: dal giorno dopo si torna a segnare
// le ore normalmente, senza fusi. I report normali (sede, rientro,
// notte) non cambiano: il viaggio compare solo per trasferta estero.
// Le ore divise diventano un report normale per ogni giorno toccato
// (stesso tipo trasferta_estero, cosi' diaria e stipendio le contano
// come sempre). I dati del viaggio sono campi del report salvati sul
// cloud come gli altri dati (colonne travelid/traveldep/travelarr nel
// foglio Reports, dopo il deploy dello script Google): il locale resta
// solo appoggio temporaneo in attesa di sincronizzazione, e alla
// sincronizzazione i dati viaggio locali vengono conservati finche'
// il cloud non li restituisce. Il dettaglio del viaggio resta scritto
// anche nelle note, leggibile subito da chiunque apra il report.

const Viaggio = {
    // Fusi comuni con citta' di riferimento. L'etichetta mostra
    // l'offset rispetto all'Italia per la data scelta (ora legale
    // compresa), cosi' chi viaggia capisce al volo la differenza.
    // 'custom' = altro fuso, indicato come differenza in ore rispetto
    // all'Italia (es. +7 o -6, anche mezze ore).
    ZONES: [
        ['Europe/Rome', 'Roma / Italia'],
        ['Europe/London', 'Londra (Regno Unito)'],
        ['Europe/Paris', 'Parigi (Francia)'],
        ['Europe/Berlin', 'Berlino (Germania)'],
        ['Europe/Madrid', 'Madrid (Spagna)'],
        ['Europe/Athens', 'Atene (Grecia)'],
        ['Europe/Moscow', 'Mosca (Russia)'],
        ['Africa/Cairo', 'Il Cairo (Egitto)'],
        ['Africa/Johannesburg', 'Johannesburg (Sudafrica)'],
        ['Asia/Dubai', 'Dubai (Emirati Arabi)'],
        ['Asia/Kolkata', 'Mumbai (India)'],
        ['Asia/Dhaka', 'Dacca (Bangladesh)'],
        ['Asia/Bangkok', 'Bangkok (Thailandia)'],
        ['Asia/Singapore', 'Singapore'],
        ['Asia/Shanghai', 'Shanghai (Cina)'],
        ['Asia/Tokyo', 'Tokyo (Giappone)'],
        ['Asia/Seoul', 'Seul (Corea)'],
        ['Australia/Sydney', 'Sydney (Australia)'],
        ['Pacific/Auckland', 'Auckland (Nuova Zelanda)'],
        ['America/New_York', 'New York (USA, costa est)'],
        ['America/New_York', 'Boston (USA, costa est)'],
        ['America/New_York', 'Virginia (USA, costa est)'],
        ['America/Chicago', 'Chicago (USA, centro)'],
        ['America/Chicago', 'St. Louis (USA, centro)'],
        ['America/Denver', 'Denver (USA, montagna)'],
        ['America/Los_Angeles', 'Los Angeles (USA, costa ovest)'],
        ['America/Toronto', 'Toronto (Canada)'],
        ['America/Mexico_City', 'Citta\u2019 del Messico (Messico)'],
        ['America/Sao_Paulo', 'San Paolo (Brasile)'],
        ['America/Buenos_Aires', 'Buenos Aires (Argentina)'],
        ['America/Lima', 'Lima (Peru)']
    ],

    MAX_TRAVEL_HOURS: 7 * 24, // un viaggio non puo' durare piu' di 7 giorni

    // Offset in minuti di un fuso rispetto a UTC, in un dato istante.
    offsetMinutes(zone, utcMs) {
        const dtf = new Intl.DateTimeFormat('en-US', {
            timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
        });
        const parts = dtf.formatToParts(new Date(utcMs));
        const get = t => Number(parts.find(p => p.type === t).value);
        const asUTC = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
        return Math.round((asUTC - utcMs) / 60000);
    },

    // Offset in minuti di un fuso rispetto all'Italia, in un dato istante.
    offsetVsItalyMinutes(zone, utcMs) {
        return this.offsetMinutes(zone, utcMs) - this.offsetMinutes('Europe/Rome', utcMs);
    },

    // Converte data+ora locali in un fuso in millisecondi UTC.
    // tz: nome IANA ('Europe/Rome') oppure 'custom:<ore vs Italia>'.
    localToUtcMs(dateStr, timeStr, tz) {
        const [y, mo, d] = dateStr.split('-').map(Number);
        const [h, mi] = timeStr.split(':').map(Number);
        const wallAsUTC = Date.UTC(y, mo - 1, d, h, mi);
        let off;
        if (typeof tz === 'string' && tz.indexOf('custom:') === 0) {
            const diffH = parseFloat(tz.slice(7)) || 0;
            off = this.offsetMinutes('Europe/Rome', wallAsUTC) + diffH * 60;
        } else {
            off = this.offsetMinutes(tz || 'Europe/Rome', wallAsUTC);
            // Seconda passata: l'offset va valutato all'istante reale, non a quello presunto.
            off = this.offsetMinutes(tz || 'Europe/Rome', wallAsUTC - off * 60000);
        }
        return wallAsUTC - off * 60000;
    },

    // Converte millisecondi UTC in data/ora del muro in un fuso.
    utcToWall(utcMs, zone) {
        const dtf = new Intl.DateTimeFormat('en-CA', {
            timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
        });
        const parts = dtf.formatToParts(new Date(utcMs));
        const get = t => parts.find(p => p.type === t).value;
        return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
    },

    // Etichetta leggibile di un fuso per la data scelta.
    zoneLabel(zone, dateStr) {
        const name = (this.ZONES.find(z => z[0] === zone) || [])[1] || zone;
        const refMs = dateStr ? Date.UTC(...dateStr.split('-').map((v, i) => i === 1 ? Number(v) - 1 : Number(v)), 12) : Date.now();
        const off = this.offsetMinutes(zone, refMs);
        const vsIt = this.offsetVsItalyMinutes(zone, refMs);
        const sign = n => (n >= 0 ? '+' : '\u2212') + Math.abs(n);
        const fmtH = mins => {
            const a = Math.abs(mins);
            const hh = Math.floor(a / 60);
            const mm = a % 60;
            return (mins < 0 ? '\u2212' : '+') + hh + (mm ? ':' + String(mm).padStart(2, '0') : '');
        };
        let vsTxt;
        if (vsIt === 0) vsTxt = 'stessa ora dell\u2019Italia';
        else if (vsIt > 0) vsTxt = Math.abs(vsIt) % 60 ? `${(vsIt / 60).toString().replace('.', ',')} ore avanti rispetto all\u2019Italia` : `${vsIt / 60} ore avanti rispetto all\u2019Italia`;
        else vsTxt = Math.abs(vsIt) % 60 ? `${(Math.abs(vsIt) / 60).toString().replace('.', ',')} ore indietro rispetto all\u2019Italia` : `${Math.abs(vsIt) / 60} ore indietro rispetto all\u2019Italia`;
        return `${name} \u2014 UTC${fmtH(off)} (${vsTxt})`;
    },

    // Opzioni <option> per la select dei fusi, con offset aggiornati alla data.
    zoneOptionsHTML(dateStr, selected) {
        let html = '<option value="" disabled>Seleziona il fuso orario</option>';
        for (const [zone] of this.ZONES) {
            const sel = zone === selected ? ' selected' : '';
            html += `<option value="${zone}"${sel}>${this.zoneLabel(zone, dateStr)}</option>`;
        }
        const selC = selected === 'custom' ? ' selected' : '';
        html += `<option value="custom"${selC}>Altro fuso\u2026 (differenza in ore rispetto all\u2019Italia)</option>`;
        return html;
    },

    // Nome breve del fuso per le note (es. 'Roma', 'New York', '+7h vs Italia').
    zoneShort(tz) {
        if (typeof tz === 'string' && tz.indexOf('custom:') === 0) {
            const diff = parseFloat(tz.slice(7)) || 0;
            return (diff >= 0 ? '+' : '') + String(diff).replace('.', ',') + 'h rispetto all\u2019Italia';
        }
        return ((this.ZONES.find(z => z[0] === tz) || [])[1] || tz || '').split(' (')[0];
    },

    // Valida partenza/arrivo. Ritorna { ok, error } oppure { ok, depUtc, arrUtc }.
    validate(dep, arr) {
        if (!dep || !dep.date || !dep.time || !dep.tz) return { ok: false, error: 'Inserisci data, ora e fuso della partenza.' };
        if (!arr || !arr.date || !arr.time || !arr.tz) return { ok: false, error: 'Inserisci data, ora e fuso dell\u2019arrivo.' };
        const depUtc = this.localToUtcMs(dep.date, dep.time, dep.tz);
        const arrUtc = this.localToUtcMs(arr.date, arr.time, arr.tz);
        if (isNaN(depUtc) || isNaN(arrUtc)) return { ok: false, error: 'Data o ora del viaggio non valide.' };
        if (arrUtc <= depUtc) return { ok: false, error: 'L\u2019arrivo deve essere dopo la partenza (controlla data, ora e fuso).' };
        if ((arrUtc - depUtc) > this.MAX_TRAVEL_HOURS * 3600000) return { ok: false, error: 'Il viaggio non puo\u2019 durare piu\u2019 di 7 giorni.' };
        return { ok: true, depUtc, arrUtc };
    },

    // Divide il viaggio in fette giornaliere nel fuso di partenza.
    // Ogni fetta: { date, startTime, endTime, hours, overtime25, overtime50 }.
    // endTime '23:59' quando la fetta arriva a mezzanotte (le ore totali
    // sono quelle esatte della fetta, non 23:59 meno inizio).
    split(dep, arr) {
        const v = this.validate(dep, arr);
        if (!v.ok) return { ok: false, error: v.error };
        const depZone = (typeof dep.tz === 'string' && dep.tz.indexOf('custom:') === 0) ? 'Europe/Rome' : dep.tz;
        const slices = [];
        let dayStartWall = this.utcToWall(v.depUtc, depZone).date;
        for (;;) {
            const [y, mo, d] = dayStartWall.split('-').map(Number);
            const dayStartUtc = this.localToUtcMs(dayStartWall, '00:00', depZone);
            const nextDay = new Date(Date.UTC(y, mo - 1, d) + 24 * 3600000);
            const nextStr = `${nextDay.getUTCFullYear()}-${String(nextDay.getUTCMonth() + 1).padStart(2, '0')}-${String(nextDay.getUTCDate()).padStart(2, '0')}`;
            const nextStartUtc = this.localToUtcMs(nextStr, '00:00', depZone);
            const sUtc = Math.max(v.depUtc, dayStartUtc);
            const eUtc = Math.min(v.arrUtc, nextStartUtc);
            if (eUtc > sUtc) {
                const startWall = this.utcToWall(sUtc, depZone);
                const endWall = this.utcToWall(eUtc, depZone);
                const hours = (eUtc - sUtc) / 3600000;
                const isWeekend = [0, 6].includes(new Date(y, mo - 1, d).getDay());
                slices.push({
                    date: dayStartWall,
                    startTime: startWall.time,
                    endTime: eUtc === nextStartUtc ? '23:59' : endWall.time,
                    hours: Math.round(hours * 100) / 100,
                    overtime25: isWeekend ? 0 : Math.max(0, Math.round((hours - 8) * 100) / 100),
                    overtime50: isWeekend ? Math.round(hours * 100) / 100 : 0
                });
            }
            if (nextStartUtc >= v.arrUtc) break;
            dayStartWall = nextStr;
        }
        const totalHours = Math.round(slices.reduce((a, s) => a + s.hours, 0) * 100) / 100;
        return { ok: true, depUtc: v.depUtc, arrUtc: v.arrUtc, slices, totalHours };
    },

    // Testo breve per il riepilogo live nel form.
    summaryText(dep, arr) {
        const r = this.split(dep, arr);
        if (!r.ok) return { ok: false, error: r.error };
        const fmtDate = ds => {
            const [y, m, d] = ds.split('-').map(Number);
            return `${d}/${m}/${y}`;
        };
        const fmtH = h => String(h).replace('.', ',');
        const parts = r.slices.map(s => `${fmtH(s.hours)}h il ${fmtDate(s.date)}`).join(' + ');
        return {
            ok: true,
            text: `Viaggio: ${fmtH(r.totalHours)} ore totali \u2014 ${parts} (ore italiane)`,
            totalHours: r.totalHours,
            slices: r.slices
        };
    },

    // Riga breve da aggiungere alle note del report, cosi' il viaggio
    // resta leggibile anche dopo la sincronizzazione cloud. Corta di
    // proposito: nel PDF la colonna Note e' stretta e la riga lunga
    // usciva dal riquadro. Senza emoji: jsPDF misura male la loro
    // larghezza e il testo non va a capo.
    notesLine(dep, arr, totalHours) {
        const fmtDate = ds => {
            const [y, m, d] = ds.split('-').map(Number);
            return `${d}/${m}`;
        };
        // Per i fusi personalizzati zoneShort restituisce
        // '+7h rispetto all'Italia': qui basta '+7h'. 'Roma / Italia'
        // diventa 'Roma': nella nota corta basta la citta'.
        const shortZone = tz => this.zoneShort(tz).replace(/h rispetto all.?Italia.*$/, 'h').split(' /')[0];
        return `Viaggio ${fmtDate(dep.date)} ${dep.time} ${shortZone(dep.tz)} \u2192 ${fmtDate(arr.date)} ${arr.time} ${shortZone(arr.tz)} (${String(totalHours).replace('.', ',')}h)`;
    }
};

if (typeof window !== 'undefined') window.Viaggio = Viaggio;
if (typeof module !== 'undefined' && module.exports) module.exports = Viaggio;
