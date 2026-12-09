
// --- CONFIGURATION ---
const SHEET_REPORTS = "Reports";
const SHEET_CONTACTS = "Contacts";
const SHEET_SETTINGS = "Settings";
const SHEET_USERS = "Users";
const SHEET_RESET_REQUESTS = "ResetRequests";
const SHEET_PUSH = "PushSubscriptions";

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

  // 3. Settings (Month Specific)
  const sheetSettings = getOrCreateSheet(ss, SHEET_SETTINGS);
  const settingsRange = sheetSettings.getDataRange();
  const valuesSettings = settingsRange.getValues();
  const displaySettings = settingsRange.getDisplayValues();
  
  let settingsMap = {};
  if (valuesSettings && valuesSettings.length > 1) {
    const headersSettings = valuesSettings.shift();
    displaySettings.shift();
    
    if (headersSettings && headersSettings.length > 0) {
        const numericFields = ['baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate'];

        valuesSettings.forEach((row, rowIndex) => {
            let s = {};
            headersSettings.forEach((h, i) => s[h] = row[i]);
            
            if (s.month) {
               Object.keys(s).forEach(k => {
                   if (numericFields.includes(k)) {
                       let dVal = displaySettings[rowIndex][headersSettings.indexOf(k)];
                       let n = parseFloat(dVal.replace(/[^-0-9,.]/g, '').replace(',', '.'));
                       s[k] = isNaN(n) ? (parseFloat(s[k]) || 0) : n;
                   }
               });
               settingsMap[s.month] = s;
            }
        });
    }
  }

  // AUTO-INJECT DEFAULTS IF MISSING
  if (!settingsMap['default']) {
      const defaultSettings = {
          month: 'default',
          baseSalary: 3480.76,
          hourlyRate: 17.23,
          allowanceReturn: 30.00,
          allowanceOvernight: 60.00,
          allowanceForeign: 105.00,
          taxRate: 27
      };
      
      const sheet = getOrCreateSheet(ss, SHEET_SETTINGS);
      const headers = ['month', 'baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate'];
      ensureHeaders(sheet, headers);
      
      const row = [
          defaultSettings.month,
          defaultSettings.baseSalary,
          defaultSettings.hourlyRate,
          defaultSettings.allowanceReturn,
          defaultSettings.allowanceOvernight,
          defaultSettings.allowanceForeign,
          defaultSettings.taxRate
      ];
      sheet.appendRow(row);
      settingsMap['default'] = defaultSettings;
  }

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
    users: users,
    quote: quote
  })).setMimeType(ContentService.MimeType.JSON);
}

function getDailyQuote() {
    try {
        const res = UrlFetchApp.fetch("https://zenquotes.io/api/today");
        const data = JSON.parse(res.getContentText());
        
        if (data && data.length > 0) {
            const quote = data[0];
            const itText = LanguageApp.translate(quote.q, 'en', 'it');
            return { text: itText, author: quote.a };
        }
    } catch (e) {
        return { text: "L'unico modo per fare un ottimo lavoro è amare quello che fai.", author: "Steve Jobs" };
    }
    return { text: "Tutto sembra impossibile finché non viene fatto.", author: "Nelson Mandela" };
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
    
    const headers = ['month', 'baseSalary', 'hourlyRate', 'allowanceReturn', 'allowanceOvernight', 'allowanceForeign', 'taxRate'];
    ensureHeaders(sheet, headers);
    
    const data = sheet.getDataRange().getValues();
    let rowIndex = data.findIndex(r => r[0] == params.month);
    
    const parseNum = (v) => {
        if (v === undefined || v === null || v === '') return 0;
        let n = parseFloat(String(v).replace(',', '.'));
        return isNaN(n) ? 0 : n;
    };

    const row = [
        params.month,
        parseNum(params.baseSalary),
        parseNum(params.hourlyRate),
        parseNum(params.allowanceReturn),
        parseNum(params.allowanceOvernight),
        parseNum(params.allowanceForeign),
        parseNum(params.taxRate)
    ];

    if (rowIndex > -1) {
        sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
    } else {
        sheet.appendRow(row);
    }
    
    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}

function saveUser(user) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_USERS);
  
  const headers = ['id', 'name', 'username', 'email', 'passwordHash', 'isPrimary', 'cloudUrl', 'hasFaceId', 'createdAt'];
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
    user.createdAt || new Date().toISOString()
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
      return r;
    });
  }

  // Filtra solo pending se richiesto
  if (params.status === 'pending') {
    requests = requests.filter(r => String(r.status || '').toLowerCase() === 'pending');
  }

  return ContentService.createTextOutput(JSON.stringify({success:true, requests: requests})).setMimeType(ContentService.MimeType.JSON);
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
  const subs = JSON.parse(getPushSubscriptions({}).getContent()).subscriptions || [];
  const toNotify = [];
  const seen = {};
  subs.forEach(sub => {
    if (!sub.endpoint || !sub.keys || !sub.keys.p256dh) return;
    if (done[String(sub.userId)] || done[String(sub.userEmail || '').toLowerCase()]) return;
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
    Logger.log('PUSH dry run ' + todayStr + ': ' + toNotify.length + ' utente/i da avvisare, relay non configurato (PUSH_RELAY_URL/PUSH_RELAY_SECRET mancanti). Nessuna notifica inviata.');
    return { success: true, sent: 0, dryRun: true, pending: toNotify.length };
  }

  const resp = UrlFetchApp.fetch(relayUrl, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + relaySecret },
    payload: JSON.stringify({ reminders: toNotify }),
    muteHttpExceptions: true
  });
  Logger.log('PUSH relay ' + todayStr + ': HTTP ' + resp.getResponseCode() + ' ' + resp.getContentText());
  return { success: true, sent: toNotify.length, relayStatus: resp.getResponseCode() };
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
