
import { Store } from './store.js';
import { API } from './api.js';
import { Auth } from './auth.js';
import { AI } from './ai.js';

// --- Helper: Generate Time Options ---
const generateTimeOptions = (selected = '') => {
    let options = '<option value="" disabled selected>--:--</option>'; // Default empty
    for (let h = 0; h < 24; h++) {
        for (let m of ['00', '30']) {
            const time = `${h.toString().padStart(2, '0')}:${m}`;
            const isSelected = time === selected ? 'selected' : '';
            options += `<option value="${time}" ${isSelected}>${time}</option>`;
        }
    }
    return options;
};

// --- View Components ---

const Views = {
    home: () => `
        <div class="fade-in">
            <!-- Dynamic Dashboard (Header, Stats, Alert, Quote) -->
            <div id="home-dashboard">
                <div class="text-center" style="padding: 20px 0;">
                    <i class="ph ph-spinner ph-spin text-gold" style="font-size:2rem;"></i>
                </div>
            </div>

                        

            <div class="nav-grid">
                <button class="btn btn-nav" onclick="app.navigate('report')">
                    <i class="ph ph-note-pencil"></i>
                    <span>Nuovo Report</span>
                </button>
                <button class="btn btn-nav" onclick="app.navigate('history')">
                    <i class="ph ph-clock-counter-clockwise"></i>
                    <span>Storico Interventi</span>
                </button>
                <button class="btn btn-nav" onclick="app.navigate('salary')">
                    <i class="ph ph-money"></i>
                    <span>Stipendio</span>
                </button>
                <button class="btn btn-nav" onclick="app.navigate('contacts')">
                    <i class="ph ph-address-book"></i>
                    <span>Rubrica</span>
                </button>
            </div>
        </div>
    `,

    report: () => `
        <div class="fade-in">
            <button class="btn btn-back" onclick="app.navigate('home')">
                <i class="ph ph-arrow-left"></i> Indietro
            </button>
            <h2 class="text-center text-gold mt-4 mb-4" id="report-title">Nuovo Report</h2>
            
            <form id="report-form" onsubmit="app.handleReportSubmit(event)">
                <input type="hidden" name="id" id="field-id"> <!-- Hidden ID for edits -->
                
                <div class="card">
                    <div class="form-group text-center">
                        <label>Data</label>
                        <input type="date" name="date" required id="field-date" onchange="app.onReportDateChange()">
                        <div id="festivita-hint" style="font-size:0.85rem; margin-top:6px; min-height:1.2em;"></div>
                    </div>

                    <div class="form-group">
                        <label>Tipo di Lavoro</label>
                        <select name="type" id="field-type" onchange="app.handleTypeChange(this.value)" required>
                            <option value="" disabled selected>-- Seleziona Tipo --</option>
                            <option value="sede">In Sede</option>
                            <option value="trasferta_rientro">Trasferta con Rientro</option>
                            <option value="trasferta_notte">Trasferta con Pernottamento</option>
                            <option value="trasferta_estero">Trasferta Estero</option>
                        </select>
                    </div>

                    <!-- Viaggio trasferta estero: solo per questo tipo, e solo quando serve -->
                    <div id="travel-box" style="display:none;">
                        <div class="form-group checkbox-wrapper">
                            <input type="checkbox" id="field-travel-mode">
                            <label for="field-travel-mode">✈️ Viaggio che attraversa giorni o fusi orari</label>
                        </div>
                        <div id="travel-fields" style="display:none;">
                            <p class="text-muted" style="font-size:0.85rem; margin:0 0 10px;">Scrivi partenza e arrivo con l'ora del posto in cui ti trovi: l'app calcola le ore e le divide da sola sui giorni. Il fuso serve solo per questo viaggio.</p>
                            <div class="form-group">
                                <label>Partenza</label>
                                <div class="field-row" style="margin-bottom:8px;">
                                    <input type="date" id="field-dep-date" style="flex:1;">
                                    <select id="field-dep-time">${generateTimeOptions()}</select>
                                </div>
                                <select id="field-dep-tz"></select>
                                <input type="number" id="field-dep-tz-custom" step="0.5" min="-12" max="14" placeholder="Differenza in ore rispetto all'Italia (es. +7 o -6)" style="display:none; margin-top:8px;">
                            </div>
                            <div class="form-group">
                                <label>Arrivo</label>
                                <div class="field-row" style="margin-bottom:8px;">
                                    <input type="date" id="field-arr-date" style="flex:1;">
                                    <select id="field-arr-time">${generateTimeOptions()}</select>
                                </div>
                                <select id="field-arr-tz"></select>
                                <input type="number" id="field-arr-tz-custom" step="0.5" min="-12" max="14" placeholder="Differenza in ore rispetto all'Italia (es. +7 o -6)" style="display:none; margin-top:8px;">
                            </div>
                            <div id="travel-summary" class="text-gold" style="font-size:0.9rem; min-height:1.2em;"></div>
                        </div>
                    </div>

                    <div class="form-group">
                        <label>Assenza</label>
                        <select name="absence" id="field-absence">
                            <option value="">Nessuna</option>
                            <option value="ferie">Ferie</option>
                            <option value="malattia">Malattia</option>
                            <option value="permesso">Permesso</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label>Orari (Step 30 min)</label>
                        <div class="field-row">
                            <select name="startTime" id="field-start" required>${generateTimeOptions()}</select>
                            <select name="endTime" id="field-end" required>${generateTimeOptions()}</select>
                        </div>
                    </div>

                    <div class="form-group checkbox-wrapper">
                        <input type="checkbox" name="lunchBreak" id="field-lunch">
                        <label for="field-lunch">Pausa Mensa (1h)</label>
                    </div>

                    <div class="form-group">
                        <label>Luogo Intervento</label>
                        <input type="text" name="location" id="field-location" list="contacts-list" placeholder="Cerca azienda..." autocomplete="off">
                        <datalist id="contacts-list"></datalist>
                    </div>

                    <div class="form-group">
                        <label>Note</label>
                        <textarea name="notes" rows="3" id="field-notes"></textarea>
                    </div>
                </div>

                <div class="card">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                        <span>Ore Totali:</span>
                        <span id="calc-total" class="text-gold">0h</span>
                    </div>
                    <div style="display: flex; justify-content: space-between;">
                        <span>Straordinari:</span>
                        <div id="calc-overtime" class="text-gold" style="text-align:right;">0h</div>
                    </div>
                </div>
                <!-- Hidden OT Fields -->
                <input type="hidden" name="overtime25" id="field-ot25" value="0">
                <input type="hidden" name="overtime50" id="field-ot50" value="0">

                <button type="submit" class="btn btn-primary" id="save-btn">
                    <i class="ph ph-floppy-disk"></i> Salva Report
                </button>
            </form>
        </div>
    `,

    contacts: () => `
        <div class="fade-in">
            <button class="btn btn-back" onclick="app.navigate('home')">
                <i class="ph ph-arrow-left"></i> Indietro
            </button>
            <h2 class="text-center text-gold mt-4 mb-4">Rubrica</h2>

            <div class="card" id="contact-form-card">
                <h3 style="margin-bottom:15px; font-size:1rem;" id="contact-form-title">Nuovo Contatto</h3>
                <form onsubmit="app.handleContactSubmit(event)" id="contact-form">
                    <input type="hidden" name="id" id="contact-id">
                    <div class="form-group">
                        <input type="text" name="company" id="contact-company" placeholder="Azienda" required>
                    </div>
                    <!-- Split Address -->
                    <div style="display:grid; grid-template-columns: 2fr 1fr; gap:10px;">
                        <div class="form-group">
                            <input type="text" name="street" id="contact-street" placeholder="Via/Piazza">
                        </div>
                         <div class="form-group">
                            <input type="text" name="number" id="contact-number" placeholder="N°">
                        </div>
                    </div>
                    <div class="form-group">
                        <input type="text" name="city" id="contact-city" placeholder="Città">
                    </div>
                    
                    <div class="form-group">
                        <input type="text" name="person" id="contact-person" placeholder="Referente">
                    </div>
                    <div class="form-group">
                        <input type="tel" name="phone" id="contact-phone" placeholder="Telefono">
                    </div>
                    <div style="display:flex; gap:10px;">
                         <button type="submit" class="btn btn-primary" style="flex:1;">Salva</button>
                         <button type="button" class="btn hidden" id="contact-cancel-edit" onclick="app.cancelContactEdit()">Annulla</button>
                    </div>
                </form>
            </div>

            <div id="contacts-list-view">
                <!-- Rendered by JS -->
            </div>
        </div>
    `,

    history: () => {
        const currentMonth = new Date().toISOString().slice(0, 7);
        return `
        <div class="fade-in">
             <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px; min-width:0;">
                <!-- Pulsante Indietro centrato (11 dic 2026, richiesta Fabio):
                     prima la riga era space-between con un solo figlio e il
                     pulsante finiva di lato. Solo vista Storico. -->
                <div style="display:flex; justify-content:center; align-items:center;">
                    <button class="btn btn-back" onclick="app.navigate('home')">
                        <i class="ph ph-arrow-left"></i> Indietro
                    </button>
                </div>

                <!-- Report PDF: stessa grafica, stessi colori, stessa identita' del resto dell'app -->
                <div class="card">
                    <h3 class="text-gold" style="margin:0 0 4px;"><i class="ph ph-file-pdf"></i> Report PDF</h3>
                    <p class="text-muted" style="font-size:0.85rem; margin:0 0 14px;">Scarica il riepilogo dei report o invialo ad Amministrazione.</p>
                    <div class="form-group">
                        <label>Mese</label>
                        <input type="month" id="export-month" value="${currentMonth}" onchange="app.onExportMonthChange(this.value)">
                    </div>
                    <div style="display:flex; flex-direction:column; gap:10px;">
                        <button class="btn btn-primary" onclick="app.exportPDF('month')">
                            <i class="ph ph-file-pdf"></i> Scarica PDF del mese
                        </button>
                        <button class="btn btn-primary" onclick="app.sendPDFViaEmail('month')">
                            <i class="ph ph-envelope-simple"></i> Invia ad Amministrazione
                        </button>
                        <button class="btn btn-secondary" onclick="app.exportPDF('year')">
                            <i class="ph ph-calendar"></i> Scarica PDF dell'anno
                        </button>
                    </div>
                </div>
            </div>
            <h2 class="text-center text-gold mt-2 mb-4">Storico</h2>
            <!-- Interruttore Lista / Calendario (12 dic 2026, anteprima
                 approvata): la lista resta la vista principale e
                 predefinita, il calendario mensile e' una vista in piu'. -->
            <div class="history-view-toggle" role="tablist" aria-label="Vista Storico">
                <button type="button" id="history-toggle-lista" class="history-toggle-btn active" onclick="app.setHistoryViewMode('lista')">
                    <i class="ph ph-list"></i> Lista
                </button>
                <button type="button" id="history-toggle-calendario" class="history-toggle-btn" onclick="app.setHistoryViewMode('calendario')">
                    <i class="ph ph-calendar"></i> Calendario
                </button>
            </div>
            <div id="history-list">
                <!-- Rendered JS -->
            </div>
            <div id="history-calendar" style="display:none;">
                <!-- Rendered JS: calendario mensile + dettaglio giorno -->
            </div>
            <div id="pagination-controls" style="display:none; justify-content:center; align-items:center; gap:8px; margin-top:20px; padding:10px 0;"></div>
        </div>
        `;
    },

    salary: () => `
        <div class="fade-in">
             <button class="btn btn-back" onclick="app.navigate('home')">
                <i class="ph ph-arrow-left"></i> Indietro
            </button>
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <h2 class="text-gold mt-4 mb-4">Stipendio</h2>
                <div style="display:flex; gap:10px;">
                    <button class="btn btn-icon-only" onclick="app.toggleAnnual()" title="Vista Annuale">
                        <i class="ph ph-calendar"></i>
                    </button>
                    <button class="btn btn-icon-only" onclick="app.toggleSettings()">
                        <i class="ph ph-gear"></i>
                    </button>
                </div>
            </div>

            
            <!-- Saldo ferie/permessi (12 dic 2026, richiesta Fabio):
                 riquadro nella pagina Stipendio; i campi di inserimento
                 sono nelle impostazioni qui sopra (ingranaggio). -->
            <div id="leave-balance"></div>

            <div class="card" id="salary-month-picker-card" style="display:flex; flex-direction:column; align-items:center;">
                <input type="month" id="salary-month" style="margin-bottom:15px; width:100%; max-width:250px; font-size:1.1rem; padding:10px;" onchange="app.renderSalary(this.value)">
                
                <div id="salary-stats">
                    <p class="text-center text-muted"><i class="ph ph-spinner ph-spin"></i> Caricamento...</p>
                </div>
            </div>

            <!-- Settings Modal (Hidden by default) -->
            <div id="settings-modal" class="card hidden" style="position:absolute; top:80px; left:20px; right:20px; z-index:50; box-shadow: 0 10px 50px rgba(0,0,0,0.5);">
                 <h3>Impostazioni</h3>
                 <p style="font-size:0.8rem; color:#aaa; margin-bottom:10px;">Modifica i valori per il mese selezionato.</p>
                 <form onsubmit="app.saveSettings(event)" style="margin-top:15px;">
                    <div class="form-group"><label>Paga Base (€)</label><input type="number" name="baseSalary" step="0.01"></div>
                    <div class="form-group"><label>Paga Oraria (€)</label><input type="number" name="hourlyRate" step="0.01"></div>
                    <div class="form-group"><label>Indennità Rientro (€)</label><input type="number" name="allowanceReturn" step="0.01"></div>
                    <div class="form-group"><label>Indennità Notte (€)</label><input type="number" name="allowanceOvernight" step="0.01"></div>
                    <div class="form-group"><label>Indennità Estero (€)</label><input type="number" name="allowanceForeign" step="0.01"></div>

                    <div class="form-group">
                        <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                            <input type="checkbox" name="hasDependentSpouse"> Coniuge a carico
                        </label>
                        <small style="font-size:0.75rem; color:var(--text-muted);">Detrazione per coniuge fiscalmente a carico (TUIR art. 12: coniuge non separato con reddito annuo fino a 2.840,51 €). Viene applicata nel calcolo del netto.</small>
                    </div>

                    <div class="form-group" style="border-top:1px solid rgba(255,255,255,0.1); margin-top:10px; padding-top:10px;">
                        <label>Notifiche</label>
                        <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                            <input type="checkbox" name="reminderReport18"> Promemoria report
                        </label>
                        <div class="form-group" style="margin-top:8px;"><label>Orario promemoria</label><input type="time" name="reminderTime" value="18:00" step="60" min="06:00" max="22:59"></div>
                        <small style="font-size:0.75rem; color:var(--text-muted);">All'orario scelto (default 18:00) dei giorni lavorativi ti ricorda di compilare il report, solo se non l'hai ancora fatto. L'orario è personale e si salva sul cloud. Tocca la notifica per aprire la compilazione. Su iPhone le notifiche arrivano solo se aggiungi Orari TS alla schermata Home.</small>
                        <div id="push-status" style="font-size:0.75rem; color:var(--text-muted); margin-top:6px;"></div>
                        <button type="button" class="btn btn-sm" onclick="app.enablePushNotifications()" style="margin-top:6px; width:auto;">Attiva notifiche</button>
                    </div>

                    <div class="form-group" style="border-top:1px solid rgba(255,255,255,0.1); margin-top:10px; padding-top:10px;">
                        <label>Ferie e permessi (saldo in questa pagina)</label>
                        <small style="font-size:0.75rem; color:var(--text-muted); display:block; margin-bottom:8px;">Inserisci le ore già accantonate e il mese a cui si riferiscono: il riquadro in questa pagina calcola le ore residue (accantonate + maturate − usate nei report). Le ore maturate al mese sono valori di partenza modificabili: correggili se il tuo contratto ne prevede altri.</small>
                        <div class="form-group"><label>Ore ferie già accantonate</label><input type="number" name="vacationInitialHours" step="0.01" min="0" placeholder="es. 80"></div>
                        <div class="form-group"><label>Ore permessi già accantonate</label><input type="number" name="permitInitialHours" step="0.01" min="0" placeholder="es. 24"></div>
                        <div class="form-group"><label>Mese di riferimento</label><input type="month" name="leaveBalanceStartMonth"></div>
                        <div class="form-group"><label>Ore ferie maturate al mese</label><input type="number" name="vacationAccrualMonthly" step="0.01" min="0"></div>
                        <div class="form-group"><label>Ore permessi maturate al mese</label><input type="number" name="permitAccrualMonthly" step="0.01" min="0"></div>
                        <div class="form-group"><label>Ferie anno precedente (residuo AP cedolino)</label><input type="number" name="vacationPrevYearHours" step="0.01" min="0" placeholder="es. 40"></div>
                        <div class="form-group"><label>Permessi anno precedente (residuo AP cedolino)</label><input type="number" name="permitPrevYearHours" step="0.01" min="0" placeholder="es. 51,50"></div>
                        <small style="font-size:0.75rem; color:var(--text-muted); display:block;">Come nel cedolino: Residuo AP + Maturato anno corrente - Goduto = Saldo. Il residuo AP &egrave; gi&agrave; dentro le ore accantonate, non si somma una seconda volta.</small>
                    </div>

                    <div class="form-group" style="border-top:1px solid rgba(255,255,255,0.1); margin-top:10px; padding-top:10px;">
                        <label>Busta paga (netto più simile al cedolino)</label>
                        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; margin-top:6px;">
                            <input type="checkbox" name="pensionFund" onchange="app.togglePensionRate(this.checked)"> Fondo pensione (COMETA)
                        </label>
                        <small style="font-size:0.75rem; color:var(--text-muted);">Contributo volontario trattenuto in busta: percentuale sulla paga base più indennità trasferta e festività non godute. È deducibile dall'imponibile IRPEF (fino a 5.164,57 €/anno).</small>
                        <div class="form-group" id="pension-rate-group"><label>Percentuale fondo pensione (%)</label><input type="number" name="pensionFundRate" step="0.01" min="0" max="100" placeholder="es. 2"></div>
                        <div class="form-group"><label>Di cui patto di non concorrenza (già incluso nel lordo) (€)</label><input type="number" name="nonCompeteAmount" step="0.01" min="0" placeholder="es. 500"></div>
                        <small style="font-size:0.75rem; color:var(--text-muted); display:block; margin-bottom:8px;">Serve per le festività non godute: quando una festa nazionale cade di domenica, l'app aggiunge una giornaliera (paga base meno patto, diviso 26), come in busta paga.</small>
                        <div class="form-group"><label>Addizionale regionale anno precedente (totale annuo) (€)</label><input type="number" name="addRegionaleAnnua" step="0.01" min="0" placeholder="vuoto = stima"></div>
                        <div class="form-group"><label>Addizionale comunale anno precedente (totale annuo) (€)</label><input type="number" name="addComunaleAnnua" step="0.01" min="0" placeholder="vuoto = stima"></div>
                        <small style="font-size:0.75rem; color:var(--text-muted);">Come in busta paga: il totale dell'anno precedente viene diviso in 11 rate (gennaio–novembre, dicembre zero). Se lasci vuoto o zero, l'app usa la stima sull'anno in corso.</small>
                    </div>

                    <div class="form-group">
                        <label>Comune di residenza (addizionale comunale IRPEF)</label>
                        <div style="display:flex; gap:8px;">
                            <input type="text" name="comune" id="salary-comune" placeholder="es. Azzano Mella" autocomplete="off" style="flex:1;">
                            <button type="button" class="btn" onclick="app.lookupComune()" style="width:auto; white-space:nowrap;">Cerca aliquota</button>
                        </div>
                        <div id="comune-results" style="margin-top:6px;"></div>
                        <small style="font-size:0.75rem; color:var(--text-muted);">Aliquote ufficiali del Dipartimento delle Finanze (elenchi addizionale comunale IRPEF, aggiornati quotidianamente). Se il Comune non ha ancora pubblicato l'aliquota dell'anno in corso, viene proposta l'ultima nota, con l'anno indicato. Se il Comune non si trova, inserisci l'aliquota a mano.</small>
                    </div>
                    <div class="form-group"><label>Aliquota addizionale comunale (%)</label><input type="number" name="addComunaleAliquota" id="salary-addcom-aliquota" step="0.01" min="0" max="1.2"></div>
                    <div class="form-group"><label>Soglia esenzione comunale (€, 0 = nessuna)</label><input type="number" name="addComunaleEsenzione" id="salary-addcom-esente" step="0.01" min="0"></div>
                    <input type="hidden" name="addComunaleScaglioni" id="salary-addcom-scaglioni">
                    <input type="hidden" name="addComunaleAnno" id="salary-addcom-anno">
                    
                    <div style="display:flex; gap:10px; margin-top:20px;">
                        <button type="button" class="btn" onclick="app.toggleSettings()">Chiudi</button>
                        <button type="submit" class="btn btn-primary">Salva Mese</button>
                    </div>
                 </form>
            </div>
        </div>
    `,

    login: () => `
        <div class="fade-in auth-wrapper">
            <div class="login-hero">
                <button type="button" class="login-logo-btn" onclick="app.restartTitleAnimation()" title="Rigioca l'animazione" aria-label="Logo Orari TS, tocca per far ripartire l'animazione della scritta">
                    <img src="img/icon-512.png" alt="Orari TS" class="login-logo">
                </button>
                <p class="login-tagline">Orari, trasferte e report di lavoro: tutto in un unico posto, anche in viaggio.</p>
            </div>
            <div class="auth-card">
                <div class="auth-header">
                    <h2>Bentornato</h2>
                    <p>Accedi con il tuo account per compilare il report di oggi.</p>
                </div>

                <form onsubmit="app.handleLoginSubmit(event)">
                    <div class="form-group">
                        <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Username</label>
                        <input type="text" id="login-identifier" required placeholder="es. nome.cognome" autocomplete="username" style="font-size:1rem; padding:12px;">
                        <small style="font-size:0.75rem; color:var(--text-muted); margin-top:4px; display:block;">Lo username va in minuscolo</small>
                    </div>


                    <div class="form-group">
                        <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Password</label>
                        <div class="input-password-wrapper">
                            <input type="password" id="login-password" required placeholder="Inserisci password" autocomplete="current-password" style="font-size:1rem; padding:12px;">
                            <button type="button" class="btn-toggle-pwd" onclick="app.togglePasswordVisibility('login-password', this)">
                                <i class="ph ph-eye"></i>
                            </button>
                        </div>
                        <div style="display:flex; justify-content:flex-end; margin-top:6px;">
                            <button type="button" onclick="app.showResetPasswordRequestModal()" style="background:none; border:none; color:var(--primary); font-size:0.82rem; cursor:pointer; text-decoration:underline; padding:0;">Hai dimenticato la password?</button>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary" style="margin-top:16px; padding:14px; font-size:1rem;">
                        <i class="ph ph-sign-in"></i> Accedi
                    </button>
                </form>

                <div style="text-align:center; margin-top:22px; padding-top:16px; border-top:1px solid rgba(255,255,255,0.08);">
                    <span style="font-size:0.85rem; color:var(--text-muted);">Non hai ancora un account?</span><br>
                    <button type="button" class="btn btn-sm" style="background:none; border:none; color:var(--primary); font-size:0.9rem; font-weight:600; text-decoration:underline; cursor:pointer; padding:6px; margin-top:4px;" onclick="app.navigate('register')">
                        Crea un nuovo account utente
                    </button>
                </div>
            </div>

            <div class="login-quote">
                <div class="quote-label">Frase del giorno</div>
                <p id="daily-quote" class="quote-text">"Caricamento ispirazione..."</p>
                <div id="quote-author" class="quote-author"></div>
            </div>
        </div>
    `,

    register: () => `
        <div class="fade-in auth-wrapper">
            <div class="auth-card">
                <div class="auth-header">
                    <div style="font-size:2.4rem; color:var(--primary); margin-bottom:8px;">
                        <i class="ph ph-user-plus"></i>
                    </div>
                    <h2>Nuovo Utente</h2>
                    <p>Registra un profilo personale su Orari TS</p>
                </div>

                <form onsubmit="app.handleRegisterSubmit(event)">
                    <div class="form-group">
                        <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Nome e Cognome</label>
                        <input type="text" id="reg-name" required placeholder="es. Mario Rossi" autocomplete="name" style="font-size:1rem; padding:12px;">
                    </div>

                    <div class="form-group">
                        <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Username (generato automaticamente)</label>
                        <input type="text" id="reg-username" readonly style="font-size:1rem; padding:12px; background:#f8fafc; color:#64748b; cursor:not-allowed;">
                        <small style="font-size:0.75rem; color:var(--text-muted); margin-top:3px;">Basato sul tuo nome e cognome</small>
                    </div>

                    <div class="form-group">
                        <label style="font-size:0.85rem; color:var(--text-muted); display:block; margin-bottom:6px;">Password</label>
                        <div class="input-password-wrapper">
                            <input type="password" id="reg-password" required placeholder="Scegli una password" autocomplete="new-password" style="font-size:1rem; padding:12px;">
                            <button type="button" class="btn-toggle-pwd" onclick="app.togglePasswordVisibility('reg-password', this)">
                                <i class="ph ph-eye"></i>
                            </button>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary" style="margin-top:16px; padding:14px; font-size:1rem;">
                        <i class="ph ph-check"></i> Registrati e Accedi
                    </button>
                </form>

                <div style="text-align:center; margin-top:20px; padding-top:14px; border-top:1px solid rgba(255,255,255,0.08);">
                    <button type="button" class="btn btn-back" onclick="app.navigate('login')">
                        ← Hai già un account? Torna al Login
                    </button>
                </div>
            </div>
        </div>
    `
};

// --- Main App Logic ---

class App {
    constructor() {
        this.root = document.getElementById('main-content');
        this.currentView = 'home';
        this.editReportId = null;
        this.showAnnual = false;
        // Storico: la lista resta la vista principale e predefinita;
        // il calendario mensile e' una vista in piu' (12 dic 2026,
        // anteprima approvata da Fabio). La scelta vale per la sessione:
        // a ogni riavvio dell'app si riparte dalla lista.
        this.historyViewMode = 'lista';
        this.historyCalMonth = null;    // 'yyyy-MM' mostrato nel calendario
        this.historyCalSelected = null; // 'yyyy-MM-dd' selezionato
        this.init();
    }

    // Atmosfera natalizia (opzione 3 scelta da Fabio 16 dic 2026):
    // neve discreta + lucine in testata, solo 1-25 dicembre (ora
    // Europe/Rome), ogni anno; dal 26 dicembre sparisce da sola.
    // Niente tocchi bloccati (pointer-events none), sotto l'interfaccia,
    // titolo/tricolore invariati, pausa a scheda nascosta e niente
    // movimento con prefers-reduced-motion.
    // Augurio di Capodanno: overlay discreto + fuochi d'artificio alla
    // prima apertura dal 1 gennaio in poi (anche l'8 gennaio),
    // una volta l'anno per utente/dispositivo,
    // si chiude col pulsante o da solo dopo 10 secondi. Niente push
    // a mezzanotte.
    initNewYearGreeting() {
        try {
            const year = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric' }).format(new Date());
            // Visto una volta l'anno per utente su questo dispositivo
            // (chiave namespaced come le altre dell'app; il cloud
            // richiederebbe una colonna backend dedicata).
            let key = 'test_tecnosistem_newyear_' + year;
            try { if (window.Store && Store.getUserKey) key = Store.getUserKey(key); } catch (e) { /* chiave base */ }
            try { if (localStorage.getItem(key) === '1') return; localStorage.setItem(key, '1'); } catch (e) { /* mostra comunque */ }
            if (document.getElementById('newyear-greeting')) return;
            const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const overlay = document.createElement('div');
            overlay.id = 'newyear-greeting';
            overlay.innerHTML = '<div class="newyear-card"><div class="newyear-emoji" aria-hidden="true">🎆</div>'
                + '<h2>Buon ' + year + '!</h2><p>Auguri di buon anno da Orari TS.</p>'
                + '<button type="button" class="btn btn-primary">Grazie!</button></div>';
            document.body.appendChild(overlay);
            // Fuochi d'artificio canvas dietro la card (scelta Fabio
            // 16 dic 2026): scoppi multipli finche' l'augurio e'
            // aperto (~10s o chiusura), pointer-events none,
            // niente fuochi con prefers-reduced-motion.
            let fwStop = null;
            const close = () => { if (fwStop) fwStop(); overlay.remove(); };
            overlay.querySelector('button').addEventListener('click', close);
            setTimeout(close, 10000);
            if (!reduced) {
                const canvas = document.createElement('canvas');
                canvas.id = 'newyear-fireworks';
                canvas.setAttribute('aria-hidden', 'true');
                overlay.insertBefore(canvas, overlay.firstChild);
                const ctx = canvas.getContext('2d');
                const colors = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#ffd700'];
                let parts = [], raf = 0, timer = 0, stopped = false;
                canvas.width = window.innerWidth; canvas.height = window.innerHeight;
                const burst = () => {
                    const x = 40 + Math.random() * Math.max(canvas.width - 80, 40);
                    const y = 60 + Math.random() * Math.max(canvas.height * 0.45, 60);
                    const c = colors[Math.floor(Math.random() * colors.length)];
                    for (let i = 0; i < 44; i++) {
                        const a = Math.random() * Math.PI * 2;
                        const v = 0.7 + Math.random() * 2.6;
                        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c });
                    }
                };
                burst(); burst();
                timer = setInterval(burst, 850);
                const loop = () => {
                    if (stopped) return;
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    parts = parts.filter(pt => pt.life > 0);
                    for (const pt of parts) {
                        pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.025; pt.life -= 0.011;
                        ctx.globalAlpha = Math.max(pt.life, 0);
                        ctx.fillStyle = pt.c;
                        ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.1, 0, 7); ctx.fill();
                    }
                    ctx.globalAlpha = 1;
                    raf = requestAnimationFrame(loop);
                };
                loop();
                fwStop = () => { stopped = true; clearInterval(timer); cancelAnimationFrame(raf); };
            }
        } catch (e) { /* augurio facoltativo */ }
    }

    initChristmas() {
        try {
            const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
            const month = Number(parts.find(x => x.type === 'month').value);
            const day = Number(parts.find(x => x.type === 'day').value);
            // Capodanno: augurio in-app alla prima apertura del 1 gennaio
            // (niente push a mezzanotte: non svegliamo nessuno).
            if (month === 1) { this.initNewYearGreeting(); return; } // prima apertura dal 1 gennaio (anche l'8), una volta l'anno
            if (month !== 12 || day < 1 || day > 25) return;
            if (document.getElementById('christmas-snow')) return;
            // Slitta con le renne SOLO il 25 dicembre (scelta Fabio
            // 16 dic 2026, al posto del cappellino): attraversa il
            // cielo della testata con la luna, loop ~9s, senza
            // bloccare tocchi. Reduced-motion: ferma/nascosta via CSS.
            if (day === 25) {
                const headerEl = document.querySelector('.app-header');
                if (headerEl && !headerEl.querySelector('.christmas-sleigh-wrap')) {
                    const deer = (x) => '<g transform="translate(' + x + ',0)">'
                        + '<ellipse cx="18" cy="26" rx="13" ry="7" fill="#020617"/>'
                        + '<circle cx="32" cy="19" r="5" fill="#020617"/>'
                        + '<path d="M34 15 L38 5 M38 5 L42 8 M38 5 L36 0 M31 14 L29 5 M29 5 L25 7" stroke="#020617" stroke-width="2" fill="none" stroke-linecap="round"/>'
                        + '<path d="M10 31 L5 40 M14 32 L13 41 M24 32 L28 40 M27 31 L33 38" stroke="#020617" stroke-width="3" stroke-linecap="round"/>'
                        + '<circle cx="36" cy="20" r="1.8" fill="#ff5252"/></g>';
                    const wrap = document.createElement('div');
                    wrap.className = 'christmas-sleigh-wrap';
                    wrap.setAttribute('aria-hidden', 'true');
                    wrap.innerHTML = '<span class="christmas-moon"></span>'
                        + '<svg class="christmas-sleigh" viewBox="0 0 190 56">' + deer(118) + deer(78)
                        + '<path d="M74 30 L58 34" stroke="#020617" stroke-width="2.5"/>'
                        + '<path d="M8 30 Q10 44 30 44 L54 44 Q62 44 60 32 L56 24 L18 24 Q8 24 8 30Z" fill="#b91c1c"/>'
                        + '<path d="M4 48 Q30 54 62 48" stroke="#f5c542" stroke-width="3" fill="none" stroke-linecap="round"/>'
                        + '<circle cx="34" cy="16" r="7" fill="#fcd9b8"/>'
                        + '<path d="M26 14 Q34 2 44 10 L40 16Z" fill="#d62828"/><circle cx="44" cy="10" r="3" fill="#fff"/>'
                        + '<path d="M24 24 Q26 12 38 14 Q46 16 44 26Z" fill="#d62828"/>'
                        + '<path d="M38 24 Q48 20 54 26" stroke="#d62828" stroke-width="5" fill="none" stroke-linecap="round"/>'
                        + '<rect x="12" y="16" width="12" height="10" rx="2" fill="#f5c542"/></svg>';
                    headerEl.appendChild(wrap);
                }
            }
            const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            // Lucine colorate in cima alla testata.
            const header = document.querySelector('.app-header');
            if (header) {
                const lights = document.createElement('div');
                lights.className = 'christmas-lights';
                lights.setAttribute('aria-hidden', 'true');
                const colors = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6'];
                for (let i = 0; i < 18; i++) {
                    const bulb = document.createElement('span');
                    bulb.style.background = colors[i % colors.length];
                    bulb.style.color = colors[i % colors.length];
                    bulb.style.animationDelay = (i * 0.18) + 's';
                    lights.appendChild(bulb);
                }
                header.appendChild(lights);
            }
            if (reduced) return; // lucine statiche, niente neve in movimento
            const snow = document.createElement('div');
            snow.id = 'christmas-snow';
            snow.setAttribute('aria-hidden', 'true');
            for (let i = 0; i < 22; i++) {
                const flake = document.createElement('span');
                const size = 2 + Math.random() * 3;
                flake.style.left = (Math.random() * 100) + '%';
                flake.style.width = size + 'px';
                flake.style.height = size + 'px';
                flake.style.opacity = String(0.35 + Math.random() * 0.45);
                flake.style.animationDuration = (9 + Math.random() * 9) + 's';
                flake.style.animationDelay = (-Math.random() * 18) + 's';
                flake.style.setProperty('--drift', ((Math.random() * 40) - 20) + 'px');
                snow.appendChild(flake);
            }
            document.body.appendChild(snow);
            document.addEventListener('visibilitychange', () => {
                snow.classList.toggle('christmas-paused', document.hidden);
            });
        } catch (e) { /* atmosfera facoltativa: mai bloccare l'app */ }
    }

    async init() {
        console.log('[init] Starting initialization...');
        this.initChristmas();

        // Controllo aggiornamenti (banner poco invasivo se c'e' una
        // versione nuova online; mai ricarica automatica). Non blocca
        // l'avvio: gira in sottofondo.
        try {
            if (window.UpdateCheck && typeof window.UpdateCheck.init === 'function') {
                window.UpdateCheck.init();
            }
        } catch (e) { console.warn('UpdateCheck init fallito:', e); }

        await Auth.init();
        window.auth = Auth;

        const currentUser = Auth.getCurrentUser();
        console.log('[init] Current user:', currentUser?.id, currentUser?.isPrimary);
        this.updateAuthUI(currentUser);
        this.initChristmas(); // augurio Capodanno con chiave per-utente dopo login

        if (!currentUser) {
            console.log('[init] No current user, navigating to login');
            this.navigate('login');
            return;
        }

        this.navigate('home');

        // Deep link dalla notifica del promemoria (es. ?open=report&date=2026-12-09):
        // apre direttamente la compilazione del report di quel giorno.
        try {
            const params = new URLSearchParams(window.location.search);
            if (params.get('open') === 'report') {
                const d = params.get('date');
                this.navigate('report', d ? { date: d } : null);
            }
        } catch (e) { /* ignora: resta la home */ }

        this.updateCloudStatus();

        // Promemoria report ore 18:00 (registra il service worker e
        // programma il controllo; non fa nulla se il promemoria e' spento).
        try {
            if (window.PushReminder && typeof window.PushReminder.init === 'function') {
                window.PushReminder.init();
            }
        } catch (e) { console.warn('PushReminder init fallito:', e); }

        // Auto-sync on start
        console.log("[init] Auto-syncing data...");
        const localUsers = Auth.getUsers();
        console.log('[init] Local users before sync:', localUsers.length);

        this.fetchWeather();
        await this.sync();

        const syncedUsers = Auth.getUsers();
        console.log('[init] Local users after sync:', syncedUsers.length);
    }

    navigate(viewName, params = null) {
        const currentUser = Auth.getCurrentUser();
        if (!currentUser && viewName !== 'login' && viewName !== 'register') {
            this.navigate('login');
            return;
        }

        if (!Views[viewName]) return;
        this.currentView = viewName;
        // Animazione Tricolore sul titolo solo in home (dopo il login):
        // il body porta la classe view-home solo in quella vista.
        document.body.classList.toggle('view-home', viewName === 'home');
        // Restyling login (bozza approvata): sfondo blu morbido, logo
        // grande e titolo Tricolore solo nella vista login.
        document.body.classList.toggle('view-login', viewName === 'login');
        // Testata unificata dopo il login (11 dic 2026, richiesta Fabio):
        // il body porta la classe view-app in tutte le viste dopo il login
        // (home, report, storico, stipendio, rubrica), cosi' il titolo
        // TECNOSISTEM ha ovunque lo stesso trattamento della home
        // (Tricolore, stacco ridotto, abbassamento 10px). Login e
        // registrazione esclusi: il login resta con login-shine.
        document.body.classList.toggle('view-app', viewName !== 'login' && viewName !== 'register');
        this.root.innerHTML = Views[viewName]();

        // Transizione dolce tra le schermate (rispetta prefers-reduced-motion via CSS)
        this.root.classList.remove('view-enter');
        void this.root.offsetWidth;
        this.root.classList.add('view-enter');
        this.renderLastSync();

        // Post-render lifecycle
        if (viewName === 'home') this.renderHomeDashboard();
        // Frase del giorno anche nella pagina di login (stesso servizio
        // della home: QuoteService, online, tradotta in italiano).
        if (viewName === 'login') this.loadQuote();
        if (viewName === 'report') this.initReportForm(params);
        if (viewName === 'contacts') this.renderContacts();
        if (viewName === 'history') this.renderHistory();
        if (viewName === 'salary') this.renderSalary(new Date().toISOString().slice(0, 7));
        if (viewName === 'register') this.initRegisterForm();
    }

    // Tocco sulla testata: torna in cima (11 dic 2026, richiesta Fabio).
    // Su iPhone il tocco sulla barra dell'ora non arriva all'app: il body
    // ha overflow:hidden e a scorrere e' <main>, quindi il gesto di sistema
    // non ha niente da far scorrere. La testata fa la stessa cosa: un tocco
    // sulla barra in alto riporta <main> in cima con scorrimento morbido.
    // I tocchi sui pulsanti (AI, meteo, cloud, badge utente) e sul logo
    // mantengono il loro comportamento e non fanno scorrere.
    onHeaderTap(event) {
        if (event.target.closest('.header-actions, .logo-area')) return;
        this.scrollMainToTop();
    }

    // Tocco sul logo: comportamento iPhone (11 dic 2026, richiesta Fabio).
    // Se la pagina e' scesa, il primo tocco riporta in cima RESTANDO nella
    // pagina corrente (in home e in tutte le altre viste: Report, Storico,
    // Stipendio, Rubrica, ecc.); solo quando si e' gia' in cima il logo
    // porta in home come prima. Prima il tocco andava in home anche con la
    // pagina scesa, e Fabio si ritrovava cambiata pagina invece che in cima.
    onLogoTap() {
        const main = document.getElementById('main-content');
        if (main && main.scrollTop > 10) {
            this.scrollMainToTop();
        } else {
            this.navigate('home');
        }
    }

    scrollMainToTop() {
        const main = document.getElementById('main-content');
        if (main) main.scrollTo({ top: 0, behavior: 'smooth' });
    }

    updateAuthUI(user) {
        const userBadge = document.getElementById('user-header-badge');
        const userNameSpan = document.getElementById('user-header-name');
        const footer = document.getElementById('app-footer');

        if (user) {
            if (userBadge) {
                userBadge.style.display = 'flex';
                if (userNameSpan) userNameSpan.textContent = user.name ? user.name.split(' ')[0] : user.username;
                userBadge.title = `${user.name || user.username} (${user.email || user.username})`;
            }
            if (footer) {
                footer.textContent = user.isPrimary ? 'Fabio Sandrini' : (user.name || 'Tecnosistem');
            }
        } else {
            if (userBadge) userBadge.style.display = 'none';
            if (footer) footer.textContent = 'Tecnosistem';
        }
    }

    // Toccare il logo nella pagina di login fa ripartire l'animazione
    // Tricolore della scritta (come nella bozza approvata).
    restartTitleAnimation() {
        const h1 = document.querySelector('.logo-area h1');
        if (!h1) return;
        h1.style.animation = 'none';
        void h1.offsetWidth;
        h1.style.animation = '';
    }

    togglePasswordVisibility(inputId, btn) {
        const input = document.getElementById(inputId);
        if (!input) return;
        const isPwd = input.type === 'password';
        input.type = isPwd ? 'text' : 'password';
        const icon = btn.querySelector('i');
        if (icon) {
            icon.className = isPwd ? 'ph ph-eye-slash' : 'ph ph-eye';
        }
    }

    initRegisterForm() {
        const nameInput = document.getElementById('reg-name');
        const usernameInput = document.getElementById('reg-username');
        if (!nameInput || !usernameInput) return;

        const updateUsername = (name) => {
            const nameParts = (name || '').trim().toLowerCase().split(/\s+/);
            const username = nameParts.length > 1
                ? `${nameParts[0]}.${nameParts.slice(-1)[0]}`
                : nameParts[0] || '';
            usernameInput.value = username;
        };

        nameInput.addEventListener('input', (e) => updateUsername(e.target.value));
        updateUsername(nameInput.value);
    }

    async handleLoginSubmit(event) {
        event.preventDefault();
        const submitBtn = event.target?.querySelector('button[type="submit"]');
        // Anti doppio clic: se e' gia' in corso, ignora l'invio ripetuto.
        if (submitBtn && submitBtn.dataset.loading === '1') return;
        // Feedback immediato: il pulsante mostra subito che il clic e' stato preso
        // mentre la sincronizzazione cloud (lenta) e' in corso.
        this.setButtonLoading(submitBtn, true, 'Accesso in corso…');
        try {
            const identifier = document.getElementById('login-identifier')?.value;
            const password = document.getElementById('login-password')?.value;

            const res = await Auth.login(identifier, password);
            if (!res.success) {
                this.showToast(res.error, 'error');
                return;
            }

            Store.init();
            this.updateAuthUI(res.user);
            this.navigate('home');
            // Accesso con password temporanea: chiede subito di scegliere
            // una password personale (modale obbligatoria).
            if (res.user && res.user.needsPasswordChange) {
                this.showChangePasswordModal({ mandatory: true, currentPassword: password });
            }
            // Login silenzioso: niente toast di benvenuto, lo stato resta solo sull'icona cloud.
            this.sync();
        } finally {
            // Riabilita sempre il pulsante, anche in caso di errore.
            this.setButtonLoading(submitBtn, false);
        }
    }

    async handleRegisterSubmit(event) {
        event.preventDefault();
        let name = document.getElementById('reg-name')?.value;
        const password = document.getElementById('reg-password')?.value;

        // Capitalizza il nome: prima lettera maiuscola di ogni parola
        if (name) {
            name = name.trim().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
        }

        // Genera automaticamente username e email dal nome
        const nameParts = name.toLowerCase().split(/\s+/);
        const username = nameParts.length > 1
            ? `${nameParts[0]}.${nameParts.slice(-1)[0]}`
            : nameParts[0] || `user_${Date.now()}`;
        const email = `${username}@tecnosistem.com`;

        const res = await Auth.register({ name, username, email, password });
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        Store.init();
        this.updateAuthUI(res.user);
        this.navigate('home');
        // Registrazione silenziosa: niente toast di benvenuto, lo stato resta solo sull'icona cloud.
        this.sync();

        // Per nuovi utenti, avvia la configurazione guidata parametri stipendio (default 0)
        this.showSalaryOnboardingModal(res.user);
    }

    async handleFastLogin(username, password) {
        const res = await Auth.login(username, password);
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        Store.init();
        this.updateAuthUI(res.user);
        this.navigate('home');
        // Accesso con password temporanea: chiede subito di scegliere
        // una password personale (modale obbligatoria).
        if (res.user && res.user.needsPasswordChange) {
            this.showChangePasswordModal({ mandatory: true, currentPassword: password });
        }
        // Accesso rapido silenzioso: niente toast, lo stato resta solo sull'icona cloud.
        this.sync();

        
    }

    handleLogout() {
        this.closeUserMenu();
        Auth.logout();
        this.updateAuthUI(null);
        this.navigate('login');
        this.showToast('Disconnessione effettuata.', 'info');
    }

    toggleUserMenu() {
        const container = document.getElementById('user-modal-container');
        if (!container) return;

        if (document.getElementById('user-profile-modal-overlay')) {
            this.closeUserMenu();
            return;
        }

        const user = Auth.getCurrentUser();
        if (!user) return;

        let userManagementHtml = '';
        if (user.isPrimary) {
            userManagementHtml = this.renderAdminUsersSection();
        }

        const modalDiv = document.createElement('div');
        modalDiv.id = 'user-profile-modal-overlay';
        modalDiv.className = 'modal-overlay';
        modalDiv.onclick = () => this.closeUserMenu();

        modalDiv.innerHTML = `
            <div class="modal-card fade-in" onclick="event.stopPropagation()">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <i class="ph ph-user-circle text-gold" style="font-size:2rem;"></i>
                        <div style="text-align:left;">
                            <h3 style="margin:0; font-size:1.15rem; color:var(--text); font-weight:700;">${user.name}</h3>
                            <span style="font-size:0.8rem; color:var(--text-muted;">${user.username} ${user.isPrimary ? '★ (Principale)' : ''}</span>
                        </div>
                    </div>
                    <button type="button" class="btn btn-icon-only" style="padding:4px 8px; font-size:1.1rem; background:rgba(255,255,255,0.1);" onclick="app.closeUserMenu()">
                        <i class="ph ph-x"></i>
                    </button>
                </div>

                ${userManagementHtml}

                <!-- Bottone Cambia Password (tutti gli utenti, primario incluso:
                     l'admin deve poter cambiare la propria password senza
                     passare dalla temporanea) -->
                <button type="button" class="btn" style="background:#3b82f6; color:white; width:100%; font-size:0.95rem; font-weight:600; padding:10px; margin-top:12px;" onclick="app.showChangePasswordModal()">
                    <i class="ph ph-key"></i> Cambia Password
                </button>

                <!-- Pulsante Logout -->
                <button type="button" class="btn btn-danger" style="background:#ef4444; color:white; width:100%; font-size:0.95rem; font-weight:600; padding:12px; margin-top:16px;" onclick="app.handleLogout()">
                    <i class="ph ph-sign-out"></i> Disconnetti Account
                </button>
            </div>
        `;

        container.appendChild(modalDiv);

        // Integra gli utenti dal cloud e aggiorna la lista (dopo che il modal è nel DOM)
        if (user.isPrimary) {
            API.fetchUsers().then(cloudUsers => {
                if (cloudUsers && cloudUsers.length > 0) {
                    Auth.mergeCloudUsers(cloudUsers);
                }
                this.refreshAdminUserList();
            }).catch(e => {
                console.warn('Errore sincronizzazione utenti:', e);
                this.refreshAdminUserList();
            });
        }
    }

    closeUserMenu() {
        const modal = document.getElementById('user-profile-modal-overlay');
        if (modal) modal.remove();
    }

    showChangePasswordModal(options = {}) {
        const currentUser = Auth.getCurrentUser();
        if (!currentUser) return;

        // Chiudi il menu corrente
        this.closeUserMenu();

        // Modalita' obbligatoria: dopo un login con password temporanea
        // l'utente deve scegliere una password personale. Niente chiusura
        // cliccando fuori, niente Annulla: solo "Esci" (fa logout; il
        // flag resta attivo e al prossimo accesso la modale riappare).
        const mandatory = options.mandatory === true;
        const currentPassword = options.currentPassword || '';

        const modalDiv = document.createElement('div');
        modalDiv.id = 'change-password-modal-overlay';
        modalDiv.className = 'modal-overlay';
        if (!mandatory) {
            modalDiv.onclick = () => document.getElementById('change-password-modal-overlay')?.remove();
        }

        modalDiv.innerHTML = `
            <div class="modal-card fade-in" onclick="event.stopPropagation()">
                <h3 style="margin:0 0 16px 0; font-size:1.25rem; color:var(--text);">Cambia Password</h3>
                ${mandatory ? `<p style="margin:0 0 16px 0; font-size:0.9rem; color:var(--text-muted);">Hai effettuato l'accesso con una password temporanea: scegli una password personale.</p>` : ''}
                <form onsubmit="app.handleChangePasswordSubmit(event)">
                    <div style="margin-bottom:14px;">
                        <label style="font-size:0.8rem; color:var(--text-muted); display:block; margin-bottom:6px;">Password attuale</label>
                        <input type="password" id="change-pwd-current" required placeholder="Inserisci la password attuale" style="width:100%; padding:10px; border-radius:6px; border:1px solid rgba(255,255,255,0.2);">
                    </div>
                    <div style="margin-bottom:14px;">
                        <label style="font-size:0.8rem; color:var(--text-muted); display:block; margin-bottom:6px;">Nuova password</label>
                        <input type="password" id="change-pwd-new" required placeholder="Inserisci la nuova password" style="width:100%; padding:10px; border-radius:6px; border:1px solid rgba(255,255,255,0.2);" minlength="3">
                    </div>
                    <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:20px;">
                        ${mandatory ? `
                        <button type="button" class="btn" style="padding:8px 16px;" onclick="app.handleMandatoryPasswordExit()">
                            Esci
                        </button>
                        ` : `
                        <button type="button" class="btn" style="padding:8px 16px;" onclick="document.getElementById('change-password-modal-overlay')?.remove()">
                            Annulla
                        </button>
                        `}
                        <button type="submit" class="btn" style="background:#3b82f6; color:white; padding:8px 16px;">
                            Salva Nuova Password
                        </button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modalDiv);

        // Pre-compila la password attuale con quella appena usata al login
        // (impostata via JS, non interpolata nell'HTML, per sicurezza).
        if (currentPassword) {
            const cur = document.getElementById('change-pwd-current');
            if (cur) cur.value = currentPassword;
        }
    }

    // Uscita dalla modale obbligatoria di cambio password: chiude la
    // sessione e torna al login. Il flag needsPasswordChange resta attivo:
    // al prossimo accesso con la temporanea la modale riappare.
    handleMandatoryPasswordExit() {
        document.getElementById('change-password-modal-overlay')?.remove();
        Auth.logout();
        this.updateAuthUI(null);
        this.navigate('login');
    }

    async handleChangePasswordSubmit(event) {
        event.preventDefault();
        const currentPwd = document.getElementById('change-pwd-current')?.value;
        const newPwd = document.getElementById('change-pwd-new')?.value;

        if (!currentPwd || !newPwd || newPwd.length < 3) {
            this.showToast('Inserisci password attuale e nuova (almeno 3 caratteri)', 'error');
            return;
        }

        const res = await Auth.changePassword(currentPwd, newPwd);
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        this.showToast('Password cambiata con successo!', 'success');
        document.getElementById('change-password-modal-overlay')?.remove();
    }

    async refreshAdminUserList() {
        const section = document.getElementById('admin-users-list');
        if (section) section.innerHTML = await this.buildAdminUserRows();
    }

    // Data della richiesta reset in formato italiano, con fallback sui
    // campi vecchi (createdAt / date) e controllo di validità: se nessuna
    // data è valida non mostra mai la scritta "Invalid Date".
    formatResetRequestDate(req) {
        const candidates = [req && req.requestedAt, req && req.createdAt, req && req.date];
        for (const value of candidates) {
            if (value === null || value === undefined || value === '') continue;
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d.toLocaleString('it-IT');
        }
        return 'data non disponibile';
    }

    async buildAdminUserRows() {
        const user = Auth.getCurrentUser();
        const otherUsers = Auth.getUsers().filter(u => !u.isPrimary && (!user || u.id !== user.id));

        // Recupera richieste reset password dal Cloud (visibili su tutti i dispositivi admin)
        // Solo il cloud è la fonte della verità per l'admin - non usare fallback locale che può mostrare dati stale
        let pendingRequests = [];
        if (window.API && typeof window.API.getResetRequests === 'function') {
            try {
                pendingRequests = await window.API.getResetRequests('pending');
            } catch (e) {
                console.warn('Errore fetch reset requests dal cloud:', e);
                // Non usare fallback locale: mostra 0 richieste se il cloud non è disponibile
            }
        }

        let html = '';

        // Sezione Utenti Registrati
        if (otherUsers.length > 0) {
            html += `
                <div style="margin-bottom:16px;">
                    <h4 style="margin:0 0 10px 0; color:var(--text-muted); font-size:0.85rem;">Utenti Registrati (${otherUsers.length})</h4>
            `;

            html += otherUsers.map(u => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid rgba(255,255,255,0.06);">
                    <div style="text-align:left; flex:1; min-width:0; margin-right:8px;">
                        <div style="font-weight:600; font-size:0.88rem; color:var(--text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.name}</div>
                        <div style="font-size:0.75rem; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.email || u.username}</div>
                    </div>
                    <div style="display:flex; gap:6px; flex-shrink:0;">
                        <button type="button" class="btn btn-sm" style="padding:4px 8px; font-size:0.75rem; background:#3b82f6; color:white; width:auto;" onclick="app.adminResetUserPassword('${u.id}', '${(u.name || '').replace(/'/g, "\\'")}')" title="Reimposta Password">
                            <i class="ph ph-key"></i> Reset
                        </button>
                        <button type="button" class="btn btn-sm btn-danger" style="padding:4px 8px; font-size:0.75rem; background:#ef4444; color:white; width:auto;" onclick="app.confirmDeleteUser('${u.id}', '${(u.name || '').replace(/'/g, "\\'")}')" title="Elimina Utente">
                            <i class="ph ph-trash"></i> Elimina
                        </button>
                    </div>
                </div>
            `).join('');

            html += '</div>';
        } else {
            html += '<p style="font-size:0.8rem; color:var(--text-muted); font-style:italic; padding:6px 0;">Nessun altro utente registrato al momento.</p>';
        }

        // Sezione Richieste Reset Password
        if (pendingRequests.length > 0) {
            html += `
                <div style="margin-top:16px; padding-top:16px; border-top:1px solid rgba(255,215,0,0.3);">
                    <h4 style="margin:0 0 10px 0; color:#facc15; font-size:0.85rem; display:flex; align-items:center; gap:6px;">
                        <i class="ph ph-shield-warning"></i> Richieste Reset Password (${pendingRequests.length})
                    </h4>
            `;

            html += pendingRequests.map(req => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid rgba(255,255,255,0.06); background:rgba(250,204,21,0.05); border-radius:8px; margin-bottom:8px;">
                    <div style="text-align:left; flex:1; min-width:0; margin-right:8px;">
                        <div style="font-weight:600; font-size:0.88rem; color:var(--text);">${req.userName}</div>
                        <div style="font-size:0.75rem; color:var(--text-muted);">${req.userEmail || req.username}</div>
                        <div style="font-size:0.7rem; color:var(--text-muted); margin-top:2px;">Richiesta: ${this.formatResetRequestDate(req)}</div>
                    </div>
                    <div style="display:flex; gap:6px; flex-shrink:0;">
                        <button type="button" class="btn btn-sm" style="padding:4px 8px; font-size:0.7rem; background:#facc15; color:#1a1a1a; width:auto;" onclick="app.generateTempPassword('${req.id}', '${req.userId}', '${req.userName}', '${req.userEmail || ''}', '${req.username || ''}')" title="Genera password temporanea">
                            <i class="ph ph-key"></i> Password Temp
                        </button>
                        <button type="button" class="btn btn-sm" style="padding:4px 8px; font-size:0.7rem; background:#22c55e; color:white; width:auto;" onclick="app.markResetRequestDone('${req.id}')" title="Segna come gestita">
                            <i class="ph ph-check"></i> Fatto
                        </button>
                    </div>
                </div>
            `).join('');

            html += '</div>';
        }

        return html;
    }

    renderAdminUsersSection() {
        return `
            <!-- Sezione Amministrazione Utenti Aziendali (Solo Utente Principale) -->
            <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,215,0,0.3); border-radius:12px; padding:14px; margin-bottom:16px; text-align:left;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <i class="ph ph-users-three text-gold" style="font-size:1.25rem;"></i>
                        <span style="font-weight:700; font-size:0.92rem; color:var(--primary);">Gestione Utenti Azienda</span>
                    </div>
                    <span style="font-size:0.75rem; background:rgba(255,215,0,0.2); color:var(--primary); padding:2px 6px; border-radius:4px; font-weight:700;">ADMIN</span>
                </div>
                <p style="font-size:0.76rem; color:var(--text-muted); margin-bottom:10px;">
                    Cancella colleghi non più presenti in azienda, reimposta password o gestisci richieste reset.
                </p>
                <div id="admin-users-list" style="max-height:280px; overflow-y:auto; padding-right:4px;">
                    <p style="font-size:0.8rem; color:var(--text-muted); padding:6px 0;"><i class="ph ph-spinner ph-spin"></i> Sincronizzazione cloud...</p>
                </div>
            </div>
        `;
    }

    async generateTempPassword(requestId, userId, userName, userEmail, username) {
        const tempPwd = 'Temp' + Math.random().toString(36).slice(-6);
        // Usa email o username direttamente dalla richiesta (funziona anche se utente non in localStorage)
        const identifier = userEmail || username || userName;
        const overrideUser = { userId, userName, userEmail, username };
        const res = await Auth.resetPassword(identifier, tempPwd, overrideUser);
        if (res.success) {
            // Chiudi il popup subito dopo aver generato la password
            this.closeUserMenu();
            // Mostra la password per 15 secondi (tempo adequate per leggerla/copiarla)
            this.showToast(`Password temporanea per ${userName}: <strong>${tempPwd}</strong>`, 'success', 15000);
            // Copia negli appunti e mostra conferma
            navigator.clipboard.writeText(tempPwd).then(() => {
                setTimeout(() => this.showToast('Password copiata negli appunti!', 'info', 4000), 500);
            });
            // Segna la richiesta come gestita nel cloud
            if (requestId) {
                await API.updateResetRequest({ id: requestId, status: 'done', handledAt: new Date().toISOString() });
            }
        } else {
            this.showToast(res.error, 'error');
        }
        this.refreshAdminUserList();
    }

    async markResetRequestDone(requestId) {
        // Aggiorna locale
        const localRequests = JSON.parse(localStorage.getItem('test_tecnosistem_reset_requests') || '[]');
        const req = localRequests.find(r => r.id === requestId);
        if (req) {
            req.status = 'done';
            req.handledAt = new Date().toISOString();
            localStorage.setItem('test_tecnosistem_reset_requests', JSON.stringify(localRequests));
        }

        // Aggiorna Cloud (Google Sheets)
        if (window.API && typeof window.API.updateResetRequest === 'function') {
            try {
                await window.API.updateResetRequest({ id: requestId, status: 'done', handledAt: new Date().toISOString() });
            } catch (err) {
                console.warn('Errore aggiornamento richiesta reset su cloud:', err);
            }
        }

        this.showToast('Richiesta segnata come gestita.', 'success');
        this.refreshAdminUserList();
    }

    // --- Weather Logic ---
    async fetchWeather() {
        const container = document.getElementById('weather-header');
        if (!container) return;

        if (!navigator.geolocation) {
            // container.innerHTML = '<span style="font-size:0.8rem; opacity:0.7">No GPS</span>';
            return;
        }

        navigator.geolocation.getCurrentPosition(async position => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            try {
                const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
                const data = await res.json();

                if (data.current_weather) {
                    const temp = Math.round(data.current_weather.temperature);
                    const code = data.current_weather.weathercode;
                    const icon = this.getWeatherIcon(code);

                    container.innerHTML = `
                        <div class="fade-in" style="display:flex; align-items:center; gap:8px;">
                            <i class="${icon}" style="font-size:1.5rem; color:#facc15;"></i>
                            <span style="font-size:1.2rem; font-weight:600;">${temp}°</span>
                        </div>
                    `;
                }
            } catch (e) {
                console.error("Weather error", e);
                container.innerHTML = '<span style="font-size:0.8rem; opacity:0.7">N/A</span>';
            }
        }, err => {
            console.warn("GPS Denied", err);
            container.innerHTML = `<span style="font-size:0.8rem; opacity:0.7">GPS Off</span>`;
        });
    }

    getWeatherIcon(code) {
        // WMO Weather interpretation codes (WW)
        // 0: Clear sky
        // 1, 2, 3: Mainly clear, partly cloudy, and overcast
        // 45, 48: Fog
        // 51-55: Drizzle
        // 61-65: Rain
        // 71-77: Snow
        // 80-82: Rain showers
        // 95-99: Thunderstorm

        if (code === 0) return 'ph ph-sun';
        if (code >= 1 && code <= 3) return 'ph ph-cloud-sun';
        if (code >= 45 && code <= 48) return 'ph ph-cloud-fog';
        if (code >= 51 && code <= 67) return 'ph ph-cloud-rain';
        if (code >= 71 && code <= 77) return 'ph ph-snowflake';
        if (code >= 80 && code <= 82) return 'ph ph-cloud-rain';
        if (code >= 95 && code <= 99) return 'ph ph-cloud-lightning';
        return 'ph ph-sun'; // Default
    }

    // --- Home Dashboard Logic ---
    renderHomeDashboard() {
        const container = document.getElementById('home-dashboard');
        if (!container) return;

        // 1. Date & Greeting
        const now = new Date();
        const options = { weekday: 'long', day: 'numeric', month: 'long' };
        const dateStr = now.toLocaleDateString('it-IT', options);
        const hour = now.getHours();
        let greeting = 'Buongiorno';
        if (hour >= 13) greeting = 'Buon Pomeriggio';
        if (hour >= 18) greeting = 'Buonasera';

        // 2. Local Dates & Reports
        const localYear = now.getFullYear();
        const localMonth = String(now.getMonth() + 1).padStart(2, '0');
        const localDay = String(now.getDate()).padStart(2, '0');
        const todayStr = `${localYear}-${localMonth}-${localDay}`;
        const currentMonthKey = `${localYear}-${localMonth}`;

        const reports = Store.getReports();
        const existingDates = new Set(reports.map(r => r.date).filter(Boolean));

        // Stats (Current Month Hours)
        // Regola Fabio (14 dic 2026): le ferie contano nelle Ore Mese,
        // ma solo quando arriva quel giorno. Report futuri (es. ferie
        // gia' segnata per il 22) esclusi fino alla loro data.
        const monthReports = reports.filter(r => r.date && r.date.startsWith(currentMonthKey) && r.date <= todayStr);
        let totalHours = 0;
        let daysWorked = 0;
        monthReports.forEach(r => {
            totalHours += parseFloat(r.totalHours) || 0;
            if (!r.absence && r.type !== 'Assenza') daysWorked++;
        });

        // 3. Alert Logic (Missing Report for TODAY + PAST WORK DAYS)
        // Giorno lavorativo = lun-ven e non festivo (Festivita, come i
        // weekend: le festivita' italiane non richiedono compilazione).
        const isTodayWorkDay = (typeof Festivita !== 'undefined' && Festivita.isGiornoLavorativo)
            ? Festivita.isGiornoLavorativo(now)
            : (now.getDay() >= 1 && now.getDay() <= 5);
        const isTodayMissing = isTodayWorkDay && !existingDates.has(todayStr);

        // Find missing past workdays (Mon-Fri)
        // Check backwards from yesterday
        let earliestDateStr = null;
        if (reports.length > 0) {
            const sortedDates = reports.map(r => r.date).filter(Boolean).sort();
            if (sortedDates.length > 0) earliestDateStr = sortedDates[0];
        }

        // Non mostrare giorni precedenti all'iscrizione: un utente appena
        // creato non deve compilare giorni prima della registrazione.
        // Se createdAt manca (utenti vecchi), resta il comportamento attuale.
        let signupDateStr = null;
        try {
            const _me = (typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null;
            if (_me && _me.createdAt) {
                const _sd = new Date(_me.createdAt);
                if (!isNaN(_sd.getTime())) {
                    signupDateStr = `${_sd.getFullYear()}-${String(_sd.getMonth() + 1).padStart(2, '0')}-${String(_sd.getDate()).padStart(2, '0')}`;
                }
            }
        } catch (e) { /* createdAt non disponibile: comportamento invariato */ }

        const missingPastDays = [];
        const daysToCheck = (now.getDate() <= 7) ? 14 : Math.min(30, now.getDate());

        for (let i = 1; i <= daysToCheck; i++) {
            const checkD = new Date(localYear, now.getMonth(), now.getDate() - i);
            const cy = checkD.getFullYear();
            const cm = String(checkD.getMonth() + 1).padStart(2, '0');
            const cd = String(checkD.getDate()).padStart(2, '0');
            const dateStrCheck = `${cy}-${cm}-${cd}`;

            // Do not check older than earliest report if outside current month
            if (earliestDateStr && dateStrCheck < earliestDateStr && i > now.getDate()) {
                break;
            }

            // Salta i giorni precedenti all'iscrizione (il ciclo va a ritroso,
            // quindi da qui in poi sono tutti precedenti: si puo' interrompere)
            if (signupDateStr && dateStrCheck < signupDateStr) {
                break;
            }

            // Giorni lavorativi soltanto (lun-ven, festività italiane
            // escluse come i weekend: non richiedono compilazione).
            if (typeof Festivita !== 'undefined' && Festivita.isGiornoLavorativo
                ? Festivita.isGiornoLavorativo(checkD)
                : (checkD.getDay() >= 1 && checkD.getDay() <= 5)) {
                if (!existingDates.has(dateStrCheck)) {
                    const rawWd = checkD.toLocaleDateString('it-IT', { weekday: 'short' });
                    const wdCap = rawWd.charAt(0).toUpperCase() + rawWd.slice(1);
                    missingPastDays.push({
                        date: dateStrCheck,
                        label: `${wdCap} ${cd}/${cm}`,
                        fullLabel: checkD.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })
                    });
                }
            }
        }

        // Build Alert HTML
        let alertHtml = '';
        if (isTodayMissing || missingPastDays.length > 0) {
            let titleText = '';
            let mainActionBtn = '';

            if (isTodayMissing) {
                titleText = 'Non hai ancora compilato il report di oggi.';
                mainActionBtn = `<button type="button" class="alert-action" onclick="event.stopPropagation(); app.navigate('report', { date: '${todayStr}' })">Compila Oggi</button>`;
            } else {
                const count = missingPastDays.length;
                titleText = `Attenzione: manca il report di ${count} giorn${count === 1 ? 'o passato' : 'i passati'}.`;
                mainActionBtn = `<button type="button" class="alert-action" onclick="event.stopPropagation(); app.navigate('report', { date: '${missingPastDays[0].date}' })">Compila</button>`;
            }

            let pastDaysHtml = '';
            if (missingPastDays.length > 0) {
                const pillsHtml = missingPastDays.map(item => `
                    <button type="button" class="missing-day-pill" title="Compila report di ${item.fullLabel}" onclick="event.stopPropagation(); app.navigate('report', { date: '${item.date}' })">
                        <i class="ph ph-calendar-plus"></i>
                        <span>${item.label}</span>
                    </button>
                `).join('');

                pastDaysHtml = `
                <div class="missing-days-section">
                    <div class="missing-days-title">
                        <i class="ph ph-clock-counter-clockwise"></i>
                        <span>${isTodayMissing ? 'Mancano anche report nei giorni passati:' : 'Giorni passati da compilare:'}</span>
                    </div>
                    <div class="missing-days-pills">
                        ${pillsHtml}
                    </div>
                </div>`;
            }

            alertHtml = `
            <div class="alert-box stagger-2" style="flex-direction: column; align-items: stretch; gap: 8px;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%;">
                    <div class="alert-content">
                        <i class="ph ph-warning-circle" style="font-size:1.5rem; flex-shrink:0;"></i>
                        <span>${titleText}</span>
                    </div>
                    ${mainActionBtn}
                </div>
                ${pastDaysHtml}
            </div>`;
        }

        // 4. Quote: la frase del giorno arriva da QuoteService (mirror
        // Quotable, tag Wisdom|Philosophy, frasi corte, una al giorno,
        // mai ripetute).
        // Stessa posizione e stesso stile di prima; solo la sorgente cambia.
        const lastSync = Store.formatLastSync();

        // RENDER
        container.innerHTML = `
            <div class="dashboard-header stagger-1">
                <div class="dashboard-greeting">${greeting}, ${Auth.getCurrentUser() ? (Auth.getCurrentUser().name ? Auth.getCurrentUser().name.split(' ')[0] : Auth.getCurrentUser().username) : 'Fabio'}</div>
                <div class="dashboard-date">${dateStr}</div>
                <div id="last-sync-home" class="last-sync-home" title="${lastSync.title}">${lastSync.text}</div>
            </div>

            ${alertHtml}

            <!-- Stats Row -->
            <div class="stat-card stagger-3">
                <div class="stat-item">
                    <div class="stat-value">${totalHours}h</div>
                    <div class="stat-label">Ore Mese</div>
                </div>
                <div style="width:1px; height:40px; background:rgba(255,255,255,0.1);"></div>
                <div class="stat-item">
                    <div class="stat-value">${daysWorked}</div>
                    <div class="stat-label">Giorni Lav.</div>
                </div>
            </div>

            <!-- Quote Widget (Integrated) -->
            <div class="quote-widget stagger-4">
                <p id="daily-quote" class="quote-text">"Caricamento ispirazione..."</p>
                <div id="quote-author" class="quote-author"></div>
            </div>
        `;

        this.loadQuote();
    }

    // --- Sync Logic ---

    async sync() {
        const btn = document.getElementById('cloud-btn');
        if (btn) btn.classList.add('syncing');
        this.updateCloudStatus('syncing');

        const cloudData = await API.fetchCloudData();
        console.log('[sync] Cloud data received:', cloudData ? {
            users: cloudData?.users?.length,
            reports: cloudData?.reports?.length,
            contacts: cloudData?.contacts?.length
        } : null);

        if (cloudData) {
            Store.mergeCloudData(cloudData);

            // Sincronizzazione riuscita: registra l'orario (resta in
            // localStorage anche dopo aver riaperto l'app) e aggiorna
            // l'etichetta "Ultimo aggiornamento" in header e in home.
            Store.recordSyncTime();
            this.renderLastSync();

            // Se il backend ora distingue gli utenti e c'erano impostazioni
            // stipendio salvate solo in locale, caricale sul cloud.
            if (Store.supportsPerUserSettings() && Store.hasPendingSettings()) {
                this.flushPendingSettings();
            }

            // Sincronizzazione silenziosa: niente toast "Dati Cloud scaricati",
            // lo stato resta solo sull'icona cloud (updateCloudStatus).
            if (this.currentView === 'contacts') this.renderContacts();
            if (this.currentView === 'history') this.renderHistory();
            if (this.currentView === 'salary' && !this.showAnnual) this.renderSalary(document.getElementById('salary-month')?.value);
            // REFRESH HOME TO SHOW NEW QUOTE IMMEDIATELY
            if (this.currentView === 'home') this.loadQuote();
            // Stesso aggiornamento per la frase del giorno in login.
            if (this.currentView === 'login') this.loadQuote();

        } else {
            console.warn("Sync returned null or failed");
        }

        if (btn) btn.classList.remove('syncing');
        this.updateCloudStatus();
    }

    // Carica sul cloud tutte le impostazioni stipendio locali in sospeso
    // (una riga per mese + 'default'), associate all'utente corrente.
    // Da chiamare solo quando il backend distingue gli utenti.
    flushPendingSettings() {
        const all = Store.getAllSettingsRaw ? Store.getAllSettingsRaw() : {};
        Object.keys(all).forEach(m => {
            if ((m === 'default' || /^\d{4}-\d{2}$/.test(m)) && all[m] && typeof all[m] === 'object') {
                // Mai mandare i campi ferie/permessi vuoti: il backend li
                // scriverebbe come 0 azzerando un saldo gia' inserito.
                const row = { ...all[m] };
                ['leaveBalanceStartMonth', 'vacationInitialHours', 'permitInitialHours',
                    'vacationAccrualMonthly', 'permitAccrualMonthly',
                    'vacationPrevYearHours', 'permitPrevYearHours',
                    'pensionFundRate', 'nonCompeteAmount',
                    'addRegionaleAnnua', 'addComunaleAnnua'].forEach(k => {
                    if (row[k] === undefined || row[k] === null || row[k] === '') delete row[k];
                });
                API._post('saveSettings', { month: m, ...row });
            }
        });
        Store.clearPendingSettings();
    }

    updateCloudStatus(forceState) {
        const container = document.getElementById('cloud-status');
        const icon = document.getElementById('cloud-icon');

        // Icona SVG inline (23/12/2026: glifo Phosphor invisibile a
        // sync riuscita): lo stato e' solo il colore del contenitore.
        if (forceState === 'syncing') {
            container.className = 'cloud-indicator syncing';
            return;
        }

        API.checkHealth().then(online => {
            container.className = `cloud-indicator ${online ? 'synced' : 'error'}`;
        });
    }

    // Aggiorna l'etichetta "Ultimo aggiornamento: ore HH:MM" in header
    // (riga sotto le azioni) e in home. Tooltip con data e ora complete;
    // se non c'e' mai stata una sincronizzazione: "Mai sincronizzato".
    renderLastSync() {
        const info = Store.formatLastSync();
        const headerEl = document.getElementById('last-sync-label');
        if (headerEl) {
            headerEl.textContent = info.text;
            headerEl.title = info.title;
        }
        const homeEl = document.getElementById('last-sync-home');
        if (homeEl) {
            homeEl.textContent = info.text;
            homeEl.title = info.title;
        }
    }

    // Feedback immediato sui pulsanti: stato di caricamento + anti doppio clic.
    // Salva il contenuto originale e lo ripristina sempre (successo o errore),
    // cosi' il pulsante non resta mai bloccato.
    setButtonLoading(btn, loading, loadingText) {
        if (!btn) return false;
        if (loading) {
            if (btn.dataset.loading === '1') return false;
            btn.dataset.loading = '1';
            if (btn.dataset.originalHtml === undefined) btn.dataset.originalHtml = btn.innerHTML;
            btn.disabled = true;
            btn.classList.add('btn-loading');
            btn.innerHTML = `<i class="ph ph-circle-notch"></i> ${loadingText || 'Attendere…'}`;
            return true;
        }
        btn.dataset.loading = '0';
        btn.disabled = false;
        btn.classList.remove('btn-loading');
        if (btn.dataset.originalHtml !== undefined) btn.innerHTML = btn.dataset.originalHtml;
        return true;
    }

    showToast(msg, type = 'success', duration = 3000) {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.style.setProperty('position', 'fixed');
            container.style.setProperty('top', '100px');
            container.style.setProperty('z-index', '2147483647');
            container.style.setProperty('display', 'flex');
            container.style.setProperty('flex-direction', 'column');
            container.style.setProperty('align-items', 'center');
            container.style.setProperty('gap', '8px');
            container.style.setProperty('pointer-events', 'none');
            container.style.setProperty('padding', '12px');
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.style.setProperty('pointer-events', 'auto');
        toast.style.setProperty('background', type === 'success' ? '#22c55e' : type === 'info' ? '#3b82f6' : '#ef4444');
        toast.style.setProperty('border-left', '4px solid');
        toast.style.setProperty('padding', '12px 16px');
        toast.style.setProperty('border-radius', '8px');
        toast.style.setProperty('box-shadow', '0 4px 12px rgba(0,0,0,0.15)');
        toast.style.setProperty('font-size', '0.85rem');
        toast.style.setProperty('max-width', '420px');
        toast.style.setProperty('color', 'white');
        const icon = type === 'success' ? 'check-circle' : type === 'info' ? 'info' : 'warning-circle';
        toast.innerHTML = `<i class="ph ph-${icon}"></i> <span>${msg}</span>`;
        container.insertBefore(toast, container.firstChild);
        setTimeout(() => toast.remove(), duration);
    }

    // --- Components logic ---
    // Frase del giorno: QuoteService (mirror Quotable, tag
    // Wisdom|Philosophy, frasi corte filosofiche), tradotta in italiano
    // (MyMemory, poi Google gtx, poi server LanguageApp; ripiego:
    // citazione italiana del cloud). Una frase al giorno, mai ripetuta;
    // se offline resta la frase del giorno precedente; se non ce n'e'
    // nessuna, testo neutro. La frase inglese non viene mai mostrata: si
    // usa solo contentIt.
    async loadQuote() {
        const el = document.getElementById('daily-quote');
        const authorEl = document.getElementById('quote-author');
        if (!el) return;

        el.textContent = '"Caricamento ispirazione..."';
        if (authorEl) authorEl.textContent = '';

        // Se la frase di lavoro tradotta arriva in ritardo (es. traduzione
        // lato server, lenta a freddo), QuoteService avvisa con l'evento
        // 'quote-updated': aggiorna la frase mostrata senza ricaricare.
        if (!this._quoteUpdatedListener) {
            this._quoteUpdatedListener = true;
            window.addEventListener('quote-updated', (e) => {
                const q = e && e.detail;
                const elNow = document.getElementById('daily-quote');
                const authorNow = document.getElementById('quote-author');
                if (q && q.contentIt && elNow) {
                    elNow.textContent = `"${q.contentIt}"`;
                    if (authorNow) authorNow.textContent = q.author ? `- ${q.author}` : '';
                }
            });
        }

        try {
            const q = window.QuoteService ? await window.QuoteService.getDailyQuote() : null;
            if (q && q.contentIt) {
                el.textContent = `"${q.contentIt}"`;
                if (authorEl) authorEl.textContent = q.author ? `- ${q.author}` : '';
                return;
            }
        } catch (e) {
            console.warn('loadQuote failed', e);
        }

        // Nessuna frase disponibile (mai una frase scritta nel codice).
        el.textContent = '"Frase del giorno non disponibile: controlla la connessione e riprova più tardi."';
        if (authorEl) authorEl.textContent = '';
    }

    // --- Report Page ---

    initReportForm(reportToEdit = null) {
        const list = document.getElementById('contacts-list');
        if (list) {
            list.innerHTML = '';
            Store.getContacts().forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.company;
                list.appendChild(opt);
            });
        }

        const inputs = ['field-start', 'field-end', 'field-lunch', 'field-type', 'field-date', 'field-absence'];
        inputs.forEach(id => {
            document.getElementById(id)?.addEventListener('change', () => this.calculateHours());
        });

        // Dedicated listener for absence selection (auto-presets 8h for ferie)
        const absenceSelect = document.getElementById('field-absence');
        if (absenceSelect) {
            absenceSelect.addEventListener('change', (e) => {
                const val = e.target.value;
                if (val === 'ferie') {
                    const startEl = document.getElementById('field-start');
                    const endEl = document.getElementById('field-end');
                    const typeEl = document.getElementById('field-type');
                    const locEl = document.getElementById('field-location');
                    if (!startEl.value || !endEl.value) {
                        startEl.value = '08:00';
                        endEl.value = '16:00';
                        document.getElementById('field-lunch').checked = false;
                    }
                    if (!typeEl.value) typeEl.value = 'sede';
                    if (!locEl.value) locEl.value = 'Ferie';
                }
                this.calculateHours();
            });
        }

        // --- Viaggio trasferta estero: cablaggio campi partenza/arrivo ---
        const travelIds = ['field-travel-mode', 'field-dep-date', 'field-dep-time', 'field-dep-tz', 'field-dep-tz-custom', 'field-arr-date', 'field-arr-time', 'field-arr-tz', 'field-arr-tz-custom'];
        travelIds.forEach(id => {
            document.getElementById(id)?.addEventListener('change', () => this.updateTravelUI());
        });
        if (window.Viaggio) this.refreshTravelTzLabels();

        if (reportToEdit && reportToEdit.id) {
            this.editReportId = reportToEdit.id;
            document.getElementById('report-title').innerText = "Modifica Report";
            document.getElementById('field-id').value = reportToEdit.id;
            document.getElementById('field-date').value = reportToEdit.date;
            document.getElementById('field-type').value = reportToEdit.type || '';
            document.getElementById('field-absence').value = reportToEdit.absence || '';
            document.getElementById('field-start').value = reportToEdit.startTime || '';
            document.getElementById('field-end').value = reportToEdit.endTime || '';
            document.getElementById('field-lunch').checked = !!reportToEdit.lunchBreak;
            document.getElementById('field-location').value = reportToEdit.location || '';
            document.getElementById('field-notes').value = reportToEdit.notes || '';
            // Modifica di un report viaggio: ripropone partenza/arrivo.
            this.editTravelId = reportToEdit.travelId || null;
            this.handleTypeChange(reportToEdit.type || '');
            if (reportToEdit.travelLeg) {
                const leg = reportToEdit.travelLeg;
                const modeEl = document.getElementById('field-travel-mode');
                if (modeEl) modeEl.checked = true;
                const setTz = (prefix, tz) => {
                    const sel = document.getElementById(`field-${prefix}-tz`);
                    const custom = document.getElementById(`field-${prefix}-tz-custom`);
                    if (!sel) return;
                    if (typeof tz === 'string' && tz.indexOf('custom:') === 0) {
                        sel.value = 'custom';
                        if (custom) custom.value = tz.slice(7);
                    } else if (tz) {
                        sel.value = tz;
                    }
                };
                document.getElementById('field-dep-date').value = leg.dep.date || '';
                document.getElementById('field-dep-time').value = leg.dep.time || '';
                document.getElementById('field-arr-date').value = leg.arr.date || '';
                document.getElementById('field-arr-time').value = leg.arr.time || '';
                setTz('dep', leg.dep.tz);
                setTz('arr', leg.arr.tz);
                this.updateTravelUI();
            } else {
                this.calculateHours();
            }
        } else {
            this.editReportId = null;
            document.getElementById('report-title').innerText = "Nuovo Report";
            document.getElementById('field-id').value = '';

            let targetDate = '';
            if (typeof reportToEdit === 'string') {
                targetDate = reportToEdit;
            } else if (reportToEdit && reportToEdit.date) {
                targetDate = reportToEdit.date;
            }

            if (targetDate) {
                document.getElementById('field-date').value = targetDate;
            } else {
                const now = new Date();
                const ly = now.getFullYear();
                const lm = String(now.getMonth() + 1).padStart(2, '0');
                const ld = String(now.getDate()).padStart(2, '0');
                document.getElementById('field-date').value = `${ly}-${lm}-${ld}`;
            }

            document.getElementById('field-type').value = '';
            document.getElementById('field-absence').value = '';
            document.getElementById('field-start').value = '';
            document.getElementById('field-end').value = '';
            document.getElementById('field-lunch').checked = false;
            document.getElementById('field-location').value = '';
            document.getElementById('field-notes').value = '';
            // Nuovo viaggio: partenza/arrivo partono dalla data del report, fuso Italia.
            this.editTravelId = null;
            const formDate = document.getElementById('field-date').value;
            document.getElementById('field-dep-date').value = formDate;
            document.getElementById('field-arr-date').value = formDate;
            const depSel = document.getElementById('field-dep-tz');
            const arrSel = document.getElementById('field-arr-tz');
            if (depSel) depSel.value = 'Europe/Rome';
            if (arrSel) arrSel.value = 'Europe/Rome';
            this.calculateHours();
        }
        this.updateFestivitaHint();
    }

    // Quando cambia la data del report: ricalcola le ore e aggiorna
    // la nota festivita' (se la data e' un giorno rosso).
    onReportDateChange() {
        this.calculateHours();
        this.updateFestivitaHint();
    }

    // Nota sotto la data del report: se il giorno e' una festivita'
    // italiana, lo dice in rosso — il report non e' obbligatorio, ma
    // resta compilabile (es. straordinario in un festivo).
    updateFestivitaHint() {
        const hint = document.getElementById('festivita-hint');
        if (!hint) return;
        const dateVal = document.getElementById('field-date')?.value || '';
        let nome = null;
        try {
            if (typeof Festivita !== 'undefined' && Festivita.nomeFestivita) {
                nome = Festivita.nomeFestivita(dateVal);
            }
        } catch (e) { nome = null; }
        if (nome) {
            hint.innerHTML = `<span style="color:#f87171; font-weight:600;">🎉 ${nome} — Festività: giorno non lavorativo, il report non è obbligatorio.</span><br><span style="color:#aaa;">Se hai lavorato (es. straordinario) puoi compilarlo lo stesso.</span>`;
        } else {
            hint.innerHTML = '';
        }
    }

    handleTypeChange(type) {
        // Il viaggio compare solo per trasferta estero; per gli altri tipi sparisce.
        const travelBox = document.getElementById('travel-box');
        if (travelBox) travelBox.style.display = type === 'trasferta_estero' ? '' : 'none';
        if (type !== 'trasferta_estero') {
            const modeEl = document.getElementById('field-travel-mode');
            if (modeEl) modeEl.checked = false;
            this.updateTravelUI();
        }
        if (type === 'sede') {
            document.getElementById('field-start').value = '08:00';
            document.getElementById('field-end').value = '17:00';
            document.getElementById('field-lunch').checked = true;
            document.getElementById('field-location').value = 'Tecnosistem';
            this.calculateHours();
        }
    }

    // --- Viaggio trasferta estero (partenza/arrivo con fuso orario) ---

    isTravelMode() {
        const modeEl = document.getElementById('field-travel-mode');
        const box = document.getElementById('travel-box');
        return !!(modeEl && modeEl.checked && box && box.style.display !== 'none');
    }

    // Legge partenza/arrivo dal form. Il fuso puo' essere una zona IANA
    // oppure 'custom:<ore vs Italia>' quando si sceglie "Altro fuso".
    readTravel() {
        const tzVal = (prefix) => {
            const sel = document.getElementById(`field-${prefix}-tz`);
            if (!sel || !sel.value) return '';
            if (sel.value === 'custom') {
                const custom = document.getElementById(`field-${prefix}-tz-custom`);
                const diff = custom ? parseFloat(String(custom.value).replace(',', '.')) : NaN;
                if (isNaN(diff)) return '';
                return 'custom:' + diff;
            }
            return sel.value;
        };
        return {
            dep: {
                date: document.getElementById('field-dep-date')?.value || '',
                time: document.getElementById('field-dep-time')?.value || '',
                tz: tzVal('dep')
            },
            arr: {
                date: document.getElementById('field-arr-date')?.value || '',
                time: document.getElementById('field-arr-time')?.value || '',
                tz: tzVal('arr')
            }
        };
    }

    // Riempie le select dei fusi con gli offset aggiornati alla data scelta.
    refreshTravelTzLabels() {
        if (!window.Viaggio) return;
        const depDate = document.getElementById('field-dep-date')?.value || '';
        const arrDate = document.getElementById('field-arr-date')?.value || '';
        const depSel = document.getElementById('field-dep-tz');
        const arrSel = document.getElementById('field-arr-tz');
        if (depSel) {
            const cur = depSel.value;
            depSel.innerHTML = Viaggio.zoneOptionsHTML(depDate, cur || 'Europe/Rome');
        }
        if (arrSel) {
            const cur = arrSel.value;
            arrSel.innerHTML = Viaggio.zoneOptionsHTML(arrDate, cur || 'Europe/Rome');
        }
    }

    // Mostra/nasconde i campi viaggio, disattiva gli orari normali quando
    // il viaggio e' attivo (le ore arrivano dal viaggio) e aggiorna il riepilogo.
    // La pausa mensa resta invece sempre attiva: prima veniva disabilitata
    // in modalita' viaggio e, se era spuntata, non si poteva piu' togliere.
    updateTravelUI() {
        const active = this.isTravelMode();
        const fields = document.getElementById('travel-fields');
        if (fields) fields.style.display = active ? '' : 'none';
        const startEl = document.getElementById('field-start');
        const endEl = document.getElementById('field-end');
        if (startEl) startEl.disabled = active;
        if (endEl) endEl.disabled = active;
        for (const prefix of ['dep', 'arr']) {
            const sel = document.getElementById(`field-${prefix}-tz`);
            const custom = document.getElementById(`field-${prefix}-tz-custom`);
            if (sel && custom) custom.style.display = sel.value === 'custom' ? '' : 'none';
        }
        if (active) {
            const travel = this.readTravel();
            if (travel.dep.date) {
                const dateEl = document.getElementById('field-date');
                if (dateEl) dateEl.value = travel.dep.date; // il report parte il giorno della partenza
            }
            this.refreshTravelTzLabels();
            this.updateTravelSummary();
        } else {
            this.calculateHours();
        }
    }

    // Riepilogo live del viaggio (ore totali e divisione sui giorni).
    updateTravelSummary() {
        const summaryEl = document.getElementById('travel-summary');
        if (!window.Viaggio || !summaryEl) return null;
        const travel = this.readTravel();
        const res = Viaggio.summaryText(travel.dep, travel.arr);
        if (!res.ok) {
            summaryEl.textContent = res.error || '';
            summaryEl.style.color = '#f87171';
            document.getElementById('calc-total').textContent = '0h';
            document.getElementById('calc-overtime').innerHTML = '0h';
            return null;
        }
        summaryEl.textContent = res.text;
        summaryEl.style.color = '';
        document.getElementById('calc-total').textContent = res.totalHours.toFixed(1) + 'h';
        const ot25 = res.slices.reduce((a, s) => a + s.overtime25, 0);
        const ot50 = res.slices.reduce((a, s) => a + s.overtime50, 0);
        let otString = '';
        if (ot25 > 0) otString += `<span class="text-gold">${ot25.toFixed(1)}h (25%)</span> `;
        if (ot50 > 0) otString += `<span style="color:#f87171;">${ot50.toFixed(1)}h (50%)</span>`;
        document.getElementById('calc-overtime').innerHTML = otString || '0h';
        document.getElementById('field-ot25').value = ot25.toFixed(2);
        document.getElementById('field-ot50').value = ot50.toFixed(2);
        return res;
    }

    calculateHours() {
        // Viaggio attivo: le ore arrivano da partenza/arrivo con fuso.
        if (this.isTravelMode()) { this.updateTravelSummary(); return; }

        const start = document.getElementById('field-start').value;
        const end = document.getElementById('field-end').value;
        const lunch = document.getElementById('field-lunch').checked;
        const absenceVal = document.getElementById('field-absence')?.value || '';

        if (!start || !end) return;

        const d1 = new Date(`2000-01-01T${start}`);
        const d2 = new Date(`2000-01-01T${end}`);

        let diffMs = d2 - d1;
        if (diffMs < 0) diffMs += 24 * 60 * 60 * 1000;

        let diffHrs = diffMs / (1000 * 60 * 60);
        if (lunch) diffHrs -= 1;
        if (diffHrs < 0) diffHrs = 0;

        const dateVal = document.getElementById('field-date').value;
        let day = 0;
        let isWeekend = false;
        if (dateVal) {
            const parts = dateVal.split('-').map(Number);
            if (parts.length === 3) {
                const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
                day = dateObj.getDay(); // 0=Sun, 6=Sat
                isWeekend = (day === 0 || day === 6);
            }
        }

        let overtime25 = 0;
        let overtime50 = 0;

        // No overtime for absences (ferie, malattia, permesso)
        const isAbsence = (absenceVal !== '');

        if (!isAbsence) {
            if (isWeekend) {
                overtime50 = diffHrs;
            } else {
                overtime25 = Math.max(0, diffHrs - 8);
            }
        }

        document.getElementById('calc-total').textContent = diffHrs.toFixed(1) + 'h';

        let otString = '';
        if (overtime25 > 0) otString += `<span class="text-gold">${overtime25.toFixed(1)}h (25%)</span> `;
        if (overtime50 > 0) otString += `<span style="color:#f87171;">${overtime50.toFixed(1)}h (50%)</span>`;
        if (otString === '') otString = '0h';

        document.getElementById('calc-overtime').innerHTML = otString;

        document.getElementById('field-ot25').value = overtime25.toFixed(2);
        document.getElementById('field-ot50').value = overtime50.toFixed(2);
    }

    async handleReportSubmit(e) {
        e.preventDefault();
        const btn = document.getElementById('save-btn');
        btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Salvataggio...';

        const fd = new FormData(e.target);
        const report = Object.fromEntries(fd.entries());
        report.lunchBreak = !!report.lunchBreak;
        report.totalHours = document.getElementById('calc-total').textContent;
        report.overtime = document.getElementById('calc-overtime').innerText;
        report.overtime25 = document.getElementById('field-ot25').value;
        report.overtime50 = document.getElementById('field-ot50').value;
        report.timestamp = new Date().toISOString();

        // --- Viaggio trasferta estero: un report per ogni giorno toccato ---
        if (this.isTravelMode() && window.Viaggio) {
            const travel = this.readTravel();
            const res = Viaggio.split(travel.dep, travel.arr);
            if (!res.ok) {
                btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Salva Report';
                this.showToast(res.error || 'Le date o gli orari del viaggio non tornano. Controllali e riprova.', 'error');
                return;
            }
            // Modifica di un viaggio: si cancellano le vecchie fette e si ricreano.
            if (this.editReportId) {
                const oldSlices = Store.getReports().filter(r =>
                    (this.editTravelId && r.travelId === this.editTravelId) ||
                    (!this.editTravelId && r.id === this.editReportId));
                for (const old of oldSlices) {
                    Store.deleteReport(old.id);
                    API.deleteReport(old.id);
                }
            }
            const travelId = 'trv_' + Date.now().toString();
            const notesLine = Viaggio.notesLine(travel.dep, travel.arr, res.totalHours);
            const baseNotes = (report.notes || '').trim();
            let allOk = true;
            for (let i = 0; i < res.slices.length; i++) {
                const s = res.slices[i];
                const slice = {
                    id: Date.now().toString() + '_' + i,
                    date: s.date,
                    type: 'trasferta_estero',
                    location: report.location || '',
                    startTime: s.startTime,
                    endTime: s.endTime,
                    totalHours: s.hours.toFixed(1) + 'h',
                    overtime: (s.overtime25 > 0 ? s.overtime25.toFixed(1) + 'h (25%) ' : '') + (s.overtime50 > 0 ? s.overtime50.toFixed(1) + 'h (50%)' : ''),
                    overtime25: s.overtime25.toFixed(2),
                    overtime50: s.overtime50.toFixed(2),
                    absence: '',
                    // La scelta della pausa mensa e' dell'utente: le ore
                    // del viaggio arrivano da partenza/arrivo, ma la
                    // spunta va salvata come l'ha messa lui.
                    lunchBreak: !!report.lunchBreak,
                    notes: baseNotes ? baseNotes + '\n' + notesLine : notesLine,
                    timestamp: report.timestamp,
                    travelId,
                    travelLeg: travel
                };
                Store.addReport(slice);
                const r = await API.saveReport(slice);
                if (!r.success) allOk = false;
            }
            btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Salva Report';
            this.showToast(allOk
                ? `Viaggio salvato: ${String(res.totalHours).replace('.', ',')}h su ${res.slices.length} ${res.slices.length === 1 ? 'giorno' : 'giorni'}!`
                : 'Viaggio salvato in locale, sincronizzazione cloud in sospeso.', allOk ? 'success' : 'warning');
            const locationName = report.location;
            if (locationName && locationName.toLowerCase() !== 'tecnosistem') {
                const exists = Store.getContacts().find(c => c.company.toLowerCase() === locationName.toLowerCase());
                if (!exists) {
                    const newContact = {
                        id: Date.now().toString() + '_auto',
                        company: locationName,
                        city: '', street: '', number: '', person: '', phone: ''
                    };
                    Store.addContact(newContact);
                    API.saveContact(newContact);
                }
            }
            setTimeout(() => this.navigate('home'), 1000);
            return;
        }

        if (!report.id) report.id = Date.now().toString();

        if (this.editReportId) {
            Store.updateReport(report);
        } else {
            Store.addReport(report);
        }

        const result = await API.saveReport(report);

        btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Salva Report';

        if (result.success) {
            this.showToast('Report salvato!');
            btn.classList.add('save-confirm');
            setTimeout(() => btn.classList.remove('save-confirm'), 700);
        } else {
            this.showToast('Salvato solo su questo telefono: ' + (result.error || 'non riesco a raggiungere il cloud.'), 'warning');
        }

        const locationName = report.location;
        if (locationName && locationName.toLowerCase() !== 'tecnosistem') {
            const exists = Store.getContacts().find(c => c.company.toLowerCase() === locationName.toLowerCase());
            if (!exists) {
                const newContact = {
                    id: Date.now().toString() + '_auto',
                    company: locationName,
                    city: '', street: '', number: '', person: '', phone: ''
                };
                Store.addContact(newContact);
                API.saveContact(newContact);
                this.showToast('Luogo aggiunto in Rubrica', 'success');
            }
        }

        setTimeout(() => this.navigate('home'), 1000);
    }

    // --- Contacts Page ---

    renderContacts() {
        const container = document.getElementById('contacts-list-view');
        const contacts = Store.getContacts();

        if (contacts.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">Nessun contatto.</p>';
            return;
        }

        container.innerHTML = contacts.map(c => {
            const fullAddress = [c.street, c.number, c.city].filter(Boolean).join(', ');
            return `
            <div class="card" style="display:flex; justify-content:space-between; align-items:center;">
                <div style="flex:1;">
                    <strong>${c.company}</strong>
                    <div style="font-size:0.85rem; color:#aaa;">${fullAddress || 'Nessun indirizzo'}</div>
                    <!-- Highlighted Contact Person -->
                    <div class="contact-highlight">
                        <i class="ph ph-user"></i> ${c.person || 'Nessun referente'}
                    </div>
                </div>
                <div style="display:flex; gap:8px;">
                     <button class="btn btn-icon-only text-white" style="background:#3b82f6;" onclick="app.editContact('${c.id}')">
                        <i class="ph ph-pencil-simple" style="color:white; font-weight:bold;"></i>
                    </button>
                    ${fullAddress ? `<a href="https://maps.apple.com/?q=${encodeURIComponent(fullAddress)}" target="_blank" class="btn btn-icon-only btn-primary"><i class="ph ph-map-pin"></i></a>` : ''}
                    ${c.phone ? `<a href="tel:${c.phone}" class="btn btn-icon-only btn-primary"><i class="ph ph-phone"></i></a>` : ''}
                    <button class="btn btn-icon-only" style="background:#ef4444;" onclick="app.deleteContact('${c.id}')">
                        <i class="ph ph-trash"></i>
                    </button>
                </div>
            </div>
        `}).join('');
    }

    editContact(id) {
        const c = Store.getContacts().find(x => x.id === id);
        if (!c) return;

        document.getElementById('contact-form-title').innerText = "Modifica Contatto";
        document.getElementById('contact-id').value = c.id;
        document.getElementById('contact-company').value = c.company;
        document.getElementById('contact-city').value = c.city || '';
        document.getElementById('contact-street').value = c.street || '';
        document.getElementById('contact-number').value = c.number || '';
        document.getElementById('contact-person').value = c.person;
        document.getElementById('contact-phone').value = c.phone;

        document.getElementById('contact-cancel-edit').classList.remove('hidden');
        document.getElementById('contact-form-card').scrollIntoView({ behavior: 'smooth' });
    }

    cancelContactEdit() {
        document.getElementById('contact-form').reset();
        document.getElementById('contact-id').value = '';
        document.getElementById('contact-form-title').innerText = "Nuovo Contatto";
        document.getElementById('contact-cancel-edit').classList.add('hidden');
    }

    handleContactSubmit(e) {
        e.preventDefault();
        const fd = new FormData(e.target);
        const contact = Object.fromEntries(fd.entries());

        if (contact.id) {
            Store.updateContact(contact);
            this.showToast('Contatto aggiornato');
        } else {
            Store.addContact(contact);
            this.showToast('Contatto aggiunto');
        }

        this.renderContacts();
        this.cancelContactEdit();

        API.saveContact(contact);
    }

    deleteContact(id) {
        if (confirm('Eliminare contatto?')) {
            Store.deleteContact(id);
            this.renderContacts();
            API.deleteContact(id);
        }
    }

    // --- PDF Generation Helper ---
    generatePDFDoc(scope) {
        const reports = Store.getReports();
        if (reports.length === 0) {
            alert("Nessun dato da esportare.");
            return null;
        }

        const picker = document.getElementById('export-month') || document.getElementById('salary-month');
        const selectedValue = picker ? picker.value : new Date().toISOString().slice(0, 7);

        // Scope Logic
        let filtered = [];
        let title = '';
        let filename = '';
        let monthName = '';
        let year = '';

        const monthsIt = [
            'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
            'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
        ];

        if (scope === 'month') {
            const parts = selectedValue.split('-');
            year = parts[0];
            const monthIdx = parseInt(parts[1], 10) - 1;
            monthName = monthsIt[monthIdx] || parts[1];

            filtered = reports.filter(r => r.date && r.date.startsWith(selectedValue));
            title = `Report Mensile: ${monthName} ${year}`;
            filename = `Report ${monthName} ${year}.pdf`;
        } else {
            year = selectedValue.split('-')[0];
            monthName = '';
            filtered = reports.filter(r => r.date && r.date.startsWith(year));
            title = `Report Annuale: ${year}`;
            filename = `Report Anno ${year}.pdf`;
        }

        // Chronological order
        filtered.sort((a, b) => new Date(a.date) - new Date(b.date));

        // --- Festivi del periodo senza report (giorni rossi nel PDF) ---
        // L'8 dicembre e gli altri festivi devono vedersi nel report
        // anche senza report compilato: il festivo e' un giorno non
        // lavorativo e non richiede compilazione, ma nel PDF deve
        // risultare (es. Immacolata Concezione). Se per un festivo
        // esiste gia' un report, resta la riga del report (con il
        // marcatore festivita' gia' previsto): niente duplicati.
        // I festivi aggiungono 0 ore: i totali non cambiano.
        const _festiviPeriodo = [];
        try {
            if (typeof Festivita !== 'undefined' && Festivita.festiviAnno) {
                const _annoPeriodo = parseInt(year, 10);
                const _datesConReport = new Set(filtered.map(r => r.date));
                const _candidati = scope === 'month'
                    ? Festivita.festiviAnno(_annoPeriodo).filter(h => h.data.startsWith(selectedValue))
                    : Festivita.festiviAnno(_annoPeriodo);
                for (const h of _candidati) {
                    if (!_datesConReport.has(h.data)) _festiviPeriodo.push(h);
                }
            }
        } catch (e) { /* festivi non disponibili: PDF invariato */ }

        if (filtered.length === 0 && _festiviPeriodo.length === 0) {
            alert(`Nessun report trovato per il periodo: ${title}`);
            return null;
        }

        // --- PDF Generation ---
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // --- Testata in stile sito: blu notte #0f172a, oro #FFD700 ---
        const NAVY = [15, 23, 42];
        const GOLD = [255, 215, 0];
        const pageWidth = doc.internal.pageSize.getWidth();
        // Banda blu notte a tutta larghezza
        doc.setFillColor(...NAVY);
        doc.rect(0, 0, pageWidth, 26, 'F');
        // Titolo TECNOSISTEM in oro
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(20);
        doc.setTextColor(...GOLD);
        doc.text('TECNOSISTEM', 14, 12);
        // Sottotitolo THE ITALIAN JOB in oro, spaziato
        doc.setFontSize(8);
        doc.text('THE ITALIAN JOB', 14, 19, { charSpace: 2.2 });
        // Striscia tricolore sul bordo inferiore della banda (richiama il sito)
        const stripeY = 26, stripeH = 1.2, stripeW = pageWidth / 3;
        doc.setFillColor(47, 191, 113); doc.rect(0, stripeY, stripeW, stripeH, 'F');
        doc.setFillColor(255, 255, 255); doc.rect(stripeW, stripeY, stripeW, stripeH, 'F');
        doc.setFillColor(229, 72, 77); doc.rect(stripeW * 2, stripeY, stripeW, stripeH, 'F');

        // Titolo del report e meta
        const _pdfUser = Auth.getCurrentUser();
        const _pdfUserName = _pdfUser ? _pdfUser.name : 'Fabio Sandrini';
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(...NAVY);
        doc.text(title, 14, 34);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`Utente: ${_pdfUserName}   ·   Generato il: ${new Date().toLocaleDateString('it-IT')}`, 14, 40);

        // Prepare Table Data & Calculate Hours Breakdown
        const parseNum = (v) => {
            if (v === undefined || v === null || v === '') return 0;
            const n = parseFloat(String(v).replace(',', '.'));
            return isNaN(n) ? 0 : n;
        };

        let totaleOrdinarie = 0;
        let totaleFerie = 0;
        let totaleOt25 = 0;
        let totaleOt50 = 0;
        let totaleAltreAssenze = 0;

        // Righe del PDF: report del periodo + festivi senza report,
        // in ordine di data. I festivi hanno 0 ore e non toccano i totali.
        const _righePDF = filtered.map(r => ({ date: r.date, report: r }));
        for (const h of _festiviPeriodo) _righePDF.push({ date: h.data, festivo: h });
        _righePDF.sort((a, b) => new Date(a.date) - new Date(b.date));

        const _indiciFestivi = new Set();
        const tableBody = _righePDF.map((item, _idx) => {
            // Riga festività (senza report): data, tipo FESTIVITÀ, nome
            // della festa, 0 ore, nota "Giorno non lavorativo".
            if (item.festivo) {
                _indiciFestivi.add(_idx);
                const h = item.festivo;
                const dateStr = h.data ? h.data.split('-').reverse().join('/') : '';
                return [dateStr, 'FESTIVITÀ', h.nome, '', '0.0', '', 'Giorno non lavorativo'];
            }
            const r = item.report;
            const dateStr = r.date ? r.date.split('-').reverse().join('/') : '';
            const type = r.type ? r.type.toUpperCase() : '';
            let displayType = type;
            let displayLoc = r.location || '';
            const noteLower = String(r.notes || '').toLowerCase();
            const locLower = (r.location || '').toLowerCase();
            const typeLower = (r.type || '').toLowerCase();
            const absenceVal = r.absence ? String(r.absence).trim().toLowerCase() : '';

            // Detect Ferie vs Other Absences
            const isFerie = (absenceVal === 'ferie' || 
                             typeLower === 'ferie' || 
                             locLower === 'ferie' || 
                             (!absenceVal && noteLower.includes('ferie')));

            const isOtherAbsence = !isFerie && (
                absenceVal === 'malattia' || absenceVal === 'permesso' ||
                typeLower === 'assenza' || r.absence === true || String(r.absence) === 'true' ||
                noteLower.includes('malattia') || noteLower.includes('permesso') || noteLower.includes('mutua')
            );

            const isAbsence = isFerie || isOtherAbsence;

            if (isAbsence) {
                if (isFerie) {
                    displayType = 'FERIE';
                    displayLoc = r.notes || r.location || 'Ferie';
                } else if (absenceVal) {
                    displayType = absenceVal.toUpperCase();
                    displayLoc = r.notes || r.location || `(${absenceVal})`;
                } else {
                    displayType = 'ASSENZA';
                    displayLoc = r.notes || r.location || '(Assenza)';
                }
            }

            const rawHours = parseNum(r.totalHours);
            let rHours = 0;
            let rOt25 = 0;
            let rOt50 = 0;
            let rOrdinarie = 0;
            let strText = '';

            if (isFerie) {
                rHours = rawHours > 0 ? rawHours : 8.0;
                totaleFerie += rHours;
            } else if (isOtherAbsence) {
                rHours = rawHours > 0 ? rawHours : 8.0;
                totaleAltreAssenze += rHours;
            } else {
                rHours = rawHours;

                // Check Weekend
                let isWeekend = false;
                if (r.date) {
                    const parts = r.date.split('-').map(Number);
                    if (parts.length === 3) {
                        const d = new Date(parts[0], parts[1] - 1, parts[2]);
                        const dow = d.getDay();
                        isWeekend = (dow === 0 || dow === 6);
                    }
                }

                // Overtime calculation
                const savedOt25 = parseNum(r.overtime25);
                const savedOt50 = parseNum(r.overtime50);

                if (savedOt25 > 0 || savedOt50 > 0) {
                    rOt25 = savedOt25;
                    rOt50 = savedOt50;
                } else if (rHours > 0) {
                    if (isWeekend) {
                        rOt50 = rHours;
                    } else if (rHours > 8) {
                        rOt25 = rHours - 8;
                    }
                }

                rOrdinarie = Math.max(0, rHours - rOt25 - rOt50);

                totaleOrdinarie += rOrdinarie;
                totaleOt25 += rOt25;
                totaleOt50 += rOt50;

                const partsStr = [];
                if (rOt25 > 0) partsStr.push(`${rOt25.toFixed(1)}h (25%)`);
                if (rOt50 > 0) partsStr.push(`${rOt50.toFixed(1)}h (50%)`);
                strText = partsStr.join(' ') || (r.overtime && r.overtime !== '0h' ? r.overtime : '');
            }

            const hoursDisplay = rHours > 0 ? rHours.toFixed(1) : (r.totalHours || '');
            const timeDisplay = (r.startTime && r.endTime) ? `${r.startTime}-${r.endTime}` : (isAbsence ? 'Giornata' : '');

            // Le emoji (es. l'aeroplanino delle vecchie note viaggio)
            // mandano in tilt la misura della larghezza in jsPDF: il testo
            // non va a capo e esce dalla cella. Le togliamo solo nel PDF.
            // La freccia -> non esiste nel font Helvetica del PDF e
            // uscirebbe come carattere strano: diventa '->'. Le note
            // salvate nell'app restano come sono.
            const cleanNotes = String(r.notes || '')
                .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
                .replace(/\u2192/g, '->')
                .replace(/\n{2,}/g, '\n').trim();

            return [
                dateStr,
                displayType,
                displayLoc,
                timeDisplay,
                hoursDisplay,
                strText,
                cleanNotes
            ];
        });

        doc.autoTable({
            head: [['Data', 'Tipo', 'Luogo/Motivo', 'Orario', 'Ore', 'Str.', 'Note']],
            body: tableBody,
            startY: 44,
            theme: 'grid',
            // Le note devono andare a capo dentro la cella, mai uscirne.
            styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak', valign: 'top' },
            headStyles: { fillColor: [15, 23, 42], textColor: [255, 215, 0], fontStyle: 'bold', fontSize: 8.5 }, // Blu notte + oro, come il sito
            columnStyles: { 6: { cellWidth: 'auto', overflow: 'linebreak' } },
            alternateRowStyles: { fillColor: [245, 247, 250] },
            // Righe festività: sfondo rosso chiarissimo e tipo in rosso
            // grassetto, come i giorni rossi dell'app (coerente col restyling).
            didParseCell: (data) => {
                if (data.section === 'body' && _indiciFestivi.has(data.row.index)) {
                    data.cell.styles.fillColor = [254, 242, 242];
                    if (data.column.index === 1) {
                        data.cell.styles.textColor = [220, 38, 38];
                        data.cell.styles.fontStyle = 'bold';
                    }
                }
            }
        });

        // Totals Calculations
        const totaleComplessivo = totaleOrdinarie + totaleFerie + totaleOt25 + totaleOt50 + totaleAltreAssenze;

        let finalY = doc.lastAutoTable.finalY + 8;
        const pageHeight = doc.internal.pageSize.getHeight();
        const boxHeight = totaleAltreAssenze > 0 ? 44 : 38;
        const requiredSpace = boxHeight + 8;

        if (finalY + requiredSpace > pageHeight - 15) {
            doc.addPage();
            finalY = 20;
        }

        // Totals Box Layout
        const boxX = 14;
        const boxY = finalY;
        const boxWidth = 115;

        // Background Box
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.roundedRect(boxX, boxY, boxWidth, boxHeight, 2, 2, 'FD');

        // Header inside Box
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...NAVY);
        const periodTitle = scope === 'month' ? 'Riepilogo Ore Mese' : 'Riepilogo Ore Anno';
        doc.text(periodTitle, boxX + 4, boxY + 6);

        // Overall Total Hours
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text("Totale Ore:", boxX + 4, boxY + 12.5);
        doc.text(`${totaleComplessivo.toFixed(1)} h`, boxX + 110, boxY + 12.5, { align: 'right' });

        // Divider Line (oro, come il sito)
        doc.setDrawColor(...GOLD);
        doc.setLineWidth(0.5);
        doc.line(boxX + 4, boxY + 15, boxX + 111, boxY + 15);

        // Breakdown items
        doc.setFontSize(8.5);

        // 1. Ore Ordinarie
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        doc.text("• Ore Ordinarie:", boxX + 6, boxY + 20);
        doc.setFont('helvetica', 'bold');
        doc.text(`${totaleOrdinarie.toFixed(1)} h`, boxX + 110, boxY + 20, { align: 'right' });

        // 2. Ore di Ferie
        doc.setFont('helvetica', 'normal');
        doc.text("• Ore di Ferie:", boxX + 6, boxY + 25);
        doc.setFont('helvetica', 'bold');
        doc.text(`${totaleFerie.toFixed(1)} h`, boxX + 110, boxY + 25, { align: 'right' });

        // 3. Straordinari al 25%
        doc.setFont('helvetica', 'normal');
        doc.text("• Ore Straordinarie al 25%:", boxX + 6, boxY + 30);
        doc.setFont('helvetica', 'bold');
        doc.text(`${totaleOt25.toFixed(1)} h`, boxX + 110, boxY + 30, { align: 'right' });

        // 4. Straordinari al 50%
        doc.setFont('helvetica', 'normal');
        doc.text("• Ore Straordinarie al 50%:", boxX + 6, boxY + 35);
        doc.setFont('helvetica', 'bold');
        doc.text(`${totaleOt50.toFixed(1)} h`, boxX + 110, boxY + 35, { align: 'right' });

        if (totaleAltreAssenze > 0) {
            doc.setFont('helvetica', 'normal');
            doc.text("• Altre Assenze (Malattia/Permessi):", boxX + 6, boxY + 40);
            doc.setFont('helvetica', 'bold');
            doc.text(`${totaleAltreAssenze.toFixed(1)} h`, boxX + 110, boxY + 40, { align: 'right' });
        }

        // Signature Area (Right side)
        const signX = 145;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text("Firma dipendente:", signX, boxY + 8);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        const _signUser = Auth.getCurrentUser(); doc.text(_signUser ? _signUser.name : "Fabio Sandrini", signX, boxY + 20);

        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.4);
        doc.line(signX, boxY + 23, signX + 48, boxY + 23);

        // Piè di pagina su ogni pagina: riga oro + TECNOSISTEM, utente, periodo, numero pagina
        const totalPages = doc.getNumberOfPages();
        for (let p = 1; p <= totalPages; p++) {
            doc.setPage(p);
            doc.setDrawColor(...GOLD);
            doc.setLineWidth(0.4);
            doc.line(14, 287, pageWidth - 14, 287);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor(100, 116, 139);
            doc.text('TECNOSISTEM — The Italian Job', 14, 291);
            doc.text(`${_pdfUserName}  ·  ${title}  ·  Pagina ${p} di ${totalPages}`, pageWidth - 14, 291, { align: 'right' });
        }

        return { doc, filename, title, monthName, year, selectedValue,
            totals: { totale: totaleComplessivo, ordinarie: totaleOrdinarie, ferie: totaleFerie, ot25: totaleOt25, ot50: totaleOt50, altreAssenze: totaleAltreAssenze, giorni: filtered.length } };
    }

    // --- Export Logic (PDF) ---
    exportPDF(scope) {
        const result = this.generatePDFDoc(scope);
        if (!result) return;
        result.doc.save(result.filename);
    }

    // --- Invio PDF: bozza email gia' precompilata (destinatario, oggetto,
    // messaggio e PDF allegato): basta premere Invia. ---
    // Perche' serve il backend: dal browser non si puo' creare una bozza
    // con allegato. mailto non allega file e la condivisione nativa non
    // imposta il destinatario: e' quello che prima creava il "messaggio
    // strano" (le righe "A: ..." e "Oggetto: ..." finivano come testo nel
    // corpo e il destinatario andava scritto a mano). La bozza vera la crea
    // lo script Google con GmailApp: il PDF va su in base64 e la bozza
    // nasce nella Gmail di Fabio, con allegato. La bozza vive
    // nell'account Gmail di Fabio: e' visibile anche in Mail di iPhone
    // sotto Gmail → Bozze. Fabio usa Mail, non l'app Gmail: il pulsante
    // "Apri la bozza in Gmail" resta solo come opzione secondaria.
    // Finche' lo script nuovo non e' distribuito (passaggio in attesa),
    // la bozza non si puo' creare e la modale offre i due ripieghi che funzionano davvero.
    // Destinatario predefinito: amministrazione@tecnosistem.com, la Simona
    // (Capelli, Amministrazione Tecnosistem) a cui Fabio manda gia' i
    // report mensili — verificato dalla mail inviata il 3 dic 2026.
    sendPDFViaEmail(scope = 'month') {
        const result = this.generatePDFDoc(scope);
        if (!result) return;

        const { filename, monthName, year } = result;
        this._pendingPDF = result; // solo in memoria, finche' si invia

        const emailTo = 'amministrazione@tecnosistem.com';
        const emailSubject = scope === 'month'
            ? `Report ${monthName} ${year}`
            : `Report Anno ${year}`;

        const currentUser = Auth.getCurrentUser();
        const senderName = currentUser ? currentUser.name : 'Fabio Sandrini';
        const periodText = scope === 'month'
            ? `il Report del mese di ${monthName} ${year}`
            : `il Report dell'anno ${year}`;
        // Corpo breve, senza riepilogo delle ore: Fabio non vuole il
        // riepilogo nel testo della mail (il dettaglio resta nel PDF).
        const emailBody = `ciao Simona ti inoltro ${periodText}, buona giornata.\n\n${senderName}`;

        const container = document.getElementById('user-modal-container') || document.body;
        document.getElementById('pdf-send-modal-overlay')?.remove();

        const modalDiv = document.createElement('div');
        modalDiv.id = 'pdf-send-modal-overlay';
        modalDiv.className = 'modal-overlay';
        modalDiv.onclick = () => this.closePDFSendModal();
        modalDiv.innerHTML = `
            <div class="modal-card fade-in" onclick="event.stopPropagation()">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <i class="ph ph-envelope-simple text-gold" style="font-size:1.6rem;"></i>
                        <h3 style="margin:0; font-size:1.15rem; color:var(--text); font-weight:700;">Invia report ad Amministrazione</h3>
                    </div>
                    <button type="button" class="btn btn-icon-only" style="padding:4px 8px; font-size:1.1rem; background:rgba(255,255,255,0.1);" onclick="app.closePDFSendModal()">
                        <i class="ph ph-x"></i>
                    </button>
                </div>
                <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:16px; text-align:left;">
                    Creo una bozza email già pronta con il PDF allegato nel tuo account Gmail: la trovi anche in Mail (iPhone) sotto Gmail → Bozze, ti basta premere Invia. Puoi cambiare destinatario, oggetto e messaggio.
                </p>
                <div class="form-group" style="text-align:left;">
                    <label>Destinatario</label>
                    <input type="email" id="pdf-send-to" value="${emailTo}">
                </div>
                <div class="form-group" style="text-align:left;">
                    <label>Oggetto</label>
                    <input type="text" id="pdf-send-subject" value="${emailSubject}">
                </div>
                <div class="form-group" style="text-align:left;">
                    <label>Messaggio</label>
                    <textarea id="pdf-send-body" rows="6">${emailBody}</textarea>
                </div>
                <p style="font-size:0.84rem; color:var(--text-muted); text-align:left;">
                    <i class="ph ph-paperclip"></i> Allegato: <strong style="color:var(--text);">${filename}</strong>
                </p>
                <div id="pdf-send-status" style="font-size:0.85rem; margin:10px 0; text-align:left;"></div>
                <div id="pdf-send-fallback" style="display:none; border-top:1px solid rgba(255,255,255,0.1); margin-top:10px; padding-top:12px; text-align:left;">
                    <p style="font-size:0.85rem; color:var(--text-muted);">La bozza automatica non e' ancora attiva: serve il passaggio sullo script Google (gia' in attesa). Intanto puoi inviare cosi':</p>
                    <div style="display:flex; flex-direction:column; gap:10px;">
                        <button type="button" class="btn btn-secondary" onclick="app.sharePDFFallback()">
                            <i class="ph ph-share-network"></i> Condividi con allegato
                        </button>
                        <button type="button" class="btn btn-secondary" onclick="app.mailtoPDFFallback()">
                            <i class="ph ph-envelope"></i> Apri Mail (allega il PDF scaricato)
                        </button>
                    </div>
                    <p style="font-size:0.8rem; color:var(--text-muted); margin-top:8px;">Con "Condividi" il PDF viaggia allegato ma il destinatario va incollato a mano (te lo copio io negli appunti). Con "Apri Mail" il PDF viene scaricato: allegalo alla mail prima di inviare.</p>
                </div>
                <div style="display:flex; gap:10px; margin-top:18px;">
                    <button type="button" class="btn" style="flex:1; background:rgba(255,255,255,0.1);" onclick="app.closePDFSendModal()">Annulla</button>
                    <button type="button" class="btn btn-primary" id="pdf-send-create-btn" style="flex:1.4;" onclick="app.createEmailDraftFromModal()">
                        <i class="ph ph-paper-plane-right"></i> Crea bozza email
                    </button>
                </div>
            </div>
        `;
        container.appendChild(modalDiv);
    }

    closePDFSendModal() {
        this._pendingPDF = null;
        document.getElementById('pdf-send-modal-overlay')?.remove();
    }

    // PDF in base64 (per l'invio allo script Google).
    _pdfToBase64(doc) {
        const buf = doc.output('arraybuffer');
        const bytes = new Uint8Array(buf);
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(bin);
    }

    // Crea la bozza Gmail con il PDF allegato (via script Google).
    async createEmailDraftFromModal() {
        const result = this._pendingPDF;
        if (!result) { this.showToast('Il PDF non è più pronto: chiudi questa finestra e prepara di nuovo il PDF.', 'error'); return; }
        const to = document.getElementById('pdf-send-to')?.value.trim() || '';
        const subject = document.getElementById('pdf-send-subject')?.value || '';
        const body = document.getElementById('pdf-send-body')?.value || '';
        const statusEl = document.getElementById('pdf-send-status');
        if (!to || !to.includes('@')) {
            if (statusEl) statusEl.textContent = 'Controlla il destinatario: inserisci un indirizzo email valido.';
            return;
        }
        const btn = document.getElementById('pdf-send-create-btn');
        if (!this.setButtonLoading(btn, true, 'Creazione bozza…')) return;
        try {
            const pdfBase64 = this._pdfToBase64(result.doc);
            const res = await API.createEmailDraft({ to, subject, body, filename: result.filename, pdfBase64 });
            if (res && res.success && res.draftId) {
                this._pendingPDF = null;
                const draftUrl = res.messageId
                    ? `https://mail.google.com/mail/u/0/#drafts/${res.messageId}`
                    : 'https://mail.google.com/mail/u/0/#drafts';
                const card = document.querySelector('#pdf-send-modal-overlay .modal-card');
                if (card) {
                    card.innerHTML = `
                        <div style="text-align:center; padding:10px 0;">
                            <i class="ph ph-check-circle text-gold" style="font-size:2.6rem;"></i>
                            <h3 style="margin:12px 0 6px; color:var(--text);">Bozza pronta</h3>
                            <p style="font-size:0.95rem; color:var(--text);">Bozza creata. La trovi nel tuo account Gmail, anche in Mail (iPhone) sotto Gmail → Bozze: è già completa, devi solo premere Invia.</p>
                            <p style="font-size:0.9rem; color:var(--text-muted);">Destinatario: <strong style="color:var(--text);">${to}</strong><br>Allegato: ${result.filename}</p>
                            <a class="btn btn-secondary" href="${draftUrl}" target="_blank" rel="noopener" style="text-decoration:none; margin-top:12px;">
                                <i class="ph ph-envelope-open"></i> Apri la bozza in Gmail
                            </a>
                            <button type="button" class="btn" style="background:rgba(255,255,255,0.1); margin-top:10px;" onclick="app.closePDFSendModal()">Chiudi</button>
                        </div>`;
                }
                this.showToast('Bozza email pronta!');
                return;
            }
            throw new Error((res && res.error) || 'Bozza non creata.');
        } catch (e) {
            console.warn('createEmailDraft fallito:', e);
            if (statusEl) statusEl.textContent = 'Bozza automatica non disponibile ora.';
            const fb = document.getElementById('pdf-send-fallback');
            if (fb) fb.style.display = '';
        } finally {
            this.setButtonLoading(btn, false);
        }
    }

    // Ripieghi (finche' lo script nuovo non e' distribuito).
    async sharePDFFallback() {
        const result = this._pendingPDF;
        if (!result) return;
        const to = document.getElementById('pdf-send-to')?.value.trim() || '';
        const subject = document.getElementById('pdf-send-subject')?.value || '';
        const body = document.getElementById('pdf-send-body')?.value || '';
        const pdfBlob = result.doc.output('blob');
        const pdfFile = new File([pdfBlob], result.filename, { type: 'application/pdf' });
        try {
            if (navigator.clipboard && navigator.clipboard.writeText && to) {
                await navigator.clipboard.writeText(to);
            }
        } catch (e) { /* ignora */ }
        if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
            try {
                await navigator.share({ files: [pdfFile], title: subject, text: body });
                return;
            } catch (err) {
                if (err && err.name === 'AbortError') return;
                console.warn('Share fallback:', err);
            }
        }
        this.mailtoPDFFallback();
    }

    mailtoPDFFallback() {
        const result = this._pendingPDF;
        if (!result) return;
        const to = document.getElementById('pdf-send-to')?.value.trim() || '';
        const subject = document.getElementById('pdf-send-subject')?.value || '';
        const body = document.getElementById('pdf-send-body')?.value || '';
        result.doc.save(result.filename);
        window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        this.showToast('PDF scaricato: allegalo alla mail prima di inviare.', 'success');
    }

    // --- History Page ---
    // Pagination state for History view
    getPaginationState() {
        const key = Store.getUserKey('test_history_pagination');
        const saved = localStorage.getItem(key);
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) { /* ignore */ }
        }
        return { currentPage: 1, pageSize: 10 };
    }

    savePaginationState(state) {
        const key = Store.getUserKey('test_history_pagination');
        localStorage.setItem(key, JSON.stringify(state));
    }

    // Helper: render a single report card
    renderReportCard(r) {
        let dateDisplay = r.date;
        if (r.date && r.date.includes('-')) {
            const parts = r.date.split('-');
            if (parts.length === 3) {
                dateDisplay = `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
        }

        // Determine Status/Badge (Case Insensitive & Smart Detection)
        const typeNorm = (r.type || '').trim().toUpperCase();
        const noteLower = String(r.notes || '').toLowerCase();

        // Treat as Absence if:
        // 1. Explicitly marked as absence (boolean)
        // 2. Absence field contains a string (e.g., 'ferie', 'malattia')
        // 3. Type is 'Assenza'
        // 4. Notes contain keywords like 'ferie', 'malattia', 'permesso', 'mutua'
        let isAbsence = r.absence === true || String(r.absence) === 'true' || (r.absence && r.absence !== '') || typeNorm === 'ASSENZA';
        if (!isAbsence && (noteLower.includes('ferie') || noteLower.includes('malattia') || noteLower.includes('permesso') || noteLower.includes('mutua') || noteLower.includes('lutto') || noteLower.includes('infortunio'))) {
            isAbsence = true;
        }

        // Badge Class Helper
        const getBadgeClass = (t, isAbs) => {
            if (isAbs) return 'badge-assenza';
            if (t === 'SEDE') return 'badge-sede';
            if (t.includes('TRASFERTA')) return 'badge-trasferta';
            if (t.includes('SMART')) return 'badge-smart';
            return 'badge';
        };

        const badgeClass = getBadgeClass(typeNorm, isAbsence);
        // If detected via notes or absence field, show specific label if possible
        let badgeLabel = typeNorm;
        if (isAbsence) {
            // Use the concrete absence type if available, otherwise fallback to "ASSENZA"
            badgeLabel = (r.absence && typeof r.absence === 'string' && r.absence !== 'true') ? r.absence.toUpperCase() : 'ASSENZA';
        }

        // Border Color Logic
        let borderColor = '#eab308'; // Default Yellow
        if (isAbsence) borderColor = '#ef4444'; // Red
        else if (typeNorm === 'SEDE') borderColor = '#3b82f6'; // Blue
        else if (typeNorm.includes('TRASFERTA')) borderColor = '#eab308'; // Yellow
        else if (typeNorm.includes('SMART')) borderColor = '#10b981'; // Green

        // Main Title Logic: If Absence, show the Note (Reason). If Work, show Location.
        const mainTitle = isAbsence ? (r.notes || 'Assenza Generica') : r.location;
        const mainTitleColor = isAbsence ? '#f87171' : 'inherit'; // Red title for absence

        // Marcatore festivita': se il report e' di un giorno festivo
        // italiano, lo segnala in rosso (giorno non lavorativo, ma il
        // report resta compilabile — es. straordinario in un festivo).
        let festivitaTag = '';
        try {
            if (r.date && typeof Festivita !== 'undefined' && Festivita.nomeFestivita) {
                const nomeFest = Festivita.nomeFestivita(r.date);
                if (nomeFest) festivitaTag = ` <span style="color:#f87171; font-size:0.8rem; font-weight:600;">🎉 ${nomeFest}</span>`;
            }
        } catch (e) { /* marcatore non disponibile: card invariata */ }

        return `
            <div class="card" style="border-left: 4px solid ${borderColor};">
                <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <strong class="text-gold" style="font-size:1.1rem;">${dateDisplay}</strong>${festivitaTag}
                         ${r.synced ? '<i class="ph ph-check-circle" style="color:#22c55e; font-size:0.8rem"></i>' : '<i class="ph ph-circle" style="color:#aaa; font-size:0.8rem"></i>'}
                    </div>
                    <span class="badge ${badgeClass}">${badgeLabel}</span>
                </div>

                <!-- Main Title: Location OR Absence Reason -->
                <div style="font-weight:600; font-size:1rem; margin-bottom:4px; color:${mainTitleColor}; text-transform: capitalize;">
                    ${isAbsence ? '<i class="ph ph-warning-circle"></i> ' : ''}${mainTitle}
                </div>

                ${isAbsence ?
                    /* Absence Layout: Simplified (Title is enough usually, maybe show hours if > 0) */
                    (r.totalHours && r.totalHours !== '0' && r.totalHours !== '0.0' ? `<div style="font-size:0.9rem; color:#aaa;">Ore segnate: <strong>${r.totalHours}</strong></div>` : '')
                    :
                    /* Regular Work Layout: Hours + Notes if any */
                    `<div style="font-size:0.9rem; color:#aaa;">
                        ${r.startTime} - ${r.endTime} &nbsp;|&nbsp; Tot: <strong>${r.totalHours}</strong>
                        ${r.overtime && r.overtime !== '0.0h' ? `<span style="color:#fbbf24; margin-left:5px;">(Str: ${r.overtime})</span>` : ''}
                     </div>
                     ${r.notes ? `<div style="font-size:0.85rem; color:#888; margin-top:5px; font-style:italic;">"${r.notes}"</div>` : ''}`
                }

                <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.05);">
                    <button class="btn btn-icon-only text-white" style="background:#3b82f6; width:auto; padding:6px 12px; color:white !important;" onclick="app.editReport('${r.id}')">
                        <i class="ph ph-pencil-simple" style="color:white !important;"></i> Modifica
                    </button>
                    <button class="btn btn-icon-only text-white" style="background:#ef4444; width:auto; padding:6px 12px; color:white !important;" onclick="app.deleteReport('${r.id}')">
                        <i class="ph ph-trash" style="color:white !important;"></i> Elimina
                    </button>
                </div>
            </div>
        `;
    }

    // --- Storico: voci sintetiche per i festivi senza report ---
    // I festivi (giorni rossi) compaiono nello Storico in automatico una
    // volta arrivato il giorno (data festivo <= oggi, confronto per data
    // locale, non orario): i festivi futuri NON compaiono. Se per un
    // festivo esiste gia' un report, resta la card del report (con il
    // marcatore 🎉 gia' previsto): niente duplicati. Le voci sintetiche
    // non sono report: non hanno Modifica/Elimina e non contano in
    // nessun totale. L'intervallo parte dal 1 gennaio dell'anno del
    // report piu' vecchio e arriva a oggi.
    getHistoryItems() {
        const reports = Store.getReports().slice();
        if (reports.length === 0) return [];
        const datesConReport = new Set(reports.map(r => r.date));
        let minDate = reports[0].date || '';
        for (const r of reports) {
            if (r.date && (!minDate || r.date < minDate)) minDate = r.date;
        }
        const startYear = parseInt(String(minDate).slice(0, 4), 10) || new Date().getFullYear();
        const oggi = new Date();
        const oggiStr = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, '0')}-${String(oggi.getDate()).padStart(2, '0')}`;
        const items = reports.slice();
        try {
            if (typeof Festivita !== 'undefined' && Festivita.festiviAnno) {
                for (let anno = startYear; anno <= oggi.getFullYear(); anno++) {
                    for (const h of Festivita.festiviAnno(anno)) {
                        if (h.data <= oggiStr && !datesConReport.has(h.data)) {
                            items.push({ _festivita: true, date: h.data, nomeFestivita: h.nome });
                        }
                    }
                }
            }
        } catch (e) { /* festivi non disponibili: solo report */ }
        items.sort((a, b) => new Date(b.date) - new Date(a.date));
        return items;
    }

    // Card sintetica per un festivo senza report: stesso stile delle card
    // report, riconoscibile come festività (nome della festa, data,
    // "giorno non lavorativo", zero ore). Niente Modifica/Elimina:
    // non è un report e non si può cancellare né modificare.
    renderHolidayCard(item) {
        let dateDisplay = item.date;
        if (item.date && item.date.includes('-')) {
            const parts = item.date.split('-');
            if (parts.length === 3) {
                dateDisplay = `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
        }
        return `
            <div class="card" style="border-left: 4px solid #ef4444;">
                <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <strong class="text-gold" style="font-size:1.1rem;">${dateDisplay}</strong>
                        <span style="color:#f87171; font-size:0.8rem; font-weight:600;">🎉 ${item.nomeFestivita}</span>
                    </div>
                    <span class="badge badge-festivita">FESTIVITÀ</span>
                </div>

                <div style="font-weight:600; font-size:1rem; margin-bottom:4px; color:#f87171;">
                    ${item.nomeFestivita}
                </div>

                <div style="font-size:0.9rem; color:#aaa;">
                    Giorno non lavorativo &nbsp;|&nbsp; Ore: <strong>0.0</strong>
                </div>
                <div style="font-size:0.85rem; color:#888; margin-top:5px; font-style:italic;">Il report non è obbligatorio.</div>
            </div>
        `;
    }

    // Riquadro saldo ferie/permessi nella pagina Stipendio: ore
    // residue con dettaglio iniziali + maturate − usate. Se il saldo
    // iniziale non e' ancora inserito, invita a compilarlo nelle
    // impostazioni invece di mostrare un numero fuorviante.
    renderLeaveBalance() {
        const box = document.getElementById('leave-balance');
        if (!box || !window.SaldoFerie) return;
        const now = new Date();
        const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0')
            + '-' + String(now.getDate()).padStart(2, '0');
        const res = window.SaldoFerie.compute(
            Store.getLeaveSettings(), Store.getReports(), todayStr);
        const fmt = (n) => (Math.round(n * 100) / 100).toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
        const meseLabel = (ym) => {
            const nomi = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
                'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
            const p = String(ym).split('-');
            return `${nomi[Number(p[1]) - 1]} ${p[0]}`;
        };
        const riga = (label, val, forte) => `<div class="leave-balance-row${forte ? ' leave-balance-row-strong' : ''}"><span>${label}</span><span>${fmt(val)} h</span></div>`;
        const colonna = (titolo, d) => d.configurato
            ? `<div class="leave-balance-col">
                   <div class="leave-balance-label">${titolo}</div>
                   <div class="leave-balance-value">${fmt(d.residue)} h</div>
                   ${d.residuoAP !== null && d.residuoAP !== undefined
                       ? `<div class="leave-balance-rows">${riga('Residuo AP', d.residuoAP)}${riga('Maturato', d.maturatoAC)}${riga('Goduto', -d.godutoAC)}${riga('Saldo', d.residue, true)}</div>`
                       : `<div class="leave-balance-detail">${fmt(d.iniziale)} accantonate + ${fmt(d.maturate)} maturate - ${fmt(d.usate)} usate</div>`}
               </div>`
            : `<div class="leave-balance-col">
                   <div class="leave-balance-label">${titolo}</div>
                   <div class="leave-balance-value leave-balance-missing">da inserire</div>
                   <div class="leave-balance-detail">Ore accantonate non ancora inserite</div>
               </div>`;
        const nessuno = !res.ferie.configurato && !res.permessi.configurato;
        box.innerHTML = `
            <div class="card leave-balance-card">
                <div class="leave-balance-title"><i class="ph ph-sun-horizon"></i> Saldo ferie e permessi a oggi</div>
                ${nessuno
                    ? `<p class="leave-balance-invite">Inserisci le ore di ferie e permessi già accantonate nelle impostazioni di questa pagina (ingranaggio in alto → "Ferie e permessi"), con il mese a cui si riferiscono: qui vedrai le ore residue aggiornate con i tuoi report.</p>`
                    : `<div class="leave-balance-cols">${colonna('Ferie residue', res.ferie)}${colonna('Permessi residui', res.permessi)}</div>
                       <div class="leave-balance-from">Come nel cedolino: Residuo AP + Maturato - Goduto = Saldo (il residuo AP &egrave; gi&agrave; nel saldo, non si somma due volte). Saldo a oggi, indipendente dal mese selezionato: maturazione il 15 del mese successivo, goduto dal suo giorno. Accantonate a ${meseLabel(res.startMonth)}.</div>`}
            </div>`;
    }

    renderHistory() {
        // Vista calendario: stessa pagina, stesso Storico, mese a colpo
        // d'occhio. La lista qui sotto resta invariata e predefinita.
        this.syncHistoryViewToggle();
        if (this.historyViewMode === 'calendario') {
            this.renderHistoryCalendar();
            return;
        }
        const calEl = document.getElementById('history-calendar');
        if (calEl) calEl.style.display = 'none';

        const container = document.getElementById('history-list');
        if (container) container.style.display = '';
        const paginationState = this.getPaginationState();
        const currentPage = paginationState.currentPage;
        const pageSize = paginationState.pageSize;

        // Report + festivi senza report (giorni rossi gia' arrivati),
        // in ordine di data (piu' recenti prima).
        const items = this.getHistoryItems();

        if (items.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">Nessun report.</p>';
            this.savePaginationState({ currentPage: 1, pageSize });
            return;
        }

        // Reset pagination if it exceeds available items
        const totalPages = Math.ceil(items.length / pageSize);
        if (currentPage > totalPages) {
            paginationState.currentPage = totalPages;
            this.savePaginationState(paginationState);
        }

        // Paginate
        const startIndex = (currentPage - 1) * pageSize;
        const paginatedItems = items.slice(startIndex, startIndex + pageSize);

        container.innerHTML = paginatedItems.map(it => it._festivita ? this.renderHolidayCard(it) : this.renderReportCard(it)).join('');

        // Add pagination controls if needed
        const paginationControls = document.getElementById('pagination-controls');
        if (totalPages > 1) {
            const paginationHtml = this.renderPaginationControls(currentPage, totalPages);
            container.innerHTML += paginationHtml;
            if (paginationControls) paginationControls.style.display = 'flex';
        } else {
            if (paginationControls) paginationControls.style.display = 'none';
        }

        this.savePaginationState({ currentPage, pageSize });
    }

    renderPaginationControls(currentPage, totalPages) {
        const prevDisabled = currentPage <= 1;
        const nextDisabled = currentPage >= totalPages;

        let pageButtons = '';
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            const isCurrent = i === currentPage;
            pageButtons += `<button class="btn ${isCurrent ? 'btn-primary' : 'btn-secondary'}" style="margin:0; ${isCurrent ? 'font-weight:600;' : ''}" onclick="app.goToPage(${i})">${i}</button>`;
        }

        return `
            <div style="display:flex; justify-content:center; align-items:center; gap:8px; margin-top:20px; padding:10px 0;">
                <button class="btn btn-sm" style="padding:6px 12px;" onclick="app.prevPage()" ${prevDisabled ? 'disabled' : ''}>
                    <i class="ph ph-chevron-left"></i>
                </button>
                ${pageButtons}
                <button class="btn btn-sm" style="padding:6px 12px;" onclick="app.nextPage()" ${nextDisabled ? 'disabled' : ''}>
                    <i class="ph ph-chevron-right"></i>
                </button>
                <span style="font-size:0.85rem; color:#888; margin-left:8px;">
                    ${currentPage} / ${totalPages}
                </span>
            </div>
        `;
    }

    prevPage() {
        const paginationState = this.getPaginationState();
        if (paginationState.currentPage > 1) {
            paginationState.currentPage--;
            this.savePaginationState(paginationState);
            this.renderHistory();
        }
    }

    nextPage() {
        const paginationState = this.getPaginationState();
        const items = this.getHistoryItems();
        const totalPages = Math.ceil(items.length / paginationState.pageSize);
        if (paginationState.currentPage < totalPages) {
            paginationState.currentPage++;
            this.savePaginationState(paginationState);
            this.renderHistory();
        }
    }

    goToPage(page) {
        const paginationState = this.getPaginationState();
        const items = this.getHistoryItems();
        const totalPages = Math.ceil(items.length / paginationState.pageSize);
        if (page >= 1 && page <= totalPages) {
            paginationState.currentPage = page;
            this.savePaginationState(paginationState);
            this.renderHistory();
        }
    }

    setPageSize(size) {
        const paginationState = this.getPaginationState();
        paginationState.pageSize = size;
        paginationState.currentPage = 1;
        this.savePaginationState(paginationState);
        this.renderHistory();
    }

    editReport(id) {
        const r = Store.getReports().find(x => x.id === id);
        if (r) {
            this.navigate('report', r);
        }
    }

    deleteReport(id) {
        if (confirm('Eliminare report definitivamente?')) {
            Store.deleteReport(id);
            this.renderHistory();
            API._post('deleteReport', { id });
        }
    }

    // --- Storico: vista calendario mensile ---
    // Interruttore Lista/Calendario: la lista resta principale e
    // predefinita, il calendario e' una vista in piu' (anteprima
    // approvata da Fabio il 12 dic 2026). Solo client: legge i report
    // gia' sincronizzati dell'utente loggato (Store.getReports li isola
    // per utente, admin incluso) e le festivita' di js/festivita.js;
    // la classificazione dei giorni sta in js/calendario.js.
    syncHistoryViewToggle() {
        const btnLista = document.getElementById('history-toggle-lista');
        const btnCal = document.getElementById('history-toggle-calendario');
        if (btnLista) btnLista.classList.toggle('active', this.historyViewMode !== 'calendario');
        if (btnCal) btnCal.classList.toggle('active', this.historyViewMode === 'calendario');
    }

    setHistoryViewMode(mode) {
        this.historyViewMode = (mode === 'calendario') ? 'calendario' : 'lista';
        this.renderHistory();
    }

    // La selezione mese del PDF e il mese del calendario restano
    // coerenti: cambiando il campo Mese, il calendario si sposta li'.
    onExportMonthChange(value) {
        if (!value) return;
        this.historyCalMonth = value;
        this.historyCalSelected = null;
        if (this.historyViewMode === 'calendario') this.renderHistoryCalendar();
    }

    historyCalNav(delta) {
        const base = this.historyCalMonth || this._localDateStr(new Date()).slice(0, 7);
        const parts = base.split('-').map(Number);
        const d = new Date(parts[0], parts[1] - 1 + delta, 1);
        this.historyCalMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        this.historyCalSelected = null;
        this.renderHistoryCalendar();
    }

    selectHistoryDay(dateStr) {
        this.historyCalSelected = dateStr;
        this.renderHistoryCalendar();
    }

    // Data locale 'yyyy-MM-dd' (niente trappola UTC di toISOString).
    _localDateStr(d) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    // Giorno di registrazione dell'utente loggato, stessa regola della
    // home: i giorni prima non sono mai mancanti, il giorno stesso si'
    // se non compilato. Senza createdAt (utenti vecchi) nessun taglio.
    _historySignupDateStr() {
        try {
            const me = (typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null;
            if (me && me.createdAt) {
                const sd = new Date(me.createdAt);
                if (!isNaN(sd.getTime())) return this._localDateStr(sd);
            }
        } catch (e) { /* createdAt non disponibile: comportamento invariato */ }
        return null;
    }

    renderHistoryCalendar() {
        const calEl = document.getElementById('history-calendar');
        if (!calEl) return;
        const listEl = document.getElementById('history-list');
        if (listEl) listEl.style.display = 'none';
        const paginationControls = document.getElementById('pagination-controls');
        if (paginationControls) paginationControls.style.display = 'none';
        calEl.style.display = '';

        const now = new Date();
        const oggiStr = this._localDateStr(now);
        const exportInput = document.getElementById('export-month');
        if (!this.historyCalMonth) {
            this.historyCalMonth = (exportInput && exportInput.value) || oggiStr.slice(0, 7);
        }
        // Calendario e selezione mese del PDF sempre sullo stesso mese.
        if (exportInput && exportInput.value !== this.historyCalMonth) {
            exportInput.value = this.historyCalMonth;
        }
        const parts = this.historyCalMonth.split('-').map(Number);
        const anno = parts[0], mese = parts[1];
        const reports = Store.getReports();
        const signupDateStr = this._historySignupDateStr();
        const monthData = Calendario.costruisciMese(anno, mese, reports, oggiStr, signupDateStr);

        const monthLabelRaw = new Date(anno, mese - 1, 1)
            .toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
        const monthLabel = monthLabelRaw.charAt(0).toUpperCase() + monthLabelRaw.slice(1);

        const weekdays = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']
            .map(g => `<span>${g}</span>`).join('');

        const cellsHtml = monthData.settimane.flat().map(cell => {
            if (!cell) return '<div class="cal-cell cal-blank" aria-hidden="true"></div>';
            const classes = ['cal-cell', 'cal-' + cell.stato];
            if (cell.isToday) classes.push('cal-today');
            if (this.historyCalSelected === cell.date) classes.push('cal-selected');
            // Report in un festivo: resta il colore del report, ma il
            // numero del giorno e' rosso (giorno rosso).
            if (cell.nomeFestivita && cell.reports.length > 0) classes.push('cal-festivo-report');
            const dot = cell.reports.length > 0
                ? '<span class="cal-dot"></span>'
                : '<span class="cal-dot cal-dot-empty"></span>';
            return `<button type="button" class="${classes.join(' ')}" onclick="app.selectHistoryDay('${cell.date}')" aria-label="${cell.date}">
                <span class="cal-day-num">${cell.giorno}</span>${dot}
            </button>`;
        }).join('');

        const legend = `
            <div class="cal-legend">
                <span class="cal-legend-item"><span class="cal-legend-dot cal-dot-sede"></span>Sede</span>
                <span class="cal-legend-item"><span class="cal-legend-dot cal-dot-trasferta"></span>Trasferta</span>
                <span class="cal-legend-item"><span class="cal-legend-dot cal-dot-smart"></span>Smart</span>
                <span class="cal-legend-item"><span class="cal-legend-dot cal-dot-assenza"></span>Ferie/Assenza</span>
                <span class="cal-legend-item"><span class="cal-legend-festivo">8</span>Festivo</span>
                <span class="cal-legend-item"><span class="cal-legend-mancante"></span>Mancante</span>
            </div>`;

        let detailHtml = '<p class="text-center text-muted cal-detail-hint">Tocca un giorno per vedere il dettaglio.</p>';
        if (this.historyCalSelected) {
            const selReports = reports.filter(r => r.date === this.historyCalSelected);
            const selCell = Calendario.classificaGiorno(this.historyCalSelected, selReports, oggiStr, signupDateStr);
            detailHtml = this.renderHistoryDayDetail(selCell);
        }

        calEl.innerHTML = `
            <div class="card cal-card">
                <div class="cal-header">
                    <button type="button" class="btn cal-nav-btn" onclick="app.historyCalNav(-1)" aria-label="Mese precedente">
                        <i class="ph ph-chevron-left"></i>
                    </button>
                    <div class="cal-month-label">${monthLabel}</div>
                    <button type="button" class="btn cal-nav-btn" onclick="app.historyCalNav(1)" aria-label="Mese successivo">
                        <i class="ph ph-chevron-right"></i>
                    </button>
                </div>
                <div class="cal-weekdays">${weekdays}</div>
                <div class="cal-grid">${cellsHtml}</div>
                ${legend}
            </div>
            <div id="history-day-detail">${detailHtml}</div>
        `;
    }

    // Dettaglio del giorno toccato nel calendario: se ci sono report,
    // le stesse card della lista (Modifica/Elimina inclusi); se manca,
    // spiega perche' e offre la compilazione con il form esistente
    // (navigate('report', { date }), come le pillole della home).
    renderHistoryDayDetail(cell) {
        const parts = cell.date.split('-').map(Number);
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        const labelRaw = d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        const label = labelRaw.charAt(0).toUpperCase() + labelRaw.slice(1);
        const heading = `<h3 class="cal-detail-title">${label}${cell.nomeFestivita ? ` <span class="cal-detail-festivo">🎉 ${cell.nomeFestivita}</span>` : ''}</h3>`;

        if (cell.reports.length > 0) {
            return heading + cell.reports.map(r => this.renderReportCard(r)).join('');
        }

        let text = '';
        let btnLabel = null;
        let btnClass = 'btn-primary';
        switch (cell.stato) {
            case 'mancante':
                text = cell.isToday
                    ? 'Non hai ancora compilato il report di oggi.'
                    : 'Report mancante per questo giorno.';
                btnLabel = cell.isToday ? 'Compila oggi' : 'Compila report';
                break;
            case 'festivo':
                text = 'Giorno non lavorativo: il report non è obbligatorio.';
                btnLabel = 'Compila comunque';
                btnClass = 'btn-secondary';
                break;
            case 'weekend':
                text = 'Fine settimana: nessun report richiesto.';
                btnLabel = 'Compila comunque';
                btnClass = 'btn-secondary';
                break;
            case 'futuro':
                text = 'Giorno futuro: nessun report ancora.';
                btnLabel = 'Compila report';
                btnClass = 'btn-secondary';
                break;
            default: // neutro: prima della registrazione
                text = 'Prima della registrazione: nessun report richiesto.';
                break;
        }

        return `
            ${heading}
            <div class="card cal-detail-card">
                <p class="cal-detail-text">${text}</p>
                ${btnLabel ? `<button type="button" class="btn ${btnClass}" onclick="app.navigate('report', { date: '${cell.date}' })">
                    <i class="ph ph-calendar-plus"></i> ${btnLabel}
                </button>` : ''}
            </div>
        `;
    }

    // --- Salary Page ---

    toggleSettings() {
        document.getElementById('settings-modal').classList.toggle('hidden');
        const form = document.querySelector('#settings-modal form');
        if (form && form.elements['pensionFund']) {
            this.togglePensionRate(!!form.elements['pensionFund'].checked);
        }
        this.refreshPushStatus();
    }

    // Il campo percentuale fondo pensione si vede solo con la spunta
    // attiva (come in busta: senza fondo, nessuna percentuale).
    togglePensionRate(on) {
        const group = document.getElementById('pension-rate-group');
        if (group) group.style.display = on ? '' : 'none';
    }

    // Stato del promemoria nella schermata impostazioni.
    // Suggerimento in pagina (mai popup/toast): compare solo quando le
    // notifiche non sono attive e spiega a cosa servono (promemoria ore
    // 18:00 se manca il report). Non chiede mai il permesso da solo:
    // l'utente attiva solo toccando "Attiva notifiche".
    async refreshPushStatus() {
        const box = document.getElementById('push-status');
        if (!box) return;
        if (!window.PushReminder) { box.textContent = ''; return; }
        const st = window.PushReminder.getStatus();
        if (!st.supported) {
            box.textContent = 'Questo browser non può inviare notifiche: non ti arriverà nessun promemoria report. Prova ad aprire Orari TS da un altro browser.';
            return;
        }
        if (st.permission === 'denied') {
            box.textContent = 'Hai bloccato le notifiche: non ti avviseremo se manca il report di oggi. Riattivale dalle impostazioni del browser o del telefono, poi torna qui.';
            return;
        }
        if (st.permission !== 'granted') {
            box.textContent = 'Notifiche spente: non ti avviseremo se non hai ancora compilato il report di oggi. Premi "Attiva notifiche" qui sotto e consenti quando te lo chiede il telefono.';
            return;
        }
        if (!st.enabled) {
            box.textContent = 'Notifiche consentite ma promemoria spento: spunta la casella qui sopra e premi "Salva Mese".';
            return;
        }
        // Permesso concesso e promemoria acceso: resta da verificare che
        // la sottoscrizione push sia registrata, altrimenti la notifica
        // con app chiusa non può partire (quella ad app aperta sì).
        let subscribed = true;
        try {
            if (typeof window.PushReminder.getSubscription === 'function') {
                subscribed = (await window.PushReminder.getSubscription()) != null;
            }
        } catch (e) { subscribed = true; /* in dubbio, non allarmare */ }
        box.textContent = subscribed
            ? (st.vapidConfigured
                ? `Promemoria attivo: alle ${st.time || '18:00'} ti avvisa se il report manca (anche ad app chiusa).`
                : `Promemoria attivo: alle ${st.time || '18:00'} ti avvisa se il report manca mentre l'app è aperta.`)
            : 'Promemoria attivo solo ad app aperta: la notifica con app chiusa non è registrata su questo dispositivo. Premi di nuovo "Attiva notifiche" per completare la registrazione.';
        if (st.isIOS) box.textContent += ' Su iPhone funziona solo con Orari TS aggiunto alla schermata Home.';
    }

    // Pulsante "Attiva notifiche": chiede il permesso (serve un gesto
    // dell'utente), registra il service worker e salva subito la spunta
    // del promemoria per il mese corrente, senza aspettare "Salva Mese".
    async enablePushNotifications() {
        if (!window.PushReminder) {
            this.showToast('Le notifiche non sono disponibili: ricarica la pagina e riprova.', 'error');
            return;
        }
        const st = window.PushReminder.getStatus();
        if (!st.supported) {
            this.showToast('Questo browser non può inviare notifiche. Prova ad aprire Orari TS da un altro browser.', 'error');
            return;
        }
        this.showToast('Ri-registrazione notifiche in corso...');
        const result = await window.PushReminder.setEnabled(true);
        if (!result) {
            this.showToast('Non hai consentito le notifiche: il promemoria resta spento. Puoi riattivarlo da "Attiva notifiche" quando vuoi.', 'error');
            this.refreshPushStatus();
            return;
        }
        if (!result.ok || !result.cloudOk) {
            this.showToast('Ri-registrazione non riuscita: premi di nuovo "Attiva notifiche". Nessun dato perso.', 'error');
            this.refreshPushStatus();
            return;
        }
        // Salva subito la spunta (mese corrente), come farebbe "Salva Mese".
        try {
            const month = document.getElementById('salary-month')?.value
                || new Date().toISOString().slice(0, 7);
            const cur = Store.getSettings(month);
            Store.saveSettings({ ...cur, reminderReport18: true }, month);
            if (!Store.supportsPerUserSettings()) Store.markSettingsPending();
            const form = document.querySelector('#settings-modal form');
            if (form && form.elements['reminderReport18']) form.elements['reminderReport18'].checked = true;
            window.PushReminder.schedule();
        } catch (e) { console.warn('Salvataggio promemoria fallito:', e); }
        this.showToast('Notifiche ri-registrate: promemoria report acceso all\'orario scelto. Ora chiudi l\'app e avvisa Dex per il test.');
        this.refreshPushStatus();
    }

    saveSettings(e) {
        e.preventDefault();
        const form = e.target;
        const fd = new FormData(form);
        // Lettura per tipo: la vecchia versione faceva parseFloat su tutto
        // e avrebbe azzerato la spunta del coniuge e i testi. Numeri con
        // parseFloat, comune/scaglioni come stringhe, spunta come booleano
        // (assente da FormData quando non selezionata = false).
        const numFields = ['baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'addComunaleAliquota', 'addComunaleEsenzione', 'addComunaleAnno', 'taxRate', 'pensionFundRate', 'nonCompeteAmount', 'addRegionaleAnnua', 'addComunaleAnnua'];
        const settings = {};
        numFields.forEach(k => {
            if (fd.has(k)) {
                const val = parseFloat(fd.get(k));
                settings[k] = isNaN(val) ? 0 : val;
            }
        });
        if (fd.has('comune')) settings.comune = String(fd.get('comune') || '').trim().toUpperCase();
        if (fd.has('addComunaleScaglioni')) settings.addComunaleScaglioni = String(fd.get('addComunaleScaglioni') || '');
        settings.hasDependentSpouse = !!(form.elements['hasDependentSpouse'] && form.elements['hasDependentSpouse'].checked);
        settings.pensionFund = !!(form.elements['pensionFund'] && form.elements['pensionFund'].checked);
        settings.reminderReport18 = !!(form.elements['reminderReport18'] && form.elements['reminderReport18'].checked);
        // Orario promemoria personale "HH:MM" (default 18:00): viaggia
        // sul cloud con le altre impostazioni dell'utente.
        const rt = String((form.elements['reminderTime'] && form.elements['reminderTime'].value) || '').trim();
        settings.reminderTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(rt) ? rt : '18:00';

        // Saldo ferie/permessi: campi vuoti = non inseriti, NON vanno
        // mandati al cloud (il backend li scriverebbe come 0, azzerando
        // un saldo gia' inserito) ne' salvati in locale come 0.
        const leave = {};
        ['vacationInitialHours', 'permitInitialHours', 'vacationAccrualMonthly', 'permitAccrualMonthly', 'vacationPrevYearHours', 'permitPrevYearHours'].forEach(k => {
            if (fd.has(k)) {
                const v = String(fd.get(k) || '').trim();
                if (v !== '') {
                    const n = parseFloat(v.replace(',', '.'));
                    if (!isNaN(n)) leave[k] = n;
                }
            }
        });
        if (fd.has('leaveBalanceStartMonth')) {
            const m = String(fd.get('leaveBalanceStartMonth') || '').trim();
            if (/^\d{4}-\d{2}$/.test(m)) leave.leaveBalanceStartMonth = m;
        }

        const currentMonth = document.getElementById('salary-month').value || new Date().toISOString().slice(0, 7);
        Store.saveSettings(settings, currentMonth); // Save to specific month!

        // Salvataggio sul cloud SEMPRE associato all'utente (API._post inietta
        // userId/userEmail nel payload) e al mese. MA il backend cloud attuale
        // salva le impostazioni per mese, senza utente: inviarle ora
        // sovrascriverebbe la riga di un altro utente. L'upload avviene solo
        // se il backend dichiara settingsPerUser (nuovo Apps Script);
        // altrimenti salvo solo in locale e marco l'upload in sospeso, che
        // verra' recuperato dal prossimo sync quando il backend sara' aggiornato.
        if (Store.supportsPerUserSettings()) {
            API._post('saveSettings', { month: currentMonth, ...settings });
            this.showToast(`Impostazioni salvate per ${currentMonth}`);
        } else {
            Store.markSettingsPending();
            this.showToast(`Impostazioni salvate per ${currentMonth} (solo su questo dispositivo per ora)`);
        }

        // Saldo ferie/permessi: non e' un valore "del mese" dello
        // stipendio, si salva sempre sulla riga del mese corrente vero
        // (aggiornamento parziale: gli altri campi della riga restano),
        // cosi' l'ultima modifica vince ovunque e i mesi successivi lo
        // ereditano. Solo i campi compilati viaggiano sul cloud.
        if (Object.keys(leave).length > 0) {
            const realMonth = new Date().toISOString().slice(0, 7);
            const all = Store.getAllSettingsRaw();
            Store.saveSettings({ ...(all[realMonth] || {}), ...leave }, realMonth);
            if (Store.supportsPerUserSettings()) {
                // Payload con la riga COMPLETA del mese corrente, non
                // solo i campi ferie: il backend abbina la riga per
                // stringa mese e la cella mese sul foglio e' una data,
                // quindi un salvataggio parziale creerebbe una riga
                // nuova con stipendio a zero che in lettura vince su
                // quella vera (successo il 12 dic 2026). Con la riga
                // completa, anche se appende, i valori restano giusti.
                // I campi ferie vuoti non viaggiano (mai azzerare un
                // saldo gia' inserito).
                const row = { ...Store.getSettings(realMonth), ...leave };
                ['leaveBalanceStartMonth', 'vacationInitialHours', 'permitInitialHours',
                    'vacationAccrualMonthly', 'permitAccrualMonthly',
                    'vacationPrevYearHours', 'permitPrevYearHours', 'vacationPrevYearHours', 'permitPrevYearHours'].forEach(k => {
                    if (row[k] === undefined || row[k] === null || row[k] === '') delete row[k];
                });
                API._post('saveSettings', { month: realMonth, ...row });
            } else {
                Store.markSettingsPending();
            }
        }

        // Nuovo orario promemoria: riprogramma subito il controllo locale.
        try { if (window.PushReminder) window.PushReminder.schedule(); } catch (e) { /* ignora */ }
        this.toggleSettings();
        this.renderSalary(currentMonth);
    }

    // Ricerca del Comune per l'addizionale comunale IRPEF (dati MEF).
    // Mostra i risultati con aliquota, eventuale esenzione e anno dei dati;
    // la scelta compila aliquota/esenzione (e scaglioni, se progressiva)
    // nei campi del modulo, che restano comunque modificabili a mano.
    async lookupComune() {
        const input = document.getElementById('salary-comune');
        const box = document.getElementById('comune-results');
        if (!input || !box) return;
        const q = input.value.trim();
        if (q.length < 2) {
            box.innerHTML = '<div style="font-size:0.8rem; color:#fbbf24;">Scrivi almeno 2 lettere del Comune.</div>';
            return;
        }
        box.innerHTML = '<div style="font-size:0.8rem; color:#aaa;">Ricerca nei dati MEF…</div>';
        try {
            const results = await window.ComuniService.search(q);
            if (!results || results.length === 0) {
                box.innerHTML = '<div style="font-size:0.8rem; color:#fbbf24;">Comune non trovato nei dati MEF. Inserisci l\'aliquota a mano (la trovi sull\'interrogatore ufficiale del Dipartimento delle Finanze).</div>';
                return;
            }
            // Un solo comune trovato: compila subito aliquota, esenzione e anno
            // nei campi dedicati, senza far toccare nulla all'utente.
            if (results.length === 1) {
                await this.selectComune(results[0].codice);
                return;
            }
            box.innerHTML = results.map(r => {
                const desc = !r.disponibile
                    ? 'aliquota non pubblicata: inseriscila a mano'
                    : r.multipla
                        ? `aliquote a scaglioni (${r.anno})${r.esente ? `, esente fino a € ${r.esente}` : ''}`
                        : `aliquota ${String(r.rates).replace('.', ',')}% (${r.anno})${r.esente ? `, esente fino a € ${r.esente}` : ''}${r.fallback ? ' — ultima nota, da confermare' : ''}`;
                return `<button type="button" class="btn" style="display:block; width:100%; text-align:left; margin-top:4px; padding:8px; font-size:0.85rem;" onclick="app.selectComune('${r.codice}')">${r.nome} (${r.pr}) — ${desc}</button>`;
            }).join('');
        } catch (e) {
            box.innerHTML = '<div style="font-size:0.8rem; color:#f87171;">Dati MEF non caricabili ora (serve la connessione). Inserisci l\'aliquota a mano.</div>';
        }
    }

    async selectComune(codice) {
        const box = document.getElementById('comune-results');
        try {
            const r = await window.ComuniService.byCode(codice);
            if (!r) return;
            const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
            setVal('salary-comune', r.nome);
            if (!r.disponibile) {
                setVal('salary-addcom-aliquota', '');
                setVal('salary-addcom-esente', '');
                setVal('salary-addcom-scaglioni', '');
                setVal('salary-addcom-anno', '');
                if (box) box.innerHTML = `<div style="font-size:0.8rem; color:#fbbf24;">${r.nome}: aliquota ${r.anno} non pubblicata dal Comune. Inserisci l'aliquota a mano.</div>`;
                return;
            }
            setVal('salary-addcom-esente', r.esente || 0);
            setVal('salary-addcom-anno', r.anno);
            if (r.multipla) {
                setVal('salary-addcom-aliquota', '');
                setVal('salary-addcom-scaglioni', r.rates.map(([lim, aliq]) => `${lim === null ? '' : lim}:${aliq}`).join(';'));
            } else {
                setVal('salary-addcom-aliquota', r.rates);
                setVal('salary-addcom-scaglioni', '');
            }
            if (box) {
                const desc = r.multipla ? 'aliquote a scaglioni' : `aliquota ${String(r.rates).replace('.', ',')}%`;
                box.innerHTML = `<div style="font-size:0.8rem; color:#4ade80;">${r.nome} (${r.pr}): ${desc} ${r.fallback ? `(ultima nota, ${r.anno} — da confermare)` : `(${r.anno})`}${r.esente ? `, esente fino a € ${r.esente}` : ''}. Ricordati di premere "Salva Mese".</div>`;
            }
        } catch (e) {
            if (box) box.innerHTML = '<div style="font-size:0.8rem; color:#f87171;">Errore nel caricamento dei dati. Inserisci l\'aliquota a mano.</div>';
        }
    }

    // Helper to calculate stats for a given month
    // --- Motore fiscale per il netto stimato (CCNL Metalmeccanici) ---
    // Il CCNL non cambia le regole fiscali, che sono nazionali. Fonti
    // verificate a dicembre 2026: TUIR art. 11 (scaglioni IRPEF) e art. 13
    // (detrazione lavoro dipendente), art. 12 (detrazione coniuge a
    // carico), L. 207/2024 (cuneo fiscale), D.L. 3/2020 (trattamento
    // integrativo), INPS circ. 6/2026 (contributi dipendente 9,49% con
    // CIGS, verificati sulla busta paga di ottobre 2026),
    // tabelle MEF per l'addizionale regionale Lombardia e per l'addizionale
    // comunale (elenchi ufficiali per Comune). Resta una STIMA, non il
    // cedolino ufficiale: non sono modellati tredicesima, conguaglio di
    // dicembre, altri familiari a carico, oneri detraibili/deducibili
    // (oltre al fondo pensione, modellato dal 12 dic 2026), fringe
    // benefit e TFR. L'addizionale comunale è
    // inclusa solo se il Comune e l'aliquota sono impostati.
    // Aliquota INPS dipendente: 9,19% IVS + 0,30% CIGS = 9,49%
    // (metalmeccanico industria in azienda con CIG; verificato sulla
    // busta paga di ottobre 2026: IVS 9,19% e CIGS 0,30% trattenuti
    // entrambi). Sopra la prima fascia retributiva (4.685 €/mese nel
    // 2026, soglia dedotta dalla stessa busta: contributo aggiuntivo
    // 1% su 237 € con imponibile 4.922 €) si aggiunge l'1% sulla parte
    // eccedente, come fa il sostituto d'imposta mese per mese.
    _inpsContributo(lordo) {
        if (!lordo || lordo <= 0) return 0;
        return lordo * 0.0949 + Math.max(0, lordo - 4685) * 0.01;
    }

    // IRPEF lorda annua su imponibile R. Scaglione intermedio: 35% nel
    // 2025, 33% dal 2026 (L. 199/2025).
    _irpefLordaAnnua(R, year) {
        const midRate = year >= 2026 ? 0.33 : 0.35;
        if (R <= 28000) return R * 0.23;
        if (R <= 50000) return 6440 + (R - 28000) * midRate;
        return 6440 + 22000 * midRate + (R - 50000) * 0.43;
    }

    // Detrazione per lavoro dipendente, TUIR art. 13 (identica 2025-2026).
    // Attenzione: la formula di legge ha una discontinuità voluta — a
    // R = 15.000 € vale 1.955 €, appena sopra salta a circa 3.100 € e poi
    // decresce. Qui è implementata esattamente, senza "lisciarla".
    _detrazioneLavoroDipendente(R) {
        let d;
        if (R <= 15000) d = 1955;
        else if (R <= 28000) d = 1910 + 1190 * (28000 - R) / 13000;
        else if (R <= 50000) d = 1910 * (50000 - R) / 22000;
        else d = 0;
        if (R > 25000 && R <= 35000) d += 65;
        return d;
    }

    // Cuneo fiscale L. 207/2024: ulteriore detrazione IRPEF annua.
    _cuneoDetrazione(R) {
        if (R > 20000 && R <= 32000) return 1000;
        if (R > 32000 && R <= 40000) return 1000 * (40000 - R) / 8000;
        return 0;
    }

    // Cuneo fiscale L. 207/2024: somma esente annua (voce netta non
    // tassata) per redditi fino a 20.000 €.
    _cuneoSommaEsente(R) {
        if (R <= 8500) return Math.min(0.071 * R, 603.50);
        if (R <= 15000) return Math.min(0.053 * R, 795);
        if (R <= 20000) return Math.min(0.048 * R, 960);
        return 0;
    }

    // Detrazione per coniuge a carico, TUIR art. 12 comma 1 lett. a)-b)
    // (testo in vigore dal 20/12/2025, D.Lgs. 192/2025; fonte ufficiale
    // def.finanze.it). Spetta per il coniuge non legalmente ed
    // effettivamente separato con reddito complessivo fino a 2.840,51 €.
    // R = reddito complessivo annuo (qui il reddito annuo previsto).
    // Fino a 15.000 €: 800 - 110 x (R / 15.000); tra 15.000 e 40.000 €:
    // 690 € fissi, con le maggiorazioni di legge tra 29.000 e 35.200 €;
    // tra 40.000 e 80.000 €: 690 x (80.000 - R) / 40.000; oltre 80.000 €: 0.
    _detrazioneConiuge(R) {
        let d;
        if (R <= 15000) d = 800 - 110 * (R / 15000);
        else if (R <= 40000) {
            d = 690;
            if (R > 29000 && R <= 29200) d += 10;
            else if (R > 29200 && R <= 34700) d += 20;
            else if (R > 34700 && R <= 35000) d += 30;
            else if (R > 35000 && R <= 35100) d += 20;
            else if (R > 35100 && R <= 35200) d += 10;
        }
        else if (R <= 80000) d = 690 * (80000 - R) / 40000;
        else d = 0;
        return Math.max(0, d);
    }

    // Addizionale comunale IRPEF annua su imponibile R.
    // `comunale` = { rates, esente }: rates numero = aliquota unica in %,
    // oppure lista [[limite, aliquota], ...] per i Comuni con aliquote
    // progressive sugli scaglioni IRPEF (limite null = oltre l'ultimo);
    // esente = soglia di reddito sotto la quale non si paga nulla.
    // Senza aliquota impostata (rates 0/null) il risultato e' 0.
    _addizionaleComunale(R, comunale) {
        if (!comunale || R <= 0) return 0;
        const esente = comunale.esente || 0;
        if (esente > 0 && R <= esente) return 0;
        const rates = comunale.rates;
        if (!rates) return 0;
        if (typeof rates === 'number') return R * rates / 100;
        if (Array.isArray(rates) && rates.length > 0) {
            let tax = 0;
            let prev = 0;
            for (const [limite, aliq] of rates) {
                const upper = (limite === null || limite === undefined) ? Infinity : limite;
                const portion = Math.max(0, Math.min(R, upper) - prev);
                tax += portion * aliq / 100;
                prev = upper;
                if (R <= upper) break;
            }
            return tax;
        }
        return 0;
    }

    // Festivita' nazionali cadute di DOMENICA nel mese: in busta paga
    // vengono pagate come giornaliera aggiuntiva ("festivita' non
    // godute"); nei giorni feriali sono gia' nella retribuzione
    // mensile e di sabato NON vengono pagate (verificato sulle buste
    // aprile 2026, 25 aprile sabato, e agosto 2026, Ferragosto
    // sabato: nessuna voce; ottobre 2026, San Francesco domenica:
    // pagata 116,69). Ritorna { count, nomi }.
    _festivitaDomenica(monthStr) {
        const year = parseInt(monthStr.split('-')[0], 10);
        const month = parseInt(monthStr.split('-')[1], 10);
        const nomi = [];
        if (typeof Festivita !== 'undefined' && Festivita.festiviAnno) {
            Festivita.festiviAnno(year).forEach(f => {
                const [y, m, d] = f.data.split('-').map(Number);
                if (m !== month) return;
                const dow = new Date(y, m - 1, d).getDay();
                if (dow === 0) nomi.push(f.nome);
            });
        }
        return { count: nomi.length, nomi };
    }

    // Addizionale regionale Lombardia (aliquote progressive, tabelle MEF).
    _addizionaleRegionaleLombardia(R) {
        return Math.min(R, 15000) * 0.0123
            + Math.max(0, Math.min(R, 28000) - 15000) * 0.0158
            + Math.max(0, Math.min(R, 50000) - 28000) * 0.0172
            + Math.max(0, R - 50000) * 0.0173;
    }

    // IRPEF netta cumulata e voci nette fino al mese `upto` (1..12) di
    // `year`, con il metodo del sostituto d'imposta (DPR 600/1973
    // art. 23): imponibili sommati da gennaio, imposta calcolata sul
    // reddito annuo previsto (cumulato x 12 / mesi trascorsi), detrazioni
    // rapportate ai mesi trascorsi, conguaglio implicito dei mesi prima.
    // `monthTaxables` è l'array degli imponibili mensili (gen..dic).
    // `opts` (facoltativo): { hasDependentSpouse, comunale } — la
    // detrazione per coniuge a carico (TUIR art. 12) e l'addizionale
    // comunale (aliquota del Comune di residenza) entrano nel cumulato
    // con lo stesso metodo delle altre voci.
    // `mesiConReddito` (facoltativo, default = `upto`): mesi da gennaio
    // a `upto` con imponibile > 0. Le voci annuali (detrazione lavoro
    // dipendente TUIR art. 13, cuneo, detrazione coniuge, somma esente
    // e trattamento integrativo) sono rapportate a questi mesi, non ai
    // mesi trascorsi: in busta paga le detrazioni spettano solo per il
    // periodo di lavoro nell'anno. Chi lavora tutto l'anno ha
    // mesiConReddito = upto e il risultato non cambia. La proiezione
    // del reddito e le addizionali restano invece rapportate a `upto`.
    _fiscoCumulato(monthTaxables, upto, year, opts, mesiConReddito) {
        if (upto <= 0) return { irpefNetta: 0, detrazioni: 0, sommaEsente: 0, trattamento: 0, addizionali: 0, addComunale: 0, detrConiuge: 0 };
        if (mesiConReddito === undefined || mesiConReddito === null) mesiConReddito = upto;
        mesiConReddito = Math.max(0, Math.min(mesiConReddito, upto));
        const cumTaxable = monthTaxables.slice(0, upto).reduce((s, x) => s + x, 0);
        const redditoAnnuoPrevisto = cumTaxable * 12 / upto;
        const irpefLordaAnnua = this._irpefLordaAnnua(redditoAnnuoPrevisto, year);
        const irpefLordaCum = irpefLordaAnnua / 12 * upto;
        const detrAnnua = this._detrazioneLavoroDipendente(redditoAnnuoPrevisto);
        // Le detrazioni non possono superare l'imposta lorda dovuta.
        // Rapportate ai mesi con reddito, non ai mesi trascorsi.
        const detrCum = Math.min(detrAnnua / 12 * mesiConReddito, irpefLordaCum);
        const cuneoDetrAnnua = this._cuneoDetrazione(redditoAnnuoPrevisto);
        const cuneoDetrCum = Math.min(cuneoDetrAnnua / 12 * mesiConReddito, Math.max(0, irpefLordaCum - detrCum));
        // Detrazione per coniuge a carico (TUIR art. 12): annua, rapportata
        // ai mesi con reddito e limitata all'imposta residua dopo le altre
        // detrazioni. Con reddito a zero vale zero (niente 250 € fissi).
        let detrConiugeCum = 0;
        if (opts && opts.hasDependentSpouse) {
            const detrConiugeAnnua = this._detrazioneConiuge(redditoAnnuoPrevisto);
            detrConiugeCum = Math.min(detrConiugeAnnua / 12 * mesiConReddito, Math.max(0, irpefLordaCum - detrCum - cuneoDetrCum));
        }
        const irpefNetta = Math.max(0, irpefLordaCum - detrCum - cuneoDetrCum - detrConiugeCum);
        const sommaEsente = this._cuneoSommaEsente(redditoAnnuoPrevisto) / 12 * mesiConReddito;
        // Trattamento integrativo (max 100 €/mese): reddito previsto fino a
        // 15.000 € e solo se l'imposta lorda supera la detrazione
        // (rapportata ai mesi con reddito) - 75 €.
        // Sopra i 15.000 € servirebbero le detrazioni per carichi/spese,
        // che l'app non conosce: in quel caso vale 0.
        let trattamento = 0;
        if (redditoAnnuoPrevisto <= 15000 && irpefLordaAnnua > (detrAnnua / 12 * mesiConReddito) - 75) {
            trattamento = 100 * mesiConReddito;
        }
        // Addizionali: se l'utente ha inserito il totale annuo
        // dell'anno precedente (metodo busta paga), la trattenuta
        // cumulata e' totale/11 per ogni mese gennaio-ottobre
        // (novembre e dicembre zero: buste 2026, rate presenti ad
        // aprile/agosto/ottobre con residui coerenti con fine a
        // ottobre, assenti a novembre); altrimenti stima in corso.
        const addizionali = (opts && opts.addRegionaleAnnua > 0)
            ? opts.addRegionaleAnnua / 11 * Math.min(upto, 10)
            : this._addizionaleRegionaleLombardia(redditoAnnuoPrevisto) / 12 * upto;
        const addComunale = (opts && opts.addComunaleAnnua > 0)
            ? opts.addComunaleAnnua / 11 * Math.min(upto, 10)
            : ((opts && opts.comunale)
                ? this._addizionaleComunale(redditoAnnuoPrevisto, opts.comunale) / 12 * upto
                : 0);
        return { irpefNetta, detrazioni: detrCum + cuneoDetrCum + detrConiugeCum, sommaEsente, trattamento, addizionali, addComunale, detrConiuge: detrConiugeCum };
    }

    // Lordo e voci di un singolo mese (base + straordinari + indennità).
    // Usato dal calcolo del netto anche per i mesi precedenti (cumulato).
    _salaryMonthParts(monthStr) {
        const settings = Store.getSettings(monthStr);
        const reports = Store.getReports().filter(r => r.date.startsWith(monthStr));

        let daysWorked = { sede: 0, rientro: 0, notte: 0, estero: 0, totale: 0 };
        let totalHours = 0;
        let ot25 = 0;
        let ot50 = 0;

        reports.forEach(r => {
            const parseNum = (v) => {
                const n = parseFloat(String(v).replace(',', '.'));
                return isNaN(n) ? 0 : n;
            };

            const hrs = parseNum(r.totalHours);
            const o25 = parseNum(r.overtime25);
            const o50 = parseNum(r.overtime50);

            if (hrs > 0) daysWorked.totale++;
            totalHours += hrs;

            const type = (r.type || '').toLowerCase();
            if (type === 'sede') daysWorked.sede++;
            if (type === 'trasferta_rientro') daysWorked.rientro++;
            if (type === 'trasferta_notte') daysWorked.notte++;
            if (type === 'trasferta_estero') daysWorked.estero++;

            ot25 += o25;
            ot50 += o50;
        });

        const base = settings.baseSalary;
        const rate = settings.hourlyRate;

        const extra25 = ot25 * (rate * 1.25);
        const extra50 = ot50 * (rate * 1.50);

        const allowanceReturnTotal = daysWorked.rientro * settings.allowanceReturn;
        const allowanceOvernightTotal = daysWorked.notte * settings.allowanceOvernight;
        const allowanceForeignTotal = daysWorked.estero * settings.allowanceForeign;

        const allowance = allowanceReturnTotal + allowanceOvernightTotal + allowanceForeignTotal;

        // Festivita' non godute: giornaliera per ogni festa nazionale
        // caduta di domenica, (base - patto di non concorrenza) / 26,
        // come in busta paga (ottobre 2026: (3.533,96 - 500)/26 =
        // 116,69 per San Francesco domenica 4 ottobre).
        const festWeekend = this._festivitaDomenica(monthStr);
        const giornaliera = Math.max(0, base - (settings.nonCompeteAmount || 0)) / 26;
        const festNonGodute = festWeekend.count * giornaliera;

        // Fondo pensione (COMETA): percentuale sulla retribuzione
        // utile TFR, che in busta e' esattamente base incl. patto +
        // indennita' trasferta + festivita' non godute (verificato
        // aprile/agosto/ottobre/novembre 2026: es. novembre
        // 3.533,96 + 360 + 350,07 = 4.244,03, 2% = 84,88).
        const pensionContribution = (settings.pensionFund && settings.pensionFundRate > 0)
            ? settings.pensionFundRate / 100 * (base + allowance + festNonGodute)
            : 0;

        const lordo = base + extra25 + extra50 + allowance + festNonGodute;

        return {
            settings, daysWorked, totalHours, ot25, ot50,
            base, extra25, extra50,
            allowance, allowanceReturnTotal, allowanceOvernightTotal, allowanceForeignTotal,
            festNonGodute, festNonGoduteCount: festWeekend.count,
            festNonGoduteNomi: festWeekend.nomi,
            pensionContribution,
            lordo
        };
    }

    calculateSalaryStats(monthStr) {
        if (!/^\d{4}-\d{2}$/.test(monthStr || '')) monthStr = new Date().toISOString().slice(0, 7);
        const year = parseInt(monthStr.split('-')[0], 10);
        const monthNum = parseInt(monthStr.split('-')[1], 10);
        const parts = this._salaryMonthParts(monthStr);

        // NETTO con metodo cumulativo: imponibili da gennaio al mese
        // corrente (lordi già salvati dell'utente), IRPEF e detrazioni
        // sul reddito annuo previsto, meno quanto già trattenuto nei
        // mesi precedenti. Con paga a zero il netto è zero: le detrazioni
        // non possono superare l'imposta dovuta (niente più 250 € fissi).
        const monthTaxables = [];
        // Contributo fondo pensione deducibile dall'imponibile IRPEF
        // fino a 5.164,57 €/anno (tetto cumulato da gennaio); INPS
        // resta sul lordo pieno. La trattenuta del mese corrente
        // riduce il netto per intero, anche oltre il tetto.
        let pensionDedCum = 0;
        for (let m = 1; m <= monthNum; m++) {
            const key = `${year}-${String(m).padStart(2, '0')}`;
            const partsM = (m === monthNum) ? parts : this._salaryMonthParts(key);
            const dedMese = Math.min(partsM.pensionContribution,
                Math.max(0, 5164.57 - pensionDedCum));
            pensionDedCum += dedMese;
            monthTaxables.push(partsM.lordo - this._inpsContributo(partsM.lordo) - dedMese);
        }
        // Mesi con reddito da gennaio a `upto`: le detrazioni annuali
        // spettano solo per il periodo lavorato (vedi _fiscoCumulato).
        // L'imponibile è > 0 se e solo se il lordo del mese è > 0.
        const mesiConReddito = (upto) => monthTaxables.slice(0, upto).filter(x => x > 0).length;
        const cur = this._fiscoCumulato(monthTaxables, monthNum, year, this._fiscoOpts(parts.settings), mesiConReddito(monthNum));
        const prev = this._fiscoCumulato(monthTaxables, monthNum - 1, year, this._fiscoOpts(parts.settings), mesiConReddito(monthNum - 1));
        const inps = this._inpsContributo(parts.lordo);
        const irpef = Math.max(0, cur.irpefNetta - prev.irpefNetta);
        const detrazioni = Math.max(0, cur.detrazioni - prev.detrazioni);
        const addizionali = Math.max(0, cur.addizionali - prev.addizionali);
        const addComunale = Math.max(0, cur.addComunale - prev.addComunale);
        const detrConiuge = Math.max(0, cur.detrConiuge - prev.detrConiuge);
        const sommaEsente = Math.max(0, cur.sommaEsente - prev.sommaEsente);
        const trattamentoIntegrativo = Math.max(0, cur.trattamento - prev.trattamento);
        const netto = Math.max(0, parts.lordo - inps - irpef - addizionali - addComunale - parts.pensionContribution + sommaEsente + trattamentoIntegrativo);

        return {
            month: monthStr,
            daysWorked: parts.daysWorked,
            ot25: parts.ot25,
            ot50: parts.ot50,
            base: parts.base,
            extra25: parts.extra25,
            extra50: parts.extra50,
            allowance: parts.allowance,
            allowanceReturnTotal: parts.allowanceReturnTotal,
            allowanceOvernightTotal: parts.allowanceOvernightTotal,
            allowanceForeignTotal: parts.allowanceForeignTotal,
            festNonGodute: parts.festNonGodute,
            festNonGoduteCount: parts.festNonGoduteCount,
            festNonGoduteNomi: parts.festNonGoduteNomi,
            pensionContribution: parts.pensionContribution,
            lordo: parts.lordo,
            netto,
            inps,
            irpef,
            detrazioni,
            detrConiuge,
            addizionali,
            addComunale,
            sommaEsente,
            trattamentoIntegrativo,
            settings: parts.settings
        };
    }

    // Opzioni fiscali per il cumulato, lette dalle impostazioni del mese:
    // spunta coniuge a carico e dati dell'addizionale comunale. Gli
    // scaglioni del Comune sono codificati in settings come
    // "limite:aliquota;limite:aliquota" (limite vuoto = oltre l'ultimo).
    _fiscoOpts(settings) {
        const s = settings || {};
        let rates = null;
        const scaglioni = String(s.addComunaleScaglioni || '').trim();
        if (scaglioni) {
            rates = [];
            scaglioni.split(';').forEach(part => {
                const [lim, aliq] = part.split(':');
                const a = parseFloat(aliq);
                if (isNaN(a)) return;
                const l = (lim === undefined || lim === '') ? null : parseFloat(lim);
                rates.push([isNaN(l) ? null : l, a]);
            });
            if (rates.length === 0) rates = null;
        } else if (s.addComunaleAliquota > 0) {
            rates = s.addComunaleAliquota;
        }
        return {
            hasDependentSpouse: !!s.hasDependentSpouse,
            comunale: rates ? { rates, esente: s.addComunaleEsenzione || 0 } : null,
            // Metodo busta paga: totali annui anno precedente (0/vuoto
            // = stima sull'anno in corso).
            addRegionaleAnnua: s.addRegionaleAnnua > 0 ? s.addRegionaleAnnua : 0,
            addComunaleAnnua: s.addComunaleAnnua > 0 ? s.addComunaleAnnua : 0
        };
    }

    formatMoney(amount) {
        if (amount === undefined || amount === null || isNaN(amount)) return '0,00';
        return amount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    renderSalary(monthStr) {
        // Saldo ferie/permessi in cima alla pagina (anche in vista annuale).
        this.renderLeaveBalance();
        try {
            // Default to current month if null/empty
            if (!monthStr) monthStr = new Date().toISOString().slice(0, 7);

            // Ensure Date Picker has the value
            const picker = document.getElementById('salary-month');
            if (picker && picker.value !== monthStr) {
                picker.value = monthStr;
            }

            if (this.showAnnual) {
                const year = monthStr.split('-')[0];
                this.renderAnnualSalary(year);
                return;
            }

            const container = document.getElementById('salary-stats');
            const stats = this.calculateSalaryStats(monthStr);

            container.innerHTML = `
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:20px;">
                    <div class="card text-center" style="margin:0; padding:10px;">
                        <div style="font-size:0.9rem; color:#aaa;">Giorni Lavorati</div>
                        <div style="font-size:1.2rem; font-weight:bold;">${stats.daysWorked.totale}</div>
                        <div style="font-size:0.7rem; color:#888;">${stats.daysWorked.sede} Sede / ${stats.daysWorked.rientro + stats.daysWorked.notte} Trasf.</div>
                    </div>
                    <div class="card text-center" style="margin:0; padding:10px;">
                        <div style="font-size:0.9rem; color:#aaa;">Straordinari</div>
                        <div style="font-size:1.1rem; font-weight:bold;">${stats.ot25.toFixed(1)}h <span style="font-size:0.8rem; font-weight:normal;">(25%)</span></div>
                        <div style="font-size:1.1rem; font-weight:bold;">${stats.ot50.toFixed(1)}h <span style="font-size:0.8rem; font-weight:normal; color:#f87171;">(50%)</span></div>
                    </div>
                </div>
                
                <div class="card mb-4">
                    <h4 style="border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:5px; margin-bottom:10px;">Dettaglio Lordo</h4>
                    <div class="data-row"><span>Base Mensile</span> <strong>€ ${this.formatMoney(stats.base)}</strong></div>
                    <div class="data-row"><span>Str. 25%</span> <strong>€ ${this.formatMoney(stats.extra25)}</strong></div>
                    <div class="data-row"><span>Str. 50%</span> <strong>€ ${this.formatMoney(stats.extra50)}</strong></div>
                    
                    ${stats.allowanceReturnTotal > 0 ? `<div class="data-row"><span style="color:#aaa; padding-left:10px;">- Ind. Rientro</span> <span>€ ${this.formatMoney(stats.allowanceReturnTotal)}</span></div>` : ''}
                    ${stats.allowanceOvernightTotal > 0 ? `<div class="data-row"><span style="color:#aaa; padding-left:10px;">- Ind. Pernott.</span> <span>€ ${this.formatMoney(stats.allowanceOvernightTotal)}</span></div>` : ''}
                    ${stats.allowanceForeignTotal > 0 ? `<div class="data-row"><span style="color:#aaa; padding-left:10px;">- Ind. Estero</span> <span>€ ${this.formatMoney(stats.allowanceForeignTotal)}</span></div>` : ''}
                    ${stats.allowance === 0 ? `<div class="data-row"><span>Indennità</span> <strong>€ 0,00</strong></div>` : ''}
                    ${stats.festNonGodute > 0 ? `<div class="data-row"><span style="color:#aaa; padding-left:10px;">- Festività non godute (${stats.festNonGoduteNomi.join(', ')})</span> <span>€ ${this.formatMoney(stats.festNonGodute)}</span></div>` : ''}

                    <div class="data-row" style="border-top:1px solid rgba(255,255,255,0.1); margin-top:5px; padding-top:5px;">
                        <span>TOTALE LORDO</span> <strong class="text-white">€ ${this.formatMoney(stats.lordo)}</strong>
                    </div>
                </div>

                <div class="card" style="background: linear-gradient(135deg, rgba(30,41,59,1) 0%, rgba(15,23,42,1) 100%); border:1px solid var(--primary-dim);">
                    <h4 style="border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:5px; margin-bottom:10px;">Dettaglio Netto (stima CCNL Metalmeccanici)</h4>
                    <div class="data-row"><span>INPS dipendente (9,19%)</span> <span>− € ${this.formatMoney(stats.inps)}</span></div>
                    <div class="data-row"><span>IRPEF netta del mese (cumulato annuo)</span> <span>− € ${this.formatMoney(stats.irpef)}</span></div>
                    ${stats.detrazioni > 0 ? `<div class="data-row"><span style="color:#aaa; padding-left:10px;">di cui detrazioni applicate</span> <span>€ ${this.formatMoney(stats.detrazioni)}</span></div>` : ''}
                    ${stats.detrConiuge > 0 ? `<div class="data-row"><span style="color:#aaa; padding-left:10px;">- Detrazione coniuge a carico (TUIR art. 12)</span> <span>€ ${this.formatMoney(stats.detrConiuge)}</span></div>` : ''}
                    <div class="data-row"><span>Addizionale regionale Lombardia${stats.settings.addRegionaleAnnua > 0 ? ' (anno precedente, 11 rate)' : ''}</span> <span>− € ${this.formatMoney(stats.addizionali)}</span></div>
                    ${(stats.settings.comune || stats.settings.addComunaleAnnua > 0) ? `<div class="data-row"><span>Addizionale comunale${stats.settings.comune ? ' ' + stats.settings.comune : ''}${stats.settings.addComunaleAnnua > 0 ? ' (anno precedente, 11 rate)' : (stats.settings.addComunaleAnno ? ` (aliquota ${stats.settings.addComunaleAnno})` : '')}</span> <span>− € ${this.formatMoney(stats.addComunale)}</span></div>` : ''}
                    ${stats.pensionContribution > 0 ? `<div class="data-row"><span>Fondo pensione (COMETA ${stats.settings.pensionFundRate}%)</span> <span>− € ${this.formatMoney(stats.pensionContribution)}</span></div>` : ''}
                    ${stats.sommaEsente > 0 ? `<div class="data-row"><span>Somma esente cuneo fiscale</span> <span>+ € ${this.formatMoney(stats.sommaEsente)}</span></div>` : ''}
                    ${stats.trattamentoIntegrativo > 0 ? `<div class="data-row"><span>Trattamento integrativo</span> <span>+ € ${this.formatMoney(stats.trattamentoIntegrativo)}</span></div>` : ''}
                    <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid rgba(255,255,255,0.1); margin-top:5px; padding-top:8px;">
                        <span>NETTO STIMATO</span>
                        <strong class="text-gold" style="font-size:1.5rem;">€ ${this.formatMoney(stats.netto)}</strong>
                    </div>
                    <div style="font-size:0.72rem; color:#aaa; margin-top:6px;">Stima, non è il cedolino: IRPEF e detrazioni sono calcolate sul lordo cumulato da gennaio. Non include tredicesima, conguaglio, altri familiari a carico e oneri detraibili.${(stats.settings.comune || stats.settings.addComunaleAnnua > 0) ? '' : ' Addizionale comunale non inclusa: imposta il Comune nelle impostazioni dello stipendio.'}</div>
                </div>
            `;

            // Populate settings form with stats.settings (which includes defaults if needed)
            const form = document.querySelector('#settings-modal form');
            document.querySelector('#settings-modal h3').innerHTML = `Impostazioni <span class="text-gold">${monthStr}</span>`;
            if (form && stats.settings) {
                Object.keys(stats.settings).forEach(k => {
                    if (form.elements[k]) {
                        // La spunta del coniuge va impostata con checked,
                        // non con value (che per un checkbox non la spunta).
                        if (form.elements[k].type === 'checkbox') form.elements[k].checked = !!stats.settings[k];
                        else form.elements[k].value = stats.settings[k];
                    }
                });
                // Saldo ferie/permessi: valori correnti dell'utente (non
                // del mese visualizzato); maturazione mensile precompilata
                // con i valori di partenza modificabili se mai salvata.
                const leave = Store.getLeaveSettings();
                ['vacationInitialHours', 'permitInitialHours', 'leaveBalanceStartMonth',
                    'vacationAccrualMonthly', 'permitAccrualMonthly', 'vacationPrevYearHours', 'permitPrevYearHours'].forEach(k => {
                    if (!form.elements[k]) return;
                    if (leave[k] !== undefined) form.elements[k].value = leave[k];
                    else if (k === 'vacationAccrualMonthly') form.elements[k].value = 13.33;
                    else if (k === 'permitAccrualMonthly') form.elements[k].value = 6;
                    else form.elements[k].value = '';
                });
                const resBox = document.getElementById('comune-results');
                if (resBox) resBox.innerHTML = '';
                if (form.elements['pensionFund']) {
                    this.togglePensionRate(!!form.elements['pensionFund'].checked);
                }
                this.refreshPushStatus();
            }
        } catch (e) {
            console.error("Render Salary Error:", e);
            document.getElementById('salary-stats').innerHTML = `<p class="text-center" style="color:#ef4444;">Errore caricamento dati: ${e.message}</p>`;
        }
    }

    toggleAnnual() {
        this.showAnnual = !this.showAnnual;
        // Don't lose context of current month picker value
        const currentVal = document.getElementById('salary-month')?.value || new Date().toISOString().slice(0, 7);
        this.renderSalary(currentVal);
    }

    renderAnnualSalary(year) {
        const container = document.getElementById('salary-stats');

        let monthsData = [];
        let totalBase = 0;
        let totalLordo = 0;
        let totalNetto = 0;

        // Always iterate 1-12
        for (let i = 1; i <= 12; i++) {
            const m = `${year}-${String(i).padStart(2, '0')}`;
            const stats = this.calculateSalaryStats(m);

            // For annual totals, we only sum if the month actually has REPORTS (work done)
            // OR should we sum base salary regardless? 
            // "13ma è media stipendio base mensile di tutti i mesi" -> Implies we average the base of months available?
            // User says: "voglio comunque vedere tutti i mesi dell'anno e la tredicesima"
            // Let's sum stats.base for the 13th calc (assuming 12 months full year for now)
            // But only sum Lordo/Netto if work was done (stats.lordo > base?) 
            // Actually, if no work, Lordo is just Base? No, if no reports, stats.daysWorked.totale is 0. 
            // CCNL: usually you are paid base even if sick/holiday... but this app tracks REPORTS.
            // If no report, we assume 0 pay?? 
            // User context is "Work Reports". Likely no report = no pay (freelance style logic?) 
            // BUT defaults imply "Stipendio" (Salary). 
            // Let's assume: If 0 reports, we display 0 values but show the Base setting for reference.

            const hasActivity = stats.daysWorked.totale > 0;

            totalBase += stats.base; // Sum base for average (assuming full employment)
            if (hasActivity) {
                totalLordo += stats.lordo;
                totalNetto += stats.netto;
            }

            monthsData.push({ ...stats, hasActivity });
        }

        const tredicesimaLordo = totalBase / 12;
        // Estimate Net for 13th
        const avgTaxRate = totalLordo > 0 ? (1 - (totalNetto / totalLordo)) : 0.30;
        const tredicesimaNetto = tredicesimaLordo * (1 - avgTaxRate);

        const annualLordo = totalLordo + tredicesimaLordo;
        const annualNetto = totalNetto + tredicesimaNetto;

        container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                <h3 class="text-gold" style="margin:0;">Riepilogo ${year}</h3>
                <button class="btn btn-back" onclick="app.toggleAnnual()">
                    <i class="ph ph-arrow-left"></i> Torna al Mese
                </button>
            </div>

            <div class="card mb-4" style="background: linear-gradient(135deg, rgba(30,41,59,1) 0%, rgba(15,23,42,1) 100%);">
                 <div class="data-row"><span>Totale Annuo Lordo (+13ma)</span> <strong>€ ${this.formatMoney(annualLordo)}</strong></div>
                 <div class="data-row"><span>Totale Annuo Netto (+13ma)</span> <strong class="text-gold">€ ${this.formatMoney(annualNetto)}</strong></div>
                 <div class="data-row" style="margin-top:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.1); font-size:0.85rem; color:#aaa;">
                    <span>Di cui 13ma (Lordo / Netto)</span> <span>€ ${this.formatMoney(tredicesimaLordo)} / € ${this.formatMoney(tredicesimaNetto)}</span>
                 </div>
            </div>
            
            <div style="max-height:400px; overflow-y:auto; padding-right:5px;">
                ${monthsData.map(d => `
                    <div style="display:flex; justify-content:space-between; padding:12px 0; border-bottom:1px solid rgba(255,255,255,0.05); align-items:center;">
                        <span style="font-weight:bold; width:20%; color:${d.hasActivity ? 'white' : '#777'};">${d.month}</span>
                        <div style="text-align:right; width:80%;">
                            ${d.hasActivity ? `
                                <div style="font-size:0.9rem; display:flex; justify-content:space-between; margin-left:10%;">
                                    <span>Lord: € ${this.formatMoney(d.lordo)}</span>
                                    <span style="color:#fbbf24;">Net: € ${this.formatMoney(d.netto)}</span>
                                </div>
                            ` : `
                                <div style="font-size:0.8rem; color:#555; text-align:right;">(Base: € ${this.formatMoney(d.base)})</div>
                            `}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }


    // --- Assistente AI Tecnosistem ---
    toggleAIAssistant() {
        const existing = document.getElementById('ai-modal-overlay');
        if (existing) {
            this.closeAIAssistant();
            return;
        }

        const user = Auth.getCurrentUser();
        const userName = user ? user.name.split(' ')[0] : 'Fabio';

        const modalDiv = document.createElement('div');
        modalDiv.id = 'ai-modal-overlay';
        modalDiv.className = 'modal-overlay';
        modalDiv.onclick = () => this.closeAIAssistant();

        modalDiv.innerHTML = `
            <div class="modal-card fade-in ai-modal-card" onclick="event.stopPropagation()">
                <!-- Header Chat AI -->
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:14px; margin-bottom:12px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div class="ai-icon-pulse" style="width:36px; height:36px; font-size:1.2rem;">
                            <i class="ph ph-sparkle"></i>
                        </div>
                        <div style="text-align:left;">
                            <h3 style="margin:0; font-size:1.15rem; color:var(--text); font-weight:700;">Assistente AI</h3>
                            <span style="font-size:0.75rem; color:var(--primary);">Tecnosistem Intelligence</span>
                        </div>
                    </div>
                    <button type="button" class="btn btn-icon-only ai-close-btn" style="padding:4px 8px; font-size:1.1rem; background:rgba(255,255,255,0.1);" onclick="app.closeAIAssistant()">
                        <i class="ph ph-x"></i>
                    </button>
                </div>

                <!-- Chat Messages Container -->
                <div id="ai-chat-messages" class="ai-chat-body" style="max-height:360px; min-height:220px; overflow-y:auto; display:flex; flex-direction:column; gap:10px; padding:6px 2px; margin-bottom:12px;">
                    <div class="ai-bubble ai-bubble-bot">
                        Ciao <strong>${userName}</strong>! Chiedimi le tue ore, i giorni mancanti o lo stipendio.
                    </div>
                </div>

                <!-- Form Invio Domanda -->
                <form onsubmit="app.handleAISubmit(event)" style="display:flex; gap:8px;">
                    <input type="text" id="ai-user-input" placeholder="Chiedi all'AI (es. Quante ore ho fatto?)" autocomplete="off" style="flex:1; padding:10px 14px; font-size:0.92rem; border-radius:10px; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.15); color:white;">
                    <button type="submit" class="btn btn-primary btn-icon-only" style="width:46px; height:44px; padding:0; border-radius:10px; flex-shrink:0;">
                        <i class="ph ph-paper-plane-right" style="font-size:1.2rem;"></i>
                    </button>
                </form>

                <!-- Footer Opzionale Chiave API -->
                <div style="margin-top:10px; text-align:center;">
                    <details style="font-size:0.75rem; color:var(--text-muted); cursor:pointer;">
                        <summary>⚙️ Configurazione Chiave API (Opzionale Gemini)</summary>
                        <div style="margin-top:8px; display:flex; gap:6px;">
                            <input type="password" id="ai-api-key-input" placeholder="Incolla chiave Google Gemini API" value="${AI.getApiKey()}" style="font-size:0.75rem; padding:6px; flex:1; border-radius:6px; border:1px solid #444; background:#222; color:white;">
                            <button type="button" class="btn btn-sm" style="font-size:0.75rem; padding:6px 10px; background:rgba(255,255,255,0.15);" onclick="app.saveAIApiKey()">Salva</button>
                        </div>
                    </details>
                </div>
            </div>
        `;

        document.body.appendChild(modalDiv);
        const input = document.getElementById('ai-user-input');
        if (input) input.focus();
    }

    closeAIAssistant() {
        const modal = document.getElementById('ai-modal-overlay');
        if (modal) modal.remove();
    }

    saveAIApiKey() {
        const input = document.getElementById('ai-api-key-input');
        if (input) {
            AI.setApiKey(input.value);
            this.showToast('Chiave API salvata!', 'success');
        }
    }

    handleAISubmit(event) {
        event.preventDefault();
        const input = document.getElementById('ai-user-input');
        if (!input) return;
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        this.sendAIMessage(text);
    }

    async sendAIMessage(text) {
        const chat = document.getElementById('ai-chat-messages');
        if (!chat) return;

        // Bubble utente
        const userDiv = document.createElement('div');
        userDiv.className = 'ai-bubble ai-bubble-user';
        userDiv.textContent = text;
        chat.appendChild(userDiv);

        // Indicatore di digitazione / thinking
        const botDiv = document.createElement('div');
        botDiv.className = 'ai-bubble ai-bubble-bot';
        botDiv.innerHTML = '<i class="ph ph-spinner ph-spin text-gold"></i> Elaborazione in corso...';
        chat.appendChild(botDiv);
        chat.scrollTop = chat.scrollHeight;

        try {
            const res = await AI.ask(text, Store, Auth);
            
            // Format risposta con markdown pulito e sicuro
            let rawText = res.text || '';
            let formatted = rawText
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/\*\*(.+?)\*\*/gs, '<strong>$1</strong>')
                .replace(/\*([^\*\n]+?)\*/g, '<em>$1</em>')
                .replace(/\n/g, '<br>');

            // Etichetta visibile della fonte: Gemini o motore locale, così
            // si vede sempre da dove arriva la risposta. Se Gemini ha
            // fallito, l'errore viene mostrato qui sopra la risposta locale.
            let sourceBadge = '';
            if (res.source === 'gemini') {
                sourceBadge = `<div style="font-size:0.72rem; color:#fbbf24; margin-bottom:6px;">✨ Risposta Gemini${res.model ? ' · ' + res.model : ''}</div>`;
            } else if (res.source === 'locale') {
                sourceBadge = `<div style="font-size:0.72rem; color:#94a3b8; margin-bottom:6px;">📱 Risposta locale — calcolata dai tuoi dati su questo dispositivo</div>`;
            }
            if (res.geminiError) {
                sourceBadge += `<div style="font-size:0.8rem; color:#fca5a5; margin-bottom:6px;">⚠️ ${res.geminiError}</div>`;
            }

            botDiv.innerHTML = sourceBadge + formatted;

            // Se l'AI propone un'azione rapida
            if (res.action) {
                const actionBtn = document.createElement('button');
                actionBtn.className = 'btn btn-primary btn-sm';
                actionBtn.style.marginTop = '10px';
                actionBtn.style.display = 'inline-flex';
                actionBtn.style.width = 'auto';
                actionBtn.style.padding = '8px 14px';
                actionBtn.style.fontSize = '0.85rem';
                actionBtn.innerHTML = res.action.label;
                actionBtn.onclick = () => this.handleAIAction(res.action);
                botDiv.appendChild(document.createElement('br'));
                botDiv.appendChild(actionBtn);
            }

        } catch (err) {
            botDiv.innerHTML = `<span style="color:#ef4444;">Si è verificato un errore nell'elaborazione. Riprova.</span>`;
        }

        chat.scrollTop = chat.scrollHeight;
    }

    async handleAIAction(action) {
        // Azioni dell'AI: solo due. La conferma di salvataggio di un
        // report compilato con testo libero (serve il tocco dell'utente
        // prima di scrivere) e la sincronizzazione cloud (stessa
        // dell'icona nuvola, silenziosa: niente toast, l'icona mostra
        // lo spinner e la spunta a sync riuscita). Niente navigazioni
        // automatiche dalle risposte.
        if (action.type === 'save_report') {
            const report = {
                ...action.payload,
                id: Date.now().toString(),
                synced: false
            };
            Store.addReport(report);
            this.showToast('Report inserito con successo!', 'success');
            this.closeAIAssistant();
            this.navigate('history');
            this.sync();
        } else if (action.type === 'sync') {
            this.closeAIAssistant();
            this.sync();
        }
    }

    // --- Metodi Gestione Password & Utenti ---

    showResetPasswordRequestModal() {
        const container = document.getElementById('user-modal-container') || document.body;
        document.getElementById('reset-request-modal-overlay')?.remove();

        const modalDiv = document.createElement('div');
        modalDiv.id = 'reset-request-modal-overlay';
        modalDiv.className = 'modal-overlay';
        modalDiv.onclick = () => modalDiv.remove();

        modalDiv.innerHTML = `
            <div class="modal-card fade-in" onclick="event.stopPropagation()">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <i class="ph ph-shield-warning text-gold" style="font-size:1.6rem;"></i>
                        <h3 style="margin:0; font-size:1.15rem; color:var(--text); font-weight:700;">Richiedi Reset Password</h3>
                    </div>
                    <button type="button" class="btn btn-icon-only" style="padding:4px 8px; font-size:1.1rem; background:rgba(255,255,255,0.1);" onclick="document.getElementById('reset-request-modal-overlay').remove()">
                        <i class="ph ph-x"></i>
                    </button>
                </div>
                <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:16px; text-align:left;">
                    Inserisci il tuo username registrato. Ti invieremo una password temporanea via email all'indirizzo registrato, per accedere e cambiarla. La richiesta resta visibile anche all'amministratore.
                </p>
                <form onsubmit="app.handleSubmitResetRequest(event)">
                    <div class="form-group" style="text-align:left;">
                        <label style="font-size:0.85rem; color:var(--text-muted);">Username</label>
                        <input type="text" id="reset-req-identifier" required placeholder="es. mario.rossi" style="font-size:0.95rem; padding:10px;">
                    </div>
                    <div style="display:flex; gap:10px; margin-top:18px;">
                        <button type="button" class="btn" style="flex:1; background:rgba(255,255,255,0.1);" onclick="document.getElementById('reset-request-modal-overlay').remove()">Annulla</button>
                        <button type="submit" class="btn btn-primary" style="flex:1.4;">
                            <i class="ph ph-paper-plane-right"></i> Invia Richiesta all'Admin
                        </button>
                    </div>
                </form>
            </div>
        `;
        container.appendChild(modalDiv);
    }

    // Trova l'utente per una richiesta di reset password.
    // Fallback admin legacy: nei browser in cui il primario locale porta
    // ancora l'identita' legacy fabio.sandrini (con hash), mergeCloudUsers
    // non importa la riga cloud bubibs ("Skipping admin user"), quindi la
    // ricerca per 'bubibs' o 'bubibs@gmail.com' fallisce. Se
    // l'identificatore e' un alias admin, la richiesta parte con il
    // primario locale: il backend (v2.5) risolve l'utente dal foglio per
    // id/username/email e legge l'email DAL FOGLIO, quindi la mail arriva
    // a bubibs@gmail.com. Un identificatore non admin non si risolve mai
    // al primario; un utente davvero inesistente resta non trovato.
    // (Il primario usato come fallback deve essere a sua volta un utente
    // admin: se il flag isPrimary fosse finito su un altro utente, il
    // fallback non scatta e la richiesta resta "Utente non trovato".)
    findUserForResetRequest(users, identifier) {
        const idClean = (identifier || '').trim().toLowerCase();
        const list = users || [];
        const user = list.find(u =>
            (u.email && u.email.trim().toLowerCase() === idClean) ||
            (u.username && u.username.trim().toLowerCase() === idClean)
        );
        if (user) return user;
        if (Auth.isAdminIdentifier && Auth.isAdminIdentifier(idClean)) {
            const primary = list.find(u => u.isPrimary);
            if (primary && Auth.isAdminUser && Auth.isAdminUser(primary)) return primary;
        }
        return null;
    }

    async handleSubmitResetRequest(e) {
        e.preventDefault();
        const identifierRaw = document.getElementById('reset-req-identifier')?.value;
        if (!identifierRaw) return;
        const submitBtn = e.target?.querySelector('button[type="submit"]');
        // Anti doppio clic: se e' gia' in corso, ignora l'invio ripetuto.
        if (submitBtn && submitBtn.dataset.loading === '1') return;
        // Feedback immediato: il pulsante mostra subito che il clic e' stato preso
        // mentre la sincronizzazione cloud (lenta) e' in corso.
        this.setButtonLoading(submitBtn, true, 'Invio in corso…');
        try {
        const identifier = identifierRaw.trim().toLowerCase();

        // Sincronizza gli utenti dal cloud PRIMA di cercare: in una scheda
        // privata o su un dispositivo nuovo l'utente puo' non esistere
        // ancora in locale (stesso schema di login() in js/auth.js).
        // Se il cloud non risponde, si procede comunque con gli utenti locali.
        if (window.API && typeof window.API.fetchUsers === 'function') {
            try {
                const cloudUsers = await window.API.fetchUsers();
                if (cloudUsers && cloudUsers.length > 0) {
                    Auth.mergeCloudUsers(cloudUsers);
                }
            } catch (err) {
                console.warn('Verifica utenti cloud durante richiesta reset:', err);
            }
        }

        const users = Auth.getUsers();
        const user = this.findUserForResetRequest(users, identifier);
        if (!user) {
            this.showToast('Non trovo questo utente. Controlla username o email.', 'error');
            return;
        }

        // Genera codice OTP per il reset
        const code = String(Math.floor(100000 + Math.random() * 900000));
        const expiresAt = Date.now() + (15 * 60 * 1000); // 15 min

        // Salva richiesta nel Cloud (Google Sheets) - visibile a tutti i dispositivi admin
        const requestData = {
            id: 'req_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            userId: user.id,
            userName: user.name,
            userEmail: user.email,
            username: user.username,
            code: code,
            expiresAt: expiresAt,
            status: 'pending',
            createdAt: new Date().toISOString(),
            requestedAt: new Date().toISOString()
        };

        // Il backend (v2.5) genera la password temporanea lato server e la
        // invia via email all'indirizzo registrato: l'utente rientra anche
        // da sloggato, senza aspettare l'admin. Con backend vecchio
        // (emailSent assente) resta il messaggio precedente.
        let emailSent = false;
        if (window.API && typeof window.API.saveResetRequest === 'function') {
            try {
                const res = await window.API.saveResetRequest(requestData);
                emailSent = !!(res && res.emailSent);
            } catch (err) {
                console.warn('Errore salvataggio richiesta reset su cloud:', err);
            }
        }

        // Backup locale per compatibilità (non sincronizzato tra dispositivi)
        const localRequests = JSON.parse(localStorage.getItem('test_tecnosistem_reset_requests') || '[]');
        localRequests.push(requestData);
        localStorage.setItem('test_tecnosistem_reset_requests', JSON.stringify(localRequests));

        document.getElementById('reset-request-modal-overlay')?.remove();
        if (emailSent) {
            this.showToast('Richiesta inviata. Controlla la tua email: ti abbiamo mandato la password temporanea per accedere.', 'success');
        } else {
            this.showToast('Richiesta inviata all\'amministratore. Riceverai una password temporanea.', 'success');
        }
        } finally {
            // Riabilita sempre il pulsante, anche in caso di errore.
            this.setButtonLoading(submitBtn, false);
        }
    }

    // Configurazione guidata parametri stipendio per nuovi utenti (default 0)
    showSalaryOnboardingModal(user) {
        if (!user || user.isPrimary) return;

        document.getElementById('salary-onboarding-modal-overlay')?.remove();
        const container = document.getElementById('user-modal-container') || document.body;
        const modalDiv = document.createElement('div');
        modalDiv.id = 'salary-onboarding-modal-overlay';
        modalDiv.className = 'modal-overlay';

        modalDiv.innerHTML = `
            <div class="modal-card fade-in" style="max-width:440px;" onclick="event.stopPropagation()">
                <div style="text-align:center; margin-bottom:14px;">
                    <div style="font-size:2.2rem; color:var(--primary); margin-bottom:6px;">
                        <i class="ph ph-currency-eur"></i>
                    </div>
                    <h3 style="margin:0; font-size:1.2rem; color:var(--text); font-weight:700;">Configurazione Stipendio</h3>
                    <p style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">
                        Benvenuto <strong>${user.name || user.username}</strong>! Paga base e paga oraria partono da <strong>0.00 €</strong>; le diarie di trasferta sono già impostate a <strong>30/60/105 €</strong> (rientro/notte/estero), come quelle di Fabio. Puoi modificarle ora o in seguito dalla sezione Stipendio.
                    </p>
                </div>

                <form onsubmit="app.handleSaveOnboardingSalary(event)">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; text-align:left;">
                        <div class="form-group" style="margin-bottom:10px;">
                            <label style="font-size:0.78rem; color:var(--text-muted);">Paga Base Mensile (€)</label>
                            <input type="number" id="onb-base-salary" step="0.01" placeholder="0.00" value="0.00" style="font-size:0.9rem; padding:8px;">
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label style="font-size:0.78rem; color:var(--text-muted);">Paga Oraria Base (€/h)</label>
                            <input type="number" id="onb-hourly-rate" step="0.01" placeholder="0.00" value="0.00" style="font-size:0.9rem; padding:8px;">
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label style="font-size:0.78rem; color:var(--text-muted);">Diaria Rientro (€)</label>
                            <input type="number" id="onb-allowance-return" step="0.01" placeholder="30.00" value="30.00" style="font-size:0.9rem; padding:8px;">
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label style="font-size:0.78rem; color:var(--text-muted);">Diaria Notte (€)</label>
                            <input type="number" id="onb-allowance-overnight" step="0.01" placeholder="60.00" value="60.00" style="font-size:0.9rem; padding:8px;">
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label style="font-size:0.78rem; color:var(--text-muted);">Diaria Estero (€)</label>
                            <input type="number" id="onb-allowance-foreign" step="0.01" placeholder="105.00" value="105.00" style="font-size:0.9rem; padding:8px;">
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label style="font-size:0.78rem; color:var(--text-muted);">Aliquota Tasse (%)</label>
                            <input type="number" id="onb-tax-rate" step="0.1" placeholder="0" value="0" style="font-size:0.9rem; padding:8px;">
                        </div>
                    </div>

                    <div style="display:flex; flex-direction:column; gap:8px; margin-top:16px;">
                        <button type="submit" class="btn btn-primary" style="padding:11px; font-size:0.95rem;">
                            <i class="ph ph-check-circle"></i> Salva Parametri Personali
                        </button>
                        <button type="button" class="btn" style="background:rgba(255,255,255,0.08); font-size:0.85rem; padding:9px;" onclick="document.getElementById('salary-onboarding-modal-overlay').remove()">
                            Salta per ora (paga a 0,00 €, diarie 30/60/105 €)
                        </button>
                    </div>
                </form>
            </div>
        `;
        container.appendChild(modalDiv);
    }

    async handleSaveOnboardingSalary(e) {
        e.preventDefault();
        const baseSalary = parseFloat(document.getElementById('onb-base-salary')?.value) || 0;
        const hourlyRate = parseFloat(document.getElementById('onb-hourly-rate')?.value) || 0;
        const allowanceReturn = parseFloat(document.getElementById('onb-allowance-return')?.value) || 0;
        const allowanceOvernight = parseFloat(document.getElementById('onb-allowance-overnight')?.value) || 0;
        const allowanceForeign = parseFloat(document.getElementById('onb-allowance-foreign')?.value) || 0;
        const taxRate = parseFloat(document.getElementById('onb-tax-rate')?.value) || 0;

        const newSettings = {
            baseSalary,
            hourlyRate,
            allowanceReturn,
            allowanceOvernight,
            allowanceForeign,
            taxRate,
            // Default promemoria per ogni nuovo utente: attivo 18:00,
            // modificabile/spegnibile dalle impostazioni.
            reminderReport18: true,
            reminderTime: '18:00'
        };

        Store.saveSettings(newSettings, 'default');
        const currentMonth = new Date().toISOString().slice(0, 7);
        Store.saveSettings(newSettings, currentMonth);

        document.getElementById('salary-onboarding-modal-overlay')?.remove();

        // I valori inseriti all'iscrizione devono finire SEMPRE sul cloud,
        // associati a questo utente. Prima sincronizzazione: serve a capire
        // se il backend cloud distingue gli utenti (settingsPerUser).
        // Se si', carico subito 'default' e mese corrente (API._post inietta
        // userId nel payload); se no, salvo solo in locale e marco l'upload
        // in sospeso: verra' recuperato dal prossimo sync dopo l'aggiornamento
        // del backend, senza che l'utente debba reinserire nulla.
        await this.sync();
        if (Store.supportsPerUserSettings()) {
            API._post('saveSettings', { month: 'default', ...newSettings });
            API._post('saveSettings', { month: currentMonth, ...newSettings });
            Store.clearPendingSettings();
            this.showToast('Parametri stipendio configurati e salvati sul cloud!', 'success');
        } else {
            Store.markSettingsPending();
            this.showToast('Parametri stipendio configurati (solo su questo dispositivo per ora)', 'success');
        }
    }

    async confirmDeleteUser(userId, userName) {
        if (!confirm(`Sei sicuro di voler eliminare definitivamente l'utente "${userName}"?\n\nNon potrà più accedere con questo account.`)) {
            return;
        }

        const res = await Auth.deleteUser(userId);
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        this.showToast(`Utente "${userName}" eliminato con successo.`, 'success');
        this.refreshAdminUserList();
    }

    async adminResetUserPassword(userId, userName) {
        const newPwd = prompt(`Inserisci la nuova password per "${userName}":`);
        if (!newPwd) return;

        const users = Auth.getUsers();
        const target = users.find(u => u.id === userId);
        if (!target) return;

        const res = await Auth.resetPassword(target.email || target.username, newPwd);
        if (!res.success) {
            this.showToast(res.error, 'error');
            return;
        }

        this.showToast(`Password di "${userName}" aggiornata con successo!`, 'success');
    }

    // Sincronizza gli utenti dal cloud e aggiorna il menu
    async syncUsersFromCloud() {
        const currentUser = Auth.getCurrentUser();
        if (!currentUser || !currentUser.isPrimary) {
            this.showToast('Solo l\'amministratore può sincronizzare gli utenti.', 'error');
            return;
        }

        const syncBtn = document.getElementById('sync-btn');
        const syncIcon = document.getElementById('sync-icon');
        const syncText = document.getElementById('sync-text');

        syncBtn.disabled = true;
        syncBtn.textContent = 'Sincronizzazione...';
        syncIcon.className = 'ph ph-spinner ph-spin text-gold';

        try {
            const cloudUsers = await API.fetchUsers();
            if (cloudUsers && cloudUsers.length > 0) {
                Auth.mergeCloudUsers(cloudUsers);
                // Sincronizzazione utenti silenziosa: niente toast, il pulsante
                // mostra già "Sincronizzazione..." e poi torna ad "Aggiorna Utenti".
                // Anche con zero utenti dal cloud non si mostra nulla: il
                // pulsante torna normale e l'elenco resta quello locale.
            }
            this.renderUsersManagement();
        } catch (e) {
            console.error('Sync users error:', e);
            this.showToast('Non sono riuscito a sincronizzare gli utenti dal cloud. Controlla la connessione e riprova.', 'error');
        } finally {
            syncBtn.disabled = false;
            syncBtn.textContent = 'Aggiorna Utenti';
            syncIcon.className = 'ph ph-arrow-ralign-left text-gold';
        }
    }

    // Renderizza la vista gestione utenti
    async renderUsersManagement() {
        const container = document.getElementById('users-list');
        const loadingState = document.getElementById('loading-state');
        const usersContainer = document.getElementById('users-container');

        const users = await Auth.getAllUsers();

        if (loadingState) loadingState.style.display = 'none';
        if (usersContainer) usersContainer.style.display = 'block';
        if (!container) return;

        if (users.length === 0) {
            container.innerHTML = '<p class="text-center text-muted" style="padding:20px;">Nessun utente registrato.</p>';
            return;
        }

        const adminUser = users.find(u => u.isPrimary);
        const otherUsers = users.filter(u => !u.isPrimary);

        let html = '';

        // Sezione Amministratore
        if (adminUser) {
            html += `
                <div class="card" style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,215,0,0.3); border-radius:12px; padding:14px; margin-bottom:20px;">
                    <h3 style="margin:0 0 10px 0; font-size:1rem; color:var(--primary); display:flex; align-items:center; gap:8px;">
                        <i class="ph ph-shield-check"></i>
                        Utente Principale
                    </h3>
                    <div style="display:flex; gap:15px; flex-wrap:wrap; font-size:0.85rem; color:var(--text-muted);">
                        <div><strong>Nome:</strong> ${adminUser.name}</div>
                        <div><strong>Username:</strong> ${adminUser.username}</div>
                        <div class="flex-shrink-0"><a href="mailto:${adminUser.email}">${adminUser.email}</a></div>
                        <div><strong>Telefono:</strong> ${adminUser.phone || '-'}</div>
                        <div><strong>Ruolo:</strong> <span style="color:#FFD700;">ADMIN ★</span></div>
                    </div>
                </div>
            `;
        }

        // Sezione Utenti Registrazione
        if (otherUsers.length > 0) {
            html += `
                <h4 style="margin:0 0 12px 0; color:var(--text-muted); font-size:0.85rem;">Utenti Registrati (${otherUsers.length})</h4>
            `;

            html += otherUsers.map(u => `
                <div class="card" style="margin-bottom:10px; border-left: 4px solid #3b82f6;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <div style="font-weight:600; color:var(--text);">${u.name}</div>
                            <div style="font-size:0.75rem; color:var(--text-muted);">
                                <span>${u.email || u.username}</span>
                                ${u.phone ? `<br><span>${u.phone}</span>` : ''}
                            </div>
                        </div>
                        <div style="display:flex; gap:6px; flex-shrink:0;">
                            <button class="btn btn-sm" style="padding:4px 8px; font-size:0.75rem; background:#3b82f6; color:white;" onclick="app.adminResetUserPassword('${u.id}', '${(u.name || '').replace(/'/g, "\\'")}')" title="Reimposta Password">
                                <i class="ph ph-key"></i> Reset
                            </button>
                            <button class="btn btn-sm" style="padding:4px 8px; font-size:0.75rem; background:#ef4444; color:white;" onclick="app.confirmDeleteUser('${u.id}', '${(u.name || '').replace(/'/g, "\\'")}')" title="Elimina Utente">
                                <i class="ph ph-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
        } else {
            html += '<p class="text-center text-muted" style="padding:20px;">Nessun altro utente registrato.</p>';
        }

        container.innerHTML = html;
    }

    goBack() {
        // Torna alla pagina precedente o all'home
        if (document.referrer.includes('user-management.html')) {
            window.history.back();
        } else {
            window.location.href = 'index.html';
        }
    }

}

window.app = new App();
window.Auth = Auth;
window.API = API;
window.Store = Store;
