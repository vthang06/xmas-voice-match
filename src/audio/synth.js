/**
 * Các "nhạc cụ" tổng hợp nhỏ. Mọi hàm nhận o = { ctx, dest } và thời điểm bắt đầu t (giây, theo ctx.currentTime),
 * nên dùng được cả với AudioContext thật lẫn OfflineAudioContext (để kiểm thử).
 */

export const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const MINOR = [0, 2, 3, 5, 7, 8, 10];
export const semi = (f, s) => f * 2 ** (s / 12);
/** Bậc thứ d của gam (d có thể âm hoặc vượt 7: tự đổi quãng tám). */
export function degree(f, scale, d) {
  const o = Math.floor(d / 7), i = ((d % 7) + 7) % 7;
  return semi(f, scale[i] + 12 * o);
}

/** Đường bao âm lượng: lên nhanh trong a giây, tắt dần theo hàm mũ trong dur giây. */
function env(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, dur));
}

/** Một dao động đơn. glide: tần số đích (trượt cao độ), vib: độ rung (nửa cung). */
export function tone(o, { f, t, dur = 0.4, type = "sine", vol = 0.2, a = 0.005, glide = 0, vib = 0, vibRate = 5.5, lp = 0, dest }) {
  const { ctx } = o;
  if (f >= ctx.sampleRate * 0.45 || (glide && glide >= ctx.sampleRate * 0.45)) return; // bồi âm vượt ngưỡng nghe: bỏ
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t + dur * 0.9);
  if (vib) {
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = vibRate; lg.gain.value = f * (2 ** (vib / 12) - 1);
    lfo.connect(lg).connect(osc.frequency); lfo.start(t); lfo.stop(t + dur + 0.05);
  }
  let node = osc;
  if (lp) { const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = lp; node.connect(fl); node = fl; }
  node.connect(g).connect(dest || o.dest);
  env(g, t, a, vol, dur);
  osc.start(t); osc.stop(t + dur + 0.05);
}

/** Nhiều bồi âm cùng lúc (chuông, hộp nhạc…). parts: [[tỉ lệ tần số, âm lượng, thời gian tắt]] */
export function partials(o, f, t, vol, parts, type = "sine") {
  for (const [r, g, d] of parts) tone(o, { f: f * r, t, dur: d, vol: vol * g, type, a: 0.003 });
}

export const bell = (o, f, t, vol = 0.2, dur = 1.6) =>
  partials(o, f, t, vol, [[1, 1, dur], [2.01, 0.45, dur * 0.7], [2.76, 0.3, dur * 0.5], [5.4, 0.14, dur * 0.3], [0.5, 0.25, dur]]);
export const musicBox = (o, f, t, vol = 0.18) =>
  partials(o, f, t, vol, [[1, 1, 0.9], [2, 0.18, 0.4], [4, 0.12, 0.25], [6.1, 0.05, 0.12]]);
export const marimba = (o, f, t, vol = 0.22) =>
  partials(o, f, t, vol, [[1, 1, 0.45], [4, 0.25, 0.12], [9.9, 0.06, 0.05]]);
export const glass = (o, f, t, vol = 0.14) =>
  partials(o, f, t, vol, [[1, 1, 1.4], [2.32, 0.4, 0.9], [4.25, 0.2, 0.5], [6.63, 0.08, 0.3]]);
export const pluck = (o, f, t, vol = 0.22, dur = 0.3) => tone(o, { f, t, dur, vol, type: "triangle", a: 0.002 });
export const flute = (o, f, t, vol = 0.14, dur = 0.5) => {
  tone(o, { f, t, dur, vol, a: 0.05, vib: 0.25, vibRate: 5 });
  tone(o, { f: f * 2, t, dur: dur * 0.8, vol: vol * 0.12, a: 0.05 });
};
export const brass = (o, f, t, vol = 0.14, dur = 0.35) => {
  tone(o, { f, t, dur, vol, type: "sawtooth", a: 0.03, lp: f * 4 });
  tone(o, { f: f * 1.003, t, dur, vol: vol * 0.6, type: "square", a: 0.03, lp: f * 3 });
};
export const bass = (o, f, t, vol = 0.22, dur = 0.35) => {
  tone(o, { f, t, dur, vol, type: "triangle", a: 0.005 });
  tone(o, { f: f * 2, t, dur: dur * 0.5, vol: vol * 0.2, a: 0.005 });
};

/* ---- tiếng ồn: gió, lửa, tuyết, trống ---- */
const noiseBuf = new WeakMap();
function buffer(ctx) {
  let b = noiseBuf.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseBuf.set(ctx, b);
  }
  return b;
}
/** Tiếng ồn có lọc. f2: tần số lọc trượt tới (gió vút, cọ quẹt). */
export function noise(o, { t, dur = 0.3, vol = 0.15, type = "bandpass", f = 1200, f2 = 0, q = 1, a = 0.005 }) {
  const { ctx } = o;
  const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buffer(ctx);
  src.loop = true;
  fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  src.connect(fl).connect(g).connect(o.dest);
  env(g, t, a, vol, dur);
  src.start(t, Math.random()); src.stop(t + dur + 0.05);
}

/** Lục lạc xe trượt tuyết: vài tiếng kim loại cao + tiếng xóc. */
export function jingle(o, t, vol = 0.12) {
  for (let i = 0; i < 4; i++) {
    const tt = t + i * 0.018 + Math.random() * 0.01;
    partials(o, 2600 + Math.random() * 2600, tt, vol * 0.5, [[1, 1, 0.22], [1.48, 0.6, 0.16], [2.3, 0.3, 0.1]]);
  }
  noise(o, { t, dur: 0.12, vol: vol * 0.6, type: "highpass", f: 6000 });
}

/** Giọng "a-ô" (ho ho, la la, hu hu): sóng răng cưa qua 2 bộ lọc khoang miệng. */
export function vowel(o, { f, t, dur = 0.25, vol = 0.14, formants = [[600, 1], [1000, 0.5]], vib = 0.2, glide = 0 }) {
  const { ctx } = o;
  const g = ctx.createGain(); g.gain.value = 1; g.connect(o.dest);
  for (const [ff, gg] of formants) {
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = ff; bp.Q.value = 6;
    const amp = ctx.createGain(); amp.gain.value = gg * 3;
    bp.connect(amp).connect(g);
    tone({ ctx, dest: bp }, { f, t, dur, vol, type: "sawtooth", a: 0.02, vib, glide });
  }
}

/** Tiếng gõ gỗ (vó ngựa, gõ búa nhẹ, tick). */
export const knock = (o, t, f = 700, vol = 0.2) => {
  tone(o, { f, t, dur: 0.08, vol, type: "sine", glide: f * 0.6 });
  noise(o, { t, dur: 0.03, vol: vol * 0.6, f: f * 3, q: 2 });
};
/** Tiếng bụp (bong bóng, nút bấm). */
export const pop = (o, t, f = 500, vol = 0.2) => tone(o, { f, t, dur: 0.12, vol, glide: f * 2.2, a: 0.002 });
/** Lấp lánh: chuỗi nốt thuỷ tinh cao lên nhanh. */
export function sparkle(o, t, f = 1760, n = 6, vol = 0.07, step = 0.045) {
  for (let i = 0; i < n; i++) glass(o, semi(f, [0, 4, 7, 12, 16, 19, 24, 28][i % 8]), t + i * step, vol);
}
