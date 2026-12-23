const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const jsDir = path.join(__dirname, 'js');

// Leggi i file nell'ordine corretto
const files = [
    'auth.js',
    'api.js',
    'store.js',
    'festivita.js',
    'calendario.js',
    'saldo-ferie.js',
    'viaggio.js',
    'ai.js',
    'quotes.js',
    'comuni.js',
    'push.js',
    'update-check.js',
    'app.js'
];

const bundlePath = path.join(jsDir, 'bundle.js');
const backupPath = path.join(__dirname, '.backups', 'bundle.js.prev');

// Backup del bundle corrente prima di sovrascriverlo
if (fs.existsSync(bundlePath)) {
    fs.mkdirSync(path.join(__dirname, '.backups'), { recursive: true });
    fs.copyFileSync(bundlePath, backupPath);
}

// Costruisci il nuovo bundle
let bundleContent = `// TECNOSISTEM ORARI TS - STANDALONE BUNDLE
// Compatibile sia con protocollo http/https che con file:/// locale senza errori CORS
// Generato da build-bundle.js - non modificare manualmente
// Versione = hash del contenuto (iniettata sotto come window.ORARI_APP_VERSION;
// vedi version.json e js/update-check.js per il controllo aggiornamenti)

(function() {
    'use strict';
`;

// Aggiungi ogni modulo
let fileContent = '';
files.forEach(file => {
    try {
        const content = fs.readFileSync(path.join(jsDir, file), 'utf8');
        bundleContent += `\n    // === MODULE: ${file.toUpperCase().replace('.JS', '')} ===\n`;

        // Rimuovi export/import (nel bundle le dipendenze sono già in ambito)
        let cleaned = content
            .replace(/^export\s+default\s+/gm, '')
            .replace(/^export\s+/gm, '')
            .replace(/^\s*import\s[^;]*;?\s*$/gm, '');

        bundleContent += cleaned + '\n';
    } catch (e) {
        console.error(`Errore leggendo ${file}:`, e.message);
    }
});

// Chiudi l'IIFE (app.js espone gia' window.app / window.Auth / window.API / window.Store)
bundleContent += `
    if (!window.AI && typeof AI !== 'undefined') window.AI = AI;
})();
`;

// --- Cache-busting automatico (niente piu' bump manuali di ?v=) ---
// Hash del contenuto di bundle + css/style.css: cambia solo quando cambia
// davvero qualcosa, cosi' ogni deploy ha URL diversi e il browser scarica
// i file nuovi senza svuotare la cache a mano. La versione viene iniettata
// nel bundle (window.ORARI_APP_VERSION) e scritta in version.json, che
// l'app confronta all'avvio (vedi js/update-check.js).
const cssPath = path.join(__dirname, 'css', 'style.css');
let cssContent = '';
try { cssContent = fs.readFileSync(cssPath, 'utf8'); } catch (e) { console.error('Errore leggendo css/style.css:', e.message); }
let swContent = '';
try { swContent = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8'); } catch (e) { /* ignora */ }
const versionHash = crypto.createHash('sha256')
    .update(bundleContent, 'utf8')
    .update(cssContent, 'utf8')
    .update(swContent.replace(/const SW_VERSION = '[^']*';/, ''), 'utf8')
    .digest('hex')
    .slice(0, 12);

// Codice versione umano incrementale (richiesta Fabio 23/12/2026):
// AAAA.MM.GG.N, N riparte da 1 ogni giorno e sale a ogni build/publish.
// La fonte e' il campo label di version.json: NON modificarlo a mano,
// ci pensa questa build. Vedi VERSIONE.md.
let versionLabel = '';
try {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date()).replace(/-/g, '.');
    let prev = '';
    try { prev = JSON.parse(fs.readFileSync(path.join(__dirname, 'version.json'), 'utf8')).label || ''; } catch (e) { /* prima volta */ }
    const m = /^(\d{4}\.\d{2}\.\d{2})\.(\d+)$/.exec(prev);
    versionLabel = (m && m[1] === today) ? today + '.' + (parseInt(m[2], 10) + 1) : today + '.1';
} catch (e) { versionLabel = versionHash; }

bundleContent = bundleContent.replace(
    "    'use strict';",
    "    'use strict';\n    window.ORARI_APP_VERSION = '" + versionHash + "'; // iniettata dalla build (vedi version.json)" +
    "\n    window.ORARI_VERSION_LABEL = '" + versionLabel + "'; // codice visibile in home"
);

fs.writeFileSync(bundlePath, bundleContent);
console.log('Bundle aggiornato con successo!');
console.log('File inclusi:', files.join(', '));
console.log('Versione (hash contenuto):', versionHash);

// version.json: marcatore letto dall'app con cache: no-store.
fs.writeFileSync(
    path.join(__dirname, 'version.json'),
    JSON.stringify({ version: versionHash, label: versionLabel, builtAt: new Date().toISOString() }, null, 2) + '\n'
);
console.log('version.json scritto. Codice versione:', versionLabel);

// sw.js: stampa la versione nella costante SW_VERSION (cache shell).
try {
    const swPath = path.join(__dirname, 'sw.js');
    let sw = fs.readFileSync(swPath, 'utf8');
    sw = sw.replace(/const SW_VERSION = '[^']*';/, "const SW_VERSION = '" + versionHash + "';");
    fs.writeFileSync(swPath, sw);
    console.log('sw.js stampato con versione', versionHash);
} catch (e) { console.error('Errore stampando sw.js:', e.message); }

// Footer statico in index.html: codice visibile anche prima del JS.
try {
    const idxPath = path.join(__dirname, 'index.html');
    let idx = fs.readFileSync(idxPath, 'utf8');
    idx = idx.replace(/(<div class="app-version" id="app-version">)[^<]*(<\/div>)/, '$1Versione ' + versionLabel + '$2');
    fs.writeFileSync(idxPath, idx);
} catch (e) { console.error('Errore footer versione:', e.message); }

// Riscrive i riferimenti con ?v=<hash> in index.html (e user-management.html):
// a ogni build gli URL cambiano, quindi il browser non puo' servire copie
// vecchie di bundle.js e style.css.
['index.html', 'user-management.html'].forEach((htmlFile) => {
    const htmlPath = path.join(__dirname, htmlFile);
    if (!fs.existsSync(htmlPath)) return;
    let html = fs.readFileSync(htmlPath, 'utf8');
    const before = html;
    html = html.replace(/(src="js\/bundle\.js)(\?v=[^"]*)?(")/, '$1?v=' + versionHash + '$3');
    html = html.replace(/(href="css\/style\.css)(\?v=[^"]*)?(")/g, '$1?v=' + versionHash + '$3');
    if (html !== before) {
        fs.writeFileSync(htmlPath, html);
        console.log(htmlFile + ': riferimenti aggiornati a ?v=' + versionHash);
    } else {
        console.log(htmlFile + ': nessun riferimento da aggiornare (verificare).');
    }
});