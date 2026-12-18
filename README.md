# Boris Wunschliste

Eine fertige Wunschlisten-Seite für Boris: Freunde und Familie öffnen den Link, sehen alle Wünsche und reservieren, was sie schenken wollen. So wird nichts doppelt gekauft. Reservierungen sind auf allen Geräten sofort sichtbar.

**Live:** https://borisgamer1.github.io/wunschliste/

## Lokal starten

Voraussetzung: [Node.js](https://nodejs.org) (Version 18 oder neuer).

```bash
npm install
npm run dev
```

Dann im Browser öffnen: http://localhost:3000

Es gibt keine weiteren Abhängigkeiten, kein Build und kein Konto.

## Produkte ändern (ohne Programmierwissen)

Alle Produkte stehen in **einer** Datei: [`products.js`](./products.js).

So fügst du ein neues Produkt hinzu:

1. Öffne `products.js` auf GitHub und klicke auf den Stift (Edit).
2. Kopiere einen bestehenden Produkt-Block (von `{` bis `},`) und füge ihn unten in die Liste ein, vor der letzten eckigen Klammer `];`.
3. Ändere die Werte:

   ```js
   {
     id: "meine-maus",                       // neu und einmalig (Kleinbuchstaben, Zahlen, Bindestriche)
     name: "Logitech G Pro X Superlight 2",   // Produktname
     price: "119,00 €",                       // Preis
     shop: "Amazon",                          // Shop-Name
     link: "https://www.amazon.de/...",       // Shop-Link
     image: "images/meine-maus.jpg",          // Bild aus dem Ordner "images/"
     description: "Kabellos, 60 g, 8 kHz",    // kurze Beschreibung
   },
   ```

4. Bild hochladen: im GitHub-Ordner `images/` auf **Add file → Upload files** klicken und das Bild hochladen (z. B. `meine-maus.jpg`). Der Dateiname muss zu `image:` passen.
5. Unten auf **Commit changes** klicken. Nach etwa einer Minute ist die Seite aktualisiert.

**Wichtig:**

- Jedes Produkt braucht eine eigene `id`. Wer ein Produkt nur umbenennt, kann die `id` behalten. Wer ein schon reserviertes Produkt löscht und neu anlegt, sollte eine neue `id` nehmen, sonst bleibt die alte Reservierung daran hängen.
- Ein Produkt entfernen: den ganzen Block von `{` bis `},` löschen.
- Das Bild darf auch `.png`, `.webp` oder `.svg` sein.
- Jedes Produkt braucht ein Komma nach der schließenden Klammer `},` – nur der letzte Eintrag darf auch ohne Komma enden.

## Wie das Reservieren funktioniert

- Der Speicher ist **MantleDB** (`https://mantledb.sh`): kostenlos, ohne Anmeldung, ohne Schlüssel. Jedes Produkt hat dort einen eigenen Eintrag `wunsch-<id>` in einem Namespace. Die Seite liest den Stand alle 6 Sekunden (nur wenn der Tab sichtbar ist) und sofort beim Zurückkehren in den Tab.
- Beim Reservieren wird der Name optional abgefragt. Er wird nur für die Anzeige "Von …" gespeichert.
- Jede reservierte Karte kann wieder freigegeben werden (Knopf "Freigeben").
- Ist der Speicher nicht erreichbar, stürzt nichts ab: Die Seite zeigt den letzten bekannten Stand, oben erscheint ein Hinweis, und "Reservieren" bleibt deaktiviert, bis die Verbindung wieder steht.
- Ein Klick auf den Status oben rechts ("Live") aktualisiert sofort.

### Grenzen des kostenlosen Speichers

- Bis zu 100 Einträge, 64 KB pro Eintrag, 10.000 Anfragen pro 24 Stunden. Für eine Wunschliste mit ein paar Dutzend Gästen reicht das locker.
- Daten bleiben erhalten, bis du sie löschst.
- Der Namespace ist öffentlich (jeder mit dem Namen kann lesen und schreiben). Das ist für eine Wunschliste gewollt. Für ein neues Jahr / eine neue Liste: in `src/storage.js` den `NAMESPACE` in eine neue, einmalige Zeichenkette ändern (z. B. `boris-wunschliste-2027-x8k2p1`). Dann starten alle Reservierungen leer.

## Aufbau des Projekts

```
index.html            Seite (Kopf, Hero, Farbband, Reservierungsstand, Dialoge)
styles.css            Design, Animationen, Handy- und Desktop-Ansicht
products.js           ← deine Produktliste
images/               Produktbilder
fonts/                Schriften (lokal, keine externen Aufrufe)
src/app.js            Ablauf: Karten, Reservieren, Freigeben, Aktualisieren
src/storage.js        Speicher-Anbindung (MantleDB)
src/starfield.js      Sternenhintergrund mit Sternschnuppen
src/effects.js        Laser, Schockwellen, Funkenflug, Sound
src/motion.js         Scroll-Reveal, Parallax, 3D-Tilt der Karten
scripts/dev-server.mjs  kleiner lokaler Server für "npm run dev"
```

## Auf GitHub Pages veröffentlichen

Das Projekt liegt im Repo `Borisgamer1/wunschliste`. GitHub Pages ist auf Branch `main`, Ordner `/` eingestellt. Jeder Commit auf `main` ist nach kurzer Zeit live.

Neues Repo von Grund auf:

1. Neues öffentliches Repo `wunschliste` auf GitHub anlegen.
2. Alle Dateien hochladen (ohne `node_modules`).
3. **Settings → Pages → Source: Deploy from a branch → Branch: `main`, Ordner `/ (root)` → Save**.
4. Nach ein bis zwei Minuten ist die Seite unter `https://<dein-name>.github.io/wunschliste/` erreichbar.

## Schriften

- **Anybody** (Überschriften, Display) und **Instrument Sans** (Fließtext), beide unter der SIL Open Font License 1.1, lokal in `fonts/` eingebunden.
