
// --- CONFIGURATION ---
const SHEET_REPORTS = "Reports";
const SHEET_CONTACTS = "Contacts";
const SHEET_SETTINGS = "Settings";
const SHEET_USERS = "Users";
const SHEET_RESET_REQUESTS = "ResetRequests";
const SHEET_PUSH = "PushSubscriptions";

// --- IMPOSTAZIONI STIPENDIO PER UTENTE (v2.3) ---
// Colonne del foglio Settings: l'ordine esistente nel foglio (month ...
// userEmail) + le nuove colonne in coda. Ogni riga appartiene a un utente
// (colonna userId). Le righe storiche senza userId appartengono
// all'utente primario (Fabio): sono le sue e restano sue.
// Campi numerici letti dal foglio: gli altri (comune, scaglioni,
// hasDependentSpouse, reminderReport18, leaveBalanceStartMonth,
// pensionFund) passano come sono.
// In coda i campi del saldo ferie/permessi: mese di riferimento
// (leaveBalanceStartMonth, testo YYYY-MM), ore gia' accantonate
// (vacationInitialHours, permitInitialHours) e ore maturate al mese
// (vacationAccrualMonthly, permitAccrualMonthly). Partono vuoti:
// li compila l'utente nelle impostazioni.
// In fondo i campi per allineare il netto alla busta paga: fondo
// pensione (pensionFund spunta, pensionFundRate percentuale
// lavoratore), quota patto di non concorrenza gia' inclusa nel
// lordo mensile (nonCompeteAmount, per la giornaliera delle
// festivita' non godute) e totali annui delle addizionali dell'anno
// precedente da dividere in 11 rate (addRegionaleAnnua,
// addComunaleAnnua). Partono vuoti come i campi ferie.
var SETTINGS_HEADERS = ['month', 'baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate', 'year', 'userId', 'userEmail', 'comune', 'addComunaleAliquota', 'addComunaleEsenzione', 'addComunaleAnno', 'addComunaleScaglioni', 'hasDependentSpouse', 'reminderReport18', 'leaveBalanceStartMonth', 'vacationInitialHours', 'permitInitialHours', 'vacationAccrualMonthly', 'permitAccrualMonthly', 'pensionFund', 'pensionFundRate', 'nonCompeteAmount', 'addRegionaleAnnua', 'addComunaleAnnua', 'vacationPrevYearHours', 'permitPrevYearHours', 'reminderTime'];
var SETTINGS_NUMERIC = ['baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate', 'addComunaleAliquota', 'addComunaleEsenzione', 'addComunaleAnno', 'vacationInitialHours', 'permitInitialHours', 'vacationAccrualMonthly', 'permitAccrualMonthly', 'pensionFundRate', 'nonCompeteAmount', 'addRegionaleAnnua', 'addComunaleAnnua', 'vacationPrevYearHours', 'permitPrevYearHours'];
// Numerici facoltativi (saldo ferie/permessi + campi busta paga): in
// una riga nuova restano vuoti (non 0) finche' l'utente non li compila.
var SETTINGS_OPTIONAL_NUMERIC = ['vacationInitialHours', 'permitInitialHours', 'vacationAccrualMonthly', 'permitAccrualMonthly', 'pensionFundRate', 'nonCompeteAmount', 'addRegionaleAnnua', 'addComunaleAnnua', 'vacationPrevYearHours', 'permitPrevYearHours'];
// Colonne nuove (v2.3 + saldo ferie/permessi + busta paga): se la cella
// e' vuota il campo NON viene restituito (cosi' il client mantiene il
// suo default locale: es. coniuge a carico e promemoria 18:00 per
// Fabio, che nelle righe storiche non hanno valore; per il saldo
// ferie/permessi, cella vuota = saldo iniziale non ancora inserito;
// per i campi busta paga, cella vuota = non ancora compilati).
// Un valore esplicito false/0 viene invece restituito come tale.
var SETTINGS_NEW_FIELDS = ['comune', 'addComunaleAliquota', 'addComunaleEsenzione', 'addComunaleAnno', 'addComunaleScaglioni', 'hasDependentSpouse', 'reminderReport18', 'leaveBalanceStartMonth', 'vacationInitialHours', 'permitInitialHours', 'vacationAccrualMonthly', 'permitAccrualMonthly', 'pensionFund', 'pensionFundRate', 'nonCompeteAmount', 'addRegionaleAnnua', 'addComunaleAnnua', 'vacationPrevYearHours', 'permitPrevYearHours', 'reminderTime'];

// Id dell'utente primario (colonna isPrimary nel foglio Users), o ''
// se non trovato. Serve ad attribuire le righe storiche senza userId.
function getPrimaryUserId(ss) {
  try {
    const sheet = ss.getSheetByName(SHEET_USERS);
    if (!sheet) return '';
    const data = sheet.getDataRange().getValues();
    if (!data || data.length < 2) return '';
    const headers = data[0];
    const idIdx = headers.indexOf('id');
    const primIdx = headers.indexOf('isPrimary');
    if (idIdx < 0 || primIdx < 0) return '';
    for (let i = 1; i < data.length; i++) {
      const v = data[i][primIdx];
      if (v === true || v === 1 || String(v).toLowerCase() === 'true') return String(data[i][idIdx]);
    }
  } catch (e) { /* ignora: nessun primario trovato */ }
  return '';
}

// --- DO POST ---
function doPost(e) {
  // Check if e exists
  if (!e || !e.postData) {
     return ContentService.createTextOutput(JSON.stringify({success:false, error:'No postData found. This function must be called via POST request.'})).setMimeType(ContentService.MimeType.JSON);
  }

  const params = typeof e.postData.contents === 'string' ? JSON.parse(e.postData.contents) : {};
  const action = e.parameter.action;
  
  if (action === 'saveReport') return saveReport(params);
  if (action === 'deleteReport') return deleteReport(params);
  if (action === 'saveContact') return saveContact(params);
  if (action === 'deleteContact') return deleteContact(params);
  if (action === 'saveSettings') return saveSettings(params);
  if (action === 'saveUser') return saveUser(params);
  if (action === 'deleteUser') return deleteUser(params);
  if (action === 'saveResetRequest') return saveResetRequest(params);
  if (action === 'savePushSubscription') return savePushSubscription(params);
  if (action === 'createEmailDraft') return createEmailDraft(params);
  if (action === 'getPushSubscriptions') return getPushSubscriptions(params);
  if (action === 'getResetRequests') return getResetRequests(params);
  if (action === 'updateResetRequest') return updateResetRequest(params);
  if (action === 'runDailyReminders') return runDailyReminders(params);

  return ContentService.createTextOutput(JSON.stringify({success:false, error:'Unknown action'})).setMimeType(ContentService.MimeType.JSON);
}

// --- DO GET ---
function doGet(e) {
  if (!e || !e.parameter) {
    return ContentService.createTextOutput("Error: No parameters found. If you are running this in the editor, use 'testDoGet' function instead.").setMimeType(ContentService.MimeType.TEXT);
  }

  const action = e.parameter.action;
  if (action === 'ping') return ContentService.createTextOutput("pong");
  if (action === 'getData') return getData(e.parameter);
  if (action === 'getUsers') return getUsers(e.parameter);
  if (action === 'getResetRequests') return getResetRequests(e.parameter);
  if (action === 'getPushSubscriptions') return getPushSubscriptions(e.parameter);
  if (action === 'translate') return translateAction(e.parameter);

  return ContentService.createTextOutput(JSON.stringify({success:false, error:'Unknown action'})).setMimeType(ContentService.MimeType.JSON);
}

// --- TEST FUNCTION ---
function testDoGet() {
  const e = {
    parameter: {
      action: 'getData'
    }
  };
  const result = doGet(e);
  Logger.log(result.getContent());
}

// --- ACTIONS ---

function getData(params) {
  params = params || {};
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const userId = params.userId || '';
  const userEmail = params.userEmail ? params.userEmail.toLowerCase() : '';
  const isPrimary = params.isPrimary === '1' || !userId;
  
  // 1. Reports
  const sheetReports = getOrCreateSheet(ss, SHEET_REPORTS);
  const dataRange = sheetReports.getDataRange();
  const values = dataRange.getValues();
  const displayValues = dataRange.getDisplayValues();
  
  let reports = [];
  if (values && values.length > 1) {
    const headersReports = values.shift();
    displayValues.shift();

    reports = values.map((row, rowIndex) => {
      let r = {};
      headersReports.forEach((h, i) => {
          let val = row[i];
          let displayVal = displayValues[rowIndex][i];
          
          let key = String(h).toLowerCase().replace(/[^a-z0-9]/g, '');
          if (!key) key = 'column' + i;

          if (key === 'date') {
               if (val instanceof Date) {
                   r[key] = Utilities.formatDate(val, ss.getSpreadsheetTimeZone(), "yyyy-MM-dd");
               } else {
                   r[key] = displayVal;
               }
               return;
          }

          const isNumeric = ['totalhours', 'overtime', 'overtime25', 'overtime50', 'straordinari', 'straord', 'ore'].some(term => key.includes(term));

          if (isNumeric) {
               if (displayVal.includes(':')) {
                   let parts = displayVal.split(':');
                   let h = parseInt(parts[0], 10) || 0;
                   let m = parseInt(parts[1], 10) || 0;
                   r[key] = parseFloat((h + (m / 60)).toFixed(2));
               } else {
                   let n = parseFloat(displayVal.replace(',', '.'));
                   r[key] = isNaN(n) ? 0 : n;
               }
               return;
          }

          r[key] = val;
      });
      return r;
    });

    // Filtro Multi-Utente:
    // Se utente primario (o nessun userId): restituisce tutti i record (inclusi i record legacy).
    // Se altro utente: restituisce solo i record associati al suo userId o userEmail.
    if (!isPrimary && userId) {
      reports = reports.filter(r => {
        const rUser = String(r.user || r.userid || '').trim();
        const rEmail = String(r.useremail || '').trim().toLowerCase();
        return rUser === String(userId) || (userEmail && rEmail === userEmail);
      });
    }
  }

  // 2. Contacts
  const sheetContacts = getOrCreateSheet(ss, SHEET_CONTACTS);
  const dataContacts = sheetContacts.getDataRange().getValues();
  let contacts = [];
  if (dataContacts && dataContacts.length > 1) {
    const headersContacts = dataContacts.shift();
    contacts = dataContacts.map(row => {
      let c = {};
      headersContacts.forEach((h, i) => c[h] = row[i]);
      return c;
    });

    if (!isPrimary && userId) {
      contacts = contacts.filter(c => String(c.user || c.userId || '') === String(userId));
    }
  }

  // 3. Settings (Month Specific, PER UTENTE — v2.3)
  // La risposta contiene SOLO le impostazioni dell'utente che richiede
  // (mappa piatta mese -> valori) + il flag settingsPerUser:true, che il
  // client usa per decidere se caricare le impostazioni sul cloud.
  // Le righe storiche senza userId appartengono all'utente primario.
  // L'ultima riga vince per ogni mese (stesso criterio di prima).
  const primaryUserId = getPrimaryUserId(ss);
  const requesterId = String(userId || '').trim();
  const requesterEmail = String(userEmail || '').trim().toLowerCase();
  const requesterIsPrimary = isPrimary || (primaryUserId !== '' && requesterId === primaryUserId);
  // Proprietario delle righe da restituire:
  // - richiedente con id: lui (righe con il suo userId; righe storiche
  //   senza userId SOLO se e' il primario);
  // - chiamata anonima (es. login, senza userId): il primario (storico).
  const ownerId = requesterId || primaryUserId;
  const ownerIsPrimary = !requesterId || requesterIsPrimary;

  const sheetSettings = getOrCreateSheet(ss, SHEET_SETTINGS);
  const settingsRange = sheetSettings.getDataRange();
  const valuesSettings = settingsRange.getValues();
  const displaySettings = settingsRange.getDisplayValues();

  let settingsMap = {};
  if (valuesSettings && valuesSettings.length > 1) {
    const headersSettings = valuesSettings.shift();
    displaySettings.shift();

    if (headersSettings && headersSettings.length > 0) {
        valuesSettings.forEach((row, rowIndex) => {
            let s = {};
            headersSettings.forEach((h, i) => {
              // Campi nuovi (v2.3) con cella vuota: non restituiti, cosi'
              // il client mantiene il default locale (niente regressioni
              // sulle righe storiche: es. coniuge/promemoria di Fabio).
              if (SETTINGS_NEW_FIELDS.indexOf(h) !== -1 && (row[i] === '' || row[i] === null || row[i] === undefined)) return;
              s[h] = row[i];
            });

            if (!s.month) return;
            const rowUserId = String(s.userId || '').trim();
            const rowEmail = String(s.userEmail || '').trim().toLowerCase();
            let mine = false;
            if (rowUserId) {
              mine = (ownerId !== '' && rowUserId === ownerId) ||
                     (ownerId === '' && requesterEmail !== '' && rowEmail === requesterEmail);
            } else {
              mine = ownerIsPrimary; // riga storica senza utente = del primario
            }
            if (!mine) return;

            if (s.reminderTime !== undefined) s.reminderTime = normalizeReminderTime_(s.reminderTime, ss.getSpreadsheetTimeZone());
            Object.keys(s).forEach(k => {
                if (SETTINGS_NUMERIC.indexOf(k) !== -1) {
                    const dVal = String(displaySettings[rowIndex][headersSettings.indexOf(k)] || '');
                    const n = parseFloat(dVal.replace(/[^-0-9,.]/g, '').replace(',', '.'));
                    s[k] = isNaN(n) ? (parseFloat(s[k]) || 0) : n;
                }
            });
            settingsMap[s.month] = s;
        });
    }
  }

  // NIENTE auto-inject con scrittura sul foglio: in modalita' per-utente
  // una riga 'default' condivisa senza userId diventerebbe ambigua
  // (a chi appartiene?). Se l'utente non ha impostazioni, la mappa resta
  // vuota e il client usa i suoi default locali.

  // 4. Users
  const sheetUsers = getOrCreateSheet(ss, SHEET_USERS);
  const dataUsers = sheetUsers.getDataRange().getValues();
  let users = [];
  if (dataUsers && dataUsers.length > 1) {
    const headersUsers = dataUsers.shift();
    users = dataUsers.map(row => {
      let u = {};
      headersUsers.forEach((h, i) => u[h] = row[i]);
      return u;
    });
  }

  // 5. Daily Quote
  const quote = getDailyQuote();

  return ContentService.createTextOutput(JSON.stringify({
    reports: reports,
    contacts: contacts,
    settings: settingsMap,
    settingsPerUser: true,
    users: users,
    quote: quote
  })).setMimeType(ContentService.MimeType.JSON);
}

function getDailyQuote() {
    // Cache (1 h, chiave con la data): la citazione cambia una volta al
    // giorno, ma getData la richiede a ogni chiamata e ogni volta costa
    // un fetch esterno + una traduzione. Se la cache non e' disponibile
    // si prosegue con il fetch come prima; a mezzanotte la chiave cambia
    // e la cache del giorno prima non viene piu' letta.
    let quote = null;
    let fromLive = false;
    try {
        const cache = CacheService.getScriptCache();
        const todayKey = 'dailyQuote_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
        const cached = cache.get(todayKey);
        if (cached) return JSON.parse(cached);
    } catch (e) { /* cache non disponibile: fetch come prima */ }
    try {
        const res = UrlFetchApp.fetch("https://zenquotes.io/api/today");
        const data = JSON.parse(res.getContentText());
        if (data && data.length > 0) {
            const itText = LanguageApp.translate(data[0].q, 'en', 'it');
            quote = { text: itText, author: data[0].a };
            fromLive = true;
        }
    } catch (e) {
        quote = { text: "L'unico modo per fare un ottimo lavoro è amare quello che fai.", author: "Steve Jobs" };
    }
    if (!quote) quote = { text: "Tutto sembra impossibile finché non viene fatto.", author: "Nelson Mandela" };
    // In cache solo la citazione live (mai i fallback): se il servizio
    // esterno e' giu', il fallback resta quello del momento e al
    // prossimo getData si ritenta il fetch.
    if (fromLive) {
        try {
            const cache = CacheService.getScriptCache();
            const todayKey = 'dailyQuote_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
            cache.put(todayKey, JSON.stringify(quote), 3600);
        } catch (e) { /* cache non disponibile: nessun effetto */ }
    }
    return quote;
}

// --- Lettura leggera dei soli utenti (login/admin) ---
// getData intero (255 report + contatti + impostazioni + citazione)
// impiega ~8 s a caldo: per il login serve solo la tab Users.
// Legge la sola tab Users: atteso ~2-2,5 s a caldo (costo base
// di Apps Script, come getResetRequests). Stesso formato utenti
// di getData, cosi' il client non cambia parsing.
function getUsers(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetUsers = getOrCreateSheet(ss, SHEET_USERS);
  const dataUsers = sheetUsers.getDataRange().getValues();
  let users = [];
  if (dataUsers && dataUsers.length > 1) {
    const headersUsers = dataUsers.shift();
    users = dataUsers.map(row => {
      let u = {};
      headersUsers.forEach((h, i) => u[h] = row[i]);
      return u;
    });
  }
  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    users: users
  })).setMimeType(ContentService.MimeType.JSON);
}

// Traduzione di un testo con LanguageApp (usata dall'app per tradurre in
// italiano la frase di lavoro del giorno quando MyMemory e Google gtx non
// rispondono). GET ?action=translate&text=...&sl=en&tl=it — attiva dopo
// il redeploy dello script (il backend vecchio risponde 'Unknown action').
function translateAction(params) {
  params = params || {};
  const text = String(params.text || '').slice(0, 500);
  const sl = String(params.sl || 'en').slice(0, 5);
  const tl = String(params.tl || 'it').slice(0, 5);
  if (!text) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: 'Testo mancante' })).setMimeType(ContentService.MimeType.JSON);
  }
  try {
    const translatedText = LanguageApp.translate(text, sl, tl);
    return ContentService.createTextOutput(JSON.stringify({ success: true, translatedText: translatedText })).setMimeType(ContentService.MimeType.JSON);
  } catch (e) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: String(e) })).setMimeType(ContentService.MimeType.JSON);
  }
}

function saveReport(report) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_REPORTS);
  
  // Headers con supporto Multi-Tenant (user, userEmail) e viaggio
  // trasferta estero (travelid/traveldep/travelarr: i dati del viaggio
  // sono campi del report salvati sul cloud come gli altri dati; il
  // locale resta solo appoggio temporaneo in attesa di sincronizzazione).
  const headers = ['id', 'date', 'type', 'location', 'starttime', 'endtime', 'totalhours', 'overtime', 'overtime25', 'overtime50', 'absence', 'lunchbreak', 'notes', 'timestamp', 'user', 'userEmail', 'travelid', 'traveldep', 'travelarr'];
  ensureHeaders(sheet, headers);
  
  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => r[0] == report.id);
  
  const row = [
    report.id, 
    report.date, 
    report.type, 
    report.location, 
    report.startTime, 
    report.endTime, 
    report.totalHours, 
    report.overtime,
    report.overtime25 || 0,
    report.overtime50 || 0,
    report.absence, 
    report.lunchBreak, 
    report.notes, 
    new Date(),
    report.userId || report.user || '',
    report.userEmail || '',
    report.travelId || '',
    (report.travelLeg && report.travelLeg.dep) ? JSON.stringify(report.travelLeg.dep) : '',
    (report.travelLeg && report.travelLeg.arr) ? JSON.stringify(report.travelLeg.arr) : ''
  ];
  
  if (rowIndex > -1) {
    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }
  
  return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}

// --- Bozza email con PDF allegato (invio report ad Amministrazione) ---
// Crea una bozza Gmail con il PDF allegato: l'utente deve solo aprirla
// e premere Invia. Dal browser non si puo' farlo: mailto non allega
// file e la condivisione nativa non imposta il destinatario. Lo script
// gira con l'account Google di Fabio, quindi la bozza nasce nella sua
// Gmail. Il PDF arriva in base64 dal client.
function createEmailDraft(params) {
  const to = (params.to || '').toString().trim();
  const subject = (params.subject || 'Report').toString();
  const body = (params.body || '').toString();
  const filename = (params.filename || 'Report.pdf').toString();
  if (!to) {
    return ContentService.createTextOutput(JSON.stringify({success:false, error:'Destinatario mancante.'})).setMimeType(ContentService.MimeType.JSON);
  }
  let attachments = [];
  if (params.pdfBase64) {
    try {
      const bytes = Utilities.base64Decode(params.pdfBase64);
      attachments.push(Utilities.newBlob(bytes, 'application/pdf', filename));
    } catch (e) {
      return ContentService.createTextOutput(JSON.stringify({success:false, error:'PDF non valido.'})).setMimeType(ContentService.MimeType.JSON);
    }
  }
  const draft = GmailApp.createDraft(to, subject, body, { attachments: attachments });
  let messageId = '';
  try { messageId = draft.getMessage().getId(); } catch (e) { /* ignora */ }
  return ContentService.createTextOutput(JSON.stringify({success:true, draftId: draft.getId(), messageId: messageId})).setMimeType(ContentService.MimeType.JSON);
}

function deleteReport(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_REPORTS);
  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => r[0] == params.id);
  
  if (rowIndex > -1) {
    sheet.deleteRow(rowIndex + 1);
    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(JSON.stringify({success:false, error: 'Not found'})).setMimeType(ContentService.MimeType.JSON);
}

function saveContact(contact) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_CONTACTS);
  
  const headers = ['id', 'company', 'person', 'phone', 'city', 'street', 'number', 'user'];
  ensureHeaders(sheet, headers);
  
  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => r[0] == contact.id);
  
  const row = [
      contact.id, 
      contact.company, 
      contact.person, 
      contact.phone,
      contact.city || '',
      contact.street || '',
      contact.number || '',
      contact.userId || contact.user || ''
  ];
  
  if (rowIndex > -1) {
    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }
  
  return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}

function deleteContact(params) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, SHEET_CONTACTS);
    const data = sheet.getDataRange().getValues();
    let rowIndex = data.findIndex(r => r[0] == params.id);
    
    if (rowIndex > -1) {
        sheet.deleteRow(rowIndex + 1);
        return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
    }
    return ContentService.createTextOutput(JSON.stringify({success:false, error: 'Not found'})).setMimeType(ContentService.MimeType.JSON);
}

function saveSettings(params) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, SHEET_SETTINGS);
    ensureHeaders(sheet, SETTINGS_HEADERS);

    // Chi sta salvando (API._post inietta userId/userEmail/isPrimary).
    // Senza userId (client vecchi) ci si comporta come il primario (storico).
    const primaryUserId = getPrimaryUserId(ss);
    const callerId = String(params.userId || '').trim();
    const callerEmail = String(params.userEmail || '').trim().toLowerCase();
    const callerIsPrimary = params.isPrimary === true || params.isPrimary === 'true' || params.isPrimary === 1 ||
      (primaryUserId !== '' && callerId === primaryUserId) || callerId === '';
    const ownerId = callerId || primaryUserId;
    const ownerEmail = callerEmail || '';

    const month = String(params.month || '').trim();
    if (!month) {
        return ContentService.createTextOutput(JSON.stringify({success:false, error:'Mese mancante'})).setMimeType(ContentService.MimeType.JSON);
    }

    // Chiave mese normalizzata "YYYY-MM" (o "default"): sul foglio la
    // cella mese "2026-12" diventa una data (1 dicembre), quindi il
    // confronto per stringa non abbina mai la riga esistente e ogni
    // salvataggio appende una riga nuova; con un payload parziale la
    // riga nuova (default a zero) vinceva in lettura azzerando lo
    // stipendio del mese (12 dic 2026). Qui si normalizza entrambi i
    // lati: Date -> yyyy-MM nel fuso del foglio, stringa ISO -> +12 ore
    // e mese UTC (come il client), "YYYY-MM" -> se stessa.
    const tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();
    const monthKeyOf = (v) => {
        // Niente instanceof Date: basta getTime (robusto anche se la
        // data arriva da un altro contesto).
        if (v && typeof v.getTime === 'function' && !isNaN(v.getTime())) {
            return Utilities.formatDate(v, tz, 'yyyy-MM');
        }
        const s = String(v || '').trim();
        if (/^\d{4}-\d{2}$/.test(s)) return s;
        if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
            const d = new Date(s);
            if (!isNaN(d.getTime())) {
                const midday = new Date(d.getTime() + 12 * 3600 * 1000);
                return midday.getUTCFullYear() + '-' + String(midday.getUTCMonth() + 1).padStart(2, '0');
            }
        }
        return s;
    };
    const monthKey = monthKeyOf(month);

    const parseNum = (v) => {
        if (v === undefined || v === null || v === '') return 0;
        let n = parseFloat(String(v).replace(',', '.'));
        return isNaN(n) ? 0 : n;
    };
    const parseBool = (v) => (v === true || v === 'true' || v === 1 || v === '1');
    // Valore da scrivere solo se il parametro e' presente; altrimenti
    // resta quello della riga esistente (undefined = non toccare).
    const upd = {};
    if (params.baseSalary !== undefined) upd.baseSalary = parseNum(params.baseSalary);
    if (params.hourlyRate !== undefined) upd.hourlyRate = parseNum(params.hourlyRate);
    if (params.allowanceReturn !== undefined) upd.allowanceReturn = parseNum(params.allowanceReturn);
    if (params.allowanceOvernight !== undefined) upd.allowanceOvernight = parseNum(params.allowanceOvernight);
    if (params.allowanceForeign !== undefined) upd.allowanceForeign = parseNum(params.allowanceForeign);
    if (params.taxRate !== undefined) upd.taxRate = parseNum(params.taxRate);
    if (params.comune !== undefined && params.comune !== null) upd.comune = String(params.comune).trim().toUpperCase();
    if (params.addComunaleAliquota !== undefined) upd.addComunaleAliquota = parseNum(params.addComunaleAliquota);
    if (params.addComunaleEsenzione !== undefined) upd.addComunaleEsenzione = parseNum(params.addComunaleEsenzione);
    if (params.addComunaleAnno !== undefined) upd.addComunaleAnno = parseNum(params.addComunaleAnno);
    if (params.addComunaleScaglioni !== undefined && params.addComunaleScaglioni !== null) upd.addComunaleScaglioni = String(params.addComunaleScaglioni);
    if (params.hasDependentSpouse !== undefined) upd.hasDependentSpouse = parseBool(params.hasDependentSpouse);
    if (params.reminderReport18 !== undefined) upd.reminderReport18 = parseBool(params.reminderReport18);
    // Orario promemoria personale "HH:MM" (default client 18:00).
    // Prefisso apostrofo: senza, Sheets converte "17:30" in orario-data.
    if (params.reminderTime !== undefined && params.reminderTime !== null) {
        const rt = String(params.reminderTime).trim();
        if (/^([01]\d|2[0-3]):[0-5]\d$/.test(rt)) upd.reminderTime = "'" + rt;
    }
    if (params.leaveBalanceStartMonth !== undefined && params.leaveBalanceStartMonth !== null) upd.leaveBalanceStartMonth = String(params.leaveBalanceStartMonth).trim();
    if (params.vacationInitialHours !== undefined) upd.vacationInitialHours = parseNum(params.vacationInitialHours);
    if (params.permitInitialHours !== undefined) upd.permitInitialHours = parseNum(params.permitInitialHours);
    if (params.vacationAccrualMonthly !== undefined) upd.vacationAccrualMonthly = parseNum(params.vacationAccrualMonthly);
    if (params.permitAccrualMonthly !== undefined) upd.permitAccrualMonthly = parseNum(params.permitAccrualMonthly);
    if (params.pensionFund !== undefined) upd.pensionFund = parseBool(params.pensionFund);
    if (params.pensionFundRate !== undefined) upd.pensionFundRate = parseNum(params.pensionFundRate);
    if (params.nonCompeteAmount !== undefined) upd.nonCompeteAmount = parseNum(params.nonCompeteAmount);
    if (params.addRegionaleAnnua !== undefined) upd.addRegionaleAnnua = parseNum(params.addRegionaleAnnua);
    if (params.addComunaleAnnua !== undefined) upd.addComunaleAnnua = parseNum(params.addComunaleAnnua);
    if (params.vacationPrevYearHours !== undefined) upd.vacationPrevYearHours = parseNum(params.vacationPrevYearHours);
    if (params.permitPrevYearHours !== undefined) upd.permitPrevYearHours = parseNum(params.permitPrevYearHours);

    const data = sheet.getDataRange().getValues();
    const headers = data.length > 0 ? data[0] : SETTINGS_HEADERS;
    const colIdx = {};
    headers.forEach((h, i) => colIdx[h] = i);
    const monthIdx = colIdx['month'];
    const userIdIdx = colIdx['userId'];

    // Riga da aggiornare: l'ULTIMA dello stesso mese che appartiene al
    // chiamante (l'ultima vince anche in lettura, quindi l'aggiornamento
    // resta visibile). Un utente NON primario non puo' MAI prendere una
    // riga storica senza userId (appartiene al primario): per lui vale
    // solo userId uguale, altrimenti si aggiunge una riga nuova e le
    // righe degli altri restano intatte.
    let targetRow = -1;
    for (let i = 1; i < data.length; i++) {
      if (monthKeyOf(data[i][monthIdx]) !== monthKey) continue;
      const rowUserId = String(data[i][userIdIdx] || '').trim();
      if (ownerId !== '' && rowUserId === ownerId) targetRow = i;
      else if (!rowUserId && callerIsPrimary) targetRow = i;
    }

    let row;
    const isNew = targetRow === -1;
    if (isNew) {
      row = headers.map(() => '');
      // Default per una riga nuova: numeri a 0, testi vuoti, spunte spente.
      // Eccezione campi facoltativi (saldo ferie/permessi + busta paga):
      // restano vuoti finche' l'utente non li compila (cella vuota =
      // non ancora inserito, diverso da 0/false esplicito). Anche la
      // spunta pensionFund resta vuota: un salvataggio parziale che
      // crea la riga non deve spegnerla.
      SETTINGS_NUMERIC.forEach(k => { if (colIdx[k] !== undefined && SETTINGS_OPTIONAL_NUMERIC.indexOf(k) === -1) row[colIdx[k]] = 0; });
      ['comune', 'addComunaleScaglioni', 'leaveBalanceStartMonth'].forEach(k => { if (colIdx[k] !== undefined) row[colIdx[k]] = ''; });
      ['hasDependentSpouse', 'reminderReport18'].forEach(k => { if (colIdx[k] !== undefined) row[colIdx[k]] = false; });
    } else {
      row = data[targetRow].slice();
    }
    while (row.length < headers.length) row.push('');
    row[monthIdx] = month;
    Object.keys(upd).forEach(k => {
      if (colIdx[k] !== undefined) row[colIdx[k]] = upd[k];
    });
    // La riga e' di proprieta' di chi salva (rivendica anche le storiche).
    if (userIdIdx !== undefined) row[userIdIdx] = ownerId;
    if (colIdx['userEmail'] !== undefined) row[colIdx['userEmail']] = ownerEmail;

    if (isNew) {
      sheet.appendRow(row);
    } else {
      sheet.getRange(targetRow + 1, 1, 1, row.length).setValues([row]);
    }

    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}

function saveUser(user) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_USERS);
  
  const headers = ['id', 'name', 'username', 'email', 'passwordHash', 'isPrimary', 'cloudUrl', 'hasFaceId', 'createdAt', 'needsPasswordChange'];
  ensureHeaders(sheet, headers);
  
  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => String(r[0]) === String(user.id) || (user.username && String(r[2]).toLowerCase() === String(user.username).toLowerCase()));
  
  const row = [
    user.id || ('user_' + new Date().getTime()),
    user.name || '',
    (user.username || '').toLowerCase(),
    (user.email || '').toLowerCase(),
    user.passwordHash || '',
    user.isPrimary === true || user.isPrimary === 'true' || user.isPrimary === 1,
    user.cloudUrl || '',
    user.hasFaceId === true || user.hasFaceId === 'true',
    user.createdAt || new Date().toISOString(),
    user.needsPasswordChange === true || user.needsPasswordChange === 'true' || user.needsPasswordChange === 1
  ];
  
  if (rowIndex > -1) {
    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }
  
  return ContentService.createTextOutput(JSON.stringify({success:true, user: user})).setMimeType(ContentService.MimeType.JSON);
}

function deleteUser(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_USERS);
  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => 
    String(r[0]) === String(params.id) || 
    (params.username && String(r[2]).toLowerCase() === String(params.username).toLowerCase()) ||
    (params.email && String(r[3]).toLowerCase() === String(params.email).toLowerCase())
  );
  
  if (rowIndex > -1) {
    sheet.deleteRow(rowIndex + 1);
    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(JSON.stringify({success:false, error: 'User not found'})).setMimeType(ContentService.MimeType.JSON);
}

// --- UTILITIES ---

function getOrCreateSheet(ss, name) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function ensureHeaders(sheet, headers) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    return;
  }

  // Se mancano nuove colonne (es. user, userEmail), le aggiunge in coda
  const currentHeaders = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0];
  const missing = [];
  headers.forEach(h => {
    if (!currentHeaders.includes(h)) missing.push(h);
  });
  if (missing.length > 0) {
    sheet.getRange(1, currentHeaders.length + 1, 1, missing.length).setValues([missing]);
  }
}

// --- RESET REQUESTS ---

function saveResetRequest(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_RESET_REQUESTS);

  const headers = ['id', 'userId', 'userName', 'userEmail', 'username', 'code', 'expiresAt', 'status', 'createdAt', 'requestedAt', 'handledAt'];
  ensureHeaders(sheet, headers);

  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => String(r[0]) === String(params.id));

  const row = [
    params.id,
    params.userId,
    params.userName,
    (params.userEmail || '').toLowerCase(),
    (params.username || '').toLowerCase(),
    params.code || '',
    params.expiresAt || '',
    params.status || 'pending',
    params.createdAt || new Date().toISOString(),
    params.requestedAt || new Date().toISOString(),
    params.handledAt || ''
  ];

  if (rowIndex > -1) {
    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }

  // Password temporanea via email (v2.5): il server genera subito la
  // temporanea, la imposta come nuova password dell'utente e la invia
  // all'indirizzo registrato. Se non si riesce (utente non trovato,
  // email mancante, errore di invio) la richiesta resta comunque
  // registrata come pending e il flusso non si rompe: l'admin la vede
  // nel pannello e puo' usare il pulsante "Password Temp" come prima.
  let emailSent = false;
  try {
    emailSent = sendTempPasswordByEmail(ss, params);
  } catch (e) {
    emailSent = false;
  }

  return ContentService.createTextOutput(JSON.stringify({success:true, emailSent: emailSent})).setMimeType(ContentService.MimeType.JSON);
}

// --- PASSWORD TEMPORANEA VIA EMAIL (v2.5) ---
// Problema: se l'admin dimentica la password non puo' entrare per usare
// il pulsante "Password Temp" del pannello. Ora la richiesta di reset
// genera la temporanea lato server e la manda via email all'utente, che
// rientra anche da sloggato; al primo accesso il modale obbligatorio
// (flag needsPasswordChange) gli chiede una password personale.
// MailApp.sendEmail richiede lo scope
// https://www.googleapis.com/auth/script.send_mail: serve la
// ri-autorizzazione al redeploy v2.5 (diverso dallo scope Gmail gia'
// autorizzato per createDraft).

// Stesso formato del pulsante admin (js/app.js generateTempPassword):
// "Temp" + 6 caratteri base36. Sorgente casuale sicura: UUID v4 di
// Apps Script, convertito da esadecimale a base36 (10 caratteri hex =
// 40 bit, piu' che sufficienti per 6 cifre base36).
function generateTempPasswordServer() {
  var hex = Utilities.getUuid().replace(/-/g, '').slice(0, 10);
  var num = parseInt(hex, 16);
  var chars = '0123456789abcdefghijklmnopqrstuvwxyz';
  var out = '';
  for (var i = 0; i < 6; i++) {
    out = chars[num % 36] + out;
    num = Math.floor(num / 36);
  }
  return 'Temp' + out;
}

// SHA-256 esadecimale minuscolo, identico a Auth.hashPassword del client
// (WebCrypto SHA-256 su byte UTF-8). computeDigest restituisce byte con
// segno (-128..127): vanno normalizzati a 0..255 prima della conversione.
function sha256Hex(text) {
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  return digest.map(function(b) {
    var v = b < 0 ? b + 256 : b;
    return ('0' + v.toString(16)).slice(-2);
  }).join('');
}

// Genera la temporanea, la imposta sull'utente (hash + flag
// needsPasswordChange=true, via la logica esistente di saveUser) e la
// invia via email all'indirizzo registrato sul foglio Users (fonte
// autorevole: l'email passata dal client non viene usata come
// destinatario). Restituisce true solo se l'email e' stata inviata.
function sendTempPasswordByEmail(ss, params) {
  var userId = String(params.userId || '');
  var username = String(params.username || '').toLowerCase();
  var emailParam = String(params.userEmail || '').toLowerCase();

  var sheet = ss.getSheetByName(SHEET_USERS);
  if (!sheet) return false;
  var data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return false;
  var headers = data[0];
  var idx = {};
  headers.forEach(function(h, i) { idx[h] = i; });
  if (idx.id === undefined || idx.email === undefined) return false;

  var rowIndex = -1;
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var matchId = userId && String(row[idx.id]) === userId;
    var matchUsername = username && idx.username !== undefined && String(row[idx.username]).toLowerCase() === username;
    var matchEmail = emailParam && String(row[idx.email]).toLowerCase() === emailParam;
    if (matchId || matchUsername || matchEmail) { rowIndex = i; break; }
  }
  if (rowIndex < 0) return false;

  var row = data[rowIndex];
  var email = String(row[idx.email] || '').trim().toLowerCase();
  if (!email) return false;

  // Ricostruisce l'utente dalla riga e aggiorna solo password + flag.
  // I booleani vanno normalizzati: il foglio puo' restituire booleani
  // o stringhe ("TRUE"/"FALSE") e saveUser accetta solo true/'true'/1.
  var user = {};
  headers.forEach(function(h, i) { user[h] = row[i]; });
  var toBool = function(v) { return v === true || v === 1 || String(v).toLowerCase() === 'true'; };
  if (idx.isPrimary !== undefined) user.isPrimary = toBool(row[idx.isPrimary]);
  if (idx.hasFaceId !== undefined) user.hasFaceId = toBool(row[idx.hasFaceId]);

  var tempPwd = generateTempPasswordServer();
  var tempHash = sha256Hex(tempPwd);
  var displayName = user.name || user.username || '';
  var subject = 'Orari TS — password temporanea';
  var body = 'Ciao ' + displayName + ',\n\n' +
    'hai chiesto il reset della password di Orari TS.\n\n' +
    'La tua password temporanea è: ' + tempPwd + '\n\n' +
    'Accedi con questa password: al primo accesso l\'app ti chiederà subito di sceglierne una personale.\n\n' +
    'Se non hai chiesto tu il reset, ignora questa email e accedi comunque con la password temporanea qui sopra per cambiarla.\n\n' +
    '— Orari TS (Tecnosistem)';

  // Ordine importante: invia l'email PRIMA di cambiare la password.
  // Se l'invio fallisce (es. quota o scope mail non autorizzato), la
  // vecchia password resta valida e l'utente non resta bloccato con una
  // temporanea mai ricevuta; l'errore risale a saveResetRequest, che
  // registra comunque la richiesta e restituisce emailSent:false.
  MailApp.sendEmail(email, subject, body);

  // Solo dopo l'invio riuscito, imposta la nuova password + flag.
  user.passwordHash = tempHash;
  user.needsPasswordChange = true;
  saveUser(user);
  return true;
}

function getResetRequests(params) {
  params = params || {};
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_RESET_REQUESTS);
  const data = sheet.getDataRange().getValues();
  let requests = [];
  if (data && data.length > 1) {
    const headers = data.shift();
    requests = data.map(row => {
      let r = {};
      headers.forEach((h, i) => r[h] = row[i]);
      return normalizeResetRequest(r);
    });
  }

  // Filtra solo pending se richiesto
  if (params.status === 'pending') {
    requests = requests.filter(r => String(r.status || '').toLowerCase() === 'pending');
  }

  return ContentService.createTextOutput(JSON.stringify({success:true, requests: requests})).setMimeType(ContentService.MimeType.JSON);
}

// Normalizza una richiesta reset in modo che il pannello admin riceva
// sempre gli stessi campi, qualunque sia lo schema della riga nel foglio:
// - righe nuove (11 colonne): requestedAt/createdAt/status già presenti;
// - righe vecchie (schema a 6 colonne con campo `date`): `date` diventa requestedAt;
// - righe disallineate (es. timestamp ISO finito sotto `username` e "done"
//   sotto `code`): il timestamp viene recuperato come data e `code`
//   viene usato come stato. Non modifica il formato delle righe già allineate.
function normalizeResetRequest(r) {
  r = r || {};

  // Se `username` contiene in realtà un timestamp ISO (riga disallineata),
  // è la data della richiesta, non uno username: recuperala e svuotalo
  // così il pannello non la mostra come email/username.
  if (isValidIsoDate(r.username)) {
    if (!r.date) r.date = r.username;
    r.username = '';
  }

  var requestedAt = firstValidIsoDate([r.requestedAt, r.createdAt, r.date]);
  var createdAt = firstValidIsoDate([r.createdAt, r.requestedAt, r.date]);

  r.requestedAt = requestedAt || '';
  r.createdAt = createdAt || '';
  // Alias per compatibilità con client vecchi che leggono `date`.
  r.date = requestedAt || '';

  var status = String(r.status || '').trim().toLowerCase();
  if (!status) {
    var code = String(r.code || '').trim().toLowerCase();
    if (code === 'done' || code === 'pending') status = code;
  }
  r.status = status;

  return r;
}

// true se value è una stringa (o Date) che rappresenta una data ISO valida.
function isValidIsoDate(value) {
  if (value === null || value === undefined || value === '') return false;
  if (value instanceof Date) return !isNaN(value.getTime());
  if (typeof value !== 'string') return false;
  var d = new Date(value);
  return !isNaN(d.getTime());
}

// Restituisce il primo valore della lista che è una data ISO valida,
// normalizzato in formato ISO string; '' se nessuno è valido.
function firstValidIsoDate(values) {
  for (var i = 0; i < values.length; i++) {
    var v = values[i];
    if (v === null || v === undefined || v === '') continue;
    var d = (v instanceof Date) ? v : new Date(v);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  return '';
}

function updateResetRequest(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_RESET_REQUESTS);
  const data = sheet.getDataRange().getValues();
  let rowIndex = data.findIndex(r => String(r[0]) === String(params.id));

  if (rowIndex > -1) {
    const headers = data[0] || [];
    const row = data[rowIndex];
    // Aggiorna solo i campi forniti
    if (params.status !== undefined) row[headers.indexOf('status')] = params.status;
    if (params.handledAt !== undefined) row[headers.indexOf('handledAt')] = params.handledAt;

    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(JSON.stringify({success:false, error: 'Request not found'})).setMimeType(ContentService.MimeType.JSON);
}

// --- PUSH SUBSCRIPTIONS (promemoria report ore 18:00) ---
//
// Le sottoscrizioni Web Push dei telefoni arrivano qui dal client
// (API.savePushSubscription) e restano nel foglio PushSubscriptions.
// Da sole non bastano: per inviare davvero la notifica ad app chiusa
// serve il relay Cloudflare worker/push-relay.js (chiavi VAPID) e il
// trigger giornaliero qui sotto. Senza relay, sendDailyReminders()
// funziona in "dry run": registra nel log chi andrebbe avvisato, senza
// inviare niente e senza inventare consegne.

var PUSH_HEADERS = ['userId', 'userName', 'userEmail', 'endpoint', 'p256dh', 'auth', 'createdAt', 'updatedAt'];

function savePushSubscription(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_PUSH);
  ensureHeaders(sheet, PUSH_HEADERS);

  const endpoint = String((params && params.endpoint) || '');
  if (!endpoint) {
    return ContentService.createTextOutput(JSON.stringify({success:false, error:'Missing endpoint'})).setMimeType(ContentService.MimeType.JSON);
  }
  const keys = (params && params.keys) || {};
  const now = new Date().toISOString();
  const data = sheet.getDataRange().getValues();
  const rowIndex = data.findIndex(r => String(r[3]) === endpoint);
  const row = [
    params.userId || '',
    params.userName || '',
    (params.userEmail || '').toLowerCase(),
    endpoint,
    keys.p256dh || '',
    keys.auth || '',
    (rowIndex > -1 && data[rowIndex][6]) ? data[rowIndex][6] : now,
    now
  ];
  if (rowIndex > -1) {
    sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }
  return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}

function getPushSubscriptions(params) {
  params = params || {};
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_PUSH);
  const data = sheet.getDataRange().getValues();
  let subs = [];
  if (data && data.length > 1) {
    const headers = data.shift();
    subs = data.map(row => {
      const r = {};
      headers.forEach((h, i) => r[h] = row[i]);
      return {
        userId: r.userId || '',
        userName: r.userName || '',
        userEmail: String(r.userEmail || '').toLowerCase(),
        endpoint: r.endpoint || '',
        keys: { p256dh: r.p256dh || '', auth: r.auth || '' }
      };
    }).filter(x => x.endpoint);
  }
  if (params.userId) {
    subs = subs.filter(x => String(x.userId) === String(params.userId));
  }
  return ContentService.createTextOutput(JSON.stringify({success:true, subscriptions: subs})).setMimeType(ContentService.MimeType.JSON);
}

// --- PROMEMORIA GIORNALIERO ORE 18:00 ---
//
// Da lanciare con trigger temporale giornaliero alle 18:00 (fuso orario
// dello script): installReminderTrigger() lo crea una volta sola.
// Per ogni sottoscrizione push, controlla se l'utente ha gia' un report
// oggi nel foglio Reports: se manca, lo mette nella lista degli avvisi.
// Se nelle Proprieta' script sono impostati PUSH_RELAY_URL e
// PUSH_RELAY_SECRET, la lista viene inviata al relay Cloudflare che
// consegna le notifiche. Altrimenti resta in dry run (solo log).

// Promemoria 18:00 attivo per un utente? Legge l'impostazione
// reminderReport18 dal foglio Settings con la stessa regola del client:
// vale il mese esplicito piu' recente <= mese corrente, altrimenti la
// riga 'default'. Le righe storiche senza userId appartengono al
// primario. Le celle vuote non contano (valore non impostato): se
// nessun valore esplicito esiste, vale il default del client (attivo
// per il primario, spento per gli altri). Serve per NON inviare la push
// a chi ha spento il promemoria (la sottoscrizione resta nel foglio).
// Normalizza una cella reminderTime in "HH:MM": stringa (con o senza
// apostrofo iniziale), Date/ora di Sheets, o frazione di giorno.
// Valori invalidi/vuoti -> '18:00' (default per tutti gli utenti).
function normalizeReminderTime_(val, tz) {
  if (val && typeof val.getTime === 'function' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz || Session.getScriptTimeZone(), 'HH:mm');
  }
  if (typeof val === 'number' && val >= 0 && val < 1) {
    const mins = Math.round(val * 24 * 60) % (24 * 60);
    return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
  }
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(val || '').trim().replace(/^'/, ''));
  if (!m) return '18:00';
  const h = +m[1], min = +m[2];
  if (h > 23 || min > 59) return '18:00';
  return String(h).padStart(2, '0') + ':' + m[2];
}

// Impostazioni promemoria di un utente: {enabled, time}. Stessa regola
// di ereditarieta' del client, per campo: mese esplicito piu' recente
// <= mese corrente, altrimenti 'default', altrimenti default per TUTTI
// gli utenti (attivo, 18:00) — ognuno puo' spegnerlo/cambiarlo.
function getReminderSettings(ss, userId, primaryUserId, currentMonth) {
  const uid = String(userId || '');
  let enabled = null, time = null, defaultEnabled = null, defaultTime = null;
  try {
    const sheet = ss.getSheetByName(SHEET_SETTINGS);
    if (sheet) {
      const data = sheet.getDataRange().getValues();
      if (data && data.length > 1) {
        const headers = data[0];
        const mIdx = headers.indexOf('month');
        const uIdx = headers.indexOf('userId');
        const rIdx = headers.indexOf('reminderReport18');
        const tIdx = headers.indexOf('reminderTime');
        const tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();
        if (mIdx > -1) {
          let bestMonthE = '', bestMonthT = '';
          for (let i = 1; i < data.length; i++) {
            const row = data[i];
            const rowUserId = (uIdx > -1) ? String(row[uIdx] || '').trim() : '';
            const mine = (rowUserId !== '') ? (rowUserId === uid) : (uid !== '' && uid === primaryUserId);
            if (!mine) continue;
            const month = (row[mIdx] instanceof Date) ? Utilities.formatDate(row[mIdx], tz, 'yyyy-MM') : String(row[mIdx] || '').trim();
            if (rIdx > -1) {
              const val = row[rIdx];
              if (val !== '' && val !== null && val !== undefined) {
                const b = (val === true || val === 1 || String(val).toLowerCase() === 'true');
                if (month === 'default') defaultEnabled = b;
                else if (/^\d{4}-\d{2}$/.test(month) && month <= currentMonth && month >= bestMonthE) { bestMonthE = month; enabled = b; }
              }
            }
            if (tIdx > -1) {
              const val = row[tIdx];
              if (val !== '' && val !== null && val !== undefined) {
                const rt = normalizeReminderTime_(val, tz);
                if (month === 'default') defaultTime = rt;
                else if (/^\d{4}-\d{2}$/.test(month) && month <= currentMonth && month >= bestMonthT) { bestMonthT = month; time = rt; }
              }
            }
          }
        }
      }
    }
  } catch (e) { /* default sotto */ }
  return {
    enabled: enabled !== null ? enabled : (defaultEnabled !== null ? defaultEnabled : true),
    time: time || defaultTime || '18:00'
  };
}

function isReminderEnabled(ss, userId, primaryUserId, currentMonth) {
  const uid = String(userId || '');
  let enabled = null;
  let defaultEnabled = null;
  try {
    const sheet = ss.getSheetByName(SHEET_SETTINGS);
    if (sheet) {
      const data = sheet.getDataRange().getValues();
      if (data && data.length > 1) {
        const headers = data[0];
        const mIdx = headers.indexOf('month');
        const uIdx = headers.indexOf('userId');
        const rIdx = headers.indexOf('reminderReport18');
        if (mIdx > -1 && rIdx > -1) {
          let bestMonth = '';
          for (let i = 1; i < data.length; i++) {
            const row = data[i];
            const rowUserId = (uIdx > -1) ? String(row[uIdx] || '').trim() : '';
            const mine = (rowUserId !== '') ? (rowUserId === uid) : (uid !== '' && uid === primaryUserId);
            if (!mine) continue;
            const month = (row[mIdx] instanceof Date) ? Utilities.formatDate(row[mIdx], Session.getScriptTimeZone(), 'yyyy-MM') : String(row[mIdx] || '').trim();
            const val = row[rIdx];
            if (val === '' || val === null || val === undefined) continue;
            const b = (val === true || val === 1 || String(val).toLowerCase() === 'true');
            if (month === 'default') { defaultEnabled = b; continue; }
            if (!/^\d{4}-\d{2}$/.test(month)) continue;
            if (month <= currentMonth && month >= bestMonth) { bestMonth = month; enabled = b; }
          }
        }
      }
    }
  } catch (e) { /* in caso di errore non si blocca l'invio: vedi sotto */ }
  if (enabled !== null) return enabled;
  if (defaultEnabled !== null) return defaultEnabled;
  return true; // default attivo per tutti gli utenti (16 dic 2026)
}

// --- Festivita' italiane (giorni rossi) ---
// Stesse festivita' del modulo client js/festivita.js: 10 fisse nazionali
// + Pasquetta (lunedi' dell'Angelo, dal computus gregoriano della Pasqua).
// Il promemoria 18:00 non parte nei giorni festivi, come nei weekend.
// NOTA: questa e' la copia nel repo; per andare live serve il redeploy
// (nuova versione, stesso deployment) come per la v2.6 — il backend live
// non cambia finche' non viene ridistribuito.
function pasquaIT_(anno) {
  var a = anno % 19, b = Math.floor(anno / 100), c = anno % 100;
  var d = Math.floor(b / 4), e = b % 4;
  var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  var h = (19 * a + b - d - g + 15) % 30;
  var i = Math.floor(c / 4), k = c % 4;
  var l = (32 + 2 * e + 2 * i - h - k) % 7;
  var m = Math.floor((a + 11 * h + 22 * l) / 451);
  var mese = Math.floor((h + l - 7 * m + 114) / 31); // 3 = marzo, 4 = aprile
  var giorno = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(anno, mese - 1, giorno);
}

function isFestivitaIT_(data) {
  var d = (data instanceof Date) ? data : new Date(data);
  if (isNaN(d.getTime())) return false;
  var mese = d.getMonth() + 1, giorno = d.getDate();
  // 4 ottobre San Francesco: festa nazionale dal 2026 (legge 151/2025),
  // come nel client (js/festivita.js).
  if (mese === 10 && giorno === 4 && d.getFullYear() >= 2026) return true;
  var fisse = [[1, 1], [1, 6], [4, 25], [5, 1], [6, 2], [8, 15], [11, 1], [12, 8], [12, 25], [12, 26]];
  for (var i = 0; i < fisse.length; i++) {
    if (fisse[i][0] === mese && fisse[i][1] === giorno) return true;
  }
  var pq = pasquaIT_(d.getFullYear());
  pq.setDate(pq.getDate() + 1); // Pasquetta
  return pq.getMonth() + 1 === mese && pq.getDate() === giorno;
}

// Chiamata dal Worker cron ogni minuto (finestra diurna, lun-ven) e
// dal trigger Apps Script: seleziona TUTTI gli utenti con sottoscrizione
// push, promemoria attivo e orario personale raggiunto da 0-4 minuti
// (finestra di tolleranza per ritardi cron/backend), report di oggi non
// compilato, e non ancora avvisati oggi (marcatore per utente+giorno in
// Script Properties). params.force (solo test autenticato): ignora
// finestra oraria e marcatore. Weekend/festivi: nessuno.
function sendDailyReminders(params) {
  params = params || {};
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();
  const now = new Date();
  const day = now.getDay(); // 0=dom, 6=sab
  if (day === 0 || day === 6) {
    Logger.log("PUSH: oggi e' fine settimana, nessun promemoria.");
    return { success: true, sent: 0, skipped: 'weekend' };
  }
  // Festivita' italiane (giorni rossi): niente promemoria, come i weekend.
  if (isFestivitaIT_(now)) {
    Logger.log("PUSH: oggi e' festivita' italiana, nessun promemoria.");
    return { success: true, sent: 0, skipped: 'festivita' };
  }
  const todayStr = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  // Data come la vede l'utente nel testo della notifica: dd-mm-yyyy.
  // todayStr resta yyyy-MM-dd per confronti, URL e campo date.
  const todayDisplay = Utilities.formatDate(now, tz, 'dd-MM-yyyy');

  // Sottoscrizioni di TUTTI gli utenti: si avvisa solo chi ha il
  // promemoria attivo, il cui orario personale e' appena scattato
  // (0-4 minuti fa, ora Europe/Rome del foglio) e che non e' gia'
  // stato avvisato oggi. Uscita anticipata se nessuno e' in scadenza:
  // il Worker chiama ogni minuto, il controllo deve costare poco.
  const subs = JSON.parse(getPushSubscriptions({}).getContent()).subscriptions || [];
  const primaryId = getPrimaryUserId(ss);
  const currentMonth = todayStr.slice(0, 7);
  const nowParts = Utilities.formatDate(now, tz, 'HH:mm').split(':');
  const nowMinutes = (+nowParts[0]) * 60 + (+nowParts[1]);
  const props0 = PropertiesService.getScriptProperties();
  const sentKey = (sub) => 'PUSH_SENT_' + todayStr + '_' + String(sub.userId || sub.userEmail || sub.endpoint).replace(/[^A-Za-z0-9_@.\-]/g, '_').slice(0, 120);
  const settingsCache = {};
  const settingsOf = (sub) => {
    const key = String(sub.userId || sub.userEmail || '');
    if (settingsCache[key] === undefined) settingsCache[key] = getReminderSettings(ss, sub.userId, primaryId, currentMonth);
    return settingsCache[key];
  };
  let skippedDisabled = 0, skippedNotDue = 0, skippedAlreadySent = 0;
  const dueSubs = subs.filter(sub => {
    if (!sub.endpoint || !sub.keys || !sub.keys.p256dh) return false;
    const cfg = settingsOf(sub);
    if (!cfg.enabled) { skippedDisabled++; return false; }
    if (!params.force) {
      const tp = cfg.time.split(':');
      const diff = nowMinutes - ((+tp[0]) * 60 + (+tp[1]));
      if (diff < 0 || diff > 4) { skippedNotDue++; return false; }
      if (props0.getProperty(sentKey(sub)) === '1') { skippedAlreadySent++; return false; }
    }
    return true;
  });
  if (dueSubs.length === 0) {
    return { success: true, sent: 0, skipped: 'not-due', skippedDisabled: skippedDisabled, skippedNotDue: skippedNotDue, skippedAlreadySent: skippedAlreadySent };
  }
  // Chi ha gia' compilato il report oggi (per userId o email).
  const done = {};
  try {
    const sh = ss.getSheetByName(SHEET_REPORTS);
    if (sh) {
      const vals = sh.getDataRange().getValues();
      if (vals.length > 1) {
        const head = vals[0].map(h => String(h).toLowerCase().replace(/[^a-z0-9]/g, ''));
        const di = head.indexOf('date');
        const ui = head.indexOf('userid');
        const ei = head.indexOf('useremail');
        for (let i = 1; i < vals.length; i++) {
          const row = vals[i];
          let d = row[di];
          if (d instanceof Date) d = Utilities.formatDate(d, tz, 'yyyy-MM-dd');
          if (String(d) !== todayStr) continue;
          if (ui > -1 && row[ui]) done[String(row[ui])] = true;
          if (ei > -1 && row[ei]) done[String(row[ei]).toLowerCase()] = true;
        }
      }
    }
  } catch (e) {
    Logger.log('PUSH: lettura Reports fallita: ' + e);
  }

  const toNotify = [];
  const seen = {};
  dueSubs.forEach(sub => {
    if (done[String(sub.userId)] || done[String(sub.userEmail || '').toLowerCase()]) return;
    if (seen[sub.endpoint]) return;
    seen[sub.endpoint] = true;
    toNotify.push({
      userId: sub.userId,
      userName: sub.userName,
      userEmail: sub.userEmail,
      endpoint: sub.endpoint,
      keys: sub.keys,
      title: 'Orari TS \u2014 Report di oggi',
      body: 'Non hai ancora compilato il report di oggi (' + todayDisplay + '). Tocca qui per compilarlo.',
      url: 'index.html?open=report&date=' + todayStr,
      date: todayStr
    });
  });

  const props = PropertiesService.getScriptProperties();
  const relayUrl = props.getProperty('PUSH_RELAY_URL') || '';
  const relaySecret = props.getProperty('PUSH_RELAY_SECRET') || '';
  if (!relayUrl || !relaySecret) {
    Logger.log('PUSH dry run ' + todayStr + ': ' + toNotify.length + ' utente/i da avvisare, ' + skippedDisabled + ' con promemoria spento, relay non configurato (PUSH_RELAY_URL/PUSH_RELAY_SECRET mancanti). Nessuna notifica inviata.');
    return { success: true, sent: 0, dryRun: true, pending: toNotify.length, skippedDisabled: skippedDisabled };
  }

  // PUSH_RELAY_URL puo' essere la base del Worker: normalizza a /send
  // (causa HTTP 404 15 dic 2026: POST sulla root del Worker).
  const relayEndpoint = /\/send\/?$/.test(relayUrl) ? relayUrl : relayUrl.replace(/\/+$/, '') + '/send';
  if (toNotify.length === 0) {
    return { success: true, sent: 0, relayStatus: 200, skippedDisabled: skippedDisabled, skippedAlreadySent: skippedAlreadySent };
  }
  const resp = UrlFetchApp.fetch(relayEndpoint, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + relaySecret },
    payload: JSON.stringify({ reminders: toNotify }),
    muteHttpExceptions: true
  });
  const relayText = resp.getContentText();
  // Marcatore per utente+giorno solo per consegne riuscite (200/201):
  // un fallimento puo' riprovare al minuto successivo nella finestra.
  try {
    let relay0 = {};
    try { relay0 = JSON.parse(relayText); } catch (e) { /* sotto */ }
    const okEndpoints = {};
    (relay0.results || []).forEach(r => { if (r.status === 200 || r.status === 201) okEndpoints[String(r.endpoint)] = true; });
    toNotify.forEach(n => { if (okEndpoints[String(n.endpoint)]) props.setProperty(sentKey(n), '1'); });
    // Pulizia marcatori dei giorni passati.
    props.getKeys().forEach(k => { if (k.indexOf('PUSH_SENT_') === 0 && k.indexOf('PUSH_SENT_' + todayStr + '_') !== 0) props.deleteProperty(k); });
  } catch (e) { Logger.log('PUSH marcatore inviati fallito: ' + e); }
  Logger.log('PUSH relay ' + todayStr + ': HTTP ' + resp.getResponseCode() + ' ' + relayText);
  let relay = {};
  try { relay = JSON.parse(relayText); } catch (e) { /* log sopra */ }
  // Prune endpoint morti (404/410 Apple): cancellali dal foglio.
  const goneEndpoints = (relay.results || []).filter(r => r.status === 404 || r.status === 410).map(r => String(r.endpoint));
  if (goneEndpoints.length) {
    try {
      const sh = ss.getSheetByName(SHEET_PUSH);
      const vals = sh.getDataRange().getValues();
      for (let i = vals.length - 1; i >= 1; i--) {
        if (goneEndpoints.indexOf(String(vals[i][3])) > -1) sh.deleteRow(i + 1);
      }
      Logger.log('PUSH prune: rimossi ' + goneEndpoints.length + ' endpoint gone.');
    } catch (e) { Logger.log('PUSH prune fallito: ' + e); }
  }
  return { success: resp.getResponseCode() === 200, sent: relay.sent || 0, gone: relay.gone || 0, failed: relay.failed || 0, relayStatus: resp.getResponseCode(), skippedDisabled: skippedDisabled };
}

function runDailyReminders(params) {
  const props = PropertiesService.getScriptProperties();
  const expected = props.getProperty('PUSH_RELAY_SECRET') || '';
  if (!expected || !params || params.secret !== expected) {
    return ContentService.createTextOutput(JSON.stringify({success:false, error:'Unauthorized'})).setMimeType(ContentService.MimeType.JSON);
  }
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();
    // Niente blocco globale giornaliero: ogni utente ha il suo orario,
    // l'idempotenza e' per utente+giorno dentro sendDailyReminders.
    const result = sendDailyReminders(params);
    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
  } finally { lock.releaseLock(); }
}

// Crea (una volta sola) il trigger giornaliero ore 18:00 per
// sendDailyReminders(). Eseguire una volta dall'editor Apps Script dopo
// il deploy; i vecchi trigger duplicati vengono rimossi.
function installReminderTrigger() {
  const existing = ScriptApp.getProjectTriggers();
  existing.forEach(t => {
    if (t.getHandlerFunction() === 'sendDailyReminders') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sendDailyReminders')
    .timeBased()
    .everyDays(1)
    .atHour(18)
    .inTimezone(Session.getScriptTimeZone())
    .create();
  Logger.log('PUSH: trigger giornaliero ore 18:00 installato per sendDailyReminders().');
}
