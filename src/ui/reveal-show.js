/**
 * Màn trình diễn kết quả (≤ 15 giây, chạm để tua):
 * đêm hội dân làng múa quanh cây thông khổng lồ → ông già Noel nhận xét giọng (hài hước)
 * → công bố nhân vật (hiệu ứng mạnh dần theo độ hiếm) → công bố độ hiếm → trả về để hiện thẻ.
 */
import { G, UI, PORTRAIT } from "./geom.js";
import { makeBubble, showBubble } from "./crowd.js";
import { xmasTreeSVG } from "./xmas-tree.js";
import { asset } from "../asset.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WORD_MS = 180, HOLD_MS = 1200; // tốc độ "nói" của ông già Noel: mỗi từ 0,18 s, đọc xong giữ 1,2 s
// toạ độ theo % khung (ngang 16:9, dọc 1:2)
// toạ độ theo % khung (ngang 16:9, dọc 1:2) — nhìn xa: cây nhỏ lại, 2 vòng dân làng
const L = PORTRAIT
  ? { treeX: 50, treeW: 72, groundY: 80, rings: [{ rx: 30, ry: 3.2 }, { rx: 45, ry: 6.5 }], charH: 5.2, santaX: 77, santaH: 13, santaY: 93, revealY: 40, revealW: 62, bubble: 1.15 }
  : { treeX: 50, treeW: 36, groundY: 84, rings: [{ rx: 22, ry: 4.5 }, { rx: 41, ry: 8.5 }], charH: 11, santaX: 86, santaH: 32, santaY: 97, revealY: 40, revealW: 24, bubble: 1.45 };

export function createShow(stage) {
  const frame = document.createElement("div");
  frame.className = "show-frame";
  frame.style.setProperty("--u", String(UI));
  frame.innerHTML = `
    <div class="show-sky" aria-hidden="true"><i class="show-aurora"></i><div class="show-meteors"></div></div>
    <div class="show-stars" aria-hidden="true"></div>
    <img class="show-bg" alt="" src="${G.dir}base-night-front.png">
    <div class="show-tree" aria-hidden="true">${xmasTreeSVG()}</div>
    <div class="show-ring" aria-hidden="true"></div>
    <img class="show-santa" alt="" src="${asset("/mood/santa-wave.png")}">
    <div class="show-spot" aria-hidden="true"><i class="show-spot__beam"></i><i class="show-spot__floor"></i></div>
    <div class="show-reveal" aria-live="polite"><div class="show-reveal__rays"></div><img class="show-reveal__art" alt=""><p class="show-reveal__name pulp"></p><p class="show-reveal__rare"></p><p class="show-reveal__tier"></p></div>
    <p class="show-skip"></p>`;
  stage.appendChild(frame);
  const $ = (s) => frame.querySelector(s);
  $(".show-tree").style.cssText = `left:${L.treeX}%;top:${L.groundY}%;width:${L.treeW}%`;
  $(".show-santa").style.cssText = `left:${L.santaX}%;top:${L.santaY}%;height:${L.santaH}%`;
  $(".show-reveal").style.cssText = `top:${L.revealY}%`;
  $(".show-reveal__art").style.width = `${L.revealW}cqw`;
  // sao trời đêm (cố định, lấp lánh)
  let seed = 9; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  $(".show-stars").innerHTML = Array.from({ length: 110 }, (_, i) => `<i class="${i % 9 === 0 ? "big" : ""}" style="left:${1 + r() * 98}%;top:${4 + r() * (L.groundY - 22)}%;animation-delay:${-r() * 3}s;animation-duration:${1.4 + r() * 2.6}s;--s:${(0.35 + r() * 0.65).toFixed(2)}"></i>`).join("");
  // sao băng: mỗi 1,2–3,2 s một vệt bay chéo qua trời
  const meteors = $(".show-meteors");
  const meteor = () => {
    if (!frame.isConnected) return;
    if (frame.classList.contains("is-on") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const m = document.createElement("i");
      m.style.cssText = `left:${15 + Math.random() * 80}%;top:${3 + Math.random() * 30}%;--len:${10 + Math.random() * 10}cqw;animation-duration:${0.8 + Math.random() * 0.6}s`;
      m.addEventListener("animationend", () => m.remove(), { once: true });
      meteors.appendChild(m);
    }
    setTimeout(meteor, 1200 + Math.random() * 2000);
  };
  setTimeout(meteor, 1500);
  const bubble = makeBubble();
  bubble.classList.add("is-santa-talk");
  frame.appendChild(bubble);
  return { frame, $, bubble };
}

/** Chạy chuỗi trình diễn. opts: { characters, character, pct, tier, lines:{s1..s4,rare,tierText,skip}, celebrate, reduce, isLive, cue }
 *  cue(tên, giá trị): báo các mốc để phát âm thanh — start, santa, say, dim(ms), reveal(tier), end */
export async function runShow(show, opts) {
  const { frame, $, bubble } = show;
  const { characters, character, pct, tier, lines, celebrate, reduce, isLive } = opts;
  const cue = opts.cue || (() => {});
  frame.className = "show-frame";
  bubble.hidden = true;
  const reveal = $(".show-reveal");
  reveal.className = "show-reveal";
  $(".show-reveal__art").src = character.art;
  $(".show-reveal__name").textContent = lines.name;
  $(".show-reveal__rare").textContent = lines.rare;
  $(".show-reveal__tier").textContent = lines.tierText;
  $(".show-skip").textContent = lines.skip;

  // dân làng: lấy ngẫu nhiên, không gồm nhân vật kết quả (để dành công bố)
  // đủ 40 dân làng; nhân vật kết quả đứng ở vòng ngoài để vòng quay dừng đúng vào nó
  const others = characters.filter((c) => c.id !== character.id).sort(() => Math.random() - 0.5);
  const innerN = Math.round(characters.length * 0.38);
  const pool = [...others.slice(0, innerN), character, ...others.slice(innerN)];
  const ring = $(".show-ring");
  ring.innerHTML = pool.map((c) => `<img alt="" src="${c.art}">`).join("");
  // chia 2 vòng: vòng trong ít người, xoay ngược chiều vòng ngoài
  const inner = innerN;
  const dancers = [...ring.children].map((el, i) => {
    const k = i < inner ? 0 : 1, n = k ? pool.length - inner : inner, j = k ? i - inner : i;
    return { el, ring: k, a: (j / n) * Math.PI * 2 + (k ? 0 : 0.2), ph: i * 0.9, dir: k ? 1 : -1, sway: 0.6 + Math.random() * 0.8, chosen: pool[i] === character };
  });
  const chosen = dancers.find((d) => d.chosen);

  let skipped = false, raf = 0, last = performance.now(), clock = 0;
  // spin: tốc độ vòng quay (1 → 0 khi sắp công bố); energy: độ nhún/lắc của dân làng
  const motion = { spin: 1, energy: 1, slowFrom: 0, slowMs: 0 };
  const onSkip = () => { skipped = true; };
  frame.addEventListener("pointerdown", onSkip);
  function dance(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    // dừng vòng: quay nhanh lên rồi chậm dần đều, dừng khi nhân vật kết quả đứng chính giữa phía trước (góc π/2)
    let ease = -1;
    if (motion.slowMs) { const k = Math.min(1, (now - motion.slowFrom) / motion.slowMs); ease = 1 - (1 - k) ** 2; motion.energy = 0.15 + 0.85 * (1 - k); }
    clock += dt * (0.3 + 0.7 * motion.energy);
    const t = clock;
    for (const d of dancers) {
      if (ease >= 0) d.a = d.a0 + d.dir * motion.dist * ease;
      else if (!reduce) d.a += dt * 0.45 * d.dir;
      const R = L.rings[d.ring], a = d.a, depth = Math.sin(a); // -1 sau cây, +1 trước cây
      const x = L.treeX + Math.cos(a) * R.rx, y = L.groundY - 1 + depth * R.ry, k = (d.ring ? 0.9 : 0.8) + (depth + 1) * 0.12;
      const hop = reduce ? 0 : -Math.abs(Math.sin(t * 6 + d.ph)) * 9 * motion.energy;
      const sway = reduce ? 0 : Math.sin(t * 3.2 * d.sway + d.ph) * 11 * motion.energy;       // lắc lư
      const z = depth < 0 ? 10 + Math.round((depth + 1) * 5) : 30 + Math.round(depth * 5);
      d.el.style.cssText = `left:${x}%;top:${y}%;height:${L.charH * k}%;z-index:${z};transform:translate(-50%,calc(-100% + ${hop}%)) rotate(${sway}deg) scaleX(${Math.cos(a) * d.dir > 0 ? -1 : 1})`;
    }
    raf = requestAnimationFrame(dance);
  }
  raf = requestAnimationFrame(dance);

  // chờ có thể bị tua: trả về false khi phải dừng
  const wait = async (ms) => { const end = performance.now() + ms; while (performance.now() < end) { if (skipped || !isLive()) return false; await sleep(50); } return !skipped && isLive(); };
  // nói từng từ: hiện khung đủ chữ (ẩn), rồi lần lượt bật từng từ; trả về thời gian cần chờ
  let typing = 0;
  const say = (text) => {
    const s = $(".show-santa").getBoundingClientRect(), f = frame.getBoundingClientRect();
    showBubble(bubble, ((s.left + s.width * 0.3 - f.left) / f.width) * 100, ((s.top + s.height * 0.08 - f.top) / f.height) * 100, text, false, L.bubble);
    cue("say");
    const words = text.split(" ");
    const p = bubble.querySelector("p");
    p.innerHTML = `<span class="ws">${words.map((w) => `<span class="w">${w}</span>`).join(" ")}</span>`;
    const spans = [...p.querySelectorAll(".w")];
    clearInterval(typing);
    if (reduce) spans.forEach((e) => e.classList.add("on"));
    else { let i = 0; typing = setInterval(() => { spans[i++]?.classList.add("on"); if (i >= spans.length) clearInterval(typing); }, WORD_MS); }
    return (reduce ? 0 : words.length * WORD_MS) + HOLD_MS;
  };

  try {
    frame.classList.add("is-on");                       // 0 s: đêm hội
    cue("start");
    if (!(await wait(2100))) return;
    frame.classList.add("santa-in");                    // 2,6 s: ông già Noel bước ra
    cue("santa");
    if (!(await wait(450))) return;
    if (!(await wait(say(lines.s1)))) return;           // nhận xét tone
    if (!(await wait(say(lines.s2)))) return;           // bài hát
    if (!(await wait(say(lines.s3)))) return;           // người nổi tiếng (ghép cho vui)
    // "Và nhân vật của bạn là…": đèn tối dần, vòng múa chậm dần rồi dừng
    const s4ms = say(lines.s4);
    frame.classList.add("dim");
    cue("dim", s4ms);
    // quãng quay còn lại để nhân vật kết quả dừng ở góc π/2 (trước cây, chính giữa); quay ít nhất ~1 vòng cho hồi hộp
    const TAU = Math.PI * 2, need = (((Math.PI / 2 - chosen.a) * chosen.dir) % TAU + TAU) % TAU;
    for (const d of dancers) d.a0 = d.a;
    Object.assign(motion, { dist: reduce ? need : need + TAU, slowFrom: performance.now(), slowMs: reduce ? 1 : Math.max(2200, s4ms - 200) });
    if (!(await wait(s4ms))) return;
    // ông già Noel xướng tên → nhân vật đứng giữa sân khấu, đèn rọi từ trên xuống, một mình nhảy múa
    say(`${lines.name}!`);
    frame.classList.add("spot-on");
    cue("reveal", tier);
    chosen.el.classList.add("is-chosen-out");          // bản trong vòng lùi đi, bản to bước ra giữa sân khấu
    reveal.classList.add("pop", `tier-${tier}`);
    const a = $(".show-reveal__art").getBoundingClientRect();
    // chùm đèn chiếu đúng xuống chân nhân vật (đo sau khi nhân vật đã phóng to xong)
    setTimeout(() => {
      const r = $(".show-reveal__art").getBoundingClientRect(), f = frame.getBoundingClientRect();
      const feet = ((r.bottom - f.top) / f.height) * 100;
      $(".show-spot__beam").style.height = `${feet + 2}%`;
      $(".show-spot__floor").style.top = `${feet - 1}%`;
    }, 750);
    celebrate({ ultra: tier === 0, origin: { x: a.left + a.width / 2, y: a.top + a.height / 2 } });
    if (!(await wait(1600))) return;
    bubble.hidden = true;
    reveal.classList.add("dance");
    if (!(await wait(1400))) return;
    reveal.classList.add("rare");                       // ~11,2 s: độ hiếm
    await wait(2200);                                   // ~13,4 s → hiện thẻ
  } finally {
    cue("end");
    clearInterval(typing);
    frame.removeEventListener("pointerdown", onSkip);
    cancelAnimationFrame(raf);
    bubble.hidden = true;
  }
}
