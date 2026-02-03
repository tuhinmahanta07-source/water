const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

resize();
window.addEventListener("resize", resize);

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

/* ---------- CONFIG ---------- */
const GRID = 6;
const ripples = [];
const particles = [];
let time = 0;

/* ---------- GYRO ---------- */
let tiltX = 0;
let tiltY = 0;

if (
  typeof DeviceOrientationEvent !== "undefined" &&
  typeof DeviceOrientationEvent.requestPermission === "function"
) {
  document.body.addEventListener(
    "click",
    () => DeviceOrientationEvent.requestPermission(),
    { once: true }
  );
}

window.addEventListener("deviceorientation", (e) => {
  tiltX = (e.gamma || 0) * 0.02;
  tiltY = (e.beta || 0) * 0.02;
});

/* ---------- INPUT ---------- */
function addRipple(x, y) {
  ripples.push({
    x,
    y,
    radius: 0,
    strength: 25,
    decay: 0.985,
  });
}

canvas.addEventListener("click", (e) => {
  addRipple(e.clientX, e.clientY);
});

canvas.addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    const t = e.touches[0];
    addRipple(t.clientX, t.clientY);
  },
  { passive: false }
);

/* ---------- RIPPLE UPDATE ---------- */
function updateRipples() {
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.radius += 2.2;
    r.strength *= r.decay;
    if (r.strength < 0.4) ripples.splice(i, 1);
  }
}

/* ---------- PARTICLES (UNDERWATER DEPTH) ---------- */
function createParticles(count = 120) {
  particles.length = 0;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      depth: Math.random(), // 0 = far, 1 = near
      size: 1 + Math.random() * 2,
      speed: 0.2 + Math.random() * 0.6,
      drift: Math.random() * Math.PI * 2,
    });
  }
}

createParticles();

function updateParticles() {
  for (const p of particles) {
    const parallax = p.depth * 2;

    p.y -= p.speed * parallax;
    p.x += Math.sin(time * 0.5 + p.drift) * 0.2 * parallax;

    // tilt influence (near particles move more)
    p.x += tiltX * 10 * p.depth;
    p.y += tiltY * 10 * p.depth;

    if (p.y < -10) {
      p.y = canvas.height + 10;
      p.x = Math.random() * canvas.width;
    }
  }
}

function drawParticles() {
  for (const p of particles) {
    const alpha = 0.15 + p.depth * 0.35;

    ctx.fillStyle = `rgba(180,220,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + p.depth), 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ---------- OCEAN DRAW ---------- */
function drawOcean() {
  for (let y = 0; y < canvas.height; y += GRID) {
    for (let x = 0; x < canvas.width; x += GRID) {
      let height = 0;

      height += Math.sin((x + time * 30) * 0.01) * 6;
      height += Math.sin((y + time * 20) * 0.01) * 6;

      height += (x - canvas.width / 2) * tiltX * 0.05;
      height += (y - canvas.height / 2) * tiltY * 0.05;

      for (const r of ripples) {
        const dx = x - r.x;
        const dy = y - r.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        height +=
          Math.sin(dist * 0.05 - r.radius * 0.15) *
          r.strength /
          (dist * 0.05 + 1);
      }

      // fake lighting
      const light =
        Math.sin((x + time * 30) * 0.01) * -0.6 +
        Math.sin((y + time * 20) * 0.01) * -0.8;

      const shade = height * 1.2 + light * 40;

      const rCol = 0;
      const gCol = clamp(90 + shade, 0, 255);
      const bCol = clamp(140 + shade * 1.3, 0, 255);

      ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      ctx.fillRect(x, y, GRID + 1, GRID + 1);
    }
  }
}

/* ---------- LOOP ---------- */
function animate() {
  time += 0.015;

  updateRipples();
  updateParticles();

  drawOcean();
  drawParticles(); // IMPORTANT: draw AFTER ocean

  requestAnimationFrame(animate);
}

animate();

/* ---------- UTILS ---------- */
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
