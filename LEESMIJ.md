# Basic-Fit QR-generator (techneuten-route)

Een werkende, volledig lokale generator voor de dynamische Basic-Fit toegangs-QR,
plus een deel-link en een login-helper die je pasnummer en device-ID ophaalt.

```
basicfit-qr/
  index.html             de generator (één bestand, geen internet nodig)
  haal_gegevens_op.py    login-helper: haalt pasnummer + device-ID op
  login.bat              dubbelklikken op Windows (start de helper)
  gegevens.json          wordt aangemaakt door de helper; NIET delen (tokens)
  manifest.webmanifest, sw.js, iconen   voor "zet op je beginscherm" / offline
```

## Snelstart

1. Dubbelklik op `login.bat` (of: `python haal_gegevens_op.py`).
2. Er opent een Basic-Fit-loginvenster. Log in met je eigen account.
3. Na inloggen probeert de browser naar `com.basicfit.bfa:/oauthredirect?code=...`
   te gaan. Kopieer die **volledige URL uit de adresbalk** en plak hem in het
   zwarte venster.
4. De helper haalt je gegevens op, laat zien wat Basic-Fit teruggeeft en opent
   je online pagina (`https://kevin3135.github.io/basicfit-qr/`) met de QR-code
   er direct in. Klaar.

De online pagina staat op **https://kevin3135.github.io/basicfit-qr/** (GitHub
Pages, repo `kevin3135/basicfit-qr`). Zet die op je telefoon op het beginscherm;
de generator onthoudt je gegevens op dat toestel en opent de volgende keer
meteen je laatst gebruikte QR.

## Zonder helper: zelf invullen

Open `index.html` en vul in:

- **Pasnummer** – je lidmaatschapsnummer, bijv. `V012345678`
- **Device-ID** – de lange code (36 tekens of UUID) die bij je account hoort

Klik **Toon QR-code**. De code vernieuwt elke 5 seconden. Tik op de QR (of op
**Volledig scherm**) voor een groot scherm; het scherm blijft dan wakker.

## Delen met iemand (makkelijkste manier)

1. Open de QR-code (via `login.bat`, of open je online pagina).
2. Tik op **Deel** (of kopieer de `Deellink` uit het venster van `login.bat`).
3. Stuur die link via WhatsApp naar wie toegang moet krijgen. Diegene opent de
   link en ziet meteen de draaiende QR-code – zonder in te loggen of iets te
   installeren.

Welke link krijg je?

- Vanaf je online pagina (`https://kevin3135.github.io/basicfit-qr/`) is de
  Deel-link je eigen adres: `https://kevin3135.github.io/basicfit-qr/#c=V012345678&d=…`.
- Open je `index.html` lokaal vanaf je computer (`file://`), dan is de Deel-link
  een link naar de online generator `https://kurbutoke.github.io/Basic/?card=…&device=…`
  met jouw gegevens erin.
- `login.bat` print tegenwoordig de eerstgenoemde link (jouw eigen GitHub-pagina).

Let op:

- De deel-link bevat je **pasnummer en device-ID**. Iedereen met de link kan
  codes maken; deel hem dus alleen met wie je toegang wilt geven.
- De ontvanger gebruikt hetzelfde device-ID. Meerdere toestellen kunnen daarmee
  naast elkaar codes maken, zolang het device-ID op je account niet verandert.
- Link "intrekken": zorg dat je device-ID wisselt (bijv. QR opnieuw activeren in
  de officiële app op een ander toestel) en stuur een nieuwe link.

## Hoe de code werkt

De QR bevat:

```
GM2:<pasnummer>:<guid>:<unix-tijd in seconden>:<hash>
```

- `guid`: 3 willekeurige tekens, **vast voor de QR-sessie** (net als in de
  officiële app: één guid per keer dat je de QR opent; alleen de tijd en hash
  veranderen bij elke verversing). Basic-Fit gebruikt letters (`A–Z`) als je
  online bent en cijfers (`0–9`) offline (`use_offline_guid`). De generator doet
  dat automatisch; in **Geavanceerd** kun je het forceren.
- `hash`: de **laatste 8 tekens** van
  `SHA-256(pasnummer + guid + tijd + deviceId)`, in hoofdletters (hex).
- De tijd is `nu − 3 seconden` (net als de nieuwste Basic-FOSS-app; de officiële
  app gebruikt de servertijd); aan te passen via **Tijdcorrectie** in Geavanceerd.
- Vernieuwen: elke 5000 ms; foutcorrectie `M`. De officiële app gebruikt
  momenteel 10000 ms (Remote Config `qr_code_configuration.refreshTime`) en
  dezelfde vaste guid per scherm.

Getest:

- Hash-testvectoren uit de Basic-FOSS-documentatie kloppen, bijv.
  `V012345678`, guid `QVV`, tijd `1762457893`, deviceId
  `3da383d35b560fbc4749f8e6a28d29cdac3d` → hash `A8B89BAA`
  → `GM2:V012345678:QVV:1762457893:A8B89BAA`.
- De gerenderde QR is met OpenCV gedecodeerd en gaf exact de payload terug.

## Device-ID: waarom de helper, en als de QR niet werkt

De oude truc (device-ID uit de login-URL vissen) werkt sinds 2026 niet meer: de
login-URL bevat alleen nog `card-Number`. De nieuwste Basic-Fit-app (1.102.1) maakt
een eigen toestel-ID (`J` + 36 hex) en stuurt die als headers `Device-Id` en
`Secure-Device-Id` mee naar `/api/member/info`. De helper doet hetzelfde als de
open-source app **Basic-FOSS** (peildatum nov 2026).

**Belangrijk (zo werkt QR-toegang echt):** Basic-Fit geeft pas QR-toegang
(`"hasQrAccess": true`, `"shouldSwap": false`) als jouw device-ID als het actieve
QR-toestel staat. De officiële app doet daarvoor bij "Activeer QR-code" een
`POST /api/member/deviceInfo` met het device-ID. De helper doet dat nu ook
automatisch zodra Basic-Fit zegt dat de QR-toegang nog niet actief is. Hij laat
in het venster zien:

```
QR-toegang : actief (zojuist geactiveerd)
qrState    : {"hasQrAccess": true, "shouldSwap": false, ...}
```

Als `QR-toegang` op `actief` staat, werkt de generator (en de Deel-link).

Let op: Basic-Fit koppelt je QR aan **één actief toestel-ID** en beperkt het
aantal toestelwissels (genoemd wordt 2 per 6 maanden). Gebruik daarom één van
de twee als je QR:

- **De generator** (webapp/Deel-link) → laat de officiële app met rust. Druk je
  in de officiële app toch op **Activeer QR-code** (of "Apparaat wijzigen"),
  dan kiest Basic-Fit weer je telefoon als actief toestel en doet de generator
  het niet meer. Oplossing: dubbelklik opnieuw op `login.bat` (of run
  `python haal_gegevens_op.py --opnieuw`); de helper zet het device-ID van de
  generator dan automatisch terug.
- **De officiële app** → dan heeft de generator een ander device-ID nodig; draai
  `login.bat` opnieuw en deel de nieuwe Deel-link.

Als de QR bij de poort niet werkt:

1. **Klok**: zet op je telefoon "tijd automatisch" aan. De code bevat de tijd.
2. **Status controleren**: draai `python haal_gegevens_op.py --opnieuw` (gebruikt
   je opgeslagen refresh-token, je hoeft niet opnieuw in te loggen). Kijk of
   `QR-toegang` op `actief` staat. Staat er `NIET actief`, dan laat de helper
   hierboven zien wat je moet doen (meestal: officiële app → QR-icoon → oud
   toestel verwijderen via My Basic-Fit → daarna opnieuw `--opnieuw`).
3. **Geavanceerd**: probeer Tijdcorrectie `0` en/of Code-tekens `letters` of
   `cijfers`.
4. Werkt het token vernieuwen niet meer (`--opnieuw`): log gewoon opnieuw in met
   `login.bat`.

`gegevens.json` bevat je tokens en ID's; deel dit bestand niet. De generator
verstuurt zelf niets: de QR wordt volledig in je browser berekend.

## Spelregels en risico

- Je lidmaatschap, QR-code en pas zijn **persoonlijk en niet overdraagbaar**
  (algemene voorwaarden Basic-Fit). Een ander laten inloggen of je QR/pas geven
  mag officieel niet.
- Boete bij constatering: waarde van een dagpas + € 5 administratiekosten; bij
  herhaling kan het lidmaatschap worden beëindigd. Bij de poortjes hangen camera's
  (onder meer tegen "meelopen").
- Basic-Fit heeft limieten: maximaal aantal scans per dag, een wachttijd tussen
  club verlaten en opnieuw binnenkomen, en beperkt toestelwissels.
- Onofficieel hulpmiddel, niet verbonden aan Basic-Fit. Gebruik op eigen risico.

## Optioneel / onderhoud

- `index.html` is één zelfstandig bestand (de QR-encoder van Kazuhiko Arase, MIT,
  en SHA-256 zitten erin). Je kunt het los openen, mailen of hosten.
- Pas je `index.html` aan terwijl je hem host? Verhoog dan `CACHE` in `sw.js`
  (bijv. naar `bfqr-v2`), zodat de offline-cache ververst.
- `--geen-browser` bij de helper: niet automatisch `index.html` openen.
- `--device-id <id>`: forceer een bestaand device-ID (bijv. dat van je officiële app).
