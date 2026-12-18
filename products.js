// ============================================================================
//  BORIS WUNSCHLISTE  –  hier trägst du deine Produkte ein
// ============================================================================
//
//  So geht's:
//  1. Ein Produkt ist ein Block aus { ... }, der mit einem Komma endet.
//  2. Neues Produkt: Kopiere einen bestehenden Block, füge ihn unten in die
//     Liste ein und ändere die Werte.
//  3. Jedes Produkt braucht eine eigene "id" (nur Kleinbuchstaben, Zahlen
//     und Bindestriche, z. B. "meine-maus"). Die id ist der Schlüssel für die
//     Reservierung: Ändere sie nicht, wenn das Produkt schon reserviert ist.
//  4. Das Bild kommt in den Ordner "images/" und wird hier als
//     "images/dateiname.jpg" eingetragen.
//  5. Produkt entfernen: den ganzen Block von { bis }, löschen.
//
//  Wichtig: Nach dem Speichern auf GitHub hochladen. Fertig.
// ============================================================================

export const PRODUCTS = [

  // --------------------------------------------------------------------------
  //  Produkt 1
  // --------------------------------------------------------------------------
  {
    id: "fifine-am8",
    name: "Fifine AM8 ProT inkl. RGB Mikrofonarm (Schwarz)",
    price: "78,90 €",
    shop: "Galaxus",
    link: "https://www.galaxus.de/de/s1/product/fifine-am8-prot-inkl-rgb-mikrofonarm-mikrofon-65708660",
    image: "images/fifine-am8.jpeg",
    description: "USB + XLR, 48 kHz, Niere, mit RGB-Mikrofonarm",
  },

  // --------------------------------------------------------------------------
  //  Produkt 2
  // --------------------------------------------------------------------------
  {
    id: "keychron-v1-ultra",
    name: "KEYCHRON V1 Ultra 8K, RGB, Hot-Swap, 75 %, DE-Layout, Schwarz",
    price: "111,00 €",
    shop: "Saturn",
    link: "https://www.saturn.de/de/product/_keychron-v1-ultra-8k-rgb-hot-swap-75-percent-de-layout-tastatur-keine-schwarz-3061780.html",
    image: "images/keychron-v1-ultra.jpg",
    description: "8000 Hz Polling, 2,4 GHz / Bluetooth / USB-C, Hot-Swap, QMK",
  },

  // --------------------------------------------------------------------------
  //  Produkt 3
  // --------------------------------------------------------------------------
  {
    id: "ucomen-steckdosenleiste",
    name: "UCOMEN 10-fach Steckdosenleiste mit USB-C PD 20W",
    price: "28,99 €",
    shop: "Amazon",
    link: "https://www.amazon.de/dp/B0C58S9Y81",
    image: "images/ucomen-steckdosenleiste.jpg",
    description: "10 Steckdosen, 2× USB-A + USB-C 20 W, Überspannungsschutz, TÜV/GS, Schalter, 1,5 m Kabel",
  },

  // --------------------------------------------------------------------------
  //  Produkt 4
  // --------------------------------------------------------------------------
  {
    id: "tp-link-uh700",
    name: "TP-Link UH700 USB 3.0 Hub",
    price: "21,14 €",
    shop: "Amazon",
    link: "https://www.amazon.de/dp/B00LI4O9EA",
    image: "images/tp-link-uh700.jpg",
    description: "7 USB-3.0-Ports, 5 Gbit/s, eigenes Netzteil, Ein/Aus-Schalter",
  },

  // --------------------------------------------------------------------------
  //  Produkt 5
  // --------------------------------------------------------------------------
  {
    id: "monemey-led-27",
    name: "Monemey LED TV Hintergrundbeleuchtung 27 Zoll (4 LED-Streifen)",
    price: "25,99 €",
    shop: "Amazon",
    link: "https://www.amazon.de/dp/B0FVLYJ6X7",
    image: "images/monemey-led.jpg",
    description: "RGBIC, synchron mit Bildschirmfarbe und Musik, 4 LED-Streifen für 27-Zoll-Bildschirme, Klebemontage",
    placeholder: false,
  },

];
