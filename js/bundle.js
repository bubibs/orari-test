// TECNOSISTEM ORARI TS - STANDALONE BUNDLE
// Compatibile sia con protocollo http/https che con file:/// locale senza errori CORS
// Generato da build-bundle.js - non modificare manualmente
// Versione = hash del contenuto (iniettata sotto come window.ORARI_APP_VERSION;
// vedi version.json e js/update-check.js per il controllo aggiornamenti)

(function() {
    'use strict';
    window.ORARI_APP_VERSION = 'eb2024338139'; // iniettata dalla build (vedi version.json)
    window.ORARI_VERSION_LABEL = '2026.12.26.4'; // codice visibile in home

    // === MODULE: AUTH ===
// --- Autenticazione e Gestione Utenti (Multi-Utente, Cloud Sync, Admin & OTP Reset) ---

const Auth = {
    // Namespace 'test_': vedi Store.KEYS — il test app gira sullo stesso
    // dominio della webapp vecchia e il localStorage e' per origine. Con
    // questo prefisso utenti e sessione del test app sono separati da
    // quelli della vecchia app; al primo avvio il test app riparte con
    // storage vuoto e si ripopola solo dal cloud TEST (serve un nuovo login).
    KEYS: {
        USERS: 'test_tecnosistem_users',
        CURRENT_USER: 'test_tecnosistem_current_user',
        RESET_REQUESTS: 'test_tecnosistem_reset_requests'
    },

    // Helper per hashing password tramite Web Crypto API con Fallback puro JS (100% offline e file:///)
    async hashPassword(password) {
        if (!password) return '';
        try {
            if (window.crypto && window.crypto.subtle) {
                const msgUint8 = new TextEncoder().encode(password);
                const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
                const hashArray = Array.from(new Uint8Array(hashBuffer));
                return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
            }
        } catch (e) {
            console.warn('crypto.subtle non disponibile, uso fallback puro:', e);
        }
        return this._sha256Pure(password);
    },

    // Implementazione pura JS di SHA-256 (compatibile al 100% con protocollo file:///)
    _sha256Pure(ascii) {
        function rightRotate(value, amount) {
            return (value >>> amount) | (value << (32 - amount));
        }
        var mathPow = Math.pow;
        var maxWord = mathPow(2, 32);
        var lengthProperty = 'length';
        var i, j;
        var result = '';
        var words = [];
        var asciiBitLength = ascii[lengthProperty] * 8;
        var hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
        var k = [
            0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
            0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
            0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
            0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
            0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
            0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
            0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
            0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
        ];
        words[asciiBitLength >> 5] |= 0x80 << (24 - asciiBitLength % 32);
        words[(((asciiBitLength + 64) >> 9) << 4) + 15] = asciiBitLength;
        for (i = 0; i < words[lengthProperty]; i += 16) {
            var w = words.slice(i, i + 16);
            var oldHash = hash.slice();
            for (j = 0; j < 64; j++) {
                var w15 = w[j - 15], w2 = w[j - 2];
                var s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
                var s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
                w[j] = j < 16 ? w[j] : (w[j - 16] + s0 + w[j - 7] + s1) | 0;
                var ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
                var temp1 = (hash[7] + (rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25)) + ch + k[j] + w[j]) | 0;
                var maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
                var temp2 = ((rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22)) + maj) | 0;
                hash = [(temp1 + temp2) | 0, hash[0], hash[1], hash[2], (hash[3] + temp1) | 0, hash[4], hash[5], hash[6]];
            }
            for (j = 0; j < 8; j++) {
                hash[j] = (hash[j] + oldHash[j]) | 0;
            }
        }
        for (i = 0; i < 8; i++) {
            for (j = 3; j >= 0; j--) {
                var b = (hash[i] >> (8 * j)) & 255;
                result += (b < 16 ? '0' : '') + b.toString(16);
            }
        }
        return result;
    },

    // Inizializza l'archivio utenti e l'utente principale (Fabio Sandrini).
    // SICUREZZA: qui non esiste piu' alcuna password predefinita e la
    // password salvata non viene mai sovrascritta: l'hash valido arriva
    // dal cloud (vedi mergeCloudUsers) oppure viene impostato
    // dall'amministratore con "Cambia password" / reset admin.
    // Nota: admin accede con username 'bubibs' o email 'bubibs@gmail.com'
    // (o legacy 'fabio.sandrini'/'fabio.sandrini@tecnosistem.com').
    // MAI sovrascrivere username/email di un primario esistente: l'identita'
    // reale e' bubibs / bubibs@gmail.com; le vecchie versioni la riscrivevano
    // a fabio.sandrini / fabio.sandrini@tecnosistem.com a ogni avvio e cosi'
    // si era corrotta anche la riga sul foglio.
    async init() {
        let users = this.getUsers();

        // Ripara stati locali avvelenati: un utente marcato primario la cui
        // identita' NON e' admin (es. test.rubrica importata come primaria
        // dal vecchio merge buggato) viene retrocesso a utente normale e
        // non viene mai piu' trattato come admin. isPrimary viene anche
        // normalizzato: il backend lo restituisce a volte come stringa
        // "FALSE"/"TRUE" e la stringa "FALSE" in JS e' truthy.
        users.forEach(u => {
            u.isPrimary = this.coercePrimary(u.isPrimary);
            if (u.isPrimary && !this.isAdminUser(u)) u.isPrimary = false;
            u.needsPasswordChange = this.coerceNeedsPasswordChange(u.needsPasswordChange);
        });

        let primaryUser = users.find(u => u.isPrimary || this.isAdminUser(u));

        if (!primaryUser) {
            primaryUser = {
                id: 'fabio_sandrini',
                name: 'Fabio Sandrini',
                username: 'bubibs',
                email: 'bubibs@gmail.com',
                phone: '',
                passwordHash: '',
                needsPasswordSetup: true,
                isPrimary: true,
                cloudUrl: '',
                createdAt: new Date().toISOString()
            };
            users.unshift(primaryUser);
        } else {
            // Aggiorna solo id/nome/flag dell'utente principale (mai la
            // password e mai username/email: se l'utente esiste, la sua
            // identita' resta quella che ha, anche se legacy).
            primaryUser.id = 'fabio_sandrini';
            primaryUser.name = 'Fabio Sandrini';
            primaryUser.isPrimary = true;
        }

        this.saveUsers(users);

        // Se c'è già una sessione memorizzata valida
        const current = this.getCurrentUser();
        if (current) {
            const fresh = users.find(u => u.id === current.id);
            if (fresh) {
                this.setCurrentUser(fresh);
            }
        }
    },

    // Verifica se l'identificatore corrisponde all'utente principale/admin
    isAdminIdentifier(idClean) {
        const adminIds = [
            'fabio.sandrini', 'fabio.sandrin', 'fabio',
            'bubibs', 'bubib',
            'fabio.sandrini@tecnosistem.com', 'bubibs@gmail.com'
        ];
        return adminIds.includes(idClean);
    },

    // Verifica se l'utente MEMORIZZATO e' l'admin: contano SOLO username
    // ed email dell'utente, MAI l'id da solo (l'id 'fabio_sandrini' era
    // stato riscritto anche su utenti non admin dalle vecchie versioni di
    // init(), quindi non prova nulla) e MAI il flag isPrimary da solo.
    isAdminUser(u) {
        if (!u) return false;
        const uname = String(u.username || '').trim().toLowerCase();
        const uemail = String(u.email || '').trim().toLowerCase();
        return this.isAdminIdentifier(uname) || this.isAdminIdentifier(uemail);
    },

    // Normalizza isPrimary: il backend lo restituisce a volte come stringa
    // "FALSE"/"TRUE" e la stringa "FALSE" in JS e' truthy. Vero solo per
    // true, 1, "TRUE", "true".
    coercePrimary(v) {
        return v === true || v === 1 || v === 'TRUE' || v === 'true';
    },

    // Normalizza needsPasswordChange: vero solo per true, 1, "TRUE", "true".
    // Il flag indica che l'utente e' entrato con una password temporanea
    // generata dall'admin e deve sceglierne una personale al login.
    coerceNeedsPasswordChange(v) {
        return v === true || v === 1 || v === 'TRUE' || v === 'true';
    },

    // Legge il flag needsPasswordChange da una riga cloud (le chiavi
    // possono arrivare in camelCase o minuscole).
    cloudNeedsPasswordChange(cu) {
        if (!cu) return false;
        const v = cu.needsPasswordChange !== undefined ? cu.needsPasswordChange : cu.needspasswordchange;
        return this.coerceNeedsPasswordChange(v);
    },

    getUsers() {
        try {
            const raw = localStorage.getItem(this.KEYS.USERS);
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            console.error('Errore lettura utenti:', e);
            return [];
        }
    },

    saveUsers(users) {
        localStorage.setItem(this.KEYS.USERS, JSON.stringify(users));
    },

    mergeCloudUsers(cloudUsers) {
        if (!Array.isArray(cloudUsers) || cloudUsers.length === 0) return;
        const localUsers = this.getUsers();
        const map = new Map();
        // Normalizza isPrimary locale e retrocedi i primari non admin:
        // un utente marcato primario la cui identita' non e' admin (es.
        // test.rubrica con isPrimary=true o "TRUE" dal foglio) non deve
        // mai essere trattato come admin ne' protetto dalla potatura.
        localUsers.forEach(u => {
            u.isPrimary = this.coercePrimary(u.isPrimary);
            if (u.isPrimary && !this.isAdminUser(u)) u.isPrimary = false;
            u.needsPasswordChange = this.coerceNeedsPasswordChange(u.needsPasswordChange);
        });
        localUsers.forEach(u => map.set(String(u.id || u.username), u));

        // Debug: log user counts
        console.log('[mergeCloudUsers] Local users:', localUsers.length, 'Cloud users:', cloudUsers.length);

        cloudUsers.forEach(cu => {
            if (!cu) return;
            const uname = String(cu.username || '').trim().toLowerCase();
            const uemail = String(cu.email || '').trim().toLowerCase();
            const uid = String(cu.id || ('user_' + uname));

            // Utente principale (admin): la riga sul cloud e' la fonte di verita'
            // per la password. Viene importata SOLO se in locale non esiste gia'
            // un utente principale con una password impostata: la password locale
            // esistente non viene mai sovrascritta dal cloud. Cosi' un nuovo
            // dispositivo puo' recuperare la password reale dal cloud senza che
            // nel codice esista piu' alcuna password predefinita.
            // Admin SOLO per identificatore (username/email negli alias admin),
            // MAI per cu.isPrimary: un secondo utente con isPrimary=true sul
            // foglio (es. test.rubrica) deve prendere il ramo normale, altrimenti
            // la pulizia del segnaposto qui sotto cancellerebbe il primario
            // appena importato e il login fallirebbe ("Utente non trovato").
            const isAdminUser = this.isAdminIdentifier(uname) || this.isAdminIdentifier(uemail);
            if (isAdminUser) {
                const localPrimary = localUsers.find(u => u.isPrimary);
                if (localPrimary && localPrimary.passwordHash) {
                    // Anche se la password locale resta, il flag di cambio
                    // password va comunque propagato dal cloud: se l'admin
                    // ha generato una temporanea, al prossimo login
                    // l'utente deve essere invitato a sceglierne una
                    // personale. Senza questa copia lo skip bloccherebbe
                    // per sempre la propagazione del flag.
                    localPrimary.needsPasswordChange = this.cloudNeedsPasswordChange(cu);
                    console.log('[mergeCloudUsers] Skipping admin user (password locale gia impostata):', uname || uemail);
                    return;
                }
                const cloudHash = cu.passwordhash || cu.passwordHash || '';
                if (!cloudHash) {
                    console.log('[mergeCloudUsers] Skipping admin user (nessuna password sul cloud):', uname || uemail);
                    return;
                }
                // Se in locale c'era solo un segnaposto senza password con un id
                // diverso, rimuovilo: deve restare un solo utente principale.
                if (localPrimary && String(localPrimary.id) !== String(cu.id || 'fabio_sandrini')) {
                    map.delete(String(localPrimary.id || localPrimary.username));
                }
                const primaryId = String(cu.id || 'fabio_sandrini');
                map.set(primaryId, {
                    id: primaryId,
                    name: cu.name || 'Fabio Sandrini',
                    username: uname || 'bubibs',
                    email: uemail || 'bubibs@gmail.com',
                    phone: cu.phone || '',
                    passwordHash: cloudHash,
                    isPrimary: true,
                    needsPasswordChange: this.cloudNeedsPasswordChange(cu),
                    cloudUrl: cu.cloudurl || cu.cloudUrl || '',
                    createdAt: cu.createdat || cu.createdAt || new Date().toISOString()
                });
                console.log('[mergeCloudUsers] Imported admin user from cloud:', uname || uemail);
                return;
            }

            const existing = map.get(uid) || Array.from(map.values()).find(u => (u.username || '').toLowerCase() === uname || (u.email && u.email.toLowerCase() === uemail));

            if (!existing) {
                console.log('[mergeCloudUsers] Adding new user:', uname, uid);
                map.set(uid, {
                    id: uid,
                    name: cu.name || uname || 'Utente',
                    username: uname,
                    email: uemail || (uname ? `${uname}@tecnosistem.com` : ''),
                    phone: cu.phone || '',
                    passwordHash: cu.passwordhash || cu.passwordHash || '',
                    isPrimary: false,
                    needsPasswordChange: this.cloudNeedsPasswordChange(cu),
                    cloudUrl: cu.cloudurl || cu.cloudUrl || '',
                    createdAt: cu.createdat || cu.createdAt || new Date().toISOString()
                });
            } else {
                // Aggiorna dati se non primario
                if (!existing.isPrimary) {
                    if (cu.name) existing.name = cu.name;
                    if (cu.phone) existing.phone = cu.phone;
                    if (cu.passwordhash || cu.passwordHash) existing.passwordHash = cu.passwordhash || cu.passwordHash;
                    if (cu.needsPasswordChange !== undefined || cu.needspasswordchange !== undefined) existing.needsPasswordChange = this.cloudNeedsPasswordChange(cu);
                }
            }
        });

        // Potatura utenti eliminati: gli utenti locali NON primari assenti
        // dalla lista cloud vengono rimossi. Prima di questa fix il merge
        // era solo additivo: un utente cancellato dal foglio o dal pannello
        // admin su un altro dispositivo restava per sempre nella lista
        // locale di questo dispositivo.
        // SICUREZZA: si pota SOLO quando la lista cloud e' stata ricevuta
        // con successo e non e' vuota — questa funzione viene chiamata solo
        // dopo un fetch riuscito con lista non vuota (early return sopra e
        // guard nei chiamanti), mai su fetch fallito o lista vuota. In piu'
        // non si potano gli utenti creati da meno di 24 ore: una
        // registrazione il cui salvataggio cloud e' ancora in corso o
        // fallito non deve sparire al primo sync. Il primario non si pota mai.
        const cloudIds = new Set();
        cloudUsers.forEach(cu => {
            if (!cu) return;
            if (cu.id) cloudIds.add(String(cu.id));
            if (cu.username) cloudIds.add(String(cu.username).trim().toLowerCase());
            if (cu.email) cloudIds.add(String(cu.email).trim().toLowerCase());
        });
        const nowMs = Date.now();
        const PRUNE_GRACE_MS = 24 * 60 * 60 * 1000;
        const currentUser = this.getCurrentUser();
        const prunedIds = new Set();
        for (const [key, u] of map) {
            if (u.isPrimary) continue;
            const uid = String(u.id || '');
            const uname = String(u.username || '').trim().toLowerCase();
            const uemail = String(u.email || '').trim().toLowerCase();
            const known = cloudIds.has(uid) || (uname !== '' && cloudIds.has(uname)) || (uemail !== '' && cloudIds.has(uemail));
            if (known) continue;
            const createdMs = u.createdAt ? Date.parse(u.createdAt) : NaN;
            if (!isNaN(createdMs) && (nowMs - createdMs) < PRUNE_GRACE_MS) {
                console.log('[mergeCloudUsers] Utente locale non sul cloud ma creato da <24h, non potato:', uname || uid);
                continue;
            }
            console.log('[mergeCloudUsers] Potatura utente non piu sul cloud:', uname || uemail || uid);
            prunedIds.add(uid);
            map.delete(key);
        }
        // Se l'utente della sessione corrente e' stato potato (account
        // eliminato dall'admin), la sessione viene chiusa: al prossimo
        // avvio serve un nuovo login.
        if (currentUser && prunedIds.has(String(currentUser.id || ''))) {
            this.setCurrentUser(null);
        }

        const merged = Array.from(map.values());
        console.log('[mergeCloudUsers] Merged users count:', merged.length);
        this.saveUsers(merged);
    },

    getCurrentUser() {
        try {
            const raw = localStorage.getItem(this.KEYS.CURRENT_USER);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    },

    setCurrentUser(user) {
        if (user) {
            localStorage.setItem(this.KEYS.CURRENT_USER, JSON.stringify(user));
        } else {
            localStorage.removeItem(this.KEYS.CURRENT_USER);
        }
    },

    // Login classico con Username/Email e Password
    async login(identifier, password) {
        const idClean = (identifier || '').trim().toLowerCase();
        if (!idClean) {
            return { success: false, error: 'Inserisci username o email.' };
        }
        if (!password) {
            return { success: false, error: 'Inserisci la password.' };
        }

        let users = this.getUsers();
        let user = users.find(u =>
            (u.username && u.username.toLowerCase() === idClean) ||
            (u.email && u.email.toLowerCase() === idClean) ||
            // Ramo alias admin: scatta SOLO se l'utente MEMORIZZATO e'
            // l'admin (username/email negli alias), non basta che sia
            // primario: un primario locale non admin (es. test.rubrica
            // salvata come primaria da un vecchio merge) non deve mai
            // essere scambiato per bubibs.
            (u.isPrimary && this.isAdminUser(u) && this.isAdminIdentifier(idClean))
        );

        // NOVITA' (regressione login): se l'utente esiste in locale CON
        // password, entra SUBITO senza aspettare il cloud: la password
        // viene verificata in locale e la sincronizzazione avviene dopo,
        // in background (sync() in app.js). Il cloud lento non deve
        // bloccare l'accesso a chi ha gia' i dati sul dispositivo.
        if (user && user.passwordHash) {
            const inputHash = await this.hashPassword(password);
            if (user.passwordHash === inputHash) {
                this.setCurrentUser(user);
                return { success: true, user };
            }
            // La password locale non corrisponde: puo' essere stata
            // cambiata sul cloud (es. password temporanea generata
            // dall'admin). Prima di fallire, verifica sul cloud: se il
            // cloud conferma la password, entra e aggiorna l'hash locale
            // con quello del cloud. Se il cloud non risponde o conferma
            // che la password e' sbagliata, resta "Password errata".
            if (window.API && typeof window.API.fetchUsers === 'function') {
                try {
                    const cloudUsers = await window.API.fetchUsers();
                    if (cloudUsers && cloudUsers.length > 0) {
                        this.mergeCloudUsers(cloudUsers);
                        const cloudUser = cloudUsers.find(cu =>
                            String(cu.id || '') === String(user.id || '') ||
                            (cu.username && user.username && cu.username.toLowerCase() === user.username.toLowerCase()) ||
                            (cu.email && user.email && cu.email.toLowerCase() === user.email.toLowerCase())
                        );
                        const cloudHash = cloudUser ? (cloudUser.passwordhash || cloudUser.passwordHash || '') : '';
                        if (cloudHash && cloudHash === inputHash) {
                            users = this.getUsers();
                            const fresh = users.find(u => String(u.id) === String(user.id)) || user;
                            fresh.passwordHash = cloudHash;
                            this.saveUsers(users);
                            this.setCurrentUser(fresh);
                            return { success: true, user: fresh };
                        }
                    }
                } catch (err) {
                    // Cloud non raggiungibile: non mostrare un errore di
                    // timeout, l'utente esiste in locale ma la password
                    // non coincide -> "Password errata" qui sotto.
                    console.warn('Verifica password cloud durante login:', err);
                }
            }
            return { success: false, error: 'Password errata. Riprova o usa "Password dimenticata".' };
        }

        // Utente assente in locale o senza password: serve il cloud.
        // fetchUsers ritenta da solo dopo un timeout (il primo colpo a
        // freddo scalda il backend). Solo se fallisce anche il secondo
        // tentativo si mostra l'errore di timeout.
        if (window.API && typeof window.API.fetchUsers === 'function') {
            try {
                const cloudUsers = await window.API.fetchUsers();
                if (cloudUsers && cloudUsers.length > 0) {
                    this.mergeCloudUsers(cloudUsers);
                    users = this.getUsers();
                    user = users.find(u =>
                        (u.username && u.username.toLowerCase() === idClean) ||
                        (u.email && u.email.toLowerCase() === idClean)
                    );
                }
            } catch (err) {
                // Timeout cloud (dopo i tentativi di fetchUsers): non dire
                // "Utente non trovato" per un utente che esiste ma non si
                // e' riusciti a scaricare.
                if (err && err.name === 'AbortError') {
                    return { success: false, error: 'Il cloud impiega troppo a rispondere. Controlla la connessione e riprova: il secondo tentativo trova di solito il servizio gia attivo e risponde in fretta.' };
                }
                console.warn('Verifica utenti cloud durante login:', err);
            }
        }

        // Se è l'utente primario (Fabio Sandrini / fabio.sandrini@tecnosistem.com)
        if (!user && (idClean === 'fabio.sandrini@tecnosistem.com' || idClean === 'fabio.sandrini' || idClean === 'fabio.sandrin' || idClean === 'fabio')) {
            await this.init();
            users = this.getUsers();
            user = users.find(u => u.isPrimary);
        }

        if (!user) {
            return { success: false, error: 'Utente non trovato. Controlla i dati o registrati come nuovo utente.' };
        }

        // Un account senza password non puo' mai entrare: la password
        // valida viene sincronizzata dal cloud (mergeCloudUsers, gia'
        // eseguito sopra). Se il cloud non ha risposto o non ha
        // restituito l'hash, il login resta bloccato finche' la
        // sincronizzazione non riesce. La password locale esistente
        // non viene mai sovrascritta (mergeCloudUsers).
        if (!user.passwordHash) {
            return { success: false, error: 'Per questo account non e ancora disponibile una password valida su questo dispositivo. Controlla la connessione internet e riprova: la password viene sincronizzata dal cloud.' };
        }

        const inputHash = await this.hashPassword(password);
        if (user.passwordHash && user.passwordHash !== inputHash) {
            return { success: false, error: 'Password errata. Riprova o usa "Password dimenticata".' };
        }

        this.setCurrentUser(user);
        return { success: true, user };
    },

    // Registrazione nuovo utente con Cellulare
    async register({ name, username, email, phone = '', password }) {
        const cleanName = (name || '').trim();
        const cleanUsername = (username || '').trim().toLowerCase().replace(/\s+/g, '');
        const cleanEmail = (email || '').trim().toLowerCase();
        const cleanPhone = (phone || '').trim().replace(/[^0-9+]/g, '');

        if (!cleanName) return { success: false, error: 'Inserisci nome e cognome.' };
        if (!cleanUsername || cleanUsername.length < 3) return { success: false, error: 'Lo username deve avere almeno 3 caratteri.' };
        if (!password || password.length < 3) return { success: false, error: 'La password deve avere almeno 3 caratteri.' };

        let users = this.getUsers();

        // Controllo duplicati
        const exists = users.some(u =>
            (u.username && u.username.toLowerCase() === cleanUsername) ||
            (cleanEmail && u.email && u.email.toLowerCase() === cleanEmail)
        );

        if (exists) {
            return { success: false, error: 'Username o email già in uso da un altro utente.' };
        }

        const passwordHash = await this.hashPassword(password);
        const newUser = {
            id: 'user_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 5),
            name: cleanName,
            username: cleanUsername,
            email: cleanEmail || `${cleanUsername}@tecnosistem.com`,
            phone: cleanPhone,
            passwordHash: passwordHash,
            isPrimary: false,
            cloudUrl: '',
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        this.saveUsers(users);
        this.setCurrentUser(newUser);

        // Salva l'utente anche nel Cloud DB (Google Sheets) con retry
        // Attende che l'API sia disponibile prima di procedere
        let attempts = 0;
        const maxAttempts = 3;
        while (attempts < maxAttempts) {
            attempts++;
            if (window.API && typeof window.API.saveUser === 'function') {
                try {
                    console.log('[register] Attempt', attempts, '- Saving to cloud:', newUser.id, newUser.username);
                    const cloudResult = await window.API.saveUser(newUser);
                    console.log('[register] Cloud result:', cloudResult);
                    if (!cloudResult.success) {
                        console.warn('[register] Salvataggio fallito:', cloudResult.error);
                        if (attempts < maxAttempts) {
                            console.log('[register] Retry in 500ms...');
                            await new Promise(resolve => setTimeout(resolve, 500));
                            continue;
                        }
                    } else {
                        console.log('[register] Salvataggio cloud riuscito');
                        break;
                    }
                } catch (err) {
                    console.error('[register] Errore cloud (tentativo', attempts, '):', err);
                    if (attempts < maxAttempts) {
                        await new Promise(resolve => setTimeout(resolve, 500));
                        continue;
                    }
                }
            } else {
                console.warn('[register] API non disponibile, attesa...', attempts);
                if (attempts < maxAttempts) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                    continue;
                }
            }
        }

        return { success: true, user: newUser };
    },

    // Autenticazione con Account Google
    async loginWithGoogle(googleData) {
        if (!googleData || !googleData.email) {
            return { success: false, error: 'Non sono riuscito a leggere i dati del tuo account Google. Riprova tra poco.' };
        }

        const emailClean = googleData.email.trim().toLowerCase();
        let users = this.getUsers();

        // Se l'email e' un identificatore admin, associa all'account
        // principale esistente SENZA mai riscriverne username/email:
        // l'identita' reale e' bubibs / bubibs@gmail.com; le vecchie
        // versioni la riscrivevano a fabio.sandrini / fabio.sandrini@
        // tecnosistem.com a ogni accesso e cosi' si era corrotta anche
        // la riga sul foglio.
        if (this.isAdminIdentifier(emailClean)) {
            let primary = users.find(u => u.isPrimary && this.isAdminUser(u));
            if (!primary) {
                await this.init();
                users = this.getUsers();
                primary = users.find(u => u.isPrimary && this.isAdminUser(u));
            }
            if (primary) {
                primary.googleAuth = true;
                this.saveUsers(users);
                this.setCurrentUser(primary);
                return { success: true, user: primary, isNew: false };
            }
        }

        // Cerca se l'utente esiste già per email
        let user = users.find(u => u.email && u.email.toLowerCase() === emailClean);

        // Se non trovato in locale, cerca sul cloud
        if (!user && window.API && typeof window.API.fetchUsers === 'function') {
            try {
                const cloudUsers = await window.API.fetchUsers();
                if (cloudUsers && cloudUsers.length > 0) {
                    this.mergeCloudUsers(cloudUsers);
                    users = this.getUsers();
                    user = users.find(u => u.email && u.email.toLowerCase() === emailClean);
                }
            } catch (e) {}
        }

        let isNew = false;
        if (!user) {
            // Registrazione automatica nuovo utente Google
            const username = emailClean.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '') || ('user_' + Date.now());
            user = {
                id: 'usr_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
                name: googleData.name || emailClean.split('@')[0],
                username: username,
                email: emailClean,
                phone: googleData.phone || '',
                role: 'user',
                isPrimary: false,
                googleAuth: true,
                createdAt: new Date().toISOString()
            };
            users.push(user);
            this.saveUsers(users);
            isNew = true;

            // Sincronizza nuovo utente su Cloud Google Sheets
            if (window.API && typeof window.API.saveUser === 'function') {
                try {
                    await window.API.saveUser(user);
                } catch (e) {}
            }
        }

        this.setCurrentUser(user);
        return { success: true, user, isNew };
    },

    // --- Gestione Codici di Sblocco Password Dinamici (OTP & WhatsApp/SMS) ---

    getPendingResetRequests() {
        try {
            const raw = localStorage.getItem(this.KEYS.RESET_REQUESTS);
            const list = raw ? JSON.parse(raw) : [];
            const now = Date.now();
            return list.filter(r => r.expiresAt > now);
        } catch (e) {
            return [];
        }
    },

    savePendingResetRequests(list) {
        localStorage.setItem(this.KEYS.RESET_REQUESTS, JSON.stringify(list));
    },

    // 1. Richiesta Codice di Sblocco Temporaneo (Genera OTP 6 cifre valido 15 min)
    async requestPasswordReset(identifier) {
        const idClean = (identifier || '').trim().toLowerCase();
        if (!idClean) return { success: false, error: 'Inserisci username o email.' };

        let users = this.getUsers();
        let user = users.find(u =>
            (u.username && u.username.toLowerCase() === idClean) ||
            (u.email && u.email.toLowerCase() === idClean) ||
            (u.isPrimary && this.isAdminUser(u) && this.isAdminIdentifier(idClean))
        );

        if (!user && window.API && typeof window.API.fetchUsers === 'function') {
            try {
                const cloudUsers = await window.API.fetchUsers();
                if (cloudUsers && cloudUsers.length > 0) {
                    this.mergeCloudUsers(cloudUsers);
                    users = this.getUsers();
                    user = users.find(u => 
                        (u.username && u.username.toLowerCase() === idClean) ||
                        (u.email && u.email.toLowerCase() === idClean)
                    );
                }
            } catch (e) {}
        }

        if (!user) {
            return { success: false, error: 'Non trovo nessun account con questa email o username. Controlla di averlo scritto bene.' };
        }

        // Genera codice numerico casuale a 6 cifre
        const code = String(Math.floor(100000 + Math.random() * 900000));
        const expiresAt = Date.now() + (15 * 60 * 1000); // 15 minuti di validità

        const reqList = this.getPendingResetRequests().filter(r => r.userId !== user.id);
        const newReq = {
            id: 'reset_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            userId: user.id,
            userName: user.name || user.username,
            userEmail: user.email || '',
            userPhone: user.phone || '',
            code: code,
            expiresAt: expiresAt,
            status: 'pending',
            createdAt: new Date().toISOString(),
            requestedAt: new Date().toISOString()
        };
        reqList.push(newReq);
        this.savePendingResetRequests(reqList);

        return {
            success: true,
            user,
            code,
            phone: user.phone || '',
            expiresInMinutes: 15
        };
    },

    // 2. Verifica Codice OTP e reimposta la password
    async completePasswordReset(identifier, otpCode, newPassword) {
        const idClean = (identifier || '').trim().toLowerCase();
        const codeClean = (otpCode || '').trim();

        if (!idClean) return { success: false, error: 'Inserisci email o username.' };
        if (!codeClean) return { success: false, error: 'Inserisci il codice temporaneo di sblocco.' };
        if (!newPassword || newPassword.length < 3) return { success: false, error: 'La nuova password deve contenere almeno 3 caratteri.' };

        const users = this.getUsers();
        const user = users.find(u => 
            (u.username && u.username.toLowerCase() === idClean) ||
            (u.email && u.email.toLowerCase() === idClean) ||
            (u.isPrimary && this.isAdminUser(u) && this.isAdminIdentifier(idClean))
        );

        if (!user) {
            return { success: false, error: 'Non trovo questo account. Controlla username o email e riprova.' };
        }

        const reqList = this.getPendingResetRequests();
        const activeReq = reqList.find(r => r.userId === user.id);

        if (!activeReq) {
            return { 
                success: false, 
                error: 'Nessuna richiesta di sblocco attiva trovata o codice scaduto. Richiedi un nuovo codice.' 
            };
        }

        if (activeReq.code !== codeClean) {
            return { 
                success: false, 
                error: 'Codice di verifica non corretto. Inserisci il codice a 6 cifre esatto fornito o ricevuto su WhatsApp.' 
            };
        }

        // Codice valido: aggiorna password
        const newHash = await this.hashPassword(newPassword);
        user.passwordHash = newHash;
        this.saveUsers(users);

        // Cancella la richiesta usata
        this.savePendingResetRequests(reqList.filter(r => r.userId !== user.id));

        // Sincronizza su Cloud
        if (window.API && typeof window.API.saveUser === 'function') {
            try {
                await window.API.saveUser(user);
            } catch (e) {
                console.warn('Errore sync password reset su cloud:', e);
            }
        }

        return { success: true, user };
    },

    // Reimpostazione password diretta da parte dell'Admin
    async resetPassword(identifier, newPassword, overrideUser = null) {
        const idClean = (identifier || '').trim().toLowerCase();
        if (!idClean) return { success: false, error: 'Inserisci username o email.' };
        if (!newPassword || newPassword.length < 3) return { success: false, error: 'La nuova password deve contenere almeno 3 caratteri.' };

        let users = this.getUsers();
        let user = users.find(u =>
            (u.username && u.username.toLowerCase() === idClean) ||
            (u.email && u.email.toLowerCase() === idClean) ||
            (u.isPrimary && this.isAdminUser(u) && this.isAdminIdentifier(idClean))
        );

        // Se non trovato in locale, prova a sincronizzare dal Cloud
        if (!user && window.API && typeof window.API.fetchUsers === 'function') {
            try {
                const cloudUsers = await window.API.fetchUsers();
                if (cloudUsers && cloudUsers.length > 0) {
                    this.mergeCloudUsers(cloudUsers);
                    users = this.getUsers();
                    user = users.find(u =>
                        (u.username && u.username.toLowerCase() === idClean) ||
                        (u.email && u.email.toLowerCase() === idClean)
                    );
                }
            } catch (err) {
                console.warn('Verifica utenti cloud durante resetPassword:', err);
            }
        }

        // Se ancora non trovato, crea l'utente con i dati forniti (overrideUser contiene info dalla richiesta reset)
        if (!user && overrideUser) {
            user = {
                id: overrideUser.userId || ('user_' + Date.now()),
                name: overrideUser.userName || overrideUser.username || 'Utente',
                username: (overrideUser.username || overrideUser.userEmail || '').split('@')[0].toLowerCase(),
                email: (overrideUser.userEmail || '').toLowerCase(),
                passwordHash: '',
                isPrimary: false,
                hasFaceId: false,
                createdAt: new Date().toISOString()
            };
            users.push(user);
            this.saveUsers(users);
        }

        if (!user) {
            return { success: false, error: 'Non trovo questo account.' };
        }

        const newHash = await this.hashPassword(newPassword);
        user.passwordHash = newHash;
        // Password generata dall'admin (temporanea): al prossimo login
        // l'utente deve scegliere una password personale.
        user.needsPasswordChange = true;
        this.saveUsers(users);

        if (window.API && typeof window.API.saveUser === 'function') {
            try { await window.API.saveUser(user); } catch (e) {}
        }

        return { success: true, user };
    },

    // Cambia password (utente autenticato)
    async changePassword(identifier, oldPassword, newPassword) {
        const idClean = (identifier || '').trim().toLowerCase();
        if (!idClean) return { success: false, error: 'Inserisci username o email.' };
        if (!oldPassword || !newPassword || newPassword.length < 3) return { success: false, error: 'La nuova password deve contenere almeno 3 caratteri.' };

        let users = this.getUsers();
        let user = users.find(u =>
            (u.username && u.username.toLowerCase() === idClean) ||
            (u.email && u.email.toLowerCase() === idClean) ||
            (u.isPrimary && this.isAdminUser(u) && this.isAdminIdentifier(idClean))
        );

        if (!user) {
            return { success: false, error: 'Non trovo questo account.' };
        }

        // Verifica password corrente
        const currentHash = user.passwordHash || '';
        const oldHash = await this.hashPassword(oldPassword);
        if (currentHash && currentHash !== oldHash) {
            return { success: false, error: 'Password attuale errata.' };
        }

        // Salva nuova password
        const newHash = await this.hashPassword(newPassword);
        user.passwordHash = newHash;
        this.saveUsers(users);

        if (window.API && typeof window.API.saveUser === 'function') {
            try { await window.API.saveUser(user); } catch (e) {}
        }

        return { success: true, user };
    },

    // Eliminazione utente (riservata all'utente primario / Admin)
    async deleteUser(userId) {
        const currentUser = this.getCurrentUser();
        if (!currentUser || !currentUser.isPrimary) {
            return { success: false, error: 'Solo l\'utente principale può eliminare altri utenti.' };
        }

        let users = this.getUsers();
        const target = users.find(u => u.id === userId);
        if (!target) {
            return { success: false, error: 'Non trovo questo utente.' };
        }
        if (target.isPrimary) {
            return { success: false, error: 'Non è possibile eliminare l\'utente principale.' };
        }

        users = users.filter(u => u.id !== userId);
        this.saveUsers(users);

        // Elimina anche da Google Sheets sul Cloud
        if (window.API && typeof window.API.deleteUser === 'function') {
            try {
                const cloudResult = await window.API.deleteUser(userId);
                // "User not found" significa che non era gia' sul cloud: la rimozione locale e' sufficiente
                if (!cloudResult.success && cloudResult.error !== 'User not found') {
                    console.warn('Cancellazione utente fallita su cloud:', cloudResult.error);
                    return { success: false, error: cloudResult.error || 'Non sono riuscito a eliminare l\u2019utente dal cloud. Riprova tra poco.' };
                }
            } catch (err) {
                console.warn('Errore cancellazione utente su cloud:', err);
                return { success: false, error: 'Non riesco a parlare con il cloud. Controlla la connessione e riprova.' };
            }
        }

        return { success: true };
    },

    // Logout
    logout() {
        this.setCurrentUser(null);
    },

    // Modifica password utente corrente
    async changePassword(currentPassword, newPassword) {
        const current = this.getCurrentUser();
        if (!current) return { success: false, error: 'Nessun utente collegato. Accedi di nuovo.' };
        if (!newPassword || newPassword.length < 3) return { success: false, error: 'La nuova password deve avere almeno 3 caratteri.' };

        const users = this.getUsers();
        const user = users.find(u => u.id === current.id);
        if (!user) return { success: false, error: 'Non trovo questo utente.' };

        const currHash = await this.hashPassword(currentPassword);
        if (user.passwordHash !== currHash) {
            return { success: false, error: 'Password attuale errata.' };
        }

        user.passwordHash = await this.hashPassword(newPassword);
        // Password personale scelta: il flag di cambio obbligatorio si azzera.
        user.needsPasswordChange = false;
        this.saveUsers(users);

        if (window.API && typeof window.API.saveUser === 'function') {
            try { window.API.saveUser(user); } catch (e) {}
        }

        return { success: true };
    },

    // Aggiorna impostazioni utente
    async updateUserSettings(settings = {}) {
        const current = this.getCurrentUser();
        if (!current) return false;

        const users = this.getUsers();
        const user = users.find(u => u.id === current.id);
        if (!user) return false;

        if (settings.cloudUrl !== undefined) {
            user.cloudUrl = settings.cloudUrl.trim();
        }
        if (settings.name !== undefined && settings.name.trim()) {
            user.name = settings.name.trim();
        }
        if (settings.phone !== undefined) {
            user.phone = settings.phone.trim();
        }

        this.saveUsers(users);
        this.setCurrentUser(user);

        if (window.API && typeof window.API.saveUser === 'function') {
            try { await window.API.saveUser(user); } catch (e) {}
        }

        return true;
    },

    // Ottieni tutti gli utenti inclusi l'admin (usato per visualizzazione admin)
    async getAllUsers() {
        const currentUser = this.getCurrentUser();
        if (!currentUser || !currentUser.isPrimary) {
            return [];
        }

        let users = this.getUsers();

        // Integra sempre con gli utenti presenti sul cloud
        if (window.API && typeof window.API.fetchUsers === 'function') {
            try {
                const cloudUsers = await window.API.fetchUsers();
                if (cloudUsers && cloudUsers.length > 0) {
                    this.mergeCloudUsers(cloudUsers);
                    users = this.getUsers();
                }
            } catch (e) {
                console.warn('Errore fetch utenti cloud in getAllUsers:', e);
            }
        }

        // Assicura che l'utente principale sia sempre presente.
        // SICUREZZA: viene creato solo un segnaposto SENZA password: la
        // password valida arriva dal cloud (mergeCloudUsers) oppure va
        // impostata dall'amministratore con "Cambia password" / reset admin.
        // Non esiste piu' alcuna password predefinita nel codice.
        const primaryUser = users.find(u => u.isPrimary);
        if (!primaryUser) {
            const placeholderPrimary = {
                id: 'fabio_sandrini',
                name: 'Fabio Sandrini',
                username: 'fabio.sandrini',
                email: 'fabio.sandrini@tecnosistem.com',
                phone: '',
                passwordHash: '',
                needsPasswordSetup: true,
                isPrimary: true,
                cloudUrl: '',
                createdAt: new Date().toISOString()
            };
            users.unshift(placeholderPrimary);
            this.saveUsers(users);
        }

        return users;
    },

    // Sincronizza tutti gli utenti locali su cloud (da usare quando l'admin verifica)
    async syncAllLocalUsers() {
        const currentUser = this.getCurrentUser();
        if (!currentUser || !currentUser.isPrimary) {
            return { success: false, error: 'Solo l\'utente principale può sincronizzare gli utenti.' };
        }

        const users = this.getUsers();
        const primaryUser = users.find(u => u.isPrimary);
        if (!primaryUser) {
            return { success: false, error: 'Non trovo l\u2019utente principale. Controlla la connessione e riprova.' };
        }

        let syncedCount = 0;
        let skippedCount = 0;
        let errorCount = 0;
        const errors = [];

        for (const user of users) {
            // Salta l'utente principale (già sincronizzato)
            if (user.isPrimary || user.id === 'fabio_sandrini' || user.email === 'bubibs@gmail.com' || user.email === 'fabio.sandrini@tecnosistem.com') {
                skippedCount++;
                continue;
            }

            // Salta utenti senza email valida
            if (!user.email || !user.email.trim()) {
                skippedCount++;
                continue;
            }

            try {
                const result = await window.API.saveUser(user);
                if (result && result.success) {
                    syncedCount++;
                } else {
                    errorCount++;
                    errors.push({ userId: user.id, error: result?.error || 'Non sono riuscito a sincronizzare questo utente. Riprova tra poco.' });
                }
            } catch (e) {
                errorCount++;
                errors.push({ userId: user.id, error: e.message || String(e) });
            }
        }

        return {
            success: true,
            syncedCount,
            skippedCount,
            errorCount,
            errors: errors.length > 0 ? errors : undefined
        };
    }
};


    // === MODULE: API ===
const API = {
    DEFAULT_ENDPOINT: 'https://script.google.com/macros/s/AKfycbzcDIPBglHHlXuc0oWkpK8s5_fSUIrqNmpsAzci-4TUOLIGFWWp7UTw2t_OOs1a1sdudA/exec',

    // Se l'utente ha configurato un proprio URL Google Apps Script personale, usa quello.
    // Altrimenti usa l'endpoint cloud principale aziendale.
    get ENDPOINT() {
        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        if (user && user.cloudUrl && user.cloudUrl.trim().startsWith('http')) {
            return user.cloudUrl.trim();
        }
        return this.DEFAULT_ENDPOINT;
    },

    // Timeout di ogni chiamata cloud (60 s): Google Apps Script a freddo
    // impiega anche 55-60 s (misurato dal vivo: redirect + avvio a freddo),
    // quindi il vecchio timeout di 30 s abortiva SEMPRE prima della
    // risposta e il login non entrava mai. Con 60 s il primo colpo a
    // freddo arriva in tempo; se abortisce comunque, fetchUsers ritenta
    // una volta da solo (il primo colpo scalda il backend e il secondo
    // trova il servizio gia' attivo e risponde in fretta).
    FETCH_TIMEOUT_MS: 60000,

    // fetch con timeout: abortisce la richiesta oltre il timeout.
    // L'errore e' un AbortError, cosi' chi chiama puo' distinguerlo da
    // un errore di rete e dare un messaggio dedicato.
    // timeoutMs: se passato, sostituisce FETCH_TIMEOUT_MS per la chiamata.
    async _fetchWithTimeout(url, options = {}, timeoutMs) {
        const controller = new AbortController();
        const ms = timeoutMs || this.FETCH_TIMEOUT_MS;
        const timeoutId = setTimeout(() => controller.abort(), ms);
        try {
            return await fetch(url, { ...options, signal: controller.signal });
        } finally {
            clearTimeout(timeoutId);
        }
    },

    async checkHealth() {
        try {
            const response = await this._fetchWithTimeout(this.ENDPOINT + '?action=ping');
            return response.ok;
        } catch (e) {
            console.warn("Health check failed", e);
            return false;
        }
    },

    // Traduce un errore tecnico (di rete, del server o del backend) in un
    // messaggio leggibile: cosa è successo + cosa fare, senza codici né
    // tecnicismi. La forma resta { success:false, error } come prima.
    _humanError(raw) {
        const s = String(raw || '');
        if (!s) return 'Il cloud non ha risposto come previsto. Riprova tra poco.';
        if (/Unknown action/i.test(s)) return 'Il servizio cloud non è aggiornato per questa funzione. Riprova tra poco: se continua, avvisa l\u2019amministratore.';
        if (/AbortError|timeout/i.test(s)) return 'Il cloud impiega troppo a rispondere. Controlla la connessione e riprova.';
        if (/Failed to fetch|NetworkError|Network request failed|Load failed|ERR_/i.test(s)) return 'Non riesco a raggiungere il cloud. Controlla la connessione internet e riprova.';
        if (/HTTP \d+|Server \d+|status \d+/i.test(s)) return 'Il cloud non risponde al momento. Riprova tra poco.';
        return s;
    },

    async _post(action, data) {
        try {
            const user = window.Auth ? window.Auth.getCurrentUser() : null;
            const payload = (typeof data === 'object' && data !== null) ? { ...data } : { value: data };

            // Inietta le informazioni dell'utente nel payload per il cloud
            if (user) {
                payload.userId = user.id;
                payload.userName = user.name;
                payload.userEmail = user.email;
                payload.isPrimary = !!user.isPrimary;
            }

            const response = await this._fetchWithTimeout(this.ENDPOINT + '?action=' + action, {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            if (!response.ok) {
                console.warn(action + ' HTTP ' + response.status);
                return { success: false, error: 'Il cloud non risponde al momento. Riprova tra poco.' };
            }

            // Apps Script risponde 200 anche in caso di errore: il vero esito e' nel body JSON
            let result = null;
            try {
                result = await response.json();
            } catch (e) {
                return { success: true };
            }
            if (result && result.success === false) {
                console.warn(action + ' errore cloud:', result.error);
                return { success: false, error: this._humanError(result.error) };
            }
            return { success: true, ...(result || {}) };
        } catch (error) {
            console.error(action + ' failed:', error);
            return { success: false, error: this._humanError(error && error.message ? error.message : error) };
        }
    },

    saveReport(report) { return this._post('saveReport', report); },
    deleteReport(id) { return this._post('deleteReport', { id }); },
    // Bozza Gmail con PDF allegato (serve il deploy dello script nuovo).
    createEmailDraft(data) { return this._post('createEmailDraft', data); },
    saveContact(contact) { return this._post('saveContact', contact); },
    deleteContact(id) { return this._post('deleteContact', { id }); },
    saveSettings(settings) { return this._post('saveSettings', settings); },

    // --- Gestione Utenti Cloud ---
    saveUser(user) { return this._post('saveUser', user); },
    deleteUser(id) { return this._post('deleteUser', { id }); },

    // --- Gestione Richieste Reset Password Cloud ---
    saveResetRequest(req) { return this._post('saveResetRequest', req); },
    async getResetRequests(status) {
        const url = this.ENDPOINT + '?action=getResetRequests' + (status ? '&status=' + status : '');
        const response = await this._fetchWithTimeout(url);
        if (!response.ok) throw new Error('Non riesco a raggiungere il cloud. Controlla la connessione e riprova.');
        const d = await response.json();
        return d.requests || [];
    },
    updateResetRequest(req) { return this._post('updateResetRequest', req); },

    // --- Sottoscrizioni push (promemoria report ore 18:00) ---
    // Il backend vecchio non ha queste azioni e risponde 'Unknown
    // action': _post lo segnala come { success:false } e chi chiama
    // puo' ignorarlo (la sottoscrizione resta in locale).
    savePushSubscription(sub) { return this._post('savePushSubscription', sub); },
    async getPushSubscriptions(userId) {
        let url = this.ENDPOINT + '?action=getPushSubscriptions';
        if (userId) url += '&userId=' + encodeURIComponent(userId);
        const response = await this._fetchWithTimeout(url);
        if (!response.ok) throw new Error('Non riesco a raggiungere il cloud. Controlla la connessione e riprova.');
        const d = await response.json();
        return d.subscriptions || [];
    },

    // Recupera tutti gli utenti dal cloud (usato da admin e dal login).
    // Secondo tentativo automatico dopo un timeout: il primo colpo a
    // freddo scalda il backend Apps Script e il secondo risponde in
    // fretta. Solo se falliscono entrambi l'errore si propaga.
    async fetchUsers() {
        const attempts = [this.FETCH_TIMEOUT_MS, Math.round(this.FETCH_TIMEOUT_MS * 1.5)];
        let lastError = null;
        for (let i = 0; i < attempts.length; i++) {
            try {
                // Azione leggera getUsers (solo tab Users, ~2 s a caldo
                // invece di ~8 s del getData intero). Se il backend non
                // e' ancora aggiornato risponde 'Unknown action' senza
                // users: ripiego sul getData completo, cosi' il login
                // non si rompe se i due deploy vanno fuori sincrono.
                const response = await this._fetchWithTimeout(this.ENDPOINT + '?action=getUsers', {}, attempts[i]);
                const data = await response.json();
                if (Array.isArray(data.users)) return data.users;
                const fallback = await this._fetchWithTimeout(this.ENDPOINT + '?action=getData', {}, attempts[i]);
                const full = await fallback.json();
                return full.users || [];
            } catch (error) {
                lastError = error;
                // Il timeout si propaga solo dopo l'ultimo tentativo:
                // chi chiama (es. login) puo' dare un messaggio dedicato
                // invece di "Utente non trovato".
                if (error && error.name === 'AbortError' && i + 1 < attempts.length) {
                    console.warn('Fetch users timeout (tentativo ' + (i + 1) + '), ritento: il backend si sta scaldando.');
                    continue;
                }
                if (error && error.name === 'AbortError') throw error;
                console.error('Fetch users failed:', error);
                return [];
            }
        }
        throw lastError;
    },

    async fetchCloudData() {
        try {
            const user = window.Auth ? window.Auth.getCurrentUser() : null;
            let url = this.ENDPOINT + '?action=getData';
            if (user) {
                url += `&userId=${encodeURIComponent(user.id)}&userEmail=${encodeURIComponent(user.email || '')}&isPrimary=${user.isPrimary ? '1' : '0'}`;
            }

            const response = await this._fetchWithTimeout(url);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Fetch failed:', error);
            return null;
        }
    }
};


    // === MODULE: STORE ===
const Store = {
    // Base Keys — namespace 'test_': l'app di prova gira sullo stesso
    // dominio della webapp vecchia (bubibs.github.io) e il localStorage
    // e' per origine, non per percorso. Senza questo prefisso le due app
    // leggerebbero/scriverebbero le stesse chiavi e i dati locali (report,
    // utenti, impostazioni) si mescolerebbero. Con il prefisso il test app
    // parte con storage vuoto e si ripopola solo dal cloud TEST.
    KEYS: {
        SETTINGS: 'test_tecnosistem_settings',
        CONTACTS: 'test_tecnosistem_contacts',
        REPORTS: 'test_tecnosistem_reports',
        DAILY_QUOTE: 'test_tecnosistem_quote',
        QUEUE: 'test_tecnosistem_sync_queue',
        SETTINGS_PENDING: 'test_tecnosistem_settings_pending',
        LAST_SYNC: 'test_tecnosistem_last_sync',
        PUSH_SUBSCRIPTION: 'test_tecnosistem_push_subscription'
    },

    // Calcola la chiave di storage specifica per l'utente loggato.
    // Tutte le chiavi hanno gia' il prefisso 'test_' (vedi KEYS sopra),
    // quindi i dati del test app sono separati da quelli della webapp
    // vecchia anche per l'utente primario. I nuovi utenti ricevono un
    // namespace dedicato e isolato (es. test_tecnosistem_reports_user_abc).
    // Eccezione: la rubrica e' condivisa, tutti usano la stessa chiave contatti.
    getUserKey(key) {
        if (key === this.KEYS.DAILY_QUOTE) return key;
        if (key === this.KEYS.CONTACTS) return key; // Rubrica condivisa per tutti

        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        if (!user || user.isPrimary) {
            return key; // Chiavi originali per Fabio Sandrini
        }
        return `${key}_${user.id}`;
    },

    // Helper to normalize month key to YYYY-MM (e.g. "Thu Oct 01 2026..." -> "2026-10")
    normalizeMonthKey(key, value) {
        if (!key || key === 'default') return 'default';

        // 1. Check if key is already YYYY-MM
        const mIso = String(key).match(/^(\d{4})-(\d{2})$/);
        if (mIso) return `${mIso[1]}-${mIso[2]}`;

        // 1b. Data ISO completa (il foglio converte "2026-11" in cella
        // data e getData la restituisce come "2026-10-31T23:00:00.000Z"):
        // +12 ore e mese UTC, come nel fallback qui sotto.
        if (/^\d{4}-\d{2}-\d{2}T/.test(String(key))) {
            const d = new Date(key);
            if (!isNaN(d.getTime())) {
                const midday = new Date(d.getTime() + 12 * 3600 * 1000);
                return `${midday.getUTCFullYear()}-${String(midday.getUTCMonth() + 1).padStart(2, '0')}`;
            }
        }

        // 2. Check for Date string e.g. "Thu Oct 01 2026 00:00:00..."
        const months = {
            'jan': '01', 'gen': '01',
            'feb': '02',
            'mar': '03',
            'apr': '04',
            'may': '05', 'mag': '05',
            'jun': '06', 'giu': '06',
            'jul': '07', 'lug': '07',
            'aug': '08', 'ago': '08',
            'sep': '09', 'set': '09',
            'oct': '10', 'ott': '10',
            'nov': '11',
            'dec': '12', 'dic': '12'
        };
        const mDate = String(key).match(/([A-Za-z]{3})\s+\d{1,2}\s+(\d{4})/);
        if (mDate) {
            const mName = mDate[1].toLowerCase();
            const year = mDate[2];
            if (months[mName]) {
                return `${year}-${months[mName]}`;
            }
        }

        // 3. Fallback: check value.month if available
        if (value && value.month && value.month !== 'default') {
            const vIso = String(value.month).match(/^(\d{4})-(\d{2})/);
            if (vIso) return `${vIso[1]}-${vIso[2]}`;

            const d = new Date(value.month);
            if (!isNaN(d.getTime())) {
                const midday = new Date(d.getTime() + 12 * 3600 * 1000);
                const y = midday.getUTCFullYear();
                const m = String(midday.getUTCMonth() + 1).padStart(2, '0');
                return `${y}-${m}`;
            }
        }

        return key;
    },

    // --- Settings (Month-Specific, per-utente) ---
    // Regola di risoluzione: per il mese M vale l'ultimo mese esplicito <= M;
    // se non c'e' nessun mese esplicito <= M, vale 'default'; altrimenti i
    // valori di base dell'utente. L'ereditarietà è PER CAMPO (vedi 3b sotto):
    // un campo assente nella riga di M viene preso dall'ultimo mese
    // precedente che lo definisce, così un valore impostato in un mese vale
    // anche per i mesi successivi con riga già esistente. Un cambio di paga
    // per il mese M vale quindi per M e per i mesi successivi, MAI per i
    // mesi precedenti.
    getSettings(monthStr = 'default') {
        const allSettings = this._getSettingsMap();
        const normMonth = this.normalizeMonthKey(monthStr);

        // 1. Mese esplicito: il mese stesso, altrimenti l'ultimo mese
        // esplicito precedente (confronto lessicografico YYYY-MM).
        let settings = allSettings[normMonth] || allSettings[monthStr];
        if (!settings && normMonth && /^\d{4}-\d{2}$/.test(normMonth)) {
            let best = null;
            Object.keys(allSettings).forEach(k => {
                if (/^\d{4}-\d{2}$/.test(k) && k <= normMonth && (best === null || k > best)) {
                    best = k;
                }
            });
            if (best) settings = allSettings[best];
        }

        // 2. Try 'default' if month not found
        if (!settings && allSettings['default']) {
            settings = allSettings['default'];
        }

        // 3. Fallback/Init Defaults
        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        const isPrimary = !user || user.isPrimary;

        // Nuovi utenti partono con paga base/oraria e tasse a 0, ma con le
        // diarie di trasferta già uguali a quelle di Fabio (rientro 30 €,
        // notte 60 €, estero 105 €), presenti in tutti i mesi tramite
        // questi default. L'utente principale mantiene i suoi parametri.
        // Comune di residenza e coniuge a carico: l'utente principale
        // (Fabio, residente ad Azzano Mella, con coniuge a carico) li ha
        // già impostati; i nuovi utenti partono senza (comune vuoto,
        // aliquota comunale 0, coniuge non a carico) e li compilano nelle
        // impostazioni. L'aliquota comunale resta 0 finché l'utente non
        // la conferma dalla ricerca MEF: non si applica mai un'aliquota
        // non confermata.
        // addComunaleScaglioni: aliquote progressive del Comune, codificate
        // come "limite:aliquota;limite:aliquota" (limite vuoto = oltre);
        // stringa vuota = aliquota unica in addComunaleAliquota.
        const defaults = isPrimary ? {
            baseSalary: 3480.76,
            hourlyRate: 17.23,
            allowanceReturn: 30.00,
            allowanceOvernight: 60.00,
            allowanceForeign: 105.00,
            taxRate: 27,
            comune: 'AZZANO MELLA',
            addComunaleAliquota: 0,
            addComunaleEsenzione: 0,
            addComunaleScaglioni: '',
            addComunaleAnno: 0,
            hasDependentSpouse: true,
            // Busta paga (12 dic 2026, valori dalla busta di Fabio):
            // fondo pensione COMETA 2%, patto di non concorrenza 500 €
            // gia' incluso nel lordo, addizionali 2025 in 11 rate
            // (regionale 791,45/anno, comunale 346,55/anno). Valgono
            // finche' Fabio non salva valori diversi sul cloud.
            pensionFund: true,
            pensionFundRate: 2,
            nonCompeteAmount: 500,
            addRegionaleAnnua: 791.45,
            addComunaleAnnua: 346.55,
            // Promemoria report: attivo di default per TUTTI gli
            // utenti alle 18:00 (richiesta Fabio 16 dic 2026); ognuno
            // puo' cambiare orario o spegnerlo dalle impostazioni e
            // attiva le notifiche sul proprio dispositivo con il
            // pulsante "Attiva notifiche" (permesso del telefono).
            reminderReport18: true,
            reminderTime: '18:00'
        } : {
            baseSalary: 0,
            hourlyRate: 0,
            allowanceReturn: 30.00,
            allowanceOvernight: 60.00,
            allowanceForeign: 105.00,
            taxRate: 0,
            comune: '',
            addComunaleAliquota: 0,
            addComunaleEsenzione: 0,
            addComunaleScaglioni: '',
            addComunaleAnno: 0,
            hasDependentSpouse: false,
            // Busta paga: nuovi utenti senza fondo pensione ne' patto,
            // addizionali stimate finche' non inseriscono i totali
            // annui dell'anno precedente.
            pensionFund: false,
            pensionFundRate: 0,
            nonCompeteAmount: 0,
            addRegionaleAnnua: 0,
            addComunaleAnnua: 0,
            reminderReport18: true,
            reminderTime: '18:00'
        };

        // 3b. Ereditarietà PER CAMPO: la riga scelta (mese M, oppure
        // l'ultimo mese esplicito <= M) può non contenere i campi "nuovi"
        // (comune, aliquota/esenzione/anno/scaglioni, coniuge a carico,
        // promemoria 18:00) se è stata creata prima di quei campi. Per
        // ogni campo assente (undefined/null) nella riga, cerca il valore
        // nell'ultimo mese esplicito precedente che lo definisce (o in
        // 'default'); solo dopo si ripiega sui default hardcoded. Così
        // l'aliquota del comune, una volta impostata, vale anche per i
        // mesi successivi con riga già esistente, e un valore esplicito
        // del mese resta sempre prioritario. I mesi precedenti non
        // cambiano mai. La riga in storage non viene modificata (copia).
        if (settings && normMonth && /^\d{4}-\d{2}$/.test(normMonth)) {
            const earlierMonths = Object.keys(allSettings)
                .filter(k => /^\d{4}-\d{2}$/.test(k) && k < normMonth)
                .sort().reverse(); // dal più recente al più vecchio
            const sources = earlierMonths.map(k => allSettings[k]);
            if (allSettings['default']) sources.push(allSettings['default']);
            if (sources.length > 0) {
                const filled = { ...settings };
                Object.keys(defaults).forEach(field => {
                    if (filled[field] === undefined || filled[field] === null) {
                        for (const src of sources) {
                            if (src && src[field] !== undefined && src[field] !== null) {
                                filled[field] = src[field];
                                break;
                            }
                        }
                    }
                });
                settings = filled;
            }
        }

        // If settings found, merge with defaults to ensure all keys exist and are numeric
        if (settings) {
            const merged = { ...defaults, ...settings };
            // Normalizza ogni chiave in base al tipo del default: i numeri
            // restano numeri (NaN -> default), le stringhe restano stringhe
            // e i booleani restano booleani. La vecchia versione forzava
            // tutto a numero e avrebbe azzerato spunta e testi.
            Object.keys(merged).forEach(k => {
                const def = defaults[k];
                const val = merged[k];
                if (typeof def === 'number') {
                    const n = (typeof val === 'number') ? val : parseFloat(val);
                    merged[k] = (typeof n === 'number' && !isNaN(n)) ? n : (def || 0);
                } else if (typeof def === 'boolean') {
                    merged[k] = (val === true || val === 'true' || val === 1);
                } else if (typeof def === 'string') {
                    merged[k] = (val === undefined || val === null) ? def : String(val);
                }
            });
            return merged;
        }

        // Save as default for future if completely empty
        if (Object.keys(allSettings).length === 0) {
            this.saveSettings(defaults, 'default');
        }

        return defaults;
    },

    saveSettings(settings, monthStr = 'default') {
        const allSettings = this._getSettingsMap();
        const normMonth = this.normalizeMonthKey(monthStr);
        allSettings[normMonth] = settings;
        this.set(this.KEYS.SETTINGS, allSettings);
    },

    // Mappa mese -> valori delle impostazioni locali. get() restituisce []
    // quando non c'e' nulla in storage: un array non puo' tenere chiavi mese
    // (JSON.stringify le perderebbe), quindi si normalizza a {}.
    _getSettingsMap() {
        const raw = this.get(this.KEYS.SETTINGS);
        return (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    },

    // Il backend cloud distingue le impostazioni per utente solo se
    // getData risponde con settingsPerUser:true (nuovo Apps Script).
    // Con il backend vecchio le impostazioni sono globali per mese, senza
    // utente: inviarle sovrascriverebbe la riga di un altro utente.
    supportsPerUserSettings() {
        return !!this._cloudSettingsPerUser;
    },

    // Ultima sincronizzazione riuscita (timestamp in ms). Conservata in
    // localStorage: resta visibile anche dopo aver riaperto l'app.
    recordSyncTime(ts = Date.now()) {
        try {
            localStorage.setItem(this.getUserKey(this.KEYS.LAST_SYNC), String(ts));
        } catch (e) {
            console.warn('recordSyncTime failed', e);
        }
        return ts;
    },

    getLastSyncTime() {
        try {
            const raw = localStorage.getItem(this.getUserKey(this.KEYS.LAST_SYNC));
            const ts = raw ? parseInt(raw, 10) : 0;
            return ts > 0 ? ts : 0;
        } catch (e) {
            return 0;
        }
    },

    // { text, title, never } — text: "Ultimo aggiornamento: ore HH:MM"
    // (ora locale) oppure "Mai sincronizzato"; title: data e ora complete.
    formatLastSync(ts) {
        const t = ts || this.getLastSyncTime();
        if (!t) return { text: 'Mai sincronizzato', title: 'Nessuna sincronizzazione ancora effettuata', never: true };
        const d = new Date(t);
        const time = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
        const full = d.toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        return { text: `Ultimo aggiornamento: ore ${time}`, title: `Ultima sincronizzazione: ${full}`, never: false };
    },

    // Tutte le impostazioni locali (mese -> valori), per l'upload in sospeso.
    getAllSettingsRaw() {
        return this._getSettingsMap();
    },

    // Campi saldo ferie/permessi dell'utente loggato: non sono valori
    // "del mese" come lo stipendio, quindi si risolvono per campo
    // dall'ultima riga (mese piu' recente, 'default' per ultima) che li
    // definisce. Campo mai inserito = assente nell'oggetto restituito
    // (diverso da uno 0 esplicito, che resta 0): il riquadro nello
    // Stipendio invita a inserirlo invece di mostrare un numero falso.
    getLeaveSettings() {
        const FIELDS = ['leaveBalanceStartMonth', 'vacationInitialHours',
            'permitInitialHours', 'vacationAccrualMonthly', 'permitAccrualMonthly',
            'vacationPrevYearHours', 'permitPrevYearHours'];
        const all = this._getSettingsMap();
        const months = Object.keys(all)
            .filter(k => /^\d{4}-\d{2}$/.test(k))
            .sort().reverse();
        const sources = months.map(k => all[k]);
        if (all['default']) sources.push(all['default']);
        const out = {};
        FIELDS.forEach(field => {
            for (const src of sources) {
                if (src && src[field] !== undefined && src[field] !== null && src[field] !== '') {
                    out[field] = src[field];
                    break;
                }
            }
        });
        // Residuo anno precedente (cedolino): preset solo per Fabio
        // (primario), ferie 40 h e permessi 51,50 h dal 2025, finche'
        // non salva valori diversi sul cloud. Altri utenti: assente.
        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        if (!user || user.isPrimary) {
            if (out.vacationPrevYearHours === undefined) out.vacationPrevYearHours = 40;
            if (out.permitPrevYearHours === undefined) out.permitPrevYearHours = 51.5;
        }
        return out;
    },

    // Upload in sospeso: vero quando le impostazioni sono state salvate solo
    // in locale perche' il backend non distingue ancora gli utenti.
    hasPendingSettings() {
        try {
            return localStorage.getItem(this.getUserKey(this.KEYS.SETTINGS_PENDING)) === '1';
        } catch (e) {
            return false;
        }
    },

    markSettingsPending() {
        try {
            localStorage.setItem(this.getUserKey(this.KEYS.SETTINGS_PENDING), '1');
        } catch (e) {
            console.warn('markSettingsPending failed', e);
        }
    },

    clearPendingSettings() {
        try {
            localStorage.removeItem(this.getUserKey(this.KEYS.SETTINGS_PENDING));
        } catch (e) {
            console.warn('clearPendingSettings failed', e);
        }
    },

    init() {
        const repKey = this.getUserKey(this.KEYS.REPORTS);
        const conKey = this.getUserKey(this.KEYS.CONTACTS);
        if (!localStorage.getItem(repKey)) localStorage.setItem(repKey, JSON.stringify([]));
        if (!localStorage.getItem(conKey)) localStorage.setItem(conKey, JSON.stringify([]));

        // Settings Migration & Cleanup
        const setKey = this.getUserKey(this.KEYS.SETTINGS);
        const settingsRaw = localStorage.getItem(setKey);
        if (settingsRaw) {
            try {
                let allSettings = JSON.parse(settingsRaw);

                // 1. Convert old flat format to new structure
                if (allSettings.baseSalary !== undefined && !allSettings['default']) {
                    console.log("Migrating settings to new format...");
                    allSettings = { 'default': allSettings };
                }

                // 2. Normalize and migrate any non YYYY-MM keys
                let updated = false;
                Object.keys(allSettings).forEach(k => {
                    if (k !== 'default' && !k.match(/^\d{4}-\d{2}$/)) {
                        const normKey = this.normalizeMonthKey(k, allSettings[k]);
                        if (normKey && normKey !== k) {
                            allSettings[normKey] = { ...(allSettings[normKey] || {}), ...allSettings[k] };
                            delete allSettings[k];
                            updated = true;
                        }
                    }
                });

                if (updated) {
                    this.set(this.KEYS.SETTINGS, allSettings);
                }
            } catch (e) {
                console.error("Settings migration error", e);
            }
        }

        // Migrazione rubrica condivisa: unisci nella chiave condivisa i contatti
        // rimasti nei vecchi namespace per-utente (test_tecnosistem_contacts_<id>).
        // Le vecchie chiavi restano intatte come backup e non vengono piu' lette.
        try {
            const sharedRaw = localStorage.getItem(this.KEYS.CONTACTS);
            const sharedList = sharedRaw ? JSON.parse(sharedRaw) : [];
            const byId = new Map();
            (Array.isArray(sharedList) ? sharedList : []).forEach(c => {
                if (c && c.id !== undefined && c.id !== null) byId.set(String(c.id), c);
            });
            let added = 0;
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.indexOf(this.KEYS.CONTACTS + '_') === 0) {
                    try {
                        const arr = JSON.parse(localStorage.getItem(k) || '[]');
                        (Array.isArray(arr) ? arr : []).forEach(c => {
                            if (c && c.id !== undefined && c.id !== null && !byId.has(String(c.id))) {
                                byId.set(String(c.id), c);
                                added++;
                            }
                        });
                    } catch (e) { /* chiave illeggibile: ignorata */ }
                }
            }
            if (added > 0) {
                localStorage.setItem(this.KEYS.CONTACTS, JSON.stringify(Array.from(byId.values())));
            }
        } catch (e) {
            console.error('Migrazione rubrica condivisa:', e);
        }
    },

    // Defaults
    DEFAULTS: {
        CONTACTS: [],
        REPORTS: [],
        DAILY_QUOTE: null
    },

    // Generic Get/Set (Multi-utente automatico)
    get(key) {
        const userKey = this.getUserKey(key);
        const data = localStorage.getItem(userKey);
        return data ? JSON.parse(data) : (this.DEFAULTS[key.split('_')[1]] || []);
    },

    set(key, value) {
        const userKey = this.getUserKey(key);
        localStorage.setItem(userKey, JSON.stringify(value));
        window.dispatchEvent(new CustomEvent('store-update', { detail: { key, userKey, value } }));
    },

    // Un report appartiene all'utente corrente se il suo userId (o user/userid)
    // o la sua userEmail corrispondono. I report storici senza proprietario
    // sono dell'utente primario (unico utente prima del multi-tenant).
    // Senza utente loggato non si filtra (comportamento invariato).
    _isOwnReport(r, user) {
        if (!r) return false;
        if (!user) return true;
        const rUserId = r.userId || r.user || r.userid;
        const rEmail = r.userEmail || r.useremail;
        if (!rUserId && !rEmail) return !!user.isPrimary;
        if (rUserId && String(rUserId) === String(user.id)) return true;
        if (rEmail && user.email && String(rEmail).toLowerCase() === String(user.email).toLowerCase()) return true;
        return false;
    },

    // Estrae la mappa mese -> valori delle impostazioni DELL'UTENTE CORRENTE
    // dalla risposta cloud. Il backend nuovo restituisce le impostazioni gia'
    // filtrate per l'utente (mappa piatta mese -> valori); se invece arriva
    // la mappa raggruppata per utente, prende solo la voce dell'utente.
    // Restituisce null se non c'e' nessuna impostazione per questo utente.
    _extractOwnSettingsMap(settings, user) {
        if (!settings || typeof settings !== 'object') return null;
        if (user && user.id && settings[user.id] && typeof settings[user.id] === 'object') {
            return settings[user.id];
        }
        const keys = Object.keys(settings);
        const looksGrouped = keys.length > 0 && keys.every(k =>
            k !== 'default' && !/^\d{4}-\d{2}$/.test(k) &&
            settings[k] && typeof settings[k] === 'object' &&
            Object.keys(settings[k]).some(mk => mk === 'default' || /^\d{4}-\d{2}$/.test(mk))
        );
        if (looksGrouped) return {};
        return settings;
    },

    // Legge partenza/arrivo del viaggio dalle colonne cloud
    // traveldep/travelarr (stringhe JSON). Ritorna null se assenti o
    // non validi: i report normali non hanno viaggio.
    _parseTravelLeg(r) {
        try {
            const depRaw = r.traveldep;
            const arrRaw = r.travelarr;
            if (!depRaw || !arrRaw) return null;
            const dep = typeof depRaw === 'string' ? JSON.parse(depRaw) : depRaw;
            const arr = typeof arrRaw === 'string' ? JSON.parse(arrRaw) : arrRaw;
            if (!dep || !arr || !dep.date || !dep.time || !dep.tz || !arr.date || !arr.time || !arr.tz) return null;
            return { dep, arr };
        } catch (e) { return null; }
    },

    mergeCloudData(cloudData) {
        if (!cloudData) return;

        const Auth = window.Auth;
        const user = Auth ? Auth.getCurrentUser() : null;
        const isPrimary = !user || user.isPrimary;

        // -1. Sincronizzazione Utenti Cloud
        if (cloudData.users && Auth && typeof Auth.mergeCloudUsers === 'function') {
            Auth.mergeCloudUsers(cloudData.users);
        }

        // 0. Daily Quote (Cloud wins)
        if (cloudData.quote) {
            this.set(this.KEYS.DAILY_QUOTE, cloudData.quote);
        }

        // 1. Settings (per-utente, dal cloud)
        // Il backend nuovo dichiara settingsPerUser:true e restituisce SOLO
        // le impostazioni dell'utente che richiede (mappa mese -> valori,
        // oppure mappa utente -> mappa mese). Solo allora il cloud e'
        // per-utente e sicuro da applicare a chiunque, primario compreso.
        // Con il backend vecchio (niente settingsPerUser) le impostazioni
        // sono globali per mese, senza utente: le applica solo l'utente
        // primario (comportamento storico: sono le sue); gli altri utenti
        // le ignorano, altrimenti vedrebbero i valori di qualcun altro.
        if (cloudData.settingsPerUser === true) {
            this._cloudSettingsPerUser = true;
            const myMap = this._extractOwnSettingsMap(cloudData.settings, user);
            if (myMap && Object.keys(myMap).length > 0) {
                const current = this._getSettingsMap();
                const cleanSettings = { ...current };
                Object.entries(myMap).forEach(([rawKey, val]) => {
                    if (!val || typeof val !== 'object') return;
                    const normKey = this.normalizeMonthKey(rawKey, val);
                    const parsedVal = {};
                    Object.keys(val).forEach(k => {
                        // addComunaleScaglioni è una stringa codificata
                        // ("15000:0.76;..."): parseFloat la rovinerebbe.
                        // leaveBalanceStartMonth e' un mese "YYYY-MM":
                        // parseFloat lo ridurrebbe all'anno. Il foglio puo'
                        // restituirlo come data ISO: normalizza a YYYY-MM.
                        if (k === 'addComunaleScaglioni') { parsedVal[k] = String(val[k] || ''); return; }
                        if (k === 'reminderTime') { const m = /(\d{1,2}):(\d{2})/.exec(String(val[k] || '')); parsedVal[k] = m ? String(Math.min(23, +m[1])).padStart(2, '0') + ':' + m[2] : '18:00'; return; }
                        if (k === 'leaveBalanceStartMonth') { parsedVal[k] = val[k] ? this.normalizeMonthKey(String(val[k])) : ''; return; }
                        let num = parseFloat(val[k]);
                        parsedVal[k] = isNaN(num) ? val[k] : num;
                    });
                    cleanSettings[normKey] = {
                        ...(cleanSettings[normKey] || {}),
                        ...parsedVal
                    };
                });
                Object.keys(cleanSettings).forEach(k => {
                    if (k !== 'default' && !k.match(/^\d{4}-\d{2}$/)) {
                        delete cleanSettings[k];
                    }
                });
                this.set(this.KEYS.SETTINGS, cleanSettings);
            }
        } else {
            this._cloudSettingsPerUser = false;
            if (cloudData.settings && Object.keys(cloudData.settings).length > 0 && isPrimary) {
                const current = this._getSettingsMap();
                const cleanSettings = { ...current };

                if (cloudData.settings.baseSalary !== undefined && !cloudData.settings['default']) {
                    cleanSettings['default'] = { ...cleanSettings['default'], ...cloudData.settings };
                } else {
                    Object.entries(cloudData.settings).forEach(([rawKey, val]) => {
                        const normKey = this.normalizeMonthKey(rawKey, val);
                        const parsedVal = {};
                        Object.keys(val).forEach(k => {
                            // addComunaleScaglioni è una stringa codificata
                            // ("15000:0.76;..."): parseFloat la rovinerebbe.
                            // leaveBalanceStartMonth e' un mese "YYYY-MM":
                            // parseFloat lo ridurrebbe all'anno. Il foglio puo'
                            // restituirlo come data ISO: normalizza a YYYY-MM.
                            if (k === 'addComunaleScaglioni') { parsedVal[k] = String(val[k] || ''); return; }
                        if (k === 'reminderTime') { const m = /(\d{1,2}):(\d{2})/.exec(String(val[k] || '')); parsedVal[k] = m ? String(Math.min(23, +m[1])).padStart(2, '0') + ':' + m[2] : '18:00'; return; }
                            if (k === 'leaveBalanceStartMonth') { parsedVal[k] = val[k] ? this.normalizeMonthKey(String(val[k])) : ''; return; }
                            let num = parseFloat(val[k]);
                            parsedVal[k] = isNaN(num) ? val[k] : num;
                        });
                        cleanSettings[normKey] = {
                            ...(cleanSettings[normKey] || {}),
                            ...parsedVal
                        };
                    });
                }

                Object.keys(cleanSettings).forEach(k => {
                    if (k !== 'default' && !k.match(/^\d{4}-\d{2}$/)) {
                        delete cleanSettings[k];
                    }
                });

                this.set(this.KEYS.SETTINGS, cleanSettings);
            }
        }

        // 2. Contacts (Merge by ID, rubrica condivisa: tutti vedono tutti i contatti)
        if (cloudData.contacts) {
            const contactsList = cloudData.contacts;

            const local = this.getContacts();
            const cloud = contactsList.map(c => ({
                id: String(c.id),
                company: c.company,
                city: c.city || '',
                street: c.street || (c.address || ''),
                number: c.number || '',
                person: c.person,
                phone: c.phone,
                userId: c.userid || c.userId || ''
            }));

            const map = new Map();
            local.forEach(c => map.set(String(c.id), c));
            cloud.forEach(c => map.set(String(c.id), c));

            this.set(this.KEYS.CONTACTS, Array.from(map.values()));
        }

        // 3. Reports (Merge by ID con partizionamento multi-tenant)
        // Ogni utente, amministratore compreso, riceve solo i propri report.
        if (cloudData.reports) {
            const reportsList = cloudData.reports.filter(r => this._isOwnReport(r, user));

            // Lista grezza (non filtrata): merge e salvataggi non devono mai
            // cancellare dallo storage locale i report di altri utenti.
            const local = this.get(this.KEYS.REPORTS) || [];
            const cloud = reportsList.map(r => {
                const parseNum = (v) => {
                    if (v === undefined || v === null || v === '') return 0;
                    let n = parseFloat(String(v).replace(',', '.'));
                    return isNaN(n) ? 0 : n;
                };

                const getVal = (aliases) => {
                    for (let a of aliases) {
                        const normA = a.toLowerCase().replace(/[^a-z0-9]/g, '');
                        const val = r[normA];
                        if (val !== undefined && val !== null && val !== '') return val;
                    }
                    return undefined;
                };

                return {
                    id: String(r.id || getVal(['id'])),
                    date: getVal(['date', 'data']) ? new Date(getVal(['date', 'data'])).toISOString().split('T')[0] : '',
                    type: r.type || getVal(['tipo', 'lavoro', 'tipolavoro']),
                    location: r.location || getVal(['luogo', 'azienda', 'cliente', 'luogointervento', 'luogodintervento']),
                    startTime: r.starttime || getVal(['inizio', 'start', 'orainizio', 'oraInizio']),
                    endTime: r.endtime || getVal(['fine', 'end', 'orafine', 'oraFine']),
                    totalHours: String(parseNum(r.totalhours || getVal(['ore', 'totale', 'hours', 'totalhours', 'oretotali', 'oreTotali']))),
                    overtime: r.overtime || getVal(['straordinari', 'straord', 'ot', 'overtime', 'orestraordinarie', 'oreStraordinarie']),
                    overtime25: String(parseNum(r.overtime25 || getVal(['overtime25', 'straord25', 'ot25', 'extra25', 'straordinari25', 'overtime25percent']))),
                    overtime50: String(parseNum(r.overtime50 || getVal(['overtime50', 'straord50', 'ot50', 'extra50', 'straordinari50', 'overtime50percent']))),
                    absence: r.absence || getVal(['assenza', 'ferie', 'malattia', 'permesso']),
                    lunchBreak: (r.lunchbreak !== undefined ? r.lunchbreak : getVal(['mensa', 'pausa', 'lunch', 'pausamensa'])) === true || r.lunchbreak === 'true',
                    notes: r.notes || getVal(['note', 'descr', 'descrizione']),
                    userId: r.userid || r.user || r.userId || '',
                    userEmail: r.useremail || r.userEmail || '',
                    userName: r.username || r.userName || '',
                    travelId: r.travelid || '',
                    travelLeg: this._parseTravelLeg(r),
                    synced: true
                };
            });

            const map = new Map();
            const localById = new Map(local.map(r => [String(r.id), r]));
            local.forEach(r => map.set(String(r.id), r));
            cloud.forEach(r => {
                // I dati del viaggio sono campi del report sul cloud. Prima
                // del deploy dello script nuovo il backend vecchio li scarta:
                // il locale resta appoggio temporaneo in attesa di
                // sincronizzazione, quindi si conservano i dati viaggio
                // locali finche' il cloud non li restituisce.
                const prev = localById.get(String(r.id));
                if (prev && prev.travelLeg && !r.travelLeg) {
                    r.travelLeg = prev.travelLeg;
                    r.travelId = prev.travelId || r.travelId;
                }
                map.set(String(r.id), r);
            });

            const sorted = Array.from(map.values()).sort((a, b) => new Date(b.date) - new Date(a.date));
            this.set(this.KEYS.REPORTS, sorted);
        }

        return true;
    },

    // Contacts
    getContacts() {
        return this.get(this.KEYS.CONTACTS) || [];
    },

    addContact(contact) {
        const user = (window.Auth || {}).getCurrentUser();
        if (user) {
            contact.userId = user.id;
        }
        const contacts = this.getContacts();
        contact.id = Date.now().toString();
        contacts.push(contact);
        this.set(this.KEYS.CONTACTS, contacts);
    },

    updateContact(updatedContact) {
        const user = (window.Auth || {}).getCurrentUser();
        if (user && !updatedContact.userId) {
            updatedContact.userId = user.id;
        }
        const contacts = this.getContacts().map(c => c.id === updatedContact.id ? updatedContact : c);
        this.set(this.KEYS.CONTACTS, contacts);
    },

    deleteContact(id) {
        const contacts = this.getContacts().filter(c => c.id !== id);
        this.set(this.KEYS.CONTACTS, contacts);
    },

    // Reports: ogni utente vede solo i propri (amministratore compreso).
    // I report altrui gia' presenti nello storage locale restano invisibili.
    getReports() {
        const reports = this.get(this.KEYS.REPORTS) || [];
        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        if (!user) return reports;
        return reports.filter(r => this._isOwnReport(r, user));
    },

    addReport(report) {
        const user = (window.Auth || {}).getCurrentUser();
        if (user) {
            report.userId = user.id;
            report.userName = user.name;
            report.userEmail = user.email;
        }
        // Lista grezza: l'aggiunta non tocca i report altrui gia' in storage.
        const reports = this.get(this.KEYS.REPORTS) || [];
        report.id = report.id || Date.now().toString();
        report.synced = false;
        reports.unshift(report); // Newest first
        this.set(this.KEYS.REPORTS, reports);
    },

    updateReport(updatedReport) {
        const user = (window.Auth || {}).getCurrentUser();
        if (user && !updatedReport.userId) {
            updatedReport.userId = user.id;
            updatedReport.userName = user.name;
            updatedReport.userEmail = user.email;
        }
        // Lista grezza: non si modifica mai il report di un altro utente.
        const reports = this.get(this.KEYS.REPORTS) || [];
        const existing = reports.find(r => r.id === updatedReport.id);
        if (existing && user && !this._isOwnReport(existing, user)) return;
        const next = reports.map(r => r.id === updatedReport.id ? updatedReport : r);
        this.set(this.KEYS.REPORTS, next);
    },

    deleteReport(id) {
        // Lista grezza: si cancella solo un proprio report, mai quello altrui.
        const user = window.Auth ? window.Auth.getCurrentUser() : null;
        const reports = this.get(this.KEYS.REPORTS) || [];
        const existing = reports.find(r => r.id === id);
        if (existing && user && !this._isOwnReport(existing, user)) return;
        this.set(this.KEYS.REPORTS, reports.filter(r => r.id !== id));
    }
};


    // === MODULE: FESTIVITA ===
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


    // === MODULE: CALENDARIO ===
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


    // === MODULE: SALDO-FERIE ===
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
    function usedHours(reports, tipo, startMonth, todayStr) {
        let sum = 0;
        (reports || []).forEach(r => {
            if (!r) return;
            const absence = String(r.absence || '').trim().toLowerCase();
            if (absence !== tipo) return;
            const date = String(r.date || '').slice(0, 10);
            const month = date.slice(0, 7);
            if (!isMonthKey(month) || month < startMonth) return;
            // Goduto solo dal suo giorno (regola Fabio 14 dic 2026):
            // una ferie futura prenotata non scala il saldo finche'
            // non arriva quel giorno.
            if (todayStr && date > todayStr) return;
            sum += parseHours(r.totalHours);
        });
        return sum;
    }

    // Mesi di maturazione gia' entrati nel saldo a oggi.
    // Regola Fabio (14 dic 2026): la maturazione di un mese entra
    // il 15 del mese successivo (dicembre entra il 15 gennaio).
    // Il mese di riferimento e' l'ancora del cedolino: il suo saldo
    // (iniziale + maturazione del mese) e' gia' quello mostrato,
    // quindi conta subito; i mesi successivi entrano il 15 del
    // mese dopo. Esempio riferimento novembre 2026: il 14 dic
    // conta solo novembre, il 14 gen ancora solo novembre, il
    // 15 gen entra dicembre.
    function addMonths(monthKey, n) {
        const [y, m] = monthKey.split('-').map(Number);
        const idx = y * 12 + (m - 1) + n;
        return Math.floor(idx / 12) + '-' + String(idx % 12 + 1).padStart(2, '0');
    }
    function monthsCredited(startMonth, todayStr) {
        if (!isMonthKey(startMonth) || !todayStr) return 0;
        if (todayStr < startMonth + '-01') return 0;
        let credited = 1; // mese di riferimento (ancora cedolino)
        for (let i = 1; i < 600; i++) {
            const month = addMonths(startMonth, i);
            const creditDate = addMonths(month, 1) + '-15';
            if (creditDate <= todayStr) credited++;
            else break;
        }
        return credited;
    }

    function round2(n) {
        return Math.round(n * 100) / 100;
    }

    // Calcolo completo. settings: oggetto con i cinque campi (assenti
    // se mai inseriti). todayMonth: 'YYYY-MM' di oggi.
    // Per ciascun tipo: configurato solo se mese di riferimento valido
    // e ore iniziali presenti (anche 0 esplicito); altrimenti il
    // riquadro invita a inserirle invece di mostrare un numero falso.
    function compute(settings, reports, today) {
        const s = settings || {};
        const startMonth = normalizeMonthValue(s.leaveBalanceStartMonth);
        // today: 'YYYY-MM-DD' (app) oppure 'YYYY-MM' (vecchi test:
        // fine mese). Maturazione il 15 del mese successivo e
        // goduto dal suo giorno richiedono la data completa.
        const todayStr = isMonthKey(today) ? today + '-28' : String(today || '').slice(0, 10);
        const todayMonth = todayStr.slice(0, 7);
        const months = startMonth ? monthsCredited(startMonth, todayStr) : 0;

        function one(tipo, initialField, accrualField, defaultAccrual, prevYearField) {
            const initial = numOrNull(s[initialField]);
            const accrualSaved = numOrNull(s[accrualField]);
            const accrual = accrualSaved === null ? defaultAccrual : accrualSaved;
            if (!startMonth || initial === null) {
                return { configurato: false, iniziale: initial, maturazioneMensile: accrual };
            }
            const maturate = round2(accrual * months);
            const usate = round2(usedHours(reports, tipo, startMonth, todayStr));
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
            const lastCredited = addMonths(startMonth, Math.max(months, 1) - 1);
            const monthsFromJan = (Number(lastCredited.slice(0, 4)) - Number(startMonth.slice(0, 4))) * 12
                + Number(lastCredited.slice(5, 7));
            const maturatoAC = residuoAP === null ? null
                : round2(accrual * monthsFromJan);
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
        monthsCredited: monthsCredited,
        usedHours: usedHours,
        compute: compute,
        cloudPayload: cloudPayload
    };
})();

if (typeof globalThis !== 'undefined') globalThis.SaldoFerie = SaldoFerie;


    // === MODULE: VIAGGIO ===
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


    // === MODULE: AI ===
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

const AI = {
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


    // === MODULE: QUOTES ===
// Frase filosofica del giorno — mirror community di Quotable + traduzione in italiano.
// https://api.quotable.kurokeita.dev (spec Swagger: /api/quotes/random,
// /api/quotes/{id}, /api/tags)
//
// Perche' questo mirror: api.quotable.io e' morto (dominio non risolve piu',
// verificato dal vivo l'11/12/2026); il mirror ne replica dati e API
// (2.107 citazioni; tag Wisdom 549 + Philosophy 16) ed e' un progetto MIT
// di un singolo sviluppatore: usato come primario con ripiego solido
// (DummyJSON), mai da solo. Tag filosofici, verificati dal vivo sui
// documenti Swagger del mirror (parametro "tags", pipe = OR; nomi con
// maiuscola: Wisdom, Philosophy). Lunghezza massima 100 caratteri: frasi
// corte come quelle del Calendario Filosofico.
//
// Regole (richieste da Fabio):
// - Una frase al giorno: memorizzata in locale con la data, stabile per
//   tutta la giornata, cambia il giorno dopo.
// - SEMPRE NUOVE, mai ripetute: gli ID gia' mostrati sono tenuti in locale
//   in un elenco PERMANENTE (senza scadenza a fine anno; migrazione una
//   tantum dai vecchi elenchi annuali, vedi getSeen). Una frase gia'
//   mostrata non torna finche' il bacino non si esaurisce (mirror ~565
//   frasi + DummyJSON 1.454 come ripiego); se il bacino si esaurisce, si
//   ricomincia dalla meno recente.
// - Frasi in ITALIANO: la frase inglese viene tradotta con servizi online
//   gratuiti (MyMemory, poi Google gtx) e la traduzione viene memorizzata
//   insieme alla frase del giorno: una frase gia' tradotta non viene
//   ritradotta. La frase inglese NON viene mai mostrata all'utente.
//   Traduzione affidabile: lato server con LanguageApp (azione
//   ?action=translate del backend Apps Script, verificata funzionante
//   l'11/12/2026). MyMemory e gtx restano solo tentativi veloci prima del
//   backend, non l'affidamento.
// - Se la traduzione fallisce: si mostra la citazione italiana fornita
//   dal backend cloud (Apps Script: frase del giorno zenquotes tradotta
//   con LanguageApp, sincronizzata in locale da Store); poi, se esiste,
//   la frase italiana del giorno precedente. NESSUNA frase scritta nel
//   codice come ripiego.
// - Se non c'e' proprio nessuna frase disponibile: getDailyQuote()
//   restituisce null e il chiamante mostra un testo neutro.
//
// Catena delle fonti: mirror Quotable (tag Wisdom|Philosophy, max 100) ->
// DummyJSON (filtro: lunghezza <= 120 + parole di saggezza) -> ripiego
// cloud ZenQuotes. Quotable originale e Type.fit sono stati rimossi dalla
// catena (morto il primo, rimaste 5 frasi il secondo). Il ripiego generico
// del cloud NON viene mai memorizzato come frase del giorno: ogni apertura
// riprova il percorso della frase filosofica, e se arriva in ritardo
// aggiorna la frase mostrata con l'evento 'quote-updated'.
(function () {
    'use strict';

    // Solo tag filosofici, confermati esistenti e coerenti col Calendario
    // Filosofico (nomi con maiuscola, verificati dal vivo su /api/tags).
    var TAGS = 'Wisdom|Philosophy';
    var MAX_ATTEMPTS = 8;
    var MAX_LENGTH = 100;
    var MAX_LENGTH_FALLBACK = 120;
    // Elenco permanente dei visti: oltre il bacino del mirror (~565) +
    // DummyJSON (1.454), cosi' non si tronca mai prima dell'esaurimento.
    var MAX_SEEN = 5000;
    var KEY_DAILY = 'test_tecnosistem_quote_daily';
    // Elenco permanente (senza anno): una frase mostrata non torna mai.
    var KEY_SEEN = 'test_tecnosistem_quote_seen';
    // Vecchi elenchi annuali (test_tecnosistem_quote_seen_2026, ...):
    // migrati una tantum nell'elenco permanente e poi rimossi.
    var KEY_SEEN_PREFIX = 'test_tecnosistem_quote_seen_';
    // Citazione italiana del cloud (Apps Script), salvata in locale da
    // Store.mergeCloudData durante la sincronizzazione (chiave non
    // namespaced per utente: la frase del giorno e' uguale per tutti).
    var KEY_SERVER_QUOTE = 'test_tecnosistem_quote';
    var API_BASE = 'https://api.quotable.kurokeita.dev/api';
    var DUMMYJSON_BASE = 'https://dummyjson.com';
    // MyMemory e gtx sono inaffidabili (quota esaurita / blocco): timeout
    // corto, cosi' si passa in fretta al server (LanguageApp).
    var TRANSLATE_TIMEOUT_MS = 5000;
    // Traduzione lato server (Apps Script, LanguageApp): il backend a
    // freddo puo' impiegare anche un minuto, quindi timeout lungo.
    var SERVER_TRANSLATE_TIMEOUT_MS = 75000;
    // Parole di saggezza: servono a preferire, tra le frasi delle fonti
    // generiche (DummyJSON), quelle filosofiche, senza mai scrivere frasi
    // nel codice.
    var WISDOM_WORDS = /wisdom|wise|truth|life|live|mind|heart|soul|peace|courage|patient|learn|know|think|change|time|fear|hope|love|character|virtue|happi|freedom|silence|nature|wonder|purpose|meaning|death|dream|future|believe|possible|create|journey|path|light|dark|kind|forgiv|gratitude|humility|strength|faith|destiny|spirit|justice|power|success|fail|effort|grow|choice|risk|laugh|good|evil|beaut|friend|world|imagin/i;
    // L'aggiornamento in background (frase filosofica arrivata dopo il
    // ripiego) parte al massimo una volta per caricamento pagina.
    var upgradeStarted = false;

    function todayStr(d) {
        d = d || new Date();
        return d.getFullYear() + '-' +
            String(d.getMonth() + 1).padStart(2, '0') + '-' +
            String(d.getDate()).padStart(2, '0');
    }

    function readJSON(key) {
        try {
            var raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function writeJSON(key, val) {
        try {
            localStorage.setItem(key, JSON.stringify(val));
        } catch (e) { /* storage non disponibile: la frase resta solo in memoria */ }
    }

    // Elenco permanente degli ID gia' mostrati (senza scadenza annuale).
    // Alla prima lettura dopo l'aggiornamento migra una tantum i vecchi
    // elenchi annuali (test_tecnosistem_quote_seen_YYYY) e li rimuove.
    function getSeen() {
        var list = readJSON(KEY_SEEN);
        if (Array.isArray(list)) {
            return list.filter(function (x) { return typeof x === 'string'; });
        }
        var merged = [];
        try {
            var keys = [];
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (k && k.indexOf(KEY_SEEN_PREFIX) === 0) keys.push(k);
            }
            keys.forEach(function (key) {
                var old = readJSON(key);
                if (Array.isArray(old)) {
                    old.forEach(function (x) {
                        if (typeof x === 'string' && merged.indexOf(x) === -1) merged.push(x);
                    });
                }
                try { localStorage.removeItem(key); } catch (e) { /* noop */ }
            });
        } catch (e) { /* storage non disponibile */ }
        if (merged.length > 0) writeJSON(KEY_SEEN, merged);
        return merged;
    }

    // Segna un ID come mostrato (in coda = il piu' recente).
    function markSeen(id) {
        var seen = getSeen().filter(function (x) { return x !== id; });
        seen.push(id);
        if (seen.length > MAX_SEEN) seen = seen.slice(-MAX_SEEN);
        writeJSON(KEY_SEEN, seen);
    }

    function isUsable(data) {
        return !!(data && data._id && data.content);
    }

    // Adatta la risposta del mirror alla forma interna
    // { _id, content, author }.
    // Il mirror risponde { quote: { id, content, author: { name } } };
    // forma difensiva: accetta anche la forma piatta dell'originale
    // Quotable { _id, content, author } e array con limit.
    function normalizeMirrorQuote(data) {
        var q = null;
        if (data && data.quote) q = data.quote;
        else if (Array.isArray(data) && data.length > 0) q = data[0].quote || data[0];
        else if (data && data.content) q = data;
        if (!q || !q.content) return null;
        var author = '';
        if (q.author) author = typeof q.author === 'string' ? q.author : (q.author.name || '');
        var id = q._id || q.id || '';
        if (!id) return null;
        return { _id: 'mirror-' + id, content: q.content, author: author };
    }

    async function fetchRandom() {
        var url = API_BASE + '/quotes/random?tags=' + encodeURIComponent(TAGS) +
            '&maxLength=' + MAX_LENGTH;
        var res = await fetch(url);
        if (!res.ok) throw new Error('Mirror Quotable HTTP ' + res.status);
        var data = await res.json();
        return normalizeMirrorQuote(data);
    }

    // Recupera una frase per ID (percorso di esaurimento del bacino).
    // Il mirror accetta solo UUID in /quotes/{id} e i suoi ID sono
    // nanoid: in quel caso la chiamata darebbe 400, quindi si salta e si
    // lascia che il ripiego DummyJSON copra l'esaurimento. Gli ID
    // DummyJSON passano dall'endpoint /quotes/{n} di DummyJSON.
    async function fetchById(id) {
        try {
            if (typeof id !== 'string') return null;
            var res, data;
            if (id.indexOf('mirror-') === 0) {
                var raw = id.slice('mirror-'.length);
                if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)) return null;
                res = await fetch(API_BASE + '/quotes/' + encodeURIComponent(raw));
                if (!res.ok) return null;
                data = await res.json();
                var q = normalizeMirrorQuote(data);
                return q && isUsable(q) ? q : null;
            }
            if (id.indexOf('dummyjson-') === 0) {
                res = await fetch(DUMMYJSON_BASE + '/quotes/' + encodeURIComponent(id.slice('dummyjson-'.length)));
                if (!res.ok) return null;
                data = await res.json();
                if (!data || !data.quote) return null;
                var d = { _id: 'dummyjson-' + data.id, content: data.quote, author: data.author || '' };
                return isUsable(d) ? d : null;
            }
            return null;
        } catch (e) {
            return null;
        }
    }

    // --- Traduzione en -> it (servizi online gratuiti, senza chiave) ---

    function fetchWithTimeout(url, ms) {
        if (typeof AbortController === 'undefined') return fetch(url);
        var ctrl = new AbortController();
        var timer = setTimeout(function () {
            try { ctrl.abort(); } catch (e) { /* noop */ }
        }, ms || TRANSLATE_TIMEOUT_MS);
        return fetch(url, { signal: ctrl.signal }).then(function (res) {
            clearTimeout(timer);
            return res;
        }, function (err) {
            clearTimeout(timer);
            throw err;
        });
    }

    // Pulisce e valida una traduzione: null se vuota, se e' un messaggio
    // di errore del servizio o se e' identica all'originale inglese
    // (traduzione non avvenuta: l'inglese non deve mai essere mostrato).
    function cleanTranslation(t, original) {
        if (!t || typeof t !== 'string') return null;
        var s = t.trim();
        if (!s) return null;
        if (/MYMEMORY WARNING/i.test(s) || /QUERY LENGTH LIMIT/i.test(s)) return null;
        if (original && s === original.trim()) return null;
        return s;
    }

    // MyMemory: https://api.mymemory.translated.net/get?q=...&langpair=en|it
    // Risposta: { responseData: { translatedText }, responseStatus: 200 }.
    // A quota esaurita risponde 429 o responseStatus 429 con avviso nel testo.
    async function translateMyMemory(text) {
        var url = 'https://api.mymemory.translated.net/get?q=' +
            encodeURIComponent(text) + '&langpair=en|it';
        var res = await fetchWithTimeout(url);
        if (!res.ok) return null;
        var data = await res.json();
        if (!data || data.responseStatus !== 200 || !data.responseData) return null;
        return cleanTranslation(data.responseData.translatedText, text);
    }

    // Google translate web (client gtx, senza chiave):
    // risposta [[["traduzione","originale",...]],...].
    async function translateGoogle(text) {
        var url = 'https://translate.googleapis.com/translate_a/single' +
            '?client=gtx&sl=en&tl=it&dt=t&q=' + encodeURIComponent(text);
        var res = await fetchWithTimeout(url);
        if (!res.ok) return null;
        var data = await res.json();
        if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
        var parts = [];
        for (var i = 0; i < data[0].length; i++) {
            var seg = data[0][i];
            if (seg && typeof seg[0] === 'string') parts.push(seg[0]);
        }
        return cleanTranslation(parts.join(''), text);
    }

    // Traduzione lato server con LanguageApp (azione ?action=translate del
    // backend Apps Script). E' la traduzione affidabile (verificata
    // funzionante l'11/12/2026); se il backend vecchio risponde
    // "Unknown action" o non risponde in tempo, ritorna null.
    async function translateViaServer(text) {
        try {
            var endpoint = (typeof window !== 'undefined' && window.API && window.API.ENDPOINT) ? window.API.ENDPOINT : null;
            if (!endpoint || !text) return null;
            var url = endpoint + '?action=translate&sl=en&tl=it&text=' + encodeURIComponent(text);
            var res = await fetchWithTimeout(url, SERVER_TRANSLATE_TIMEOUT_MS);
            if (!res.ok) return null;
            var data = await res.json();
            if (!data || data.success === false || !data.translatedText) return null;
            return cleanTranslation(data.translatedText, text);
        } catch (e) {
            return null;
        }
    }

    // Catena di traduzione: prima MyMemory, poi Google gtx (tentativi
    // veloci, spesso inaffidabili), poi il server (LanguageApp, affidabile
    // ma lento a freddo). null se falliscono tutte.
    async function translateToItalian(text) {
        if (!text) return null;
        try {
            var t = await translateMyMemory(text);
            if (t) return t;
        } catch (e) { /* prossimo tentativo */ }
        try {
            var g = await translateGoogle(text);
            if (g) return g;
        } catch (e) { /* prossimo tentativo */ }
        try {
            return await translateViaServer(text);
        } catch (e) {
            return null;
        }
    }

    // --- Fonte di ripiego (mirror non risponde) ---

    function isWisdomRelated(text) {
        return !!(text && WISDOM_WORDS.test(text));
    }

    function isShortEnough(text) {
        return !!(text && text.trim().length <= MAX_LENGTH_FALLBACK);
    }

    // DummyJSON: GET /quotes/random -> { id, quote, author }.
    async function fetchDummyJsonQuote() {
        try {
            var res = await fetchWithTimeout(DUMMYJSON_BASE + '/quotes/random');
            if (!res.ok) return null;
            var data = await res.json();
            if (!data || !data.quote) return null;
            return { _id: 'dummyjson-' + data.id, content: data.quote, author: data.author || '' };
        } catch (e) {
            return null;
        }
    }

    // Frase filosofica online: mirror (tag Wisdom|Philosophy, max 100) e,
    // se non risponde, DummyJSON (fino a 6 tentativi per trovarne una corta
    // e legata alla saggezza). Restituisce { _id, content, author }.
    async function fetchWisdomQuote(seen) {
        try {
            var q = await fetchFreshQuote(seen);
            if (q) return q;
        } catch (e) { /* prossima fonte */ }
        for (var i = 0; i < 6; i++) {
            try {
                var d = await fetchDummyJsonQuote();
                if (!d) continue;
                if (seen.indexOf(d._id) !== -1) continue;
                if (isShortEnough(d.content) && isWisdomRelated(d.content)) return d;
                if (i === 5 && isShortEnough(d.content)) return d; // all'ultimo tentativo accetta anche generica, purche' corta
            } catch (e) { break; }
        }
        return null;
    }

    // Citazione italiana fornita dal backend cloud (Apps Script: frase del
    // giorno zenquotes tradotta con LanguageApp), salvata in locale da
    // Store durante la sincronizzazione. E' italiana e online, ma generica
    // (non filtrata per tema): usata solo come ripiego quando la
    // traduzione della frase filosofica fallisce.
    function getServerQuote() {
        var raw = readJSON(KEY_SERVER_QUOTE);
        if (raw && raw.text && typeof raw.text === 'string' && raw.text.trim()) {
            return { text: raw.text.trim(), author: raw.author || '' };
        }
        return null;
    }

    // Pesca una frase nuova (non vista mai, elenco permanente). Se dopo
    // MAX_ATTEMPTS arrivano solo duplicati, il bacino e' esaurito: si
    // ricomincia dalla meno recente (il primo ID dell'elenco).
    async function fetchFreshQuote(seen) {
        for (var attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            var data = await fetchRandom();
            if (!isUsable(data)) continue;
            if (seen.indexOf(data._id) === -1) return data;
        }
        if (seen.length > 0) {
            return await fetchById(seen[0]);
        }
        return null;
    }

    // Prova in background a sostituire il ripiego generico con una frase
    // filosofica tradotta (la traduzione lato server puo' impiegare anche
    // un minuto: non blocca la home). Se riesce, salva la frase del
    // giorno e avvisa l'app con l'evento 'quote-updated'.
    async function upgradeInBackground() {
        if (upgradeStarted) return;
        upgradeStarted = true;
        try {
            var today = todayStr();
            var seen = getSeen();
            var fresh = await fetchWisdomQuote(seen);
            if (!fresh) return;
            var it = await translateToItalian(fresh.content);
            if (!it) return;
            var quote = {
                date: today,
                id: fresh._id,
                content: fresh.content,
                contentIt: it,
                author: fresh.author || '',
                source: 'wisdom'
            };
            writeJSON(KEY_DAILY, quote);
            markSeen(fresh._id);
            if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
                window.dispatchEvent(new CustomEvent('quote-updated', { detail: quote }));
            }
        } catch (e) { /* resta il ripiego mostrato */ }
    }

    async function getDailyQuote() {
        var today = todayStr();
        var stored = readJSON(KEY_DAILY);

        // Stessa frase per tutta la giornata, ma SOLO se e' una frase
        // filosofica tradotta (source 'wisdom'). Il ripiego generico del
        // cloud NON blocca piu' i tentativi: ogni apertura riprova il
        // percorso della frase filosofica (prima era memorizzato come
        // frase del giorno e restava quello per tutto il giorno, identico
        // alla vecchia app).
        if (stored && stored.date === today && stored.contentIt && stored.source !== 'server') {
            return stored;
        }

        var seen = getSeen();
        try {
            var fresh = await fetchWisdomQuote(seen);
            if (fresh) {
                // Traduci in italiano: la frase inglese non viene mai mostrata.
                var it = await translateToItalian(fresh.content);
                if (it) {
                    var quote = {
                        date: today,
                        id: fresh._id,
                        content: fresh.content,
                        contentIt: it,
                        author: fresh.author || '',
                        source: 'wisdom'
                    };
                    writeJSON(KEY_DAILY, quote);
                    markSeen(fresh._id);
                    return quote;
                }
                // Traduzione fallita: si passa ai ripieghi sotto.
            }
        } catch (e) {
            // Servizio non raggiungibile: si passa al ripiego sotto.
        }

        // Ripiego 1: citazione italiana del cloud (se presente). NON viene
        // memorizzata come frase di oggi: resta solo mostrata, e intanto
        // parte in background il tentativo di sostituirla con una frase
        // filosofica tradotta (anche via server, che e' lento a freddo).
        var server = getServerQuote();
        if (server) {
            upgradeInBackground();
            return {
                date: today,
                id: null,
                content: null,
                contentIt: server.text,
                author: server.author,
                source: 'server'
            };
        }

        // Ripiego 2: frase italiana del giorno precedente, se esiste.
        if (stored && stored.contentIt) {
            upgradeInBackground();
            return stored;
        }

        // Niente disponibile: il chiamante mostra un testo neutro.
        upgradeInBackground();
        return null;
    }

    // Espone il servizio all'app (bundle) e ai test.
    var api = {
        getDailyQuote: getDailyQuote,
        tags: TAGS,
        _internals: {
            todayStr: todayStr,
            getSeen: getSeen,
            markSeen: markSeen,
            fetchFreshQuote: fetchFreshQuote,
            fetchWisdomQuote: fetchWisdomQuote,
            fetchWorkQuote: fetchWisdomQuote,
            isWisdomRelated: isWisdomRelated,
            isWorkRelated: isWisdomRelated,
            isShortEnough: isShortEnough,
            normalizeMirrorQuote: normalizeMirrorQuote,
            translateToItalian: translateToItalian,
            translateViaServer: translateViaServer,
            getServerQuote: getServerQuote
        }
    };

    if (typeof window !== 'undefined') {
        window.QuoteService = api;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})();


    // === MODULE: COMUNI ===
// --- Addizionale comunale IRPEF: ricerca del Comune (dati MEF) ---
// Dati: data/addizionali-comunali-2026.json, generato dall'elenco ufficiale
// del Dipartimento delle Finanze ("Elenchi generali addizionale comunale
// IRPEF", aggiornati quotidianamente su finanze.gov.it). Il file viene
// caricato solo quando serve (prima ricerca del Comune), non all'avvio.
// Per ogni comune: aliquota 2026 (numero = aliquota unica in %,
// lista [[limite, aliquota], ...] = aliquote progressive sugli scaglioni
// IRPEF, null = delibera 2026 non ancora pubblicata) + soglia di esenzione.
// Se il 2026 manca, viene proposta l'ultima aliquota nota (2025), sempre
// etichettata con l'anno: l'app non applica mai un'aliquota senza dirlo.
// Se il Comune non si trova o i dati non sono interpretabili, la ricerca
// non restituisce nulla e l'aliquota va inserita a mano.
const ComuniService = {
    _data: null,
    _loading: null,
    _index: null,

    _normalize(s) {
        return (s || '').toString().toUpperCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    },

    load() {
        if (this._data) return Promise.resolve(this._data);
        if (this._loading) return this._loading;
        this._loading = fetch('data/addizionali-comunali-2026.json')
            .then(r => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.json();
            })
            .then(json => {
                this._data = json;
                this._index = json.comuni.map(c => ({
                    codice: c[0],
                    nome: c[1],
                    pr: c[2],
                    rates: c[3],
                    esente: c[4] || 0,
                    ratesPrev: c[5],
                    esentePrev: c[6] || 0,
                    norm: this._normalize(c[1])
                }));
                return json;
            })
            .catch(e => {
                this._loading = null;
                throw e;
            });
        return this._loading;
    },

    // Cerca per nome (anche parziale). Restituisce al massimo 8 risultati,
    // prima quelli che iniziano con il testo, poi quelli che lo contengono.
    // Ogni risultato indica l'anno dei dati (2026, oppure 2025 se il 2026
    // non e' pubblicato) e se l'aliquota e' unica o a scaglioni.
    async search(query) {
        const q = this._normalize(query);
        if (!q || q.length < 2) return [];
        await this.load();
        const starts = [];
        const contains = [];
        for (const c of this._index) {
            if (c.norm.indexOf(q) === 0) starts.push(c);
            else if (c.norm.indexOf(q) !== -1) contains.push(c);
            if (starts.length + contains.length >= 40) break;
        }
        const ordered = starts.concat(contains).slice(0, 8);
        return ordered.map(c => this._toResult(c));
    },

    async byCode(codice) {
        await this.load();
        const c = this._index.find(x => x.codice === codice);
        return c ? this._toResult(c) : null;
    },

    _toResult(c) {
        let rates = c.rates;
        let anno = this._data.anno;
        let esente = c.esente;
        let fallback = false;
        if (rates === null || rates === undefined) {
            rates = c.ratesPrev;
            esente = c.esentePrev;
            anno = this._data.annoFallback;
            fallback = true;
        }
        return {
            codice: c.codice,
            nome: c.nome,
            pr: c.pr,
            rates: rates,
            esente: esente,
            anno: anno,
            fallback: fallback,
            multipla: Array.isArray(rates),
            disponibile: rates !== null && rates !== undefined
        };
    }
};

if (typeof window !== 'undefined') window.ComuniService = ComuniService;


    // === MODULE: PUSH ===
// --- Promemoria report a orario configurabile (default 18:00) ---
// Due livelli, in ordine di completezza:
//
// 1) PROMEMORIA LOCALE (funziona gia' ora, senza nient'altro):
//    quando l'app e' aperta, alle 18:00 dei giorni lavorativi (lun-ven)
//    controlla se il report di oggi e' compilato e, se manca, mostra una
//    notifica dal service worker. Se l'app viene aperta dopo le 18:00, il
//    controllo scatta subito all'avvio. Toccare la notifica apre l'app
//    direttamente sulla compilazione del report di oggi.
//    Limite onesto: se l'app e' chiusa, nessun timer gira e la notifica
//    locale non puo' partire.
//
// 2) PUSH VERA (app chiusa): serve il pezzo server, vedi NOTIFICHE_PUSH.md:
//    - una chiave pubblica VAPID qui sotto (PUSH_VAPID_PUBLIC_KEY),
//    - il deploy di Apps Script con savePushSubscription (gia' nel repo),
//    - il relay Cloudflare worker/push-relay.js con le chiavi VAPID,
//    - il trigger giornaliero ore 18:00 in Apps Script.
//    Finche' la chiave VAPID e' vuota, la sottoscrizione push non viene
//    creata: il promemoria locale resta attivo e niente viene inventato.
//
// Su iPhone le notifiche web (anche push) arrivano solo se Orari TS e'
// aggiunta alla schermata Home (Safari 16.4+); da Safari normale non
// arrivano. Su Android e desktop funzionano dal browser.
const PushReminder = {
    // Chiave pubblica VAPID (base64url, 65 byte, punto P-256 non compresso).
    // Si genera con: npx web-push generate-vapid-keys
    // La chiave PRIVATA non va mai nel codice: va nei segreti del Worker.
    // Finche' e' vuota, niente sottoscrizione push: solo promemoria locale.
    VAPID_PUBLIC_KEY: 'BD3lMzo3MjM6xDQROtDwwV5T4P9NxklddNLl4N3M6XGZA2i3IXowGt4G83ndTP5OuimiSGVENnkSelccOYKmE4E',

    DEFAULT_REMINDER_TIME: '18:00',
    CHECK_INTERVAL_MS: 5 * 60 * 1000,

    _timer: null,
    _interval: null,
    _swRegistration: null,

    // --- Utilita' date (ora locale del telefono) ---
    todayStr(date) {
        const d = date || new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    },

    // yyyy-MM-dd -> dd-mm-yyyy, solo per il testo visibile della notifica.
    // Le chiavi interne (confronto report, URL, data) restano yyyy-MM-dd.
    displayDate(dateStr) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || '');
        return m ? `${m[3]}-${m[2]}-${m[1]}` : (dateStr || '');
    },

    todayMonthStr(date) {
        return this.todayStr(date).slice(0, 7);
    },

    isWorkDay(date) {
        // Giorno lavorativo = lun-ven e non festivo italiano (Festivita,
        // come i weekend: le festivita' non richiedono compilazione e il
        // promemoria 18:00 non parte). Fallback lun-ven se il modulo
        // festivita' non e' caricato.
        if (typeof Festivita !== 'undefined' && Festivita.isGiornoLavorativo) {
            return Festivita.isGiornoLavorativo(date || new Date());
        }
        const day = (date || new Date()).getDay(); // 0=dom, 6=sab
        return day >= 1 && day <= 5;
    },

    hasReportForDate(dateStr) {
        try {
            const reports = (window.Store && typeof window.Store.getReports === 'function')
                ? window.Store.getReports() : [];
            return reports.some(r => r && r.date === dateStr);
        } catch (e) {
            return false;
        }
    },

    _currentUserId() {
        try {
            const u = (window.Auth && window.Auth.getCurrentUser) ? window.Auth.getCurrentUser() : null;
            return (u && u.id) ? String(u.id) : 'anon';
        } catch (e) {
            return 'anon';
        }
    },

    _shownKey(dateStr) {
        // Suffisso _18: conta solo la notifica serale (>=18:00). La
        // vecchia chiave senza suffisso poteva essere marcata da una
        // notifica mattutina (bug 14 dic 2026) e sopprimeva quella
        // delle 18:00 dello stesso giorno.
        return `test_tecnosistem_reminder_shown_18_${this._currentUserId()}_${dateStr}`;
    },

    wasShownToday(dateStr) {
        try {
            return localStorage.getItem(this._shownKey(dateStr || this.todayStr())) === '1';
        } catch (e) {
            return false;
        }
    },

    markShownToday(dateStr) {
        try {
            localStorage.setItem(this._shownKey(dateStr || this.todayStr()), '1');
        } catch (e) { /* storage non disponibile: il promemoria puo' ripetersi */ }
    },

    // Marcatore CONDIVISO con il service worker (Cache API, stessa
    // origine): il service worker non puo' leggere localStorage, quindi
    // senza questo la push delle 18:00 ad app chiusa e il promemoria
    // locale all'apertura dell'app (18:05) partivano entrambi (bug
    // 16 dic 2026). Chi mostra per primo la notifica del giorno scrive
    // il marcatore; chi arriva dopo lo trova e tace, in entrambi gli
    // ordini (push poi apertura, o apertura poi push in ritardo).
    // Se la push non arriva affatto, nessun marcatore: il promemoria
    // locale resta il ripiego, come prima.
    SHOWN_CACHE: 'orari-reminder-shown',

    _shownCacheUrl(dateStr) {
        return new URL(`reminder-shown/${dateStr || this.todayStr()}`, window.location.href).href;
    },

    async _cacheWasShown(dateStr) {
        try {
            if (typeof caches === 'undefined') return false;
            const cache = await caches.open(this.SHOWN_CACHE);
            return !!(await cache.match(this._shownCacheUrl(dateStr)));
        } catch (e) {
            return false;
        }
    },

    async _cacheMarkShown(dateStr) {
        try {
            if (typeof caches === 'undefined') return;
            const cache = await caches.open(this.SHOWN_CACHE);
            await cache.put(this._shownCacheUrl(dateStr), new Response('1'));
        } catch (e) { /* best-effort: resta il marcatore localStorage */ }
    },

    // --- Supporto e permesso ---
    isSupported() {
        return (typeof window !== 'undefined')
            && ('serviceWorker' in navigator)
            && ('PushManager' in window)
            && ('Notification' in window);
    },

    permission() {
        try {
            return Notification.permission; // 'granted' | 'denied' | 'default'
        } catch (e) {
            return 'denied';
        }
    },

    isIOS() {
        return /iPad|iPhone|iPod/.test(navigator.userAgent || '')
            || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    },

    // --- Impostazione (salvata per utente, come le altre impostazioni) ---
    currentSettings() {
        try {
            return (window.Store && typeof window.Store.getSettings === 'function')
                ? window.Store.getSettings(this.todayMonthStr()) : {};
        } catch (e) {
            return {};
        }
    },

    isEnabled() {
        return this.currentSettings().reminderReport18 === true;
    },

    // Orario scelto dall'utente (impostazioni, salvato sul cloud per
    // utente), formato "HH:MM" ora Europe/Rome/telefono. Default
    // 18:00 per tutti; valori invalidi ricadono sul default.
    reminderTime() {
        const v = String(this.currentSettings().reminderTime || '').trim();
        const m = /^(\d{1,2}):(\d{2})$/.exec(v);
        if (!m) return this.DEFAULT_REMINDER_TIME;
        const h = +m[1], min = +m[2];
        if (h > 23 || min > 59) return this.DEFAULT_REMINDER_TIME;
        return String(h).padStart(2, '0') + ':' + m[2];
    },

    _reminderMinutes() {
        const [h, min] = this.reminderTime().split(':').map(Number);
        return h * 60 + min;
    },

    // --- Service worker ---
    async ensureServiceWorker() {
        if (!('serviceWorker' in navigator)) return null;
        if (this._swRegistration) return this._swRegistration;
        try {
            // 'sw.js' relativo alla pagina: su GitHub Pages risolve in
            // /orari-test/sw.js, con scope /orari-test/.
            this._swRegistration = await navigator.serviceWorker.register('sw.js');
            return this._swRegistration;
        } catch (e) {
            console.warn('Registrazione service worker fallita:', e);
            return null;
        }
    },

    async requestPermission() {
        if (!('Notification' in window)) return 'denied';
        try {
            return await Notification.requestPermission();
        } catch (e) {
            return 'denied';
        }
    },

    // --- Sottoscrizione push (solo se la chiave VAPID e' configurata) ---
    _urlBase64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
        const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
        const rawData = atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
        return outputArray;
    },

    async getSubscription() {
        try {
            const reg = await this.ensureServiceWorker();
            if (!reg || !reg.pushManager) return null;
            return await reg.pushManager.getSubscription();
        } catch (e) {
            return null;
        }
    },

    // Crea (o recupera) la sottoscrizione push e la invia al cloud.
    // Con forceRenew (solo pulsante "Attiva notifiche", gesto utente):
    // cancella la sottoscrizione esistente e ne crea una nuova, cosi'
    // la ri-registrazione e' vera e non riusa un endpoint morto.
    // init() chiama subscribe() senza opzioni: re-sync senza cancellare.
    // Ritorna { ok, reason, cloudOk, renewed }.
    async subscribe(options) {
        const forceRenew = !!(options && options.forceRenew);
        if (!this.isSupported()) return { ok: false, reason: 'unsupported' };
        if (this.permission() !== 'granted') return { ok: false, reason: 'no-permission' };
        if (!this.VAPID_PUBLIC_KEY) return { ok: false, reason: 'no-vapid' };
        try {
            const reg = await this.ensureServiceWorker();
            if (!reg) return { ok: false, reason: 'failed' };
            let sub = await reg.pushManager.getSubscription();
            let renewed = false;
            if (forceRenew && sub) {
                try { await sub.unsubscribe(); renewed = true; } catch (e) { /* best effort: si prova comunque a ricreare */ }
                sub = null;
            }
            // Rotazione chiave VAPID: una sottoscrizione creata con la
            // chiave vecchia non puo' ricevere push firmate con la nuova
            // (Apple risponde 403). Se la chiave salvata differisce,
            // cancella la vecchia sottoscrizione e ricreala con la nuova.
            if (sub && sub.options && sub.options.applicationServerKey) {
                const current = new Uint8Array(sub.options.applicationServerKey);
                const wanted = this._urlBase64ToUint8Array(this.VAPID_PUBLIC_KEY);
                const same = current.length === wanted.length && current.every((b, i) => b === wanted[i]);
                if (!same) {
                    try { await sub.unsubscribe(); } catch (e) { /* ricrea comunque */ }
                    sub = null;
                }
            }
            if (!sub) {
                sub = await reg.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: this._urlBase64ToUint8Array(this.VAPID_PUBLIC_KEY)
                });
            }
            // Salva in locale (per utente) e prova a inviarla al cloud.
            // Il backend vecchio non ha l'azione savePushSubscription e
            // risponde 'Unknown action': in quel caso la sottoscrizione
            // resta in locale e verra' inviata dopo il deploy Apps Script.
            // La chiave e' quella namespaced del test app (Store.KEYS).
            try {
                const key = (window.Store && window.Store.getUserKey && window.Store.KEYS)
                    ? window.Store.getUserKey(window.Store.KEYS.PUSH_SUBSCRIPTION)
                    : 'test_tecnosistem_push_subscription';
                localStorage.setItem(key, JSON.stringify(sub));
            } catch (e) { /* ignora */ }
            let cloudOk = false;
            try {
                if (window.API && typeof window.API.savePushSubscription === 'function') {
                    const r = await window.API.savePushSubscription(sub.toJSON ? sub.toJSON() : sub);
                    cloudOk = !r || r.success !== false;
                }
            } catch (e) { console.warn('Sync sottoscrizione push cloud fallita:', e); }
            return { ok: true, reason: 'subscribed', cloudOk, renewed };
        } catch (e) {
            console.warn('Sottoscrizione push fallita:', e);
            return { ok: false, reason: 'failed' };
        }
    },

    // Attiva il promemoria: registra il service worker e chiede il
    // permesso (deve partire da un gesto dell'utente, es. il pulsante
    // "Attiva notifiche"). Ritorna false senza permesso, altrimenti
    // l'esito { ok, reason, cloudOk, renewed } della ri-registrazione.
    async setEnabled(on) {
        if (!on) return true;
        if (!this.isSupported()) return false;
        await this.ensureServiceWorker();
        const perm = await this.requestPermission();
        if (perm !== 'granted') return false;
        // Pulsante "Attiva notifiche": ri-registrazione VERA
        // (unsubscribe esistente + nuova subscription + salvataggio
        // cloud). Ritorna l'esito per il toast; nessun dato toccato.
        const result = await this.subscribe({ forceRenew: true });
        this.schedule();
        return result;
    },

    // --- Invio del promemoria locale ---
    async showNotification(dateStr) {
        const d = dateStr || this.todayStr();
        const title = 'Orari TS — Report di oggi';
        const body = `Non hai ancora compilato il report di oggi (${this.displayDate(d)}). Tocca qui per compilarlo.`;
        const url = `index.html?open=report&date=${d}`;
        const options = {
            body,
            icon: 'img/TS.png',
            badge: 'img/TS.png',
            // Tag con data + renotify: mai sostituzione silenziosa
            // della notifica di un giorno precedente (18 dic 2026).
            tag: `orari-report-reminder-${d}`,
            renotify: true,
            data: { date: d, url }
        };
        try {
            const reg = await this.ensureServiceWorker();
            if (reg && typeof reg.showNotification === 'function') {
                await reg.showNotification(title, options);
                return true;
            }
        } catch (e) { /* ripiego sotto */ }
        try {
            // Ripiego senza service worker (app aperta).
            // eslint-disable-next-line no-new
            new Notification(title, options);
            return true;
        } catch (e) {
            return false;
        }
    },

    // Controlla se oggi serve il promemoria e, se si', lo mostra.
    // Ritorna: 'sent' | 'disabled' | 'no-permission' | 'not-workday' |
    // 'too-early' (prima dell'orario scelto) | 'done' (report gia' compilato) |
    // 'already' (gia' mostrato oggi) | 'unsupported' | 'failed'.
    async checkAndNotify(now) {
        const date = now || new Date();
        const dateStr = this.todayStr(date);
        if (!this.isEnabled()) return 'disabled';
        if (!this.isSupported()) return 'unsupported';
        if (this.permission() !== 'granted') return 'no-permission';
        if (!this.isWorkDay(date)) return 'not-workday';
        // Mai prima dell'orario scelto: init() e l'intervallo di 5 minuti
        // chiamano questo controllo a qualsiasi ora (recupero dopo le
        // 18:00), quindi la guardia oraria deve stare qui. Senza, aprendo
        // l'app la mattina di un giorno lavorativo con il report ancora
        // da compilare la notifica partiva subito (bug 14 dic 2026).
        if (date.getHours() * 60 + date.getMinutes() < this._reminderMinutes()) return 'too-early';
        if (this.hasReportForDate(dateStr)) return 'done';
        if (this.wasShownToday(dateStr)) {
            // Allinea anche il marcatore condiviso, cosi' una push in
            // ritardo dello stesso giorno non duplica.
            await this._cacheMarkShown(dateStr);
            return 'already';
        }
        // La push delle 18:00 e' gia' arrivata ad app chiusa? Il
        // service worker ha scritto il marcatore condiviso: niente
        // seconda notifica all'apertura.
        if (await this._cacheWasShown(dateStr)) {
            this.markShownToday(dateStr);
            return 'already';
        }
        const shown = await this.showNotification(dateStr);
        if (shown) {
            this.markShownToday(dateStr);
            await this._cacheMarkShown(dateStr);
            return 'sent';
        }
        return 'failed';
    },

    _msUntilNextReminder(from) {
        const now = from || new Date();
        const [h, min] = this.reminderTime().split(':').map(Number);
        const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min, 0, 0);
        if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
        return target.getTime() - now.getTime();
    },

    // Programma il controllo: alle 18:00 in punto (se l'app e' aperta)
    // piu' un controllo ogni 5 minuti per recuperare l'apertura dopo
    // le 18:00. Idempotente: richiamarlo riprogramma da capo.
    schedule() {
        if (typeof window === 'undefined') return;
        if (this._timer) { clearTimeout(this._timer); this._timer = null; }
        if (this._interval) { clearInterval(this._interval); this._interval = null; }
        if (!this.isEnabled()) return;
        this._timer = setTimeout(() => {
            this.checkAndNotify();
            this.schedule();
        }, this._msUntilNextReminder());
        this._interval = setInterval(() => { this.checkAndNotify(); }, this.CHECK_INTERVAL_MS);
    },

    // Avvio: registra il service worker, fa subito un controllo di
    // recupero (app aperta dopo le 18:00) e programma i successivi.
    async init() {
        if (!this.isSupported()) return;
        try { await this.ensureServiceWorker(); } catch (e) { /* ignora */ }
        // Re-sync sottoscrizione push esistente: dopo il cambio di
        // namespace dello storage ('test_...') la copia locale della
        // sottoscrizione va persa. Se il permesso e' gia' concesso e nel
        // browser esiste ancora una sottoscrizione, la si rilegge e la si
        // rimanda al cloud (best-effort, una sola volta: dopo il primo
        // re-sync la copia locale esiste e non si ripete). Se il permesso
        // non c'e', non si chiede nulla qui: serve il pulsante
        // "Attiva notifiche" (gesto dell'utente).
        try {
            if (this.permission() === 'granted' && this.VAPID_PUBLIC_KEY) {
                const localKey = (window.Store && window.Store.getUserKey && window.Store.KEYS)
                    ? window.Store.getUserKey(window.Store.KEYS.PUSH_SUBSCRIPTION)
                    : null;
                // Re-sync a OGNI avvio: endpoint cloud vecchio/gone si aggiorna.
                await this.subscribe();
            }
        } catch (e) { /* best-effort: il promemoria locale resta attivo */ }
        try { await this.checkAndNotify(); } catch (e) { /* ignora */ }
        this.schedule();
    },

    // Stato leggibile per la schermata impostazioni.
    getStatus() {
        return {
            supported: this.isSupported(),
            permission: this.permission(),
            enabled: this.isEnabled(),
            time: this.reminderTime(),
            vapidConfigured: !!this.VAPID_PUBLIC_KEY,
            isIOS: this.isIOS()
        };
    }
};

if (typeof window !== 'undefined') window.PushReminder = PushReminder;


    // === MODULE: UPDATE-CHECK ===
// Controllo aggiornamenti dell'app — cache-busting automatico.
//
// Come funziona:
// - A ogni build, build-bundle.js calcola un hash del contenuto di
//   js/bundle.js + css/style.css e lo scrive in version.json e nei
//   riferimenti di index.html (?v=<hash>). Ogni deploy ha URL diversi:
//   il browser scarica i file nuovi senza dover svuotare la cache.
// - Questa classe, all'avvio e poi ogni 2 minuti (e quando la scheda
//   torna in primo piano), scarica version.json con cache: no-store e
//   confronta la versione online con quella in esecuzione
//   (window.ORARI_APP_VERSION, iniettata dalla build).
// - Se c'e' una versione nuova mostra un banner POCO invasivo in basso:
//   "E' disponibile un aggiornamento — tocca per ricaricare".
//   NON ricarica mai da solo: potrebbe perdere dati non salvati in un
//   modulo aperto. Il tocco ricarica la pagina con ?v=<nuova versione>,
//   cosi' anche index.html viene riscaricata fresca. La X chiude il
//   banner solo per quella versione.

const UpdateCheck = {
    // Versione in esecuzione (iniettata dalla build; '' se bundle vecchio
    // o ambiente di test: in quel caso non si mostra mai il banner).
    _version: (typeof window !== 'undefined' && window.ORARI_APP_VERSION) || '',
    _label: (typeof window !== 'undefined' && window.ORARI_VERSION_LABEL) || '',
    _dismissedVersion: null,
    _bannerEl: null,
    _lastCheck: 0,
    _timer: null,

    CHECK_INTERVAL_MS: 2 * 60 * 1000,
    MIN_CHECK_GAP_MS: 30 * 1000,
    FETCH_TIMEOUT_MS: 8000,
    DISMISS_KEY: 'orari_update_dismissed_version',

    // Pura e testabile: vera solo se la versione online e' diversa da
    // quella in esecuzione e non e' stata scartata dall'utente.
    shouldShowUpdate(running, online, dismissed) {
        if (!running || !online) return false;
        if (running === online) return false;
        if (dismissed && dismissed === online) return false;
        return true;
    },

    async init() {
        try { this._dismissedVersion = localStorage.getItem(this.DISMISS_KEY) || null; } catch (e) { this._dismissedVersion = null; }
        this._showVersionLabel();
        this._watchServiceWorker();
        try { await this.checkNow(); } catch (e) { /* i timer sotto devono partire comunque */ }
        try {
            // Ricontrollo poco dopo l'avvio: se al primo giro la rete o la
            // propagazione di version.json non erano pronte, il banner
            // esce comunque entro un minuto senza riaprire l'app.
            setTimeout(() => { this.checkNow(); }, 60 * 1000);
            this._timer = setInterval(() => { this.checkNow(); }, this.CHECK_INTERVAL_MS);
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden && Date.now() - this._lastCheck > this.MIN_CHECK_GAP_MS) this.checkNow();
            });
        } catch (e) { /* ambiente senza document: ignora */ }
    },

    async checkNow() {
        if (typeof fetch === 'undefined') return false;
        this._lastCheck = Date.now();
        let online = '';
        let onlineLabel = '';
        try {
            const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
            const to = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, this.FETCH_TIMEOUT_MS) : null;
            const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
            if (to) clearTimeout(to);
            if (!res || !res.ok) return false;
            const data = await res.json();
            online = (data && data.version) ? String(data.version) : '';
            onlineLabel = (data && data.label) ? String(data.label) : '';
        } catch (e) {
            return false; // offline o errore: silenzioso, riprova al prossimo giro
        }
        if (this.shouldShowUpdate(this._version, online, this._dismissedVersion)) {
            this._showBanner(online, onlineLabel);
            return true;
        }
        return false;
    },

    _showBanner(version, label) {
        try {
            if (this._bannerEl) return; // gia' visibile
            const el = document.createElement('div');
            el.className = 'update-banner';
            el.setAttribute('role', 'status');
            const text = document.createElement('span');
            text.className = 'update-banner-text';
            text.textContent = label
                ? ('Aggiornamento Versione ' + label + ' — tocca per aggiornare')
                : 'È disponibile un aggiornamento — tocca per aggiornare';
            const close = document.createElement('button');
            close.type = 'button';
            close.className = 'update-banner-dismiss';
            close.setAttribute('aria-label', 'Chiudi avviso aggiornamento');
            close.textContent = '✕';
            close.addEventListener('click', (ev) => {
                ev.stopPropagation();
                this._dismiss(version);
            });
            el.appendChild(text);
            el.appendChild(close);
            el.addEventListener('click', () => { this._applyUpdate(version); });
            document.body.appendChild(el);
            this._bannerEl = el;
        } catch (e) { /* DOM non disponibile: ignora */ }
    },

    _showVersionLabel() {
        try {
            const el = document.getElementById('app-version');
            if (el && this._label) el.textContent = 'Versione ' + this._label;
        } catch (e) { /* ignora */ }
    },

    // Se un nuovo service worker e' in attesa, c'e' un aggiornamento:
    // mostra il banner anche se version.json non e' ancora propagato.
    async _watchServiceWorker() {
        try {
            if (!('serviceWorker' in navigator)) return;
            const reg = await navigator.serviceWorker.register('sw.js');
            const checkWaiting = () => {
                if (reg.waiting && navigator.serviceWorker.controller) this.checkNow();
            };
            reg.addEventListener('updatefound', () => {
                const nw = reg.installing;
                if (nw) nw.addEventListener('statechange', checkWaiting);
            });
            checkWaiting();
            reg.update().catch(() => {});
        } catch (e) { /* ignora */ }
    },

    // Tocco sul banner: attiva il service worker in attesa (se c'e')
    // e ricarica SOLO dopo il cambio di controllo; altrimenti ricarica
    // con ?v= per saltare la cache dell'app shell. Mai auto-reload.
    async _applyUpdate(version) {
        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg && reg.waiting) {
                    let reloaded = false;
                    navigator.serviceWorker.addEventListener('controllerchange', () => {
                        if (!reloaded) { reloaded = true; this._reloadWithVersion(version); }
                    });
                    reg.waiting.postMessage({ type: 'orari-skip-waiting' });
                    setTimeout(() => { if (!reloaded) { reloaded = true; this._reloadWithVersion(version); } }, 3000);
                    return;
                }
            }
        } catch (e) { /* ricarica semplice sotto */ }
        this._reloadWithVersion(version);
    },

    _dismiss(version) {
        try { localStorage.setItem(this.DISMISS_KEY, version); } catch (e) { /* ignora */ }
        this._dismissedVersion = version;
        this._hideBanner();
    },

    _hideBanner() {
        try { if (this._bannerEl && this._bannerEl.parentNode) this._bannerEl.parentNode.removeChild(this._bannerEl); } catch (e) { /* ignora */ }
        this._bannerEl = null;
    },

    _reloadWithVersion(version) {
        try {
            const url = new URL(window.location.href);
            url.searchParams.set('v', version);
            window.location.href = url.toString();
        } catch (e) {
            try { window.location.reload(); } catch (e2) { /* ignora */ }
        }
    }
};

if (typeof window !== 'undefined') window.UpdateCheck = UpdateCheck;
if (typeof module !== 'undefined' && module.exports) module.exports = UpdateCheck;


    // === MODULE: APP ===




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


    if (!window.AI && typeof AI !== 'undefined') window.AI = AI;
})();
