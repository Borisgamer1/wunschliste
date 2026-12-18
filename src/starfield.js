// Sternenfeld im Hintergrund: langsame Drift, Funkeln, ab und zu eine Sternschnuppe.
// Bei "Bewegung reduzieren" wird nur ein ruhiges, statisches Sternenbild gezeichnet.

export function startStarfield(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let w = 0;
  let h = 0;
  let stars = [];
  let shooting = null;
  let nextShotAt = 0;
  let rafId = 0;
  let lastTime = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetX = 0;
  let targetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
    if (motionQuery.matches) drawScene(1, true);
  }

  function buildStars() {
    const count = Math.max(90, Math.min(260, Math.round((w * h) / 6500)));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: 0.25 + Math.random() * 0.75,
      r: 0.45 + Math.random() * 1.25,
      phase: Math.random() * Math.PI * 2,
      twinkle: 0.35 + Math.random() * 1.1,
      warm: Math.random() < 0.12,
    }));
  }

  function spawnShooting(now) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const speed = 420 + Math.random() * 220;
    const angle = (dir > 0 ? 0.42 : Math.PI - 0.42) + (Math.random() - 0.5) * 0.25;
    shooting = {
      x: dir > 0 ? w * (0.05 + Math.random() * 0.4) : w * (0.55 + Math.random() * 0.4),
      y: h * (0.04 + Math.random() * 0.32),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      ttl: 0.85,
    };
    nextShotAt = now + 4200 + Math.random() * 5200;
  }

  function step(dt, now) {
    pointerX += (targetX - pointerX) * Math.min(1, dt * 3.5);
    pointerY += (targetY - pointerY) * Math.min(1, dt * 3.5);

    const drift = 5.5; // Pixel pro Sekunde
    for (const star of stars) {
      star.y -= drift * star.z * dt;
      star.x -= drift * 0.25 * star.z * dt;
      if (star.y < -4) {
        star.y = h + 4;
        star.x = Math.random() * w;
      }
      if (star.x < -4) star.x = w + 4;
    }

    if (shooting) {
      shooting.age += dt;
      shooting.x += shooting.vx * dt;
      shooting.y += shooting.vy * dt;
      if (shooting.age > shooting.ttl) shooting = null;
    } else if (now > nextShotAt) {
      spawnShooting(now);
    }
  }

  function drawScene(timeSec, still = false) {
    ctx.clearRect(0, 0, w, h);

    const shiftX = still ? 0 : pointerX * 14;
    const shiftY = still ? 0 : pointerY * 10;

    for (const star of stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(timeSec * star.twinkle + star.phase);
      ctx.globalAlpha = (0.28 + 0.72 * twinkle) * (0.45 + star.z * 0.55);
      ctx.fillStyle = star.warm ? "#ffd9c4" : "#dfe9ff";
      ctx.beginPath();
      ctx.arc(
        star.x + shiftX * star.z,
        star.y + shiftY * star.z,
        star.r * (0.7 + star.z * 0.5),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (shooting && !still) {
      const progress = shooting.age / shooting.ttl;
      const alpha = Math.sin(Math.PI * progress) * 0.85;
      const tail = 0.115;
      const tx = shooting.x - shooting.vx * tail;
      const ty = shooting.y - shooting.vy * tail;
      const gradient = ctx.createLinearGradient(shooting.x, shooting.y, tx, ty);
      gradient.addColorStop(0, `rgba(255, 240, 224, ${alpha})`);
      gradient.addColorStop(0.35, `rgba(255, 150, 96, ${alpha * 0.55})`);
      gradient.addColorStop(1, "rgba(255, 150, 96, 0)");
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(shooting.x, shooting.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
  }

  function frame(now) {
    if (motionQuery.matches) {
      rafId = 0;
      drawScene(1, true);
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    step(dt, now);
    drawScene(now / 1000);
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (motionQuery.matches) {
      drawScene(1, true);
      return;
    }
    lastTime = performance.now();
    nextShotAt = performance.now() + 2600 + Math.random() * 2600;
    rafId = requestAnimationFrame(frame);
  }

  window.addEventListener("pointermove", (event) => {
    targetX = (event.clientX / w - 0.5) * 2;
    targetY = (event.clientY / h - 0.5) * 2;
  }, { passive: true });

  window.addEventListener("resize", resize);

  if (typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", start);
  }

  resize();
  start();
}
