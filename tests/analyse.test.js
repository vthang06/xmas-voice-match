/**
 * Kiểm thử thuật toán với tín hiệu giả lập giọng nói (có hài âm, có ồn, có nhạc nền).
 * Bám theo tiêu chí nghiệm thu (brief mục 12):
 *  - nam / nữ / trẻ em ra đúng vùng trầm / giữa / cao
 *  - cùng một giọng lặp lại cho nốt giống nhau hoặc lệch tối đa 1 nốt
 *  - giọng đều → thứ, giọng lên xuống nhiều → trưởng
 *  - im lặng / chỉ có ồn → "chưa nghe rõ"
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyse, classify, pickNote } from "../src/audio/analyse.js";

const notes = JSON.parse(readFileSync(new URL("../src/data/notes.json", import.meta.url))).notes;
const cfg = JSON.parse(readFileSync(new URL("../src/config/settings.json", import.meta.url))).analysis;
const SR = 48000;

// PRNG cố định để kết quả lặp lại được
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

/**
 * Giọng giả lập: tần số cơ bản trượt theo đường "ngữ điệu" (độ lên xuống = swingSt nửa cung),
 * có 5 hài âm giảm dần, có khoảng lặng giữa các âm tiết, cộng ồn trắng và (tuỳ chọn) nhạc nền.
 */
function voice({ f0, swingSt = 0.8, seconds = 5, noise = 0.004, music = 0, seed = 1, level = 0.25 }) {
  const n = Math.floor(SR * seconds), out = new Float32Array(n), r = rng(seed);
  let phase = 0, mphase = 0;
  const syll = 0.22; // giây mỗi âm tiết
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const k = Math.floor(t / syll);
    const inSyll = (t % syll) / syll;
    const voiced = t > 0.4 && inSyll < 0.78;                  // 0.4s đầu chưa nói, nghỉ giữa âm tiết
    const contour = swingSt * (Math.sin(t * 2.1) * 0.8 + Math.sin(k * 1.7) * 0.6);
    const f = f0 * 2 ** (contour / 12);
    phase += (2 * Math.PI * f) / SR;
    let s = 0;
    if (voiced) for (let h = 1; h <= 5; h++) s += Math.sin(phase * h) / (h * 1.4);
    s *= level * (voiced ? Math.sin(Math.PI * Math.min(1, inSyll / 0.78)) : 0);
    if (music) { mphase += (2 * Math.PI * 523.25) / SR; s += music * (Math.sin(mphase) + Math.sin(mphase * 1.26)) * 0.5; }
    out[i] = s + (r() * 2 - 1) * noise;
  }
  return out;
}
const zone = (id) => { const i = notes.findIndex((n) => n.id === id); return i < 7 ? "tram" : i < 14 ? "giua" : "cao"; };
const idx = (id) => notes.findIndex((n) => n.id === id);

test("bảng nốt: chọn đúng khoảng Hz", () => {
  assert.equal(pickNote(notes, 92).id, "fa-tram");
  assert.equal(pickNote(notes, 93).id, "sol-tram");
  assert.equal(pickNote(notes, 200).id, "sol");
  assert.equal(pickNote(notes, 311).id, "mi-cao");
  assert.equal(pickNote(notes, 480).id, "mi-cao");
});

test("giọng nam / nữ / trẻ em ra đúng vùng", () => {
  assert.equal(zone(analyse(voice({ f0: 110 }), SR, notes, cfg).noteId), "tram");
  assert.equal(zone(analyse(voice({ f0: 196 }), SR, notes, cfg).noteId), "giua");
  assert.equal(zone(analyse(voice({ f0: 300 }), SR, notes, cfg).noteId), "cao");
});

test("cùng một giọng nói 3 lần: nốt giống nhau hoặc lệch tối đa 1 nốt", () => {
  for (const f0 of [105, 150, 230]) {
    const ids = [1, 2, 3].map((seed) => analyse(voice({ f0, seed, noise: 0.006 }), SR, notes, cfg).noteId).map(idx);
    assert.ok(Math.max(...ids) - Math.min(...ids) <= 1, `f0=${f0}: ${ids}`);
  }
});

test("giọng đều → thứ, giọng lên xuống nhiều → trưởng", () => {
  assert.equal(analyse(voice({ f0: 180, swingSt: 0.6 }), SR, notes, cfg).mode, "minor");
  assert.equal(analyse(voice({ f0: 180, swingSt: 4.5 }), SR, notes, cfg).mode, "major");
});

test("im lặng hoặc chỉ có tiếng ồn → chưa nghe rõ (null)", () => {
  assert.equal(analyse(new Float32Array(SR * 5), SR, notes, cfg), null);
  const noise = new Float32Array(SR * 5), r = rng(9);
  for (let i = 0; i < noise.length; i++) noise[i] = (r() * 2 - 1) * 0.05;
  assert.equal(analyse(noise, SR, notes, cfg), null);
});

test("có ồn chợ + nhạc nền nhỏ vẫn ra kết quả ổn định", () => {
  const base = analyse(voice({ f0: 140 }), SR, notes, cfg);
  const noisy = analyse(voice({ f0: 140, noise: 0.02, music: 0.03, seed: 5 }), SR, notes, cfg);
  assert.ok(noisy, "phải ra kết quả");
  assert.ok(Math.abs(idx(noisy.noteId) - idx(base.noteId)) <= 1, `${base.noteId} vs ${noisy.noteId}`);
});

test("lỗi nhảy quãng tám không làm giọng đều thành trưởng", () => {
  const p = Array.from({ length: 60 }, (_, i) => (i % 10 === 0 ? 300 : 150 * 2 ** ((Math.sin(i) * 0.4) / 12)));
  assert.equal(classify(p, notes, cfg).mode, "minor");
});
