/**
 * Đám đông nhân vật đi dạo trên các đường ngang của vùng tuyết, như khách đi chợ.
 * 40 nhân vật chia đều cho các đường; đường càng cao (xa) nhân vật càng nhỏ và nằm sau.
 * Toạ độ theo khung poster 2880×1620; độ sâu theo số thứ tự đường (laneZ), dùng chung với phụ kiện.
 */
import { G, GEO, VGEO, UI, PORTRAIT } from "./geom.js";

const PER_LANE = 3;
const rand = (a, b) => a + Math.random() * (b - a);
export const DEFAULT_LANES = [1290, 1360, 1430, 1500, 1575];
// đường i: nhân vật 1000 + i*10, phụ kiện cùng đường đè lên nhân vật (+5)
export const laneZ = (i, isCharacter) => 1000 + i * 10 + (isCharacter ? 0 : 5);
export const nearestLane = (lanes, y) => lanes.reduce((best, ly, i) => (Math.abs(ly - y) < Math.abs(lanes[best] - y) ? i : best), 0);

const TALK_S = 4.5;
const ROOF_S = 20; // bị kẹt trên mái bao lâu thì tự nhảy xuống
const DIZZY_S = 3;
const GRAVITY = 240 * VGEO; // %/s² theo chiều cao poster
const JUMP_S = 1.5;
// mái nhà trong ảnh cụm nhà (1325×1390): vùng thả được và đường đi trên nóc
const HOUSE_W = 1325, HOUSE_H = 1390;
const ROOF_DROP = { x0: 150, x1: 1180, y0: -220, y1: 330 };
const ROOF_WALK = { x0: 430, x1: 1080, y: 16 };
const DIZZY_SVG = `<svg viewBox="-18 -8 36 16" aria-hidden="true"><g class="d-orbit">
  <path d="M-11-4l1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.7-2.6 3.7-.5Z"/>
  <path d="M11-4l1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.7-2.6 3.7-.5Z"/>
</g></svg>`;
const AUTO_MS = [8000, 10000]; // nhân vật tự nói làm mẫu
const QUIET_AFTER_TAP_MS = 30000; // có người vừa bấm thì thôi tự nói
const HINT_GAP_MS = 40000; // bàn tay gợi ý tối đa ~1–2 lần/phút
const HAND_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <circle class="h-ring" cx="26" cy="14" r="10"/>
  <path class="h-hand" d="M22 14v24l-5-5c-3-3-8 0-5 4l11 13c2 2 4 3 7 3h11c5 0 8-4 8-8V32c0-2-2-4-4-4s-4 2-4 4v-2c0-2-2-4-4-4s-4 2-4 4v-2c0-2-2-4-4-4s-4 2-4 4V14c0-2-2-4-4-4s-3 2-3 4Z"/>
</svg>`;
const BUBBLE_W = 13 * UI; // % chiều rộng poster
const BUBBLE_H = BUBBLE_W * 0.75 * (G.W / G.H); // % chiều cao poster (khung 400×300)
const TAIL_X = 0.83; // đầu đuôi khung (góc dưới phải) nằm ở 83% chiều rộng khung
const CLOUD = "M250 252C230 268 190 270 170 256 150 270 110 268 98 250 60 256 26 230 34 196 10 178 14 132 46 120 40 88 70 64 104 70 110 52 134 46 150 58 170 30 220 26 246 46 270 28 318 36 324 66 360 66 382 98 368 126 392 146 390 190 360 202 372 230 346 254 314 248L332 292 286 250C276 256 262 258 250 252Z";
const BUBBLE_SVG = `<svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
  <path class="b-fill" d="${CLOUD}"/>
  <path class="b-line" d="${CLOUD}"/>
  <path class="b-mark" d="M258 18c14-6 30-6 42 0M276 8c10-3 20-2 28 3M70 262c6 10 16 18 28 22M58 274c8 8 18 14 30 16M330 92c4 2 6 6 6 10M150 230c4 4 10 6 16 6"/>
</svg><p></p>`;

export function makeBubble() {
  const el = document.createElement("div");
  el.className = "crowd__bubble";
  el.hidden = true;
  el.innerHTML = BUBBLE_SVG;
  return el;
}
// đặt khung sao cho đầu đuôi chạm điểm (x, y) theo % poster; sát mép trái thì lật khung
export function showBubble(el, x, y, text, forceFlip = false, scale = 1) {
  const bw = BUBBLE_W * scale, bh = BUBBLE_H * scale;
  const flip = forceFlip || x - TAIL_X * bw < 1;
  el.style.setProperty("--bs", String(scale));
  el.classList.toggle("is-flip", flip);
  el.style.left = `${x - (flip ? 1 - TAIL_X : TAIL_X) * bw}%`;
  el.style.top = `${y - bh - 0.5}%`;
  el.querySelector("p").textContent = text;
  el.hidden = false;
  el.classList.remove("is-in"); void el.offsetWidth; el.classList.add("is-in");
}
// dời khung theo nhân vật đang di chuyển (không chạy lại hiệu ứng bật)
function showBubbleAt(el, x, y) {
  const flip = x - TAIL_X * BUBBLE_W < 1;
  el.classList.toggle("is-flip", flip);
  el.style.left = `${x - (flip ? 1 - TAIL_X : TAIL_X) * BUBBLE_W}%`;
  el.style.top = `${y - BUBBLE_H - 0.5}%`;
}

export function initCrowd(frame, characters, reduceMotion, lang = () => "vi") {
  const box = document.createElement("div");
  box.className = "crowd";
  box.setAttribute("aria-hidden", "true");
  frame.appendChild(box);

  const bubble = makeBubble();
  frame.appendChild(bubble);
  const hand = document.createElement("div");
  hand.className = "crowd__hand";
  hand.hidden = true;
  hand.innerHTML = HAND_SVG;
  frame.appendChild(hand);
  let handOn = null;
  const hideHand = () => { handOn = null; hand.hidden = true; };

  let talker = null, chorusUntil = 0, chorusEls = [];
  const headY = (w) => w.y - w.h;
  function say(w) {
    if (talker && talker !== w) talker.pause = 0;
    talker = w;
    w.pause = TALK_S;
    showBubble(bubble, w.x, headY(w), w.c.quip?.[lang()] ?? w.c.quip?.vi ?? "");
  }
  let chorusTimer = 0;
  function chorus(text, ms) {
    hush();
    clearTimeout(chorusTimer);
    chorusEls.forEach((el) => el.remove());
    chorusUntil = performance.now() + ms;
    chorusEls = walkers.filter((w) => w.mode === "walk" && w.x > 2 && w.x < 98).map((w) => {
      w.pause = ms / 1000;
      const el = makeBubble();
      el.classList.add("is-chorus");
      frame.appendChild(el);
      showBubble(el, w.x, headY(w), text);
      return el;
    });
    chorusTimer = setTimeout(() => { chorusEls.forEach((el) => el.remove()); chorusEls = []; }, ms);
  }
  function hush() { talker = null; bubble.hidden = true; hideHand(); }
  // nhân vật đang thấy được (không bị nhà/phụ kiện che, nằm trong màn hình)
  function visible(w) {
    if (w.mode !== "walk" || w.x < 6 || w.x > 94 || w.pause > 0) return false;
    const r = w.el.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height * 0.45) === w.el;
  }

  let lanes = [...DEFAULT_LANES], house = null;
  const shown = new Set();
  const pool = (lane) => characters.filter((_, i) => i % lanes.length === lane);
  const laneH = (lane) => { const a = lanes[0], b = lanes[lanes.length - 1], t = b > a ? (lanes[lane] - a) / (b - a) : 1; return (8 + t * 5) * VGEO * G.char; };
  const setH = (w, h) => { w.h = h; w.el.style.height = `${h}%`; };
  // toạ độ trong ảnh cụm nhà → % poster
  const hx = (lx) => ((house.x + (lx - HOUSE_W / 2) * house.s) / G.W) * 100;
  const hy = (ly) => ((house.y + (ly - HOUSE_H / 2) * house.s) / G.H) * 100;

  function place(w) {
    w.y = (lanes[w.lane] / G.H) * 100;
    setH(w, laneH(w.lane));
    w.el.style.zIndex = String(laneZ(w.lane, true));
  }
  function clearExtras(w) {
    w.help?.remove(); w.help = null;
    w.stars?.remove(); w.stars = null;
    w.el.classList.remove("is-dizzy", "is-dragged");
  }
  function spawn(w, fromEdge) {
    if (w.c) shown.delete(w.c.id);
    const free = pool(w.lane).filter((c) => !shown.has(c.id));
    w.c = free.length ? free[Math.floor(Math.random() * free.length)] : pool(w.lane)[0];
    shown.add(w.c.id);
    w.el.src = w.c.art;
    w.dir = Math.random() < 0.5 ? 1 : -1;
    w.x = fromEdge ? (w.dir > 0 ? -6 : 106) : rand(2, 98);
    w.speed = rand(1.6, 3.2) * GEO;
    w.pause = 0;
    w.phase = rand(0, 6.28);
    w.mode = "walk";
    clearExtras(w);
    place(w);
  }

  /* ---------- kéo thả ---------- */
  let drag = null;
  const framePt = (e) => { const r = frame.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]; };
  function startDrag(w) {
    if (talker === w) hush();
    if (handOn === w) hideHand();
    clearExtras(w);
    w.mode = "drag";
    w.pause = 0;
    w.el.classList.add("is-dragged");
    w.el.style.zIndex = "9800";
  }
  function onRoof(x, y) {
    if (!house) return false;
    return x >= hx(ROOF_DROP.x0) && x <= hx(ROOF_DROP.x1) && y >= hy(ROOF_DROP.y0) && y <= hy(ROOF_DROP.y1);
  }
  function drop(w) {
    w.el.classList.remove("is-dragged");
    if (onRoof(w.x, w.y)) return toRoof(w);
    const foot = (w.y / 100) * G.H;
    if (foot < lanes[0] - 50) {
      // thả trên cao: trọng lực kéo xuống một đường bất kỳ
      w.mode = "fall"; w.vy = 0;
      w.lane = Math.floor(Math.random() * lanes.length);
      w.targetY = (lanes[w.lane] / G.H) * 100;
      w.el.style.zIndex = "9150";
      return;
    }
    w.lane = nearestLane(lanes, foot);
    place(w);
    w.mode = "walk"; w.pause = 0.5;
  }
  function toRoof(w) {
    w.mode = "roof"; w.roofT = ROOF_S;
    setH(w, laneH(0) * 0.85);
    w.y = hy(ROOF_WALK.y);
    w.x = Math.min(hx(ROOF_WALK.x1), Math.max(hx(ROOF_WALK.x0), w.x));
    w.el.style.zIndex = "9100";
    if (PORTRAIT) return; // điện thoại: không hô cứu
    w.help = makeBubble();
    w.help.classList.add("is-help");
    frame.appendChild(w.help);
    showBubble(w.help, w.x, headY(w), lang() === "en" ? "Help!" : "Cứu với!");
  }
  function jumpOff(w) {
    w.help?.remove(); w.help = null;
    w.mode = "jump"; w.jt = 0;
    w.lane = Math.floor(Math.random() * lanes.length);
    w.j0 = { x: w.x, y: w.y, h: w.h };
    // nhảy ra một trong hai bên hông nhà (theo hướng đang đi; bên đó tràn khỏi màn hình thì sang bên kia)
    const left = hx(60) - rand(2, 6) * GEO, right = hx(HOUSE_W - 60) + rand(2, 6) * GEO;
    let tx = w.dir < 0 ? left : right;
    if (tx < 4 || tx > 96) { tx = tx === left ? right : left; }
    w.dir = tx < w.x ? -1 : 1;
    w.j1 = { x: Math.min(96, Math.max(4, tx)), y: (lanes[w.lane] / G.H) * 100, h: laneH(w.lane) };
    w.el.style.zIndex = "9150";
  }
  function land(w) {
    place(w);
    w.mode = "dizzy"; w.dizzyT = DIZZY_S; w.spin = 0;
    w.el.classList.add("is-dizzy");
    w.stars = document.createElement("div");
    w.stars.className = "crowd__dizzy";
    w.stars.innerHTML = DIZZY_SVG;
    frame.appendChild(w.stars);
  }

  let walkers = [];
  function build() {
    walkers.forEach(clearExtras);
    box.replaceChildren();
    hush();
    shown.clear();
    walkers = [];
    for (let lane = 0; lane < lanes.length; lane++) {
      for (let k = 0; k < PER_LANE; k++) {
        const el = document.createElement("img");
        el.className = "crowd__one";
        el.alt = "";
        el.decoding = "async";
        el.draggable = false;
        box.appendChild(el);
        const w = { el, c: null, lane, h: 8, mode: "walk" };
        el.addEventListener("pointerdown", (e) => {
          if (!["walk", "roof", "dizzy"].includes(w.mode)) return;
          e.stopPropagation(); e.preventDefault();
          el.setPointerCapture(e.pointerId);
          const [px, py] = framePt(e);
          drag = { w, sx: e.clientX, sy: e.clientY, dx: w.x - px, dy: w.y - py, moved: false };
          lastTap = performance.now();
        });
        el.addEventListener("pointermove", (e) => {
          if (drag?.w !== w) return;
          if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
          if (!drag.moved) { drag.moved = true; startDrag(w); }
          const [px, py] = framePt(e);
          w.vx = px + drag.dx - w.x;
          w.x = px + drag.dx; w.y = py + drag.dy;
        });
        const end = () => {
          if (drag?.w !== w) return;
          const moved = drag.moved;
          drag = null;
          if (moved) drop(w);
          else if (w.mode === "walk") say(w);
        };
        el.addEventListener("pointerup", end);
        el.addEventListener("pointercancel", end);
        el.addEventListener("click", (e) => e.stopPropagation());
        spawn(w, false);
        walkers.push(w);
      }
    }
  }
  build();

  let raf = 0, last = 0, nextAuto = 0, lastTap = -Infinity, lastHint = -Infinity;
  function autoTalk(now) {
    nextAuto = now + rand(...AUTO_MS) + TALK_S * 1000;
    if (talker || now < chorusUntil || now - lastTap < QUIET_AFTER_TAP_MS) return;
    const seen = walkers.filter(visible);
    if (!seen.length) return;
    const speaker = seen[Math.floor(Math.random() * seen.length)];
    say(speaker);
    const others = seen.filter((w) => w !== speaker);
    if (others.length && now - lastHint > HINT_GAP_MS) { handOn = others[Math.floor(Math.random() * others.length)]; hand.hidden = false; lastHint = now; }
  }
  function step(w, dt, slow) {
    let bob = 0, rot = 0, extra = "";
    switch (w.mode) {
      case "walk":
        if (w.pause > 0) {
          w.pause -= dt;
          if (w.pause <= 0 && w === talker) hush();
          else if (w.pause <= 0 && Math.random() < 0.35) w.dir *= -1;
        } else {
          w.x += w.dir * w.speed * slow * dt;
          w.phase += dt * 9 * slow;
          if (w !== talker && Math.random() < dt * 0.12) w.pause = rand(0.8, 2.6);
          if (!reduceMotion.matches) { bob = -Math.abs(Math.sin(w.phase)) * 6; rot = Math.sin(w.phase) * 4; }
        }
        if (w.x < -8 || w.x > 108) spawn(w, true);
        break;
      case "drag":
        rot = Math.max(-18, Math.min(18, (w.vx || 0) * 6));
        w.vx = (w.vx || 0) * 0.8;
        extra = " scale(1.08)";
        break;
      case "fall":
        w.vy += GRAVITY * dt;
        w.y += w.vy * dt;
        if (w.y >= w.targetY) land(w);
        break;
      case "roof": {
        w.x += w.dir * w.speed * 0.6 * slow * dt;
        const a = hx(ROOF_WALK.x0), b = hx(ROOF_WALK.x1);
        if (w.x < a || w.x > b) { w.x = Math.min(b, Math.max(a, w.x)); w.dir *= -1; }
        w.phase += dt * 12 * slow;
        if (!reduceMotion.matches) { bob = -Math.abs(Math.sin(w.phase)) * 8; rot = Math.sin(w.phase) * 6; }
        if (w.help) showBubbleAt(w.help, w.x, headY(w));
        w.roofT -= dt;
        if (w.roofT <= 0) jumpOff(w);
        break;
      }
      case "jump": {
        w.jt += dt;
        const k = Math.min(1, w.jt / JUMP_S);
        w.x = w.j0.x + (w.j1.x - w.j0.x) * k;
        w.y = w.j0.y + (w.j1.y - w.j0.y) * k - 22 * VGEO * Math.sin(Math.PI * k);
        setH(w, w.j0.h + (w.j1.h - w.j0.h) * k);
        rot = 720 * k * w.dir;
        if (k >= 1) land(w);
        break;
      }
      case "dizzy":
        w.dizzyT -= dt;
        if (w.stars) { w.stars.style.left = `${w.x}%`; w.stars.style.top = `${headY(w)}%`; w.stars.style.width = `${w.h * 0.55}%`; }
        if (w.dizzyT <= 0) { clearExtras(w); w.mode = "walk"; w.pause = 0; }
        break;
    }
    w.el.style.left = `${w.x}%`;
    w.el.style.top = `${w.y}%`;
    w.el.style.transform = `translate(-50%, calc(-100% + ${bob}%)) rotate(${rot}deg) scaleX(${w.dir}) scale(var(--hover-scale, 1))${extra}`;
    if (w === handOn) { hand.style.left = `${w.x}%`; hand.style.top = `${headY(w)}%`; }
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (now >= nextAuto) autoTalk(now);
    const slow = reduceMotion.matches ? 0.3 : 1;
    for (const w of walkers) step(w, dt, slow);
    raf = requestAnimationFrame(tick);
  }

  return {
    chorus,
    setHouse(h) { house = h || null; },
    setLanes(next) {
      if (!Array.isArray(next) || !next.length) return;
      lanes = [...next].sort((a, b) => a - b);
      build();
    },
    start() { if (!raf) { last = performance.now(); nextAuto = last + rand(...AUTO_MS); raf = requestAnimationFrame(tick); } },
    stop() { cancelAnimationFrame(raf); raf = 0; hush(); chorusEls.forEach((el) => el.remove()); chorusEls = []; },
  };
}
