/**
 * Chuyển cảnh "bão tuyết": tuyết rơi dày dần đến trắng xoá màn hình, đổi màn ngay lúc trắng nhất,
 * rồi tuyết ngừng và lớp trắng tan đi để lộ màn sau.
 */
const FALL_MS = 2000, HOLD_MS = 120, VEIL_OUT_MS = 450, SNOW_OUT_MS = 1400;
const smooth = (x) => x * x * (3 - 2 * x);

export function snowWipe(swap, { reduce = false } = {}) {
  const cv = document.createElement("canvas");
  cv.className = "snow-wipe";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext("2d");
  g.scale(dpr, dpr);

  if (reduce) {
    // giảm chuyển động: chỉ mờ trắng rồi tan
    cv.style.background = "#FFFDF8";
    cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: "forwards" }).finished.then(() => {
      swap();
      return cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).finished;
    }).then(() => cv.remove());
    return;
  }

  const flakes = [], t0 = performance.now();
  let swapped = false, last = t0;
  const spawn = (k) => {
    const r = 3 + Math.random() * (6 + 22 * k);
    flakes.push({ x: Math.random() * W, y: -r - Math.random() * 60, r, vy: H * (0.7 + Math.random() * 0.8), sway: Math.random() * 6, ph: Math.random() * 6 });
  };
  const END = FALL_MS + HOLD_MS + SNOW_OUT_MS;
  function frame(now) {
    const t = now - t0, dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = Math.min(1, t / FALL_MS), after = t - FALL_MS - HOLD_MS;
    g.clearRect(0, 0, W, H);
    // tuyết dày dần; sau khi đổi màn vẫn rơi thưa dần rồi ngừng
    const rate = t < FALL_MS ? 6 + 60 * k * k : after < SNOW_OUT_MS * 0.5 ? 20 * (1 - after / (SNOW_OUT_MS * 0.5)) : 0;
    for (let i = 0; i < rate * dt * 60; i++) spawn(t < FALL_MS ? k : 0.4);
    // lớp trắng: lên mượt tới trắng xoá, rồi tan nhanh để thấy màn sau trong khi tuyết còn rơi
    const veil = t < FALL_MS ? smooth(Math.max(0, (k - 0.3) / 0.7)) : after < 0 ? 1 : 1 - smooth(Math.min(1, after / VEIL_OUT_MS));
    g.fillStyle = `rgba(255, 253, 248, ${veil})`;
    g.fillRect(0, 0, W, H);
    const snowAlpha = after < 0 ? 0.95 : 0.95 * (1 - smooth(Math.min(1, after / SNOW_OUT_MS)));
    g.fillStyle = "#FFFFFF"; g.shadowColor = "rgba(122, 74, 44, .25)"; g.shadowBlur = 4; g.globalAlpha = snowAlpha;
    for (const f of flakes) {
      f.y += f.vy * dt; f.x += Math.sin(now / 300 + f.ph) * f.sway * dt * 10;
      g.beginPath(); g.arc(f.x, f.y, f.r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1; g.shadowBlur = 0;
    for (let i = flakes.length - 1; i >= 0; i--) if (flakes[i].y - flakes[i].r > H) flakes.splice(i, 1);
    if (!swapped && t >= FALL_MS) { swapped = true; swap(); }
    // lúc tan, để cú chạm đi xuống màn sau
    if (after > 0) cv.style.pointerEvents = "none";
    if (t < END) requestAnimationFrame(frame);
    else cv.remove();
  }
  requestAnimationFrame(frame);
}
