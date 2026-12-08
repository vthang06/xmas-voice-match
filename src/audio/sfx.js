/**
 * Hiệu ứng âm thanh giao diện + nhạc nền màn chờ + nhạc màn trình diễn.
 * Nguyên tắc: âm nhỏ, ngắn; im lặng hoàn toàn khi đang ghi âm để không lẫn vào giọng khách.
 */
import { out, musicOut } from "./engine.js";
import { semi, tone, bell, musicBox, marimba, glass, brass, bass, noise, jingle, pop, sparkle } from "./synth.js";

const at = (o, d = 0) => o.ctx.currentTime + d;
const play = (fn) => { const o = out(); if (o) fn(o, at(o)); };

/* ---------- hiệu ứng ngắn ---------- */
export const sfx = {
  /** chạm nút */
  tap: () => play((o, t) => pop(o, t, 520, 0.12)),
  /** mở thẻ luật: giấy lật + nốt nhẹ */
  rules: () => play((o, t) => { noise(o, { t, dur: 0.16, vol: 0.08, f: 2500, f2: 1200 }); marimba(o, 784, t + 0.08, 0.14); }),
  /** bão tuyết chuyển màn: gió vút + lục lạc */
  wind: () => play((o, t) => { noise(o, { t, dur: 1.1, vol: 0.14, f: 300, f2: 2200, q: 0.7, a: 0.25 }); jingle(o, t + 0.5, 0.06); }),
  /** ghi âm xong (không phát lúc bắt đầu để khỏi lẫn vào giọng) */
  recDone: () => play((o, t) => { marimba(o, 784, t, 0.16); marimba(o, 1175, t + 0.1, 0.16); }),
  /** chưa nghe rõ / lỗi: hai nốt đi xuống nhẹ nhàng */
  oops: () => play((o, t) => { marimba(o, 659, t, 0.16); marimba(o, 523, t + 0.16, 0.16); }),
  /** thẻ kết quả bật ra */
  card: () => play((o, t) => { noise(o, { t, dur: 0.25, vol: 0.08, f: 800, f2: 3000 }); pop(o, t + 0.18, 440, 0.14); }),
  /** tên + % hiện ra */
  name: () => play((o, t) => sparkle(o, t, 1568, 5, 0.05)),
  /** tiếng tick khi % đếm lùi */
  tick: () => play((o, t) => tone(o, { f: 2200, t, dur: 0.03, vol: 0.03, type: "square", lp: 4000 })),
  /** thẻ cùng vibe lật xuống + mã QR hiện */
  flip: () => play((o, t) => { noise(o, { t, dur: 0.14, vol: 0.07, f: 2000, f2: 900 }); glass(o, 2093, t + 0.2, 0.08); }),
  /** pháo giấy bung */
  confetti: (ultra) => play((o, t) => {
    for (let i = 0; i < (ultra ? 7 : 4); i++) pop(o, t + i * 0.07 + Math.random() * 0.04, 300 + Math.random() * 400, 0.1);
    sparkle(o, t + 0.2, 1760, ultra ? 8 : 5, 0.05);
  }),
};

/* ---------- bộ hẹn giờ phát nhạc (lookahead) ---------- */
function loop({ bpm, beatsPerBar, bars, render, getOut, gain = 1 }) {
  let timer = 0, nextBar = 0, bar = 0, stopped = false, node = null;
  const spb = 60 / bpm;
  const tick = () => {
    const base = getOut();
    if (!base) { nextBar = 0; return; }        // tắt âm / chưa mở khoá: chờ
    if (!node) {
      node = base.ctx.createGain(); node.gain.value = gain; node.connect(base.dest);
    }
    const o = { ctx: base.ctx, dest: node };
    if (!nextBar || nextBar < base.ctx.currentTime) nextBar = base.ctx.currentTime + 0.1;
    while (nextBar < base.ctx.currentTime + 0.6) {
      render(o, nextBar, bar % bars, spb);
      nextBar += spb * beatsPerBar; bar++;
    }
  };
  timer = setInterval(tick, 150); tick();
  return {
    stop(fade = 0.4) {
      if (stopped) return; stopped = true; clearInterval(timer);
      if (node) {
        const t = node.context.currentTime;
        node.gain.setValueAtTime(node.gain.value, t);
        node.gain.linearRampToValueAtTime(0.0001, t + fade);
        setTimeout(() => node.disconnect(), fade * 1000 + 600);
      }
    },
  };
}

/* ---------- nhạc nền màn chờ: hộp nhạc chơi "Jingle Bells" (nhạc dân gian, không bản quyền) ---------- */
const C5 = 523.25, n = (s) => semi(C5, s);
// [nốt (nửa cung so với Đô), số phách]; null = lặng
const JINGLE = [
  [[4, 1], [4, 1], [4, 2]], [[4, 1], [4, 1], [4, 2]], [[4, 1], [7, 1], [0, 1.5], [2, 0.5]], [[4, 4]],
  [[5, 1], [5, 1], [5, 1.5], [5, 0.5]], [[5, 1], [4, 1], [4, 1], [4, 0.5], [4, 0.5]], [[4, 1], [2, 1], [2, 1], [4, 1]], [[2, 2], [7, 2]],
  [[4, 1], [4, 1], [4, 2]], [[4, 1], [4, 1], [4, 2]], [[4, 1], [7, 1], [0, 1.5], [2, 0.5]], [[4, 4]],
  [[5, 1], [5, 1], [5, 1.5], [5, 0.5]], [[5, 1], [4, 1], [4, 1], [4, 0.5], [4, 0.5]], [[7, 1], [7, 1], [5, 1], [2, 1]], [[0, 4]],
];
const ROOTS = [0, 0, 0, 0, 5, 0, 7, 7, 0, 0, 0, 0, 5, 0, 7, 0]; // hợp âm nền mỗi ô nhịp (I – IV – V)
let ambient = null;
export function startAmbient() {
  if (ambient) return;
  ambient = loop({
    bpm: 92, beatsPerBar: 4, bars: JINGLE.length, getOut: musicOut, gain: 0.5,
    render(o, t, bar, spb) {
      let b = 0;
      for (const [s, len] of JINGLE[bar]) { musicBox(o, n(s), t + b * spb, 0.12); b += len; }
      const r = ROOTS[bar];
      bass(o, semi(C5 / 4, r), t, 0.1, spb * 1.6);
      musicBox(o, semi(C5 / 2, r + 7), t + spb * 2, 0.05);
      if (bar % 4 === 3) jingle(o, t + spb * 3, 0.04);   // lục lạc nhẹ cuối mỗi câu
    },
  });
}
export function stopAmbient() { ambient?.stop(0.8); ambient = null; }

/* ---------- nhạc màn trình diễn: lục lạc + bass nhảy + mộc cầm "Deck the Halls" ---------- */
const DECK = [[7, 5, 4, 2], [0, 2, 4, 0], [2, 4, 5, 2], [4, 2, 0, -1], [0, null, null, null]];
let dance = null;
export function startShowMusic() {
  stopShowMusic(0);
  dance = loop({
    bpm: 128, beatsPerBar: 4, bars: 8, getOut: out, gain: 0.55,
    render(o, t, bar, spb) {
      const roots = [0, 5, 7, 0, 0, 5, 7, 0];
      for (let i = 0; i < 4; i++) {
        bass(o, semi(C5 / 4, roots[bar] + (i % 2 ? 7 : 0)), t + i * spb, 0.12, spb * 0.8);
        jingle(o, t + i * spb + spb / 2, 0.035);
      }
      const mel = DECK[bar % 4];
      mel.forEach((s, i) => { if (s !== null) marimba(o, n(s), t + i * spb, 0.13); });
    },
  });
}
export function stopShowMusic(fade = 0.5) { dance?.stop(fade); dance = null; }

/** trống dồn hồi hộp trong ms mili giây, dày dần rồi dừng */
export function drumroll(ms) {
  play((o, t) => {
    const dur = ms / 1000;
    let s = 0, step = 0.12;
    while (s < dur) {
      noise(o, { t: t + s, dur: 0.06, vol: 0.05 + 0.08 * (s / dur), type: "bandpass", f: 1800, q: 0.8 });
      s += step; step = Math.max(0.045, step * 0.93);
    }
  });
}

/** công bố nhân vật: chập cheng + kèn đồng; tier 0 (cực hiếm) thêm hợp âm và lấp lánh */
export function fanfare(tier = 2) {
  play((o, t) => {
    noise(o, { t, dur: 1.4, vol: 0.12, type: "highpass", f: 5000, a: 0.002 });
    [[0, 0], [4, 0.12], [7, 0.24], [12, 0.36]].forEach(([s, d]) => brass(o, n(s) / 2, t + d, 0.11, d === 0.36 ? 0.8 : 0.14));
    bell(o, n(12), t + 0.36, 0.1, 1.4);
    if (tier === 0) { [4, 7, 12].forEach((s) => brass(o, n(s) / 2, t + 0.9, 0.07, 0.8)); sparkle(o, t + 0.9, 2093, 8, 0.06); }
  });
}

/** ông già Noel bước ra */
export const santaIn = () => play((o, t) => { jingle(o, t, 0.08); jingle(o, t + 0.15, 0.06); });
/** mỗi câu ông già Noel nói: tiếng "pip" nhẹ như bong bóng thoại */
export const bubble = () => play((o, t) => pop(o, t, 700, 0.06));
