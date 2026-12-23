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

- `guid`: 3 willekeurige tekens. Basic-Fit gebruikt letters (`A–Z`) als je online
  bent en cijfers (`0–9`) offline (`use_offline_guid`). De generator doet dat
  automatisch; in **Geavanceerd** kun je het forceren.
- `hash`: de **laatste 8 tekens** van
  `SHA-256(pasnummer + guid + tijd + deviceId)`, in hoofdletters (hex).
- De tijd is `nu − 3 seconden` (net als de nieuwste Basic-FOSS-app); aan te passen
  via **Tijdcorrectie** in Geavanceerd.
- Vernieuwen: elke 5000 ms; foutcorrectie `M`.

Getest:

- Hash-testvectoren uit de Basic-FOSS-documentatie kloppen, bijv.
  `V012345678`, guid `QVV`, tijd `1762457893`, deviceId
  `3da383d35b560fbc4749f8e6a28d29cdac3d` → hash `A8B89BAA`
  → `GM2:V012345678:QVV:1762457893:A8B89BAA`.
- De gerenderde QR is met OpenCV gedecodeerd en gaf exact de payload terug.

## Device-ID: waarom de helper, en als de QR niet werkt

De oude truc (device-ID uit de login-URL vissen) werkt sinds 2026 niet meer: de
login-URL bevat alleen nog `card-Number`. De nieuwste Basic-Fit-app (1.100) maakt
een eigen toestel-ID (`J` + 36 hex) en stuurt die als headers `Device-Id` en
`Secure-Device-Id` mee naar `/api/member/info`. De helper doet hetzelfde als de
open-source app **Basic-FOSS** (peildatum nov 2026) en gebruikt daarna dat ID
(of het ID dat de server noemt als er nog gewisseld moet worden).

Let op: Basic-Fit koppelt je QR aan **één actief toestel-ID** en beperkt het
aantal toestelwissels (genoemd wordt 2 per 6 maanden). Als je de officiële app en
de generator door elkaar gebruikt, kan een van de twee om een wissel vragen.
Test het een keer rustig in de club (neem je telefoon mee als back-up).

Als de QR bij de poort niet werkt:

1. **Klok**: zet op je telefoon "tijd automatisch" aan. De code bevat de tijd.
2. **Geavanceerd**: probeer Tijdcorrectie `0` en/of Code-tekens `letters` of `cijfers`.
3. **qrState bekijken**: draai `python haal_gegevens_op.py --opnieuw` (gebruikt je
   opgeslagen refresh-token, je hoeft niet opnieuw in te loggen). Kijk naar de
   regels `qrState` en `Device-ID volgens server`.
   - Staat er `shouldSwap: true`, open dan één keer de officiële app (laat daar je
     QR zien) en draai daarna opnieuw `--opnieuw`.
   - Blijft het misgaan: geef het device-ID van je officiële app mee:
     `python haal_gegevens_op.py --device-id <id>` (of vul het handmatig in bij
     Geavanceerd/het formulier).
4. **Officiële app als ijkpunt**: werkt de QR daar wel? Dan is je lidmaatschap en
   QR-toegang in orde en zit het verschil in het device-ID.
5. Werkt het token vernieuwen niet meer (`--opnieuw`): log gewoon opnieuw in met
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
