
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
// hasDependentSpouse, reminderReport18) passano come sono.
var SETTINGS_HEADERS = ['month', 'baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate', 'year', 'userId', 'userEmail', 'comune', 'addComunaleAliquota', 'addComunaleEsenzione', 'addComunaleAnno', 'addComunaleScaglioni', 'hasDependentSpouse', 'reminderReport18'];
var SETTINGS_NUMERIC = ['baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate', 'addComunaleAliquota', 'addComunaleEsenzione', 'addComunaleAnno'];
// Colonne nuove (v2.3): se la cella e' vuota il campo NON viene restituito
// (cosi' il client mantiene il suo default locale: es. coniuge a carico
// e promemoria 18:00 per Fabio, che nelle righe storiche non hanno valore).
// Un valore esplicito false/0 viene invece restituito come tale.
var SETTINGS_NEW_FIELDS = ['comune', 'addComunaleAliquota', 'addComunaleEsenzione', 'addComunaleAnno', 'addComunaleScaglioni', 'hasDependentSpouse', 'reminderReport18'];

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
      if (String(data[i][monthIdx]) !== month) continue;
      const rowUserId = String(data[i][userIdIdx] || '').trim();
      if (ownerId !== '' && rowUserId === ownerId) targetRow = i;
      else if (!rowUserId && callerIsPrimary) targetRow = i;
    }

    let row;
    const isNew = targetRow === -1;
    if (isNew) {
      row = headers.map(() => '');
      // Default per una riga nuova: numeri a 0, testi vuoti, spunte spente.
      SETTINGS_NUMERIC.forEach(k => { if (colIdx[k] !== undefined) row[colIdx[k]] = 0; });
      ['comune', 'addComunaleScaglioni'].forEach(k => { if (colIdx[k] !== undefined) row[colIdx[k]] = ''; });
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

  return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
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
            const month = String(row[mIdx] || '').trim();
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
  return uid !== '' && uid === primaryUserId;
}

function sendDailyReminders() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();
  const now = new Date();
  const day = now.getDay(); // 0=dom, 6=sab
  if (day === 0 || day === 6) {
    Logger.log("PUSH: oggi e' fine settimana, nessun promemoria.");
    return { success: true, sent: 0, skipped: 'weekend' };
  }
  const todayStr = Utilities.formatDate(now, tz, 'yyyy-MM-dd');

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

  // Sottoscrizioni degli utenti che devono ancora compilare oggi.
  // Si avvisa solo chi ha il promemoria 18:00 attivo (impostazione
  // reminderReport18): chi l'ha spento non riceve nulla.
  const subs = JSON.parse(getPushSubscriptions({}).getContent()).subscriptions || [];
  const primaryId = getPrimaryUserId(ss);
  const currentMonth = todayStr.slice(0, 7);
  const reminderCache = {};
  const isOn = (sub) => {
    const key = String(sub.userId || sub.userEmail || '');
    if (reminderCache[key] === undefined) reminderCache[key] = isReminderEnabled(ss, sub.userId, primaryId, currentMonth);
    return reminderCache[key];
  };
  const toNotify = [];
  const seen = {};
  let skippedDisabled = 0;
  subs.forEach(sub => {
    if (!sub.endpoint || !sub.keys || !sub.keys.p256dh) return;
    if (done[String(sub.userId)] || done[String(sub.userEmail || '').toLowerCase()]) return;
    if (!isOn(sub)) { skippedDisabled++; return; }
    if (seen[sub.endpoint]) return;
    seen[sub.endpoint] = true;
    toNotify.push({
      userId: sub.userId,
      userName: sub.userName,
      endpoint: sub.endpoint,
      keys: sub.keys,
      title: 'Orari TS \u2014 Report di oggi',
      body: 'Non hai ancora compilato il report di oggi (' + todayStr + '). Tocca qui per compilarlo.',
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

  const resp = UrlFetchApp.fetch(relayUrl, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + relaySecret },
    payload: JSON.stringify({ reminders: toNotify }),
    muteHttpExceptions: true
  });
  Logger.log('PUSH relay ' + todayStr + ': HTTP ' + resp.getResponseCode() + ' ' + resp.getContentText());
  return { success: true, sent: toNotify.length, relayStatus: resp.getResponseCode(), skippedDisabled: skippedDisabled };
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
