/** Kiểm thử "giọng" 40 nhân vật: nhân vật nào cũng có âm riêng, cao độ đi đúng từ trầm đến cao. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { VOICES, noteFreq } from "../src/audio/voices.js";

const dir = new URL("../src/data/characters/", import.meta.url);
const notes = JSON.parse(readFileSync(new URL("../src/data/notes.json", import.meta.url))).notes;
const chars = readdirSync(dir).filter((d) => /^\d\d-/.test(d)).map((d) => JSON.parse(readFileSync(new URL(`${d}/character.json`, dir))));

test("đủ 40 giọng, khớp đúng mã nhân vật, không thừa", () => {
  assert.equal(chars.length, 40);
  for (const c of chars) assert.equal(typeof VOICES[c.id], "function", `thiếu giọng cho ${c.id}`);
  assert.equal(Object.keys(VOICES).length, 40);
});

test("cao độ các nốt tăng dần từ trầm đến cao, nằm trong dải nghe rõ", () => {
  const fs = notes.map((n) => noteFreq(n.id));
  for (let i = 1; i < fs.length; i++) assert.ok(fs[i] > fs[i - 1], `${notes[i].id} phải cao hơn ${notes[i - 1].id}`);
  assert.ok(fs[0] > 300 && fs.at(-1) < 1500, `dải ${fs[0].toFixed(0)}–${fs.at(-1).toFixed(0)} Hz`);
});
