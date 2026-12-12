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

const C5 = 523.25, n = (s) => semi(C5, s);
/** đàn celesta: thân hộp nhạc + chút thuỷ tinh cho sáng, tiếng tròn không chói */
const celesta = (o, f, t, vol) => { musicBox(o, f, t, vol); glass(o, f * 2, t, vol * 0.18); };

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

/* ---------- nhạc nền bằng bản thu thật (không lời, phạm vi công cộng / CC BY) ----------
 * Mỗi màn một bài; chỉ phát khi bật cả "Âm thanh" lẫn "Nhạc nền". Nguồn & giấy phép: public/audio/NGUON.txt.
 * Màn ghi âm không có nhạc để không lẫn vào giọng khách. */
const TRACKS = {
  attract: { file: "intro-merry.mp3", vol: 0.3 },      // We Wish You a Merry Christmas (nhạc cụ ảo)
  intro: { file: "attract-bells.mp3", vol: 0.35 },      // The Merry Bells of Speyer
  show: { file: "show-parade.mp3", vol: 0.4 },         // Parade of the Wooden Soldiers (ban nhạc)
  card: { file: "card-merry.mp3", vol: 0.35 },         // We Wish You a Merry Christmas (Alexander Nakarada)
};
const playing = {};
const fadeTo = (a, to, secs, done) => {
  clearInterval(a._fade);
  const from = a.volume, steps = Math.max(1, Math.round(secs * 20));
  let i = 0;
  a._fade = setInterval(() => {
    a.volume = Math.min(1, Math.max(0, from + ((to - from) * ++i) / steps));
    if (i >= steps) { clearInterval(a._fade); done?.(); }
  }, 50);
};
function playTrack(name) {
  if (!prefs.sound || !prefs.music || playing[name]) return;
  const t = TRACKS[name], a = new Audio(asset(`/audio/${t.file}`));
  a.loop = true; a.volume = 0; playing[name] = a;
  a.play().then(() => { if (playing[name] === a) fadeTo(a, t.vol, 1.2); }).catch(() => { if (playing[name] === a) delete playing[name]; });
}
function stopTrack(name, fade = 0.6) {
  const a = playing[name]; if (!a) return;
  delete playing[name];
  fadeTo(a, 0, fade, () => a.pause());
}
/** hạ nhỏ nhạc màn chờ khi ông già Noel bay tới (down=true), rồi trả về như cũ (down=false) */
export function duckAmbient(down) {
  const a = playing.attract; if (a) fadeTo(a, down ? 0.04 : TRACKS.attract.vol, down ? 0.8 : 1.5);
}
/** ông già Noel đáp xuống mái nhà: lục lạc + giọng "Ho ho ho! Merry Christmas!" (giọng đọc có sẵn của trình duyệt, trầm & chậm) */
export function santaMerry() {
  play((o, t) => { jingle(o, t, 0.1); jingle(o, t + 0.35, 0.08); });
  if (!prefs.sound || !("speechSynthesis" in window)) return;
  try {
    const u = new SpeechSynthesisUtterance("Ho, ho, ho! Merry Christmas!");
    u.lang = "en-US"; u.pitch = 0.4; u.rate = 0.8; u.volume = 1;
    const v = speechSynthesis.getVoices().find((x) => /^en[-_]US/i.test(x.lang) && /male|daniel|alex|fred|david|mark|guy/i.test(x.name)) || speechSynthesis.getVoices().find((x) => /^en/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch { /* không có giọng đọc: chỉ còn tiếng lục lạc */ }
}
export const startAmbient = () => playTrack("attract");
export const stopAmbient = (fade = 0.8) => stopTrack("attract", fade);
export const startIntroMusic = () => playTrack("intro");
export const stopIntroMusic = (fade = 0.6) => stopTrack("intro", fade);
export const startShowMusic = () => playTrack("show");
export const stopShowMusic = (fade = 0.5) => stopTrack("show", fade);
export const startCardMusic = () => playTrack("card");
export const stopCardMusic = (fade = 0.6) => stopTrack("card", fade);
