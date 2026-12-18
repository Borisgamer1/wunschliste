import { PRODUCTS } from "../products.js";
import { fetchReservations, release as releaseRemote, reserve as reserveRemote, POLL_MS } from "./storage.js";
import { startStarfield } from "./starfield.js";
import { celebrate, flashCard, laserSweep, playSound, prefersReducedMotion } from "./effects.js";
import { initMotion, attachTilt } from "./motion.js";

/* -------------------------------------------------------------------------- */
/*  Grundeinstellungen                                                        */
/* -------------------------------------------------------------------------- */

const CACHE_KEY = "wunschliste:cache:v1";
const NAME_KEY = "wunschliste:name";
const MINE_KEY = "wunschliste:mine";
const SOUND_KEY = "wunschliste:sound";

const OFFLINE_RETRY_MS = 15000;
const SVG_NS = "http://www.w3.org/2000/svg";
const IDS = PRODUCTS.map((product) => product.id);

// Jede Karte bekommt ihre eigene Neonfarbe.
const ACCENTS = ["#ff7a3a", "#a78bfa", "#22d3ee", "#5cff9d", "#ff4fd8"];

const ICONS = {
  arrowUpRight:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16 16 8M9 8h7v7"/></svg>',
  checkCircle:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/></svg>',
  orbitCheck: `
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle class="orbit-ring" cx="60" cy="60" r="54"/>
      <circle class="orbit-dash" cx="60" cy="60" r="43"/>
      <path class="orbit-check" d="M39 61.5 53 75l28-31"/>
    </svg>`,
};

/* -------------------------------------------------------------------------- */
/*  DOM-Referenzen                                                            */
/* -------------------------------------------------------------------------- */

const $ = (id) => document.getElementById(id);

const grid = $("grid");
const summary = $("summary");
const dialCount = $("dial-count");
const dialBlips = $("dial-blips");
const standCount = $("stand-count");
const progress = $("progress");
const progressFill = $("progress-fill");
const statusList = $("status-list");
const heroStatus = $("hero-status");
const syncStatus = $("sync-status");
const syncLabel = $("sync-label");
const notice = $("notice");
const noticeText = $("notice-text");
const retryButton = $("retry-button");
const soundToggle = $("sound-toggle");
const soundLabel = $("sound-label");
const toastEl = $("toast");
const nameDialog = $("name-dialog");
const nameForm = $("name-form");
const nameInput = $("name-input");
const nameCancel = $("name-cancel");
const releaseDialog = $("release-dialog");
const releaseForm = $("release-form");
const releaseText = $("release-text");
const releaseCancel = $("release-cancel");

/* -------------------------------------------------------------------------- */
/*  Zustand                                                                   */
/* -------------------------------------------------------------------------- */

/** @type {Record<string, {by: string, at: number} | undefined>} */
const reservations = {};
const cards = new Map(); // id -> { article, refs }
const statusRows = new Map(); // id -> li
const busy = new Set(); // ids mit laufender Reservierung/Freigabe

const ui = {
  status: "connecting", // "connecting" | "online" | "offline"
  lastSync: 0,
  sound: false,
};

let currentReservedIds = new Set();
let shownCount = 0;
let countRaf = 0;
let pendingReserveId = null;
let pendingReleaseId = null;
let refreshPromise = null;
let toastTimer = 0;
let motion = null;

/* -------------------------------------------------------------------------- */
/*  Kleine Helfer                                                            */
/* -------------------------------------------------------------------------- */

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Privater Modus oder voller Speicher – die Seite funktioniert trotzdem. */
  }
}

function cleanName(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 24);
}

function getMine() {
  const stored = readStore(MINE_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

function addMine(id) {
  const mine = new Set(getMine());
  mine.add(id);
  writeStore(MINE_KEY, [...mine]);
}

function removeMine(id) {
  writeStore(MINE_KEY, getMine().filter((entry) => entry !== id));
}

function accentFor(id) {
  const index = IDS.indexOf(id);
  return ACCENTS[(index < 0 ? 0 : index) % ACCENTS.length];
}

function reservedCount() {
  return IDS.filter((id) => reservations[id]).length;
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 3200);
}

function byLine(id, reservation) {
  const mine = getMine().includes(id);
  if (reservation.by) return mine ? `Von dir, ${reservation.by}` : `Von ${reservation.by}`;
  return mine ? "Von dir" : "Ohne Namen reserviert";
}

/* -------------------------------------------------------------------------- */
/*  Karten aufbauen                                                           */
/* -------------------------------------------------------------------------- */

function makeShopLink(product, className) {
  const link = make("a", className);
  link.href = product.link;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.innerHTML = `<span>Zum Shop</span>${ICONS.arrowUpRight}`;
  link.setAttribute("aria-label", `Zum Shop: ${product.name} (öffnet in neuem Tab)`);
  return link;
}

function buildCard(product, index) {
  const accent = ACCENTS[index % ACCENTS.length];

  const article = make("article", "card reveal");
  article.dataset.id = product.id;
  article.dataset.state = "free";
  article.style.setProperty("--i", String(index));
  article.style.setProperty("--d", String(index));
  article.style.setProperty("--accent", accent);

  /* ---- Vorderseite ---- */
  const front = make("div", "face front");

  const media = make("div", "card-media");
  const img = document.createElement("img");
  img.className = "card-img";
  img.src = product.image;
  img.alt = product.name;
  img.decoding = "async";
  img.loading = index < 3 ? "eager" : "lazy";
  img.addEventListener("error", () => {
    img.classList.add("is-missing");
    media.classList.add("is-missing");
  });
  media.append(img);

  const content = make("div", "card-content");
  const meta = make("div", "card-meta");
  meta.append(make("span", "card-shop", product.shop), make("span", "card-price", product.price));
  const name = make("h3", "card-name", product.name);
  const desc = make("p", "card-desc", product.description);

  const actions = make("div", "card-actions");
  const reserveBtn = make("button", "btn btn-primary btn-reserve", "Reservieren");
  reserveBtn.type = "button";
  reserveBtn.addEventListener("click", () => openReserveDialog(product.id));
  actions.append(reserveBtn, makeShopLink(product, "btn btn-outline btn-shop"));

  content.append(meta, name, desc, actions);
  front.append(media, content, make("div", "laser"), make("div", "flash"));

  /* ---- Rückseite ---- */
  const back = make("div", "face back");
  const backInner = make("div", "back-inner");

  const kicker = make("p", "back-kicker");
  kicker.innerHTML = `${ICONS.checkCircle}<span>Für Boris reserviert</span>`;

  const backTitle = make("p", "back-title", "Reserviert");
  const backBy = make("p", "back-by");
  const backOrbit = make("div", "back-orbit");
  backOrbit.setAttribute("aria-hidden", "true");
  backOrbit.innerHTML = ICONS.orbitCheck;
  const backName = make("p", "back-name", product.name);

  const backActions = make("div", "card-actions");
  const releaseBtn = make("button", "btn btn-mint btn-release", "Freigeben");
  releaseBtn.type = "button";
  releaseBtn.addEventListener("click", () => openReleaseDialog(product.id));
  backActions.append(releaseBtn, makeShopLink(product, "btn btn-outline btn-shop"));

  backInner.append(kicker, backTitle, backBy, backOrbit, backName, backActions);
  back.append(backInner, make("div", "flash"));

  const flip = make("div", "card-flip");
  flip.append(front, back);
  const tilt = make("div", "card-tilt");
  tilt.append(flip);
  article.append(tilt);

  return { article, refs: { reserveBtn, releaseBtn, backBy } };
}

function buildStatusList() {
  PRODUCTS.forEach((product, index) => {
    const row = make("li", "status-row reveal");
    row.dataset.id = product.id;
    row.style.setProperty("--accent", ACCENTS[index % ACCENTS.length]);
    row.style.setProperty("--d", String(index));
    row.tabIndex = 0;
    row.setAttribute("role", "button");
    row.setAttribute("aria-label", `${product.name}: zum Produkt springen`);

    const dot = make("span", "status-dot");
    dot.setAttribute("aria-hidden", "true");
    const name = make("span", "status-name", product.name);
    const price = make("span", "status-price", product.price);
    const state = make("span", "status-state", "Frei");
    row.append(dot, name, price, state);

    const jump = () => {
      const entry = cards.get(product.id);
      if (!entry) return;
      entry.article.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "center",
      });
    };
    row.addEventListener("click", jump);
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        jump();
      }
    });

    statusRows.set(product.id, row);
    statusList.append(row);
    if (motion) motion.observeReveal(row);
  });
}

/* -------------------------------------------------------------------------- */
/*  Anzeige aktualisieren                                                     */
/* -------------------------------------------------------------------------- */

function paintCard(id, reservation) {
  const entry = cards.get(id);
  if (!entry) return;
  entry.article.dataset.state = reservation ? "reserved" : "free";
  if (reservation) entry.refs.backBy.textContent = byLine(id, reservation);
  const offline = ui.status === "offline";
  entry.refs.reserveBtn.disabled = offline;
  entry.refs.releaseBtn.disabled = offline;
}

function updateSummary() {
  const total = PRODUCTS.length;
  const count = reservedCount();
  if (ui.status === "online") {
    summary.textContent = `${count} von ${total} reserviert`;
  } else if (ui.status === "offline") {
    summary.textContent = ui.lastSync ? `Zuletzt gesehen: ${count} von ${total}` : "Keine Verbindung";
  } else {
    summary.textContent = ui.lastSync ? `${count} von ${total} reserviert` : "Wird geladen…";
  }
  if (heroStatus) {
    heroStatus.textContent =
      ui.status === "offline"
        ? `${total} Wünsche · gerade offline`
        : `${total} Wünsche · ${count} von ${total} reserviert`;
  }
}

function animateCount(to) {
  const total = PRODUCTS.length;
  const from = shownCount;
  if (from === to || prefersReducedMotion()) {
    shownCount = to;
    dialCount.textContent = `${to}/${total}`;
    standCount.textContent = `${to}/${total}`;
    return;
  }
  cancelAnimationFrame(countRaf);
  const start = performance.now();
  const duration = 520;
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const value = Math.round(from + (to - from) * eased);
    dialCount.textContent = `${value}/${total}`;
    standCount.textContent = `${value}/${total}`;
    if (t < 1) countRaf = requestAnimationFrame(step);
    else shownCount = to;
  };
  countRaf = requestAnimationFrame(step);
}

function updateDial() {
  const total = PRODUCTS.length;
  const reservedIds = IDS.filter((id) => reservations[id]);
  const previous = currentReservedIds;

  animateCount(reservedIds.length);

  progressFill.style.transform = `scaleX(${(reservedIds.length / total).toFixed(4)})`;
  progress.setAttribute("aria-valuemax", String(total));
  progress.setAttribute("aria-valuenow", String(reservedIds.length));

  for (const id of IDS) {
    const row = statusRows.get(id);
    if (!row) continue;
    const reservation = reservations[id];
    row.classList.toggle("is-reserved", Boolean(reservation));
    const state = row.querySelector(".status-state");
    if (state) {
      state.textContent = reservation
        ? reservation.by
          ? `Reserviert von ${reservation.by}`
          : "Reserviert"
        : "Frei";
    }
  }

  const fragment = document.createDocumentFragment();
  PRODUCTS.forEach((product, index) => {
    if (!reservations[product.id]) return;
    const angle = ((-90 + (360 / total) * index) * Math.PI) / 180;
    const blip = document.createElementNS(SVG_NS, "circle");
    blip.setAttribute("cx", (160 + Math.cos(angle) * 112).toFixed(2));
    blip.setAttribute("cy", (160 + Math.sin(angle) * 112).toFixed(2));
    blip.setAttribute("r", "5.5");
    const isNew = previous.size > 0 && !previous.has(product.id);
    blip.setAttribute("class", isNew ? "dial-blip is-new" : "dial-blip");
    fragment.appendChild(blip);
  });
  dialBlips.replaceChildren(fragment);

  currentReservedIds = new Set(reservedIds);
}

function updateStatusUI(busyNow = false) {
  syncStatus.dataset.state = ui.status;
  syncStatus.classList.toggle("is-busy", busyNow);
  syncLabel.textContent =
    ui.status === "online" ? "Live" : ui.status === "offline" ? "Offline" : "Verbinde…";

  const offline = ui.status === "offline";
  notice.hidden = !offline;
  if (offline) {
    noticeText.textContent = ui.lastSync
      ? "Der Speicher ist gerade nicht erreichbar. Reservieren geht gerade nicht. Du siehst den zuletzt bekannten Stand."
      : "Der Speicher ist gerade nicht erreichbar. Reservieren geht gerade nicht.";
  }

  for (const id of IDS) {
    const entry = cards.get(id);
    if (!entry) continue;
    entry.refs.reserveBtn.disabled = offline;
    entry.refs.releaseBtn.disabled = offline;
  }
  updateSummary();
}

function saveCache() {
  const known = {};
  for (const id of IDS) if (reservations[id]) known[id] = reservations[id];
  writeStore(CACHE_KEY, { at: ui.lastSync || Date.now(), reservations: known });
}

/* -------------------------------------------------------------------------- */
/*  Mit dem Speicher sprechen                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Übernimmt einen neuen Stand vom Speicher.
 * "animate" sorgt für Blitz + Rückseite bei Änderungen, die von anderen Geräten kommen.
 */
function applyReservations(next, animate = false) {
  let changed = false;

  for (const id of IDS) {
    if (busy.has(id)) continue;
    const before = reservations[id] ?? null;
    const after = next[id] ?? null;
    const same =
      (before === null && after === null) ||
      (before !== null && after !== null && before.by === after.by && before.at === after.at);
    if (same) continue;

    changed = true;
    if (after) reservations[id] = after;
    else delete reservations[id];

    paintCard(id, after);
    if (animate && after) flashCard(cards.get(id).article, "remote");
  }

  if (!changed) return;
  saveCache();
  updateDial();
  updateSummary();
}

async function refresh({ manual = false } = {}) {
  if (refreshPromise) return refreshPromise;

  updateStatusUI(true);
  refreshPromise = (async () => {
    try {
      const result = await fetchReservations(IDS);
      ui.status = "online";
      ui.lastSync = Date.now();
      applyReservations(result, true);
    } catch {
      ui.status = "offline";
    } finally {
      refreshPromise = null;
      updateStatusUI(false);
      if (manual && ui.status === "online") toast("Stand aktualisiert.");
    }
  })();
  return refreshPromise;
}

/* -------------------------------------------------------------------------- */
/*  Reservieren                                                               */
/* -------------------------------------------------------------------------- */

function openReserveDialog(id) {
  if (busy.has(id)) return;
  if (ui.status === "offline") {
    toast("Speicher nicht erreichbar. Bitte gleich nochmal probieren.");
    return;
  }
  if (reservations[id]) {
    paintCard(id, reservations[id]);
    toast(reservations[id].by ? `Schon reserviert von ${reservations[id].by}.` : "Schon reserviert.");
    return;
  }
  pendingReserveId = id;
  nameDialog.returnValue = "";
  nameInput.value = readStore(NAME_KEY, "");
  nameDialog.showModal();
  // Auf Handys kein Tastatur-Sprung: Fokus nur auf Geräten mit Maus.
  if (window.matchMedia("(pointer: fine)").matches) {
    setTimeout(() => nameInput.focus(), 40);
  }
}

async function doReserve(id, rawName) {
  if (busy.has(id) || !cards.has(id)) return;
  const name = cleanName(rawName);
  const card = cards.get(id).article;

  busy.add(id);
  try {
    const result = await reserveRemote(id, name);

    if (!result.ok) {
      const taken = result.takenBy ?? { by: "", at: Date.now() };
      reservations[id] = taken;
      paintCard(id, taken);
      ui.status = "online";
      ui.lastSync = Date.now();
      updateStatusUI(false);
      updateDial();
      flashCard(card, "remote");
      toast(taken.by ? `Schon reserviert von ${taken.by}.` : "Schon reserviert.");
      return;
    }

    const reservation = result.reservation;
    addMine(id);

    const rect = card.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * 0.4;

    ui.status = "online";
    ui.lastSync = Date.now();

    const apply = () => {
      reservations[id] = reservation;
      paintCard(id, reservation);
      updateStatusUI(false);
      updateDial();
      saveCache();
      celebrate("reserve", cx, cy, accentFor(id));
      flashCard(card, "reserve");
      if (ui.sound) playSound("reserve");
    };

    // Laser fährt über die Karte, dann dreht sie sich mit Funkenflug um.
    laserSweep(card);
    if (prefersReducedMotion()) apply();
    else setTimeout(apply, 170);

    toast(name ? `Reserviert. Danke, ${name}.` : "Reserviert.");
    await new Promise((resolve) => setTimeout(resolve, 220));
  } catch {
    ui.status = "offline";
    updateStatusUI(false);
    toast("Speicher nicht erreichbar. Nichts reserviert.");
  } finally {
    busy.delete(id);
  }
}

/* -------------------------------------------------------------------------- */
/*  Freigeben                                                                 */
/* -------------------------------------------------------------------------- */

function openReleaseDialog(id) {
  if (busy.has(id)) return;
  if (ui.status === "offline") {
    toast("Speicher nicht erreichbar. Bitte gleich nochmal probieren.");
    return;
  }
  const reservation = reservations[id];
  if (!reservation) return;

  pendingReleaseId = id;
  releaseDialog.returnValue = "";
  releaseText.textContent = reservation.by
    ? `Die Reservierung von ${reservation.by} wird aufgehoben. Danach kann jemand anders das Produkt reservieren.`
    : "Die Reservierung wird aufgehoben. Danach kann jemand anders das Produkt reservieren.";
  releaseDialog.showModal();
}

async function doRelease(id) {
  if (busy.has(id) || !cards.has(id) || !reservations[id]) return;
  const card = cards.get(id).article;
  busy.add(id);

  try {
    await releaseRemote(id);
  } catch {
    busy.delete(id);
    ui.status = "offline";
    updateStatusUI(false);
    toast("Speicher nicht erreichbar. Noch reserviert.");
    return;
  }

  removeMine(id);
  delete reservations[id];

  const rect = card.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height * 0.45;

  ui.status = "online";
  ui.lastSync = Date.now();
  paintCard(id, null);
  updateStatusUI(false);
  updateDial();
  saveCache();

  celebrate("release", cx, cy);
  if (ui.sound) playSound("release");
  toast("Wieder frei.");
  busy.delete(id);
}

/* -------------------------------------------------------------------------- */
/*  Sound-Schalter                                                            */
/* -------------------------------------------------------------------------- */

function paintSound() {
  soundToggle.setAttribute("aria-pressed", String(ui.sound));
  soundToggle.setAttribute("aria-label", ui.sound ? "Ton ausschalten" : "Ton einschalten");
  soundLabel.textContent = ui.sound ? "Ton an" : "Ton aus";
}

/* -------------------------------------------------------------------------- */
/*  Start                                                                     */
/* -------------------------------------------------------------------------- */

function init() {
  startStarfield($("stars"));
  motion = initMotion();

  buildStatusList();

  PRODUCTS.forEach((product, index) => {
    const built = buildCard(product, index);
    cards.set(product.id, built);
    grid.append(built.article);
    attachTilt(built.article);
    motion.observeReveal(built.article);
  });

  // Zuletzt bekannten Stand sofort anzeigen (falls vorhanden).
  const cached = readStore(CACHE_KEY, null);
  if (cached && cached.reservations && typeof cached.reservations === "object") {
    for (const id of IDS) {
      const value = cached.reservations[id];
      if (value && typeof value === "object") {
        reservations[id] = { by: cleanName(value.by), at: Number(value.at) || 0 };
      }
    }
    ui.lastSync = Number(cached.at) || 0;
  }

  for (const id of IDS) paintCard(id, reservations[id] ?? null);
  shownCount = reservedCount();
  updateDial();
  updateStatusUI(true);

  ui.sound = readStore(SOUND_KEY, false) === true;
  paintSound();

  /* ---- Ereignisse ---- */

  nameForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const id = pendingReserveId;
    const name = nameInput.value;
    pendingReserveId = null;
    nameDialog.close("confirm");
    if (!id) return;
    writeStore(NAME_KEY, cleanName(name));
    doReserve(id, name);
  });

  nameCancel.addEventListener("click", () => {
    pendingReserveId = null;
    nameDialog.close("cancel");
  });

  releaseForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const id = pendingReleaseId;
    pendingReleaseId = null;
    releaseDialog.close("confirm");
    if (id) doRelease(id);
  });

  releaseCancel.addEventListener("click", () => {
    pendingReleaseId = null;
    releaseDialog.close("cancel");
  });

  // Klick auf den dunklen Rand schließt den Dialog.
  for (const dialog of [nameDialog, releaseDialog]) {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close("cancel");
    });
    dialog.addEventListener("close", () => {
      if (dialog === nameDialog) {
        if (dialog.returnValue !== "confirm") pendingReserveId = null;
      } else if (dialog.returnValue !== "confirm") {
        pendingReleaseId = null;
      }
    });
  }

  soundToggle.addEventListener("click", () => {
    ui.sound = !ui.sound;
    writeStore(SOUND_KEY, ui.sound);
    paintSound();
    if (ui.sound) playSound("enable");
  });

  syncStatus.addEventListener("click", () => refresh({ manual: true }));
  retryButton.addEventListener("click", () => refresh({ manual: true }));

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refresh();
  });

  // Alle paar Sekunden abgleichen, solange die Seite sichtbar ist.
  let lastAttempt = Date.now();
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    if (ui.status === "offline" && Date.now() - lastAttempt < OFFLINE_RETRY_MS) return;
    lastAttempt = Date.now();
    refresh();
  }, POLL_MS);

  refresh();
}

init();
