/**
 * Hiệu ứng hạt trên một canvas toàn màn hình:
 *  - tuyết rơi nhẹ liên tục (màn chờ)
 *  - tuyết + kim tuyến khi ra kết quả (brief mục 6: ~60 hạt, 1,6–3,4 s; Sao Bắc Đẩu gấp đôi, nhiều vàng kim, chùm sao bắn ra từ giữa thẻ)
 * Chỉ chạy requestAnimationFrame khi có hạt; tắt hẳn khi máy bật giảm chuyển động.
 */
const COLORS = ["#B83A3A", "#E9B949", "#FFFDF8", "#7A4A2C", "#B9D36C"];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

let cv, ctx, dpr = 1, W = 0, H = 0, raf = 0;
let parts = [];
let ambient = false;

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sprites.clear();
}
export function initFx(canvas) {
  cv = canvas; ctx = cv.getContext("2d");
  resize(); addEventListener("resize", resize);
}

function drawFlake(r) {
  ctx.lineWidth = Math.max(1.2, r / 4); ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0);
    ctx.moveTo(r * .55, 0); ctx.lineTo(r * .8, -r * .25); ctx.moveTo(r * .55, 0); ctx.lineTo(r * .8, r * .25);
    ctx.moveTo(-r * .55, 0); ctx.lineTo(-r * .8, -r * .25); ctx.moveTo(-r * .55, 0); ctx.lineTo(-r * .8, r * .25);
    ctx.stroke();
  }
}
function drawStar(r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * .45 : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
}

/** Hình bông tuyết/chấm trắng có bóng, vẽ một lần rồi dùng lại (bán kính làm tròn để cache nhỏ). */
const sprites = new Map();
function sprite(kind, r) {
  const rr = Math.round(r), key = `${kind}${rr}`;
  if (sprites.has(key)) return sprites.get(key);
  const pad = 4, size = (rr + pad) * 2, c = document.createElement("canvas");
  c.width = c.height = size * dpr;
  const g = c.getContext("2d");
  g.scale(dpr, dpr); g.translate(size / 2, size / 2);
  g.fillStyle = g.strokeStyle = "#FFFFFF";
  g.shadowColor = "rgba(122, 74, 44, .45)"; g.shadowBlur = 3;
  const prev = ctx; ctx = g;                 // dùng lại hàm vẽ có sẵn
  if (kind === "flake") drawFlake(rr); else { g.beginPath(); g.arc(0, 0, rr * .55, 0, Math.PI * 2); g.fill(); }
  ctx = prev;
  const out = { canvas: c, width: size, height: size };
  sprites.set(key, out);
  return out;
}

function frame(now) {
  ctx.clearRect(0, 0, W, H);
  if (ambient && parts.filter((p) => p.ambient).length < Math.min(70, W / 15)) spawnAmbient(false);
  parts = parts.filter((p) => {
    const t = (now - p.t0) / 1000;
    if (t < 0) return true;
    if (p.ambient) {
      p.y += p.vy / 60; p.x += Math.sin(now / 1000 * p.sway + p.ph) * 0.35;
      if (p.y > H + 20) return false;
    } else {
      const k = t / p.life;
      if (k >= 1) return false;
      p.vy += p.g / 60; p.vx *= 0.99;
      p.x += p.vx / 60; p.y += p.vy / 60; p.rot += p.vr / 60;
      p.alpha = k > 0.8 ? (1 - k) / 0.2 : 1;
    }
    ctx.save();
    ctx.globalAlpha = p.alpha ?? 0.85;
    ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
    if (p.ambient) {
      // tuyết màn chờ: vẽ hình có sẵn (đã kèm bóng) — không dùng shadowBlur mỗi khung hình
      const sp = sprite(p.kind, p.r);
      ctx.drawImage(sp.canvas, -sp.width / 2, -sp.height / 2, sp.width, sp.height);
      ctx.restore();
      return true;
    }
    ctx.fillStyle = ctx.strokeStyle = p.c;
    if (p.kind === "flake") drawFlake(p.r);
    else if (p.kind === "star") drawStar(p.r);
    else { ctx.beginPath(); ctx.arc(0, 0, p.r * .55, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    return true;
  });
  raf = parts.length || ambient ? requestAnimationFrame(frame) : 0;
}
const run = () => { if (!raf) raf = requestAnimationFrame(frame); };

function spawnAmbient(initial) {
  parts.push({ ambient: true, kind: Math.random() < .5 ? "flake" : "dot", c: "#FFFFFF", r: 4 + Math.random() * 7,
    x: Math.random() * W, y: initial ? Math.random() * H : -12, vy: 18 + Math.random() * 28,
    sway: .4 + Math.random() * .8, ph: Math.random() * 6, rot: Math.random() * 3, alpha: .75, t0: 0 });
}

/** Tuyết rơi nhẹ liên tục (màn chờ). */
export function setAmbientSnow(on) {
  if (reduce.matches) on = false;
  ambient = on;
  if (on) { if (!parts.some((p) => p.ambient)) for (let i = 0; i < 40; i++) spawnAmbient(true); run(); }
  else parts = parts.filter((p) => !p.ambient);
}

/** Tuyết + kim tuyến rơi khắp màn; ultra = bậc Sao Bắc Đẩu. origin = tâm thẻ (chùm sao bắn ra). */
export function celebrate({ ultra = false, origin = null } = {}) {
  if (reduce.matches) return;
  const now = performance.now(), n = ultra ? 120 : 60;
  for (let i = 0; i < n; i++) {
    const r = Math.random(), kind = r < .38 ? "flake" : r < .7 ? "star" : "dot";
    const c = ultra && Math.random() < .5 ? "#E9B949" : COLORS[i % COLORS.length];
    // rơi khắp màn hình trong 1,6–3,4 s: tốc độ theo chiều cao màn, xuất phát rải từ trên mép
    const life = 1.6 + Math.random() * 1.8;
    parts.push({ kind, c, r: 5 + Math.random() * 8, x: Math.random() * W, y: -20 - Math.random() * H * .35,
      vx: (Math.random() - .5) * 50, vy: (H * (.55 + Math.random() * .35)) / life, g: H * .08, rot: Math.random() * 6, vr: (Math.random() - .5) * 5,
      life, t0: now + Math.random() * 300 });
  }
  if (ultra && origin) {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, v = 170 + Math.random() * 150;
      parts.push({ kind: "star", c: i % 3 ? "#E9B949" : "#FFFDF8", r: 6 + Math.random() * 7, x: origin.x, y: origin.y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 200, rot: 0, vr: (Math.random() - .5) * 8, life: 1.3 + Math.random() * .6, t0: now });
    }
  }
  run();
}
