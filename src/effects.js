// Effekte beim Reservieren und Freigeben:
// Laser-Sweep, Partikel, Karten-Blitz und ein optionaler, kurzer Sound.

const fxLayer = document.getElementById("fx");

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Heller Laserstrahl, der einmal quer über die Karte fährt. */
export function laserSweep(card) {
  if (prefersReducedMotion()) return;
  const laser = card.querySelector(".face.front .laser");
  if (!laser) return;
  laser.animate(
    [
      { transform: "translateX(-180%) skewX(-18deg)", opacity: 0 },
      { opacity: 1, offset: 0.12 },
      { opacity: 1, offset: 0.82 },
      { transform: "translateX(330%) skewX(-18deg)", opacity: 0 },
    ],
    { duration: 620, easing: "cubic-bezier(.3,.1,.2,1)" }
  );
}

/** Kurzer Rahmen-Blitz auf der Karte. */
export function flashCard(card, kind = "reserve") {
  if (
    !card ||
    (kind === "reserve" && card.dataset.flashing === "reserve") ||
    (kind === "release" && card.dataset.flashing === "release")
  ) {
    return;
  }
  card.dataset.flashing = kind;
  const selector = kind === "release" ? ".face.back .flash" : ".face.front .flash";
  const flash = card.querySelector(selector);
  if (flash && !prefersReducedMotion()) {
    flash.animate(
      [
        { opacity: 0 },
        { opacity: 0.95, offset: 0.25 },
        { opacity: 0 },
      ],
      { duration: 820, delay: 140, easing: "ease-out" }
    );
  }
  setTimeout(() => {
    if (card.dataset.flashing === kind) delete card.dataset.flashing;
  }, 1000);
}

const RESERVE_COLORS = ["#ff7a3a", "#ffd2b8", "#ffffff", "#ffb069", "#5fe3b6"];
const RELEASE_COLORS = ["#5fe3b6", "#bff5e3", "#ffffff", "#8fe9cd"];

/** Partikel, die von einem Punkt aus auseinanderfliegen. */
export function burst(x, y, { count = 24, colors = RESERVE_COLORS } = {}) {
  if (prefersReducedMotion() || !fxLayer) return;

  for (let i = 0; i < count; i += 1) {
    const particle = document.createElement("span");
    const streak = Math.random() < 0.3;
    const size = 3 + Math.random() * 5;

    particle.className = streak ? "particle is-streak" : "particle";
    particle.style.width = `${streak ? size * 3.6 : size}px`;
    particle.style.height = `${streak ? 2 : size}px`;
    particle.style.background = colors[i % colors.length];
    if (streak) particle.style.transform = `rotate(${Math.random() * 360}deg)`;
    fxLayer.appendChild(particle);

    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.55;
    const distance = 55 + Math.random() * 115;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance - 18;
    const spin = streak ? ` rotate(${Math.random() * 220 - 110}deg)` : "";

    const animation = particle.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1 },
        { transform: `translate(${x + dx}px, ${y + dy}px) scale(.2)${spin}`, opacity: 0 },
      ],
      { duration: 640 + Math.random() * 420, easing: "cubic-bezier(.15,.7,.3,1)" }
    );
    animation.onfinish = () => particle.remove();
    animation.oncancel = () => particle.remove();
  }
}

export function celebrate(kind, x, y) {
  if (kind === "release") burst(x, y, { count: 18, colors: RELEASE_COLORS });
  else burst(x, y, { count: 26, colors: RESERVE_COLORS });
}

/* -------------------------------------------------------------------------- */
/*  Optionaler Sound (standardmäßig aus, nur nach Klick auf "Ton")             */
/* -------------------------------------------------------------------------- */

let audioContext = null;

function getAudioContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  return audioContext;
}

function tone(ctx, { from, to, start = 0, duration = 0.3, type = "sine", volume = 0.07 }) {
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.03);
}

export function playSound(kind) {
  let ctx;
  try {
    ctx = getAudioContext();
  } catch {
    return;
  }
  if (!ctx) return;

  if (kind === "reserve") {
    tone(ctx, { from: 220, to: 880, duration: 0.32, type: "sine", volume: 0.07 });
    tone(ctx, { from: 1320, to: 1760, start: 0.16, duration: 0.22, type: "triangle", volume: 0.045 });
  } else if (kind === "release") {
    tone(ctx, { from: 760, to: 260, duration: 0.24, type: "sine", volume: 0.06 });
  } else if (kind === "enable") {
    tone(ctx, { from: 660, to: 990, duration: 0.14, type: "sine", volume: 0.04 });
  }
}
