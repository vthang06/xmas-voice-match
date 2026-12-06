/** Kiểm thử dữ liệu 40 nhân vật + độ hiếm + link trang kỷ niệm. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { rarityPct, tierOf } from "../src/services/stats.js";
import { parseLink } from "../src/services/result-link.js";

const dir = new URL("../src/data/characters/", import.meta.url);
const notes = JSON.parse(readFileSync(new URL("../src/data/notes.json", import.meta.url))).notes;
const chars = readdirSync(dir).filter((d) => /^\d\d-/.test(d)).map((d) => ({ d, ...JSON.parse(readFileSync(new URL(`${d}/character.json`, dir))) }));

test("đủ 40 nhân vật, mỗi nốt đúng 1 trưởng + 1 thứ, tổng độ hiếm 100%", () => {
  assert.equal(chars.length, 40);
  for (const n of notes) {
    const of = chars.filter((c) => c.note === n.id);
    assert.deepEqual(of.map((c) => c.mode).sort(), ["major", "minor"], n.id);
  }
  assert.equal(chars.reduce((a, c) => a + c.rarityPct, 0), 100);
});

test("mỗi nhân vật có đủ chữ VI/EN, có hình, số thứ tự khớp thư mục", () => {
  for (const c of chars) {
    for (const k of ["name", "desc"]) assert.ok(c[k].vi && c[k].en, `${c.id}.${k}`);
    assert.ok(c.vibe.celeb && c.vibe.why.vi && c.vibe.why.en, c.id);
    assert.ok(c.song.title, c.id);
    assert.equal(Number(c.d.slice(0, 2)), c.order, c.d);
    assert.ok(existsSync(new URL(`${c.d}/art.svg`, dir)), `${c.d}/art.svg`);
  }
});

test("độ hiếm: dùng số ước tính dưới 300 lượt, số đếm thật từ 300 lượt (làm tròn, tối thiểu 1%)", () => {
  const c = { id: "vua-tuyet", rarityPct: 3 };
  assert.deepEqual(rarityPct(c, { total: 299, byChar: { "vua-tuyet": 200 } }), { pct: 3, real: false });
  assert.deepEqual(rarityPct(c, { total: 400, byChar: { "vua-tuyet": 22 } }), { pct: 6, real: true });
  assert.deepEqual(rarityPct(c, { total: 400, byChar: {} }), { pct: 1, real: true });
});

test("bậc hiếm: 1% Sao Bắc Đẩu, 2% Chuông bạc, 3–4% Tuyết đầu mùa", () => {
  assert.equal(tierOf(1), 0); assert.equal(tierOf(2), 1); assert.equal(tierOf(3), 2); assert.equal(tierOf(4), 2);
});

test("link trang kỷ niệm: đọc đúng, từ chối link hỏng", () => {
  const r = parseLink("?c=vua-tuyet&p=3&t=tp91rl&l=en&k=ABCDE");
  assert.equal(r.characterId, "vua-tuyet"); assert.equal(r.pct, 3); assert.equal(r.lang, "en"); assert.ok(r.time > 0);
  assert.equal(parseLink("?c=vua-tuyet&p=abc"), null);
  assert.equal(parseLink("?p=3"), null);
  assert.equal(parseLink("?c=x&p=3&l=fr").lang, "vi");
});
