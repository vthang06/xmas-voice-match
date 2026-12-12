/**
 * Ông già Noel và tuần lộc: lúc 12 giờ đêm bay từ trái vào, đậu trên mái nhà 20 giây chúc Giáng Sinh,
 * rồi bay tiếp sang phải. Toạ độ theo % poster 2880×1620.
 */
import { makeBubble, showBubble } from "./crowd.js";
import { G, GEO, VGEO } from "./geom.js";
import { asset } from "../asset.js";

const { W, H } = G;
const HOUSE_W = 1325, HOUSE_H = 1390, ROOF_Y = 18; // nóc mái trong ảnh cụm nhà
const SLEIGH_W = 15 * GEO; // % chiều rộng poster
const SLEIGH_H = SLEIGH_W * (442 / 745) * (W / H); // % chiều cao poster
const FLY_IN = 6000, PARK = 20000, FLY_OUT = 6000;
const easeOut = (t) => 1 - (1 - t) ** 3, easeIn = (t) => t ** 3;
const TRAIL_GAP_MS = 32;
const STAR = `<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z"/></svg>`;

const GIFT_COLORS = [["#B83A3A", "#F5D77A"], ["#2F6B4F", "#F2B8C6"], ["#A9D8E6", "#B83A3A"], ["#F5D77A", "#2F6B4F"], ["#F2B8C6", "#2F6B4F"]];
const GIFT_GAP_MS = 150;
const giftSVG = ([box, ribbon]) => `<svg viewBox="0 0 40 44" aria-hidden="true">
  <path d="M20 9c-4-7-12-6-11-1 1 3 7 3 11 1Zm0 0c4-7 12-6 11-1-1 3-7 3-11 1Z" fill="${ribbon}" stroke="#4A2C1C" stroke-width="1.6" stroke-linejoin="round"/>
  <rect x="4" y="10" width="32" height="9" rx="2" fill="${box}" stroke="#4A2C1C" stroke-width="1.8"/>
  <rect x="7" y="19" width="26" height="22" rx="2" fill="${box}" stroke="#4A2C1C" stroke-width="1.8"/>
  <rect x="17" y="10" width="6" height="31" fill="${ribbon}" stroke="#4A2C1C" stroke-width="1.2"/>
</svg>`;

export function initSleigh(frame, house, text, sky = frame, hooks = {}) {
  const el = document.createElement("img");
  el.className = "sleigh";
  el.alt = "";
  el.src = asset("/mood/santa-sleigh.png");
  el.hidden = true;
  frame.appendChild(el);
  const bubble = makeBubble();
  bubble.classList.add("is-santa");
  frame.appendChild(bubble);

  const roofX = house ? (house.x / W) * 100 : 70;
  const roofY = house ? ((house.y + (ROOF_Y - HOUSE_H / 2) * house.s) / H) * 100 : 20;
  let raf = 0, t0 = 0, talked = false, lastSpark = 0, sx = 0, sy = 0;
  // dải sao băng: mỗi ~45ms rắc một ngôi sao ở đuôi xe (sau lưng ông già Noel), mờ dần rồi tự xoá
  function spark(now) {
    if (now - lastSpark < TRAIL_GAP_MS) return;
    lastSpark = now;
    const st = document.createElement("i");
    st.className = "sleigh-spark";
    const size = (0.9 + Math.random() * 1.1) * GEO;
    Object.assign(st.style, { left: `${sx - SLEIGH_W * 0.48 + (Math.random() - 0.5) * 1.2 * GEO}%`, top: `${sy - SLEIGH_H * (0.15 + Math.random() * 0.45)}%`, width: `${size}%` });
    st.innerHTML = STAR;
    st.addEventListener("animationend", () => st.remove(), { once: true });
    frame.appendChild(st);
  }

  // hộp quà rơi từ trong mây xuống, khuất sau nền tuyết (nằm ở lớp trời, sau mây/nhà/tuyết)
  let lastGift = 0;
  function gift(now) {
    if (now - lastGift < GIFT_GAP_MS) return;
    lastGift = now;
    const g = document.createElement("i");
    g.className = "sky-gift";
    const size = (2.2 + Math.random() * 1.6) * GEO;
    Object.assign(g.style, { left: `${4 + Math.random() * 92}%`, width: `${size}%`, animationDuration: `${4.5 + Math.random() * 2.5}s`,
      "--spin": `${(Math.random() - 0.5) * 240}deg` });
    g.innerHTML = giftSVG(GIFT_COLORS[Math.floor(Math.random() * GIFT_COLORS.length)]);
    g.addEventListener("animationend", () => g.remove(), { once: true });
    sky.appendChild(g);
  }

  function place(x, y, bob) {
    sx = x; sy = y;
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    el.style.transform = `translate(-50%, calc(-100% + ${bob}%))`;
  }
  function frameStep(now) {
    const t = now - t0;
    if (t < FLY_IN) {
      const k = easeOut(t / FLY_IN);
      place(-SLEIGH_W + (roofX + SLEIGH_W) * k, roofY - 22 * VGEO * (1 - k), Math.sin(t / 160) * 3);
      spark(now);
    } else if (t < FLY_IN + PARK) {
      place(roofX, roofY, 0);
      if (t < FLY_IN + PARK - 4000) gift(now);
      if (!talked) {
        talked = true; hooks.onTalk?.();
        // đầu đuôi khung chạm mũ ông già Noel (khoảng 30% từ mép trái hình, sát đỉnh)
        showBubble(bubble, roofX - SLEIGH_W * 0.2, roofY - SLEIGH_H * 0.92, text());
      }
    } else if (t < FLY_IN + PARK + FLY_OUT) {
      bubble.hidden = true;
      const k = easeIn((t - FLY_IN - PARK) / FLY_OUT);
      place(roofX + (100 + SLEIGH_W - roofX) * k, roofY - 26 * VGEO * k, Math.sin(t / 160) * 3);
      spark(now);
    } else { stop(); return; }
    raf = requestAnimationFrame(frameStep);
  }
  function stop() { if (raf) hooks.onEnd?.(); cancelAnimationFrame(raf); raf = 0; el.hidden = true; bubble.hidden = true; }

  return {
    run() {
      if (raf) return;
      t0 = performance.now(); talked = false; el.hidden = false; hooks.onStart?.();
      raf = requestAnimationFrame(frameStep);
    },
    stop,
    destroy() { stop(); el.remove(); bubble.remove(); },
  };
}
