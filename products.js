// ============================================================================
//  BORISS WUNSCHLISTE  –  hier trägst du deine Produkte ein
// ============================================================================
//
//  So geht's:
//  1. Ein Produkt ist ein Block aus { ... }, der mit einem Komma endet.
//  2. Kopiere einen Platzhalter-Block und ändere die Werte.
//  3. Jedes Produkt braucht eine eigene "id" (nur Kleinbuchstaben, Zahlen
//     und Bindestriche, z. B. "meine-maus"). Die id ist der Schlüssel für die
//     Reservierung: Ändere sie nicht, wenn das Produkt schon reserviert ist.
//  4. Das Bild kommt in den Ordner "images/" und wird hier als
//     "images/dateiname.jpg" eingetragen.
//  5. Platzhalter einfach löschen (inklusive der geschweiften Klammern und
//     des Kommas dahinter) oder durch eigene Produkte ersetzen.
//
//  Wichtig: Nach dem Speichern auf GitHub hochladen. Fertig.
// ============================================================================

export const PRODUCTS = [

  // --------------------------------------------------------------------------
  //  Echtes Produkt 1
  // --------------------------------------------------------------------------
  {
    id: "fifine-am8",
    name: "Fifine AM8 ProT inkl. RGB Mikrofonarm (Schwarz)",
    price: "78,90 €",
    shop: "Galaxus",
    link: "https://www.galaxus.de/de/s1/product/fifine-am8-prot-inkl-rgb-mikrofonarm-mikrofon-65708660",
    image: "images/fifine-am8.jpeg",
    description: "USB + XLR, 48 kHz, Niere, mit RGB-Mikrofonarm",
    placeholder: false, // false = echtes Produkt
  },

  // --------------------------------------------------------------------------
  //  Echtes Produkt 2
  // --------------------------------------------------------------------------
  {
    id: "keychron-v1-ultra",
    name: "KEYCHRON V1 Ultra 8K, RGB, Hot-Swap, 75 %, DE-Layout, Schwarz",
    price: "134,99 €",
    shop: "Saturn",
    link: "https://www.saturn.de/de/product/_keychron-v1-ultra-8k-rgb-hot-swap-75-percent-de-layout-tastatur-keine-schwarz-3061780.html",
    image: "images/keychron-v1-ultra.jpg",
    description: "8000 Hz Polling, 2,4 GHz / Bluetooth / USB-C, Hot-Swap, QMK",
    placeholder: false,
  },

  // --------------------------------------------------------------------------
  //  Echtes Produkt 3
  // --------------------------------------------------------------------------
  {
    id: "ucomen-steckdosenleiste",
    name: "UCOMEN 10-fach Steckdosenleiste mit USB-C PD 20W",
    price: "30,59 €",
    shop: "Amazon",
    link: "https://www.amazon.de/dp/B0C58S9Y81",
    image: "images/ucomen-steckdosenleiste.jpg",
    description: "10 Steckdosen, 2× USB-A + USB-C 20 W, Überspannungsschutz, TÜV/GS, Schalter, 1,5 m Kabel",
    placeholder: false,
  },

  // --------------------------------------------------------------------------
  //  Echtes Produkt 4
  // --------------------------------------------------------------------------
  {
    id: "tp-link-uh700",
    name: "TP-Link UH700 USB 3.0 Hub",
    price: "25,16 €",
    shop: "Amazon",
    link: "https://www.amazon.de/dp/B00LI4O9EA",
    image: "images/tp-link-uh700.jpg",
    description: "7 USB-3.0-Ports, 5 Gbit/s, eigenes Netzteil, Ein/Aus-Schalter",
    placeholder: false,
  },

  // ==========================================================================
  //  PLATZHALTER – diese 3 Einträge sind Beispiele. Einfach ersetzen!
  //  (Der Hinweis "Platzhalter" auf der Karte verschwindet, sobald
  //   placeholder: false gesetzt oder die Zeile gelöscht wird.)
  // ==========================================================================

  // --- PLATZHALTER 1 ---------------------------------------------------------
  {
    id: "platzhalter-1",
    name: "Dein Wunschprodukt 1",
    price: "0,00 €",
    shop: "Beispiel-Shop",
    link: "https://example.com",
    image: "images/platzhalter.svg",
    description: "Kurze Beschreibung – hier steht später, was das Produkt kann.",
    placeholder: true, // true = zeigt das Schild "Platzhalter"
  },

  // --- PLATZHALTER 2 ---------------------------------------------------------
  {
    id: "platzhalter-2",
    name: "Dein Wunschprodukt 2",
    price: "0,00 €",
    shop: "Beispiel-Shop",
    link: "https://example.com",
    image: "images/platzhalter.svg",
    description: "Kurze Beschreibung – hier steht später, was das Produkt kann.",
    placeholder: true,
  },

  // --- PLATZHALTER 3 ---------------------------------------------------------
  {
    id: "platzhalter-3",
    name: "Dein Wunschprodukt 3",
    price: "0,00 €",
    shop: "Beispiel-Shop",
    link: "https://example.com",
    image: "images/platzhalter.svg",
    description: "Kurze Beschreibung – hier steht später, was das Produkt kann.",
    placeholder: true,
  },

];
