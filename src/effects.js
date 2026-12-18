// Effekte beim Reservieren und Freigeben:
// Laser-Sweep, Schockwellen, Funkenflug, Karten-Blitz und ein optionaler Sound.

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
      { duration: 900, delay: 140, easing: "ease-out" }
    );
  }
  setTimeout(() => {
    if (card.dataset.flashing === kind) delete card.dataset.flashing;
  }, 1100);
}

/** Expandierender Neon-Ring um einen Punkt. */
export function shockwave(x, y, color = "#ffffff", size = 240) {
  if (prefersReducedMotion() || !fxLayer) return;
  const ring = document.createElement("span");
  ring.className = "shockwave";
  ring.style.setProperty("--sw", color);
  ring.style.width = `${size}px`;
  ring.style.height = `${size}px`;
  ring.style.left = `${x - size / 2}px`;
  ring.style.top = `${y - size / 2}px`;
  fxLayer.appendChild(ring);
  const animation = ring.animate(
    [
      { transform: "scale(.15)", opacity: 1 },
      { transform: "scale(1.9)", opacity: 0 },
    ],
    { duration: 780, easing: "cubic-bezier(.15,.7,.25,1)" }
  );
  animation.onfinish = () => ring.remove();
  animation.oncancel = () => ring.remove();
}

const CONFETTI = ["#ff7a3a", "#ffd2b8", "#ffffff", "#ff4fd8", "#22d3ee", "#8b5cf6", "#ffe14d", "#5cff9d"];
const RELEASE_COLORS = ["#5cff9d", "#bff5e3", "#ffffff", "#22d3ee"];

/** Partikel, die von einem Punkt aus auseinanderfliegen und leicht absinken. */
export function burst(x, y, { count = 24, colors = CONFETTI, power = 1 } = {}) {
  if (prefersReducedMotion() || !fxLayer) return;

  for (let i = 0; i < count; i += 1) {
    const particle = document.createElement("span");
    const streak = Math.random() < 0.35;
    const size = 4 + Math.random() * 6;
    const color = colors[i % colors.length];

    particle.className = streak ? "particle is-streak" : "particle";
    particle.style.width = `${streak ? size * 3.8 : size}px`;
    particle.style.height = `${streak ? 2.5 : size}px`;
    particle.style.background = color;
    particle.style.boxShadow = `0 0 10px ${color}`;
    if (streak) particle.style.transform = `rotate(${Math.random() * 360}deg)`;
    fxLayer.appendChild(particle);

    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
    const distance = (70 + Math.random() * 150) * power;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance - 30;
    const spin = streak ? ` rotate(${Math.random() * 260 - 130}deg)` : "";

    const animation = particle.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1 },
        { transform: `translate(${x + dx * 0.7}px, ${y + dy * 0.7 - 20}px) scale(.9)${spin}`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x + dx}px, ${y + dy + 40}px) scale(.15)${spin}`, opacity: 0 },
      ],
      { duration: 760 + Math.random() * 520, easing: "cubic-bezier(.15,.7,.3,1)" }
    );
    animation.onfinish = () => particle.remove();
    animation.oncancel = () => particle.remove();
  }
}

export function celebrate(kind, x, y, accent = "#ff7a3a") {
  if (kind === "release") {
    shockwave(x, y, "#5cff9d", 200);
    burst(x, y, { count: 22, colors: RELEASE_COLORS });
    return;
  }
  shockwave(x, y, accent, 280);
  shockwave(x, y, "#ffffff", 170);
  burst(x, y, { count: 34, colors: [accent, ...CONFETTI], power: 1.15 });
  burst(x, y, { count: 18, colors: CONFETTI, power: 0.7 });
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
    tone(ctx, { from: 330, to: 660, duration: 0.22, type: "triangle", volume: 0.06 });
    tone(ctx, { from: 660, to: 990, start: 0.09, duration: 0.22, type: "sine", volume: 0.06 });
    tone(ctx, { from: 1320, to: 1980, start: 0.18, duration: 0.3, type: "sine", volume: 0.05 });
  } else if (kind === "release") {
    tone(ctx, { from: 880, to: 440, duration: 0.2, type: "sine", volume: 0.06 });
    tone(ctx, { from: 440, to: 220, start: 0.12, duration: 0.24, type: "triangle", volume: 0.05 });
  } else if (kind === "enable") {
    tone(ctx, { from: 660, to: 990, duration: 0.14, type: "sine", volume: 0.04 });
  }
}
