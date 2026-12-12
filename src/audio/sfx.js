/**
 * Hiệu ứng âm thanh giao diện + nhạc nền màn chờ + nhạc màn trình diễn.
 * Nguyên tắc: âm nhỏ, ngắn; im lặng hoàn toàn khi đang ghi âm để không lẫn vào giọng khách.
 */
import { out, musicOut } from "./engine.js";
import { prefs } from "../services/prefs.js";
import { asset } from "../asset.js";
import { semi, tone, bell, musicBox, marimba, glass, pluck, bass, noise, jingle, pop, sparkle } from "./synth.js";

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

/* ---------- nhạc màn trình diễn: "Deck the Halls" (nhạc dân gian) phối kiểu hộp nhạc + đàn dây gảy ---------- */
// giai điệu đúng nhịp gốc: [nốt (nửa cung so với Đô 5), số phách]
const DECK = [
  [[7, 1.5], [5, 0.5], [4, 1], [2, 1]], [[0, 1], [2, 1], [4, 1], [0, 1]],
  [[2, 0.5], [4, 0.5], [5, 0.5], [2, 0.5], [4, 1.5], [2, 0.5]], [[0, 1], [-1, 1], [0, 2]],
];
// hợp âm nền mỗi ô nhịp: [nốt gốc, các nốt trong hợp âm]
const DECK_CH = [[0, [0, 4, 7]], [0, [0, 4, 7]], [7, [-5, -1, 2, 5]], [0, [0, 4, 7]]];
/** đàn celesta: thân hộp nhạc + chút thuỷ tinh cho sáng, tiếng tròn không chói */
const celesta = (o, f, t, vol) => { musicBox(o, f, t, vol); glass(o, f * 2, t, vol * 0.18); };
/** lớp đệm êm: sóng sin vào chậm, nhả chậm */
const pad = (o, f, t, dur, vol) => tone(o, { f, t, dur, vol, a: 0.25 });
let dance = null;
export function startShowMusic() {
  stopShowMusic(0);
  dance = loop({
    bpm: 112, beatsPerBar: 4, bars: DECK.length, getOut: out, gain: 0.6,
    render(o, t, bar, spb) {
      let b = 0;
      for (const [s, len] of DECK[bar]) { celesta(o, n(s), t + b * spb, 0.12); b += len; }
      const [root, notes] = DECK_CH[bar];
      notes.forEach((s) => pad(o, semi(C5 / 2, s), t, spb * 4, 0.022));
      pluck(o, semi(C5 / 4, root), t, 0.12, spb * 1.2);                   // bass gảy nhịp 1 và 3
      pluck(o, semi(C5 / 4, root + 7), t + spb * 2, 0.1, spb * 1.2);
      jingle(o, t + spb, 0.022); jingle(o, t + spb * 3, 0.022);            // lục lạc khẽ ở phách 2 và 4
    },
  });
}
export function stopShowMusic(fade = 0.5) { dance?.stop(fade); dance = null; }

/** hồi hộp trước khi công bố: trống định âm cuộn dần to + chuỗi nốt đi lên */
export function drumroll(ms) {
  play((o, t) => {
    const dur = ms / 1000;
    let s = 0, step = 0.16;
    while (s < dur) {
      const k = s / dur;
      tone(o, { f: 98, t: t + s, dur: 0.3, vol: 0.05 + 0.13 * k, glide: 82, a: 0.004 });  // tiếng "thùm" trầm, ấm
      s += step; step = Math.max(0.06, step * 0.94);
    }
    // nốt đệm đi lên chậm theo từng phách cho cảm giác "sắp rồi…"
    for (let i = 0; i < 6; i++) celesta(o, n([-5, -3, -1, 0, 2, 4][i]), t + (dur / 6) * i, 0.05 + i * 0.01);
  });
}

/** công bố nhân vật: "tèn ten!" hai hợp âm sáng + chuông ngân; tier 0 (cực hiếm) thêm lấp lánh */
export function fanfare(tier = 2) {
  play((o, t) => {
    const horn = (f, tt, dur, vol) => { tone(o, { f, t: tt, dur, vol, type: "triangle", a: 0.02, vib: 0.12 }); tone(o, { f: f * 2, t: tt, dur: dur * 0.7, vol: vol * 0.25, a: 0.02 }); };
    [-5, 0, 4].forEach((s) => horn(n(s), t, 0.18, 0.09));                 // "tèn"
    [0, 4, 7, 12].forEach((s) => horn(n(s), t + 0.22, 1.3, 0.08));       // "ten!" ngân dài
    bass(o, C5 / 4, t + 0.22, 0.14, 1.2);
    bell(o, n(12), t + 0.22, 0.09, 1.8);
    noise(o, { t: t + 0.22, dur: 1.6, vol: 0.025, type: "highpass", f: 8000, a: 0.01 }); // chập cheng rất khẽ, chỉ như ánh lấp lánh
    sparkle(o, t + 0.4, 1568, tier === 0 ? 8 : 5, tier === 0 ? 0.06 : 0.04);
    if (tier === 0) [7, 12, 16].forEach((s, i) => celesta(o, n(s), t + 1.0 + i * 0.12, 0.1));
  });
}

/** ông già Noel bước ra: lục lạc khẽ */
export const santaIn = () => play((o, t) => { jingle(o, t, 0.05); jingle(o, t + 0.18, 0.04); });
/** câu thoại: không phát gì (để nhạc nền và chữ tự nói); giữ hàm để dễ bật lại */
export const bubble = () => {};

/* ---------- nhạc thẻ kết quả: bản thu thật, không lời, thuộc phạm vi công cộng ----------
 * "Fum, Fum, Fum" – Ban nhạc Không quân Hoa Kỳ (Heritage of America Band), Wikimedia Commons (public domain).
 * Chỉ phát khi bật cả "Âm thanh" lẫn "Nhạc nền"; ghi nguồn trong public/audio/NGUON.txt. */
const CARD_VOL = 0.4;
let cardEl = null, cardFade = 0;
const cardAudio = () => {
  if (!cardEl) { cardEl = new Audio(asset("/audio/fum-fum-fum.mp3")); cardEl.loop = true; cardEl.preload = "none"; }
  return cardEl;
};
const fadeCard = (to, secs, done) => {
  clearInterval(cardFade);
  const a = cardAudio(), from = a.volume, steps = Math.max(1, Math.round(secs * 20));
  let i = 0;
  cardFade = setInterval(() => {
    a.volume = Math.min(1, Math.max(0, from + ((to - from) * ++i) / steps));
    if (i >= steps) { clearInterval(cardFade); done?.(); }
  }, 50);
};
export function startCardMusic() {
  if (!prefs.sound || !prefs.music) return;
  const a = cardAudio();
  a.volume = 0; a.currentTime = 0;
  a.play().then(() => fadeCard(CARD_VOL, 1.2)).catch(() => {});   // bị chặn tự phát: im lặng, không báo lỗi
}
export function stopCardMusic(fade = 0.6) {
  if (!cardEl || cardEl.paused) return;
  fadeCard(0, fade, () => cardEl.pause());
}
