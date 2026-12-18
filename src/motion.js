// Bewegung auf der Seite: Scroll-Fortschritt, Hero-Parallax, Reveal beim Scrollen
// und 3D-Tilt für die Produktkarten (Maus, Finger, optional Neigen).
// Bei "Bewegung reduzieren" bleibt alles ruhig und sofort sichtbar.

const clamp = (value) => Math.max(-1, Math.min(1, value));

export function initMotion() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hero = document.getElementById("hero");
  const bar = document.getElementById("scroll-bar");
  let ticking = false;

  function updateScroll() {
    ticking = false;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (bar) bar.style.transform = `scaleX(${progress.toFixed(4)})`;

    if (hero) {
      if (reduce.matches) {
        hero.style.setProperty("--sy", "0");
      } else {
        const height = hero.offsetHeight || 1;
        const t = Math.min(1, Math.max(0, window.scrollY / height));
        hero.style.setProperty("--sy", t.toFixed(3));
      }
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateScroll);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  updateScroll();

  // Zeiger-Parallax im Hero (nur echte Zeiger, nicht beim Wischen)
  if (hero) {
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let raf = 0;

    const tick = () => {
      raf = 0;
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      hero.style.setProperty("--px", x.toFixed(3));
      hero.style.setProperty("--py", y.toFixed(3));
      if (Math.abs(tx - x) > 0.002 || Math.abs(ty - y) > 0.002) raf = requestAnimationFrame(tick);
    };

    window.addEventListener(
      "pointermove",
      (event) => {
        if (reduce.matches || event.pointerType === "touch") return;
        tx = clamp((event.clientX / window.innerWidth - 0.5) * 2);
        ty = clamp((event.clientY / window.innerHeight - 0.5) * 2);
        if (!raf) raf = requestAnimationFrame(tick);
      },
      { passive: true }
    );
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
  );

  function observeReveal(element) {
    if (reduce.matches) {
      element.classList.add("is-in");
      return;
    }
    observer.observe(element);
  }

  document.querySelectorAll(".reveal").forEach(observeReveal);

  return { observeReveal, reduced: () => reduce.matches };
}

/** 3D-Tilt per Zeiger, Finger oder Neigen (DeviceOrientation, wo verfügbar). */
export function attachTilt(card) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let tx = 0;
  let ty = 0;
  let raf = 0;
  let resetTimer = 0;

  function apply() {
    raf = 0;
    card.style.setProperty("--ry", (tx * 8).toFixed(2) + "deg");
    card.style.setProperty("--rx", (-ty * 8).toFixed(2) + "deg");
    card.style.setProperty("--px", tx.toFixed(3));
    card.style.setProperty("--py", ty.toFixed(3));
  }

  function set(nextX, nextY) {
    tx = clamp(nextX);
    ty = clamp(nextY);
    if (!raf) raf = requestAnimationFrame(apply);
  }

  function reset() {
    clearTimeout(resetTimer);
    set(0, 0);
  }

  card.addEventListener(
    "pointermove",
    (event) => {
      if (reduce.matches || event.pointerType === "touch") return;
      const rect = card.getBoundingClientRect();
      set(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
    },
    { passive: true }
  );

  card.addEventListener("pointerleave", reset);
  card.addEventListener("pointercancel", reset);

  card.addEventListener(
    "touchmove",
    (event) => {
      if (reduce.matches) return;
      const touch = event.touches[0];
      if (!touch) return;
      const rect = card.getBoundingClientRect();
      set(((touch.clientX - rect.left) / rect.width) * 2 - 1, ((touch.clientY - rect.top) / rect.height) * 2 - 1);
      clearTimeout(resetTimer);
      resetTimer = setTimeout(reset, 520);
    },
    { passive: true }
  );

  card.addEventListener(
    "touchend",
    () => {
      clearTimeout(resetTimer);
      resetTimer = setTimeout(reset, 360);
    },
    { passive: true }
  );

  // Neigen am Handy, wenn der Browser es ohne Nachfrage liefert.
  window.addEventListener(
    "deviceorientation",
    (event) => {
      if (reduce.matches || event.gamma === null || event.beta === null) return;
      if (!card.matches(":hover") && !card.dataset.touching) return;
      set(clamp(event.gamma / 30), clamp((event.beta - 45) / 40));
    },
    { passive: true }
  );
}
