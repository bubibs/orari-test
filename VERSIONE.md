# Codice versione Orari

Fabio vuole doppia conferma di aggiornamento (23/12/2026): banner oro
tappabile E codice versione visibile in home (footer, "Versione
AAAA.MM.GG.N") che si incrementa a ogni publish.

## Come si bumpa
Non a mano: `node build-bundle.js` legge `label` da `version.json`,
se e' di oggi incrementa N, altrimenti riparte da .1, e scrive in modo
coerente: `version.json` (version=hash, label=codice), bundle
(`window.ORARI_APP_VERSION` + `window.ORARI_VERSION_LABEL`), footer
statico in `index.html`, `SW_VERSION` in `sw.js`, riferimenti `?v=`.

Regola: ogni publish passa dalla build, cosi' il codice sale sempre.
Mai modificare `label` a mano.

## Banner oro
Il service worker serve l'app shell dalla cache della sua versione:
un publish nuovo non si assorbe in silenzio all'apertura. Resta la
versione vecchia, `js/update-check.js` confronta `version.json` e
mostra il banner oro con il nuovo codice; solo il tocco di Fabio
attiva il nuovo SW (`orari-skip-waiting`) e ricarica. Mai auto-reload.
La push non si rompe: finche' il nuovo SW aspetta, risponde quello
attivo con la logica push corretta.
