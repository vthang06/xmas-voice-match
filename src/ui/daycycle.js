/**
 * Ngày đêm của màn chờ: 1 ngày trong làng = 3 phút ngoài đời.
 * Ban đêm chỉ đổi nền (trời be → xanh như MOOD trang 2); ô cửa sổ tròn trên mái nhà thành đồng hồ.
 */
const DAY_MS = 3 * 60 * 1000;
const START_HOUR = 8;
// toạ độ ô cửa sổ tròn trong ảnh cụm nhà (1325×1390)
const HOUSE_W = 1325, HOUSE_H = 1390, WIN_X = 770, WIN_Y = 222, WIN_R = 81;
import { G, GEO } from "./geom.js";
const { W, H } = G;

const ticks = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6, r0 = i % 3 ? 70 : 62;
  return `<line x1="${Math.sin(a) * r0}" y1="${-Math.cos(a) * r0}" x2="${Math.sin(a) * 86}" y2="${-Math.cos(a) * 86}" class="${i % 3 ? "t" : "t t--q"}"/>`;
}).join("");
const CLOCK_SVG = `<svg viewBox="-100 -100 200 200" aria-hidden="true">
  <circle r="100" class="face"/>${ticks}
  <line class="hand hand--h" x1="0" y1="8" x2="0" y2="-46"/>
  <line class="hand hand--m" x1="0" y1="10" x2="0" y2="-70"/>
  <circle r="8" class="pin"/>
</svg>`;

// 0 = ngày, 1 = đêm; chạng vạng 17–19h, rạng sáng 5–7h
function nightness(h) {
  if (h >= 19 || h < 5) return 1;
  if (h >= 7 && h < 17) return 0;
  return h >= 17 ? (h - 17) / 2 : 1 - (h - 5) / 2;
}

const STAR = `<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10C1 -2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z"/></svg>`;
function starsHTML(n) {
  let seed = 11;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let out = "";
  for (let i = 0; i < n; i++) {
    // trời: dưới dải lá thông, trên đường tuyết
    const x = 2 + r() * 96, y = 9 + r() * 60, size = (0.5 + r() * 0.9) * GEO, dur = 1.6 + r() * 2.4, delay = -r() * 4;
    out += `<i style="left:${x}%;top:${y}%;width:${size}%;animation-duration:${dur}s;animation-delay:${delay}s">${STAR}</i>`;
  }
  return out;
}

export function initDayCycle(frame, baseImg, house, onMidnight = () => {}) {
  const night = document.createElement("img");
  night.className = "poster__night";
  night.alt = "";
  night.src = `${G.dir}base-night.png`;
  baseImg.after(night);
  const stars = document.createElement("div");
  stars.className = "night-stars";
  stars.setAttribute("aria-hidden", "true");
  stars.innerHTML = starsHTML(46);
  night.after(stars);
  // lớp trời cho vật rơi (hộp quà): nằm sau mây, lá thông và nền tuyết — hai lớp "front" là nền với trời trong suốt
  const sky = document.createElement("div");
  sky.className = "sky-drops";
  sky.setAttribute("aria-hidden", "true");
  stars.after(sky);
  const frontDay = document.createElement("img"), frontNight = document.createElement("img");
  frontDay.className = frontNight.className = "poster__front";
  frontDay.alt = frontNight.alt = "";
  frontDay.src = `${G.dir}base-front.png`;
  frontNight.src = `${G.dir}base-night-front.png`;
  frontNight.style.opacity = "0";
  sky.after(frontDay);
  frontDay.after(frontNight);

  let clock = null, hourHand = null, minHand = null;
  if (house) {
    const s = house.s, cx = house.x + (WIN_X - HOUSE_W / 2) * s, cy = house.y + (WIN_Y - HOUSE_H / 2) * s, r = WIN_R * s;
    clock = document.createElement("div");
    clock.className = "roof-clock";
    clock.setAttribute("aria-hidden", "true");
    Object.assign(clock.style, { left: `${((cx - r) / W) * 100}%`, top: `${((cy - r) / H) * 100}%`, width: `${((2 * r) / W) * 100}%` });
    clock.innerHTML = CLOCK_SVG;
    frame.appendChild(clock);
    hourHand = clock.querySelector(".hand--h");
    minHand = clock.querySelector(".hand--m");
  }

  const t0 = performance.now();
  let raf = 0, prevHour = START_HOUR;
  function tick(now) {
    const hour = (START_HOUR + ((Math.max(0, now - t0) % DAY_MS) / DAY_MS) * 24) % 24;
    if (hour < prevHour - 12) onMidnight(); // kim vừa vòng qua 12 giờ đêm (23h → 0h)
    prevHour = hour;
    const n = String(nightness(hour));
    night.style.opacity = n;
    stars.style.opacity = n;
    frontNight.style.opacity = n;
    if (clock) {
      hourHand.style.transform = `rotate(${(hour % 12) * 30}deg)`;
      minHand.style.transform = `rotate(${(hour % 1) * 360}deg)`;
    }
    raf = requestAnimationFrame(tick);
  }
  return {
    sky,
    start() { if (!raf) raf = requestAnimationFrame(tick); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    destroy() { this.stop(); night.remove(); stars.remove(); sky.remove(); frontDay.remove(); frontNight.remove(); clock?.remove(); },
  };
}
