# Notifiche push — Promemoria report ore 18:00

Alle 18:00 dei giorni lavorativi (lun–ven), se l'utente non ha ancora
compilato il report del giorno, arriva una notifica che lo ricorda.
Toccare la notifica apre l'app direttamente sulla compilazione del
report di oggi. Se il report è già compilato, non arriva niente.

## Cosa funziona già ora (solo sito di prova)

- Spunta **"Promemoria report ore 18:00"** nelle Impostazioni dello
  stipendio (salvata per utente). Per Fabio è già attiva di default;
  per i nuovi utenti parte spenta.
- Pulsante **"Attiva notifiche"**: chiede il permesso al browser e
  registra il service worker (`sw.js`).
- **Promemoria locale**: quando l'app è aperta, alle 18:00 controlla
  se il report di oggi manca e mostra la notifica. Se apri l'app dopo
  le 18:00, il controllo scatta subito. Funziona senza nient'altro.
- La sottoscrizione push viene salvata in locale e inviata al cloud
  (azione `savePushSubscription`) appena il backend la supporta.

## Cosa manca per riceverla anche ad app chiusa

Serve il pezzo server. Niente account a pagamento: bastano il deploy
di Apps Script (già in attesa) e un Worker Cloudflare gratuito
(il Worker è già pronto in `worker/push-relay.js` con `worker/wrangler.toml`).
Nota: `DEPLOY_CLOUDFLARE.md` riguarda invece l'hosting del sito su
Cloudflare Pages e NON serve per le notifiche push.

### Passo 1 — Chiavi VAPID (una volta sola, da terminale)

```bash
npx web-push generate-vapid-keys
```

Tengono due righe: `Public Key` e `Private Key`. La privata non va
mai nel codice né in chat: va solo nei segreti del Worker.

### Passo 2 — Deploy Apps Script (da fare insieme, come già appuntato)

Il file `google-apps-script-code.js` nel repo contiene già tutto:
azioni `savePushSubscription` / `getPushSubscriptions`, funzione
`sendDailyReminders()` e `installReminderTrigger()`.
Dopo il deploy, nelle **Proprietà script** impostare:

- `PUSH_RELAY_URL` = URL del Worker (passo 3)
- `PUSH_RELAY_SECRET` = una stringa lunga a piacere (la stessa del Worker)

Poi eseguire una volta `installReminderTrigger()` dall'editor:
crea il trigger giornaliero ore 18:00. Senza relay configurato,
`sendDailyReminders()` resta in "dry run" (scrive nel log chi
andrebbe avvisato, senza inviare niente). Dalla v2.3 il promemoria
viene inviato solo a chi ha la spunta "Promemoria report ore 18:00"
attiva (controllo lato server su `reminderReport18`): chi l'ha spenta
non riceve nulla anche se la sottoscrizione è ancora nel foglio.

### Passo 3 — Worker Cloudflare (relay push)

```bash
cd worker
wrangler secret put VAPID_PUBLIC_KEY    # la Public Key del passo 1
wrangler secret put VAPID_PRIVATE_KEY   # la Private Key del passo 1
wrangler secret put VAPID_SUBJECT       # es. mailto:bubibs@gmail.com
wrangler secret put RELAY_SECRET        # la stessa di Apps Script
wrangler deploy
```

L'URL del Worker (`https://orari-ts-push.<account>.workers.dev`)
è il `PUSH_RELAY_URL` del passo 2. Il Worker consegna le notifiche
con Web Push standard (VAPID + cifratura aes128gcm, via WebCrypto):
niente librerie esterne e niente dati degli utenti fuori dal foglio.

### Passo 4 — Chiave pubblica nell'app

Mettere la stessa `Public Key` in `js/push.js`
(`PushReminder.VAPID_PUBLIC_KEY`) e ricaricare sul sito di prova.
Da quel momento i telefoni creano la sottoscrizione push vera.

### Passo 5 — Test con una sottoscrizione reale

Il Worker non è mai stato provato contro un endpoint push vero:
al primo giro verificare con un telefono che la notifica arrivi
alle 18:00 ad app chiusa, e che non arrivi se il report è già fatto.

## Limiti da sapere

- **iPhone**: le notifiche web arrivano solo se Orari TS è aggiunto
  alla schermata Home (Safari 16.4+). Da Safari normale non arrivano.
  Su Android e desktop funzionano dal browser.
- **Sabato e domenica**: nessun promemoria (giorni non lavorativi).
- **Report già compilato** (anche ferie/malattia): nessuna notifica.
- Il promemoria locale non parte se l'app è chiusa: per quello
  serve il Worker del passo 3.
