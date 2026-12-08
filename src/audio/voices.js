/**
 * "Giọng" riêng của 40 nhân vật: mỗi nhân vật một đoạn âm 1–2 giây hợp tính cách,
 * cao độ lấy theo nốt nhạc của nhân vật (giọng trầm → âm trầm), gam trưởng/thứ theo mode.
 * Phát khi công bố nhân vật và khi khách chạm vào hình nhân vật.
 */
import { out } from "./engine.js";
import {
  MAJOR, MINOR, degree, semi, tone, partials, bell, musicBox, marimba, glass, pluck, flute, brass, bass,
  noise, jingle, vowel, knock, pop, sparkle,
} from "./synth.js";

const STEP = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };
/** "la-thang-tram" → tần số. Nốt trầm ở quãng 4, thường quãng 5, cao quãng 6 (đủ sáng để nghe trên loa nhỏ). */
export function noteFreq(noteId) {
  const [name, ...rest] = noteId.split("-");
  const oct = rest.includes("tram") ? 4 : rest.includes("cao") ? 6 : 5;
  const midi = 12 * (oct + 1) + STEP[name] + (rest.includes("thang") ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

// mỗi hàm: (o, t, f, d) — d(bậc) trả về tần số bậc đó trong gam của nhân vật
export const VOICES = {
  "ong-gia-noel": (o, t, f) => { // "Hô hô hô!" trầm ấm + lục lạc
    [0, 0.26, 0.52].forEach((s, i) => vowel(o, { f: semi(f / 2, -i), t: t + s, dur: 0.22, vol: 0.28, formants: [[550, 1], [900, 0.5]] }));
    jingle(o, t + 0.85, 0.1); jingle(o, t + 1.05, 0.08);
  },
  "cay-thong-co-thu": (o, t, f, d) => { // gỗ trầm chậm rãi + lá xào xạc
    noise(o, { t, dur: 0.9, vol: 0.05, type: "lowpass", f: 900, f2: 400 });
    [0, 4, 2].forEach((k, i) => marimba(o, d(k) / 2, t + 0.15 + i * 0.35, 0.28));
  },
  "vua-tuyet": (o, t, f, d) => { // kèn đồng xướng lệnh + băng lấp lánh
    [0, 2, 4, 7].forEach((k, i) => brass(o, d(k) / 2, t + i * 0.14, 0.13, i === 3 ? 0.6 : 0.16));
    sparkle(o, t + 0.75, 2093, 5, 0.05);
  },
  "nguoi-giu-so-ngoan-hu": (o, t, f, d) => { // lật sổ + "ngoan… hư?"
    noise(o, { t, dur: 0.18, vol: 0.12, f: 3000, f2: 1200, q: 0.8 });
    pluck(o, d(4), t + 0.3, 0.24); pluck(o, d(2), t + 0.55, 0.24); pluck(o, d(-1), t + 0.85, 0.22, 0.5);
  },
  "tuan-loc-dan-dau": (o, t, f, d) => { // vó gõ + lục lạc + kèn lên đường
    [0, 0.12, 0.3, 0.42].forEach((s) => knock(o, t + s, 520, 0.12));
    jingle(o, t + 0.55, 0.1);
    brass(o, d(0), t + 0.6, 0.11, 0.15); brass(o, d(4), t + 0.78, 0.12, 0.45);
  },
  "gau-bac-cuc": (o, t, f, d) => { // "ừm~" ấm áp, trầm, kéo dài
    vowel(o, { f: d(0) / 4, t, dur: 0.7, vol: 0.18, formants: [[400, 1], [800, 0.4]], glide: d(2) / 4 });
    marimba(o, d(4) / 2, t + 0.75, 0.22); marimba(o, d(0) / 2, t + 1.0, 0.22);
  },
  "bac-lai-xe-truot-tuyet": (o, t, f, d) => { // vút! + lục lạc dồn dập
    noise(o, { t, dur: 0.5, vol: 0.12, f: 400, f2: 3000, q: 1.2 });
    for (let i = 0; i < 5; i++) jingle(o, t + 0.25 + i * 0.12, 0.08);
    brass(o, d(4), t + 0.9, 0.12, 0.4);
  },
  "bac-tim-cay-thong": (o, t, f, d) => { // cộc cộc chặt cây + huýt sáo vui
    knock(o, t, 300, 0.25); knock(o, t + 0.22, 300, 0.25);
    [0, 2, 4, 7].forEach((k, i) => tone(o, { f: d(k) * 2, t: t + 0.5 + i * 0.12, dur: 0.14, vol: 0.09, vib: 0.3 }));
  },
  "bac-tho-banh-gung": (o, t, f, d) => { // "ting!" lò nướng + bánh nhảy tưng tưng
    bell(o, d(7), t, 0.16, 1.0);
    [0, 2, 4, 2, 7].forEach((k, i) => pluck(o, d(k), t + 0.45 + i * 0.1, 0.2, 0.18));
  },
  "lo-suoi-ti-tach": (o, t, f, d) => { // lửa tí tách + nốt trầm ấm
    for (let i = 0; i < 9; i++) noise(o, { t: t + Math.random() * 1.2, dur: 0.03, vol: 0.12, f: 2000 + Math.random() * 3000, q: 3 });
    bass(o, d(0) / 2, t + 0.1, 0.18, 1.0); marimba(o, d(2), t + 0.6, 0.18);
  },
  "truong-lang-noel": (o, t, f, d) => { // kèn hiệu triệu "tà-tà-tà-taa"
    [0, 0, 0, 4].forEach((k, i) => brass(o, d(k), t + i * 0.16, 0.13, i === 3 ? 0.6 : 0.12));
    jingle(o, t + 0.75, 0.07);
  },
  "phat-thanh-vien-dai-bac-cuc": (o, t, f, d) => { // dò sóng rè rè + "bíp bíp" bản tin
    noise(o, { t, dur: 0.35, vol: 0.07, f: 800, f2: 2400, q: 4 });
    [0, 0.14].forEach((s) => tone(o, { f: d(4) * 2, t: t + 0.45 + s, dur: 0.09, vol: 0.15, type: "square", lp: 3000 }));
    vowel(o, { f: d(0) / 2, t: t + 0.8, dur: 0.35, vol: 0.22, formants: [[700, 1], [1200, 0.6]] });
  },
  "nguoi-tuyet": (o, t, f, d) => { // "boing~" + bụp mũi cà rốt
    tone(o, { f: d(0) / 2, t, dur: 0.45, vol: 0.2, glide: d(7), vib: 1.5, vibRate: 9 });
    pop(o, t + 0.55, d(4), 0.2);
    marimba(o, d(7), t + 0.75, 0.2);
  },
  "cu-tuyet": (o, t, f, d) => { // "hú… hú" của cú
    tone(o, { f: d(2) / 2, t, dur: 0.35, vol: 0.2, a: 0.08, glide: d(1) / 2 });
    tone(o, { f: d(0) / 2, t: t + 0.5, dur: 0.6, vol: 0.2, a: 0.08, glide: semi(d(0), -1) / 2 });
  },
  "ong-chu-tiem-do-choi": (o, t, f, d) => { // "keng!" máy tính tiền + chuông cửa tiệm
    noise(o, { t, dur: 0.08, vol: 0.12, f: 4000, q: 1 });
    bell(o, d(7) * 2, t + 0.05, 0.14, 0.8); bell(o, d(4) * 2, t + 0.25, 0.12, 1.0);
    [0, 4, 7].forEach((k, i) => pluck(o, d(k), t + 0.7 + i * 0.09, 0.18));
  },
  "tho-che-tao-do-choi": (o, t, f, d) => { // vặn dây cót tạch tạch + hộp nhạc chạy lại
    for (let i = 0; i < 6; i++) knock(o, t + i * 0.07, 1800, 0.1);
    [0, 2, 4, 2, 0].forEach((k, i) => musicBox(o, d(k) * 2, t + 0.55 + i * 0.16, 0.14));
  },
  "chu-lun-quan-xuong": (o, t, f, d) => { // búa gõ đe nhịp nhàng
    [0, 0.2, 0.4, 0.5].forEach((s, i) => partials(o, d(i === 3 ? 7 : 4) * 2, t + s, 0.13, [[1, 1, 0.3], [2.7, 0.5, 0.2], [5.1, 0.3, 0.1]]));
    pluck(o, d(0), t + 0.75, 0.2, 0.4);
  },
  "chuong-nha-tho": (o, t, f, d) => { // hai hồi chuông lớn ngân dài
    bell(o, d(0) / 2, t, 0.22, 2.0); bell(o, d(4) / 2, t + 0.7, 0.18, 1.6);
  },
  "dien-vien-kich-giang-sinh": (o, t, f, d) => { // hợp âm "tèn ten!" rồi nốt luyến kịch tính
    [0, 2, 4].forEach((k) => brass(o, d(k) / 2, t, 0.09, 0.5));
    [7, 6, 5, 4].forEach((k, i) => pluck(o, d(k), t + 0.55 + i * 0.08, 0.18));
    bell(o, d(7), t + 0.95, 0.12, 0.9);
  },
  "tham-tu-tim-qua-that-lac": (o, t, f, d) => { // bước rón rén pizzicato bí ẩn + "ting" tìm ra
    [0, 2, 0, 2, 4].forEach((k, i) => pluck(o, d(k) / 2, t + i * 0.17, 0.24, 0.14));
    glass(o, d(7) * 2, t + 0.95, 0.12);
  },
  "chu-lun": (o, t, f, d) => { // "suỵt!" rồi khúc khích
    noise(o, { t, dur: 0.4, vol: 0.16, type: "highpass", f: 3500, a: 0.05 });
    [7, 9, 7, 9, 11].forEach((k, i) => tone(o, { f: d(k), t: t + 0.5 + i * 0.07, dur: 0.07, vol: 0.2, type: "triangle" }));
  },
  "ba-noel": (o, t, f, d) => { // sáo du dương như ru
    [4, 2, 0, 2].forEach((k, i) => flute(o, d(k), t + i * 0.3, 0.13, i === 3 ? 0.6 : 0.32));
  },
  "bep-truong-tiec-giang-sinh": (o, t, f, d) => { // xèo xèo chảo + "keng keng" dọn món
    noise(o, { t, dur: 0.6, vol: 0.08, type: "highpass", f: 3000 });
    bell(o, d(4) * 2, t + 0.6, 0.12, 0.6); bell(o, d(7) * 2, t + 0.78, 0.12, 0.9);
  },
  "co-giao-truong-tuan-loc": (o, t, f, d) => { // chuông lớp học + sáo dịu nhẹ "bay nhẹ nhé"
    bell(o, d(7) * 2, t, 0.1, 0.5); bell(o, d(7) * 2, t + 0.15, 0.1, 0.6);
    [0, 2, 4, 7].forEach((k, i) => flute(o, d(k), t + 0.45 + i * 0.16, 0.11, 0.3));
  },
  "ngoi-sao-dinh-thong": (o, t, f, d) => { // lấp lánh đi lên + nốt sáng
    sparkle(o, t, d(0) * 2, 8, 0.07);
    glass(o, d(7) * 2, t + 0.45, 0.14);
  },
  "co-ban-cacao-nong": (o, t, f, d) => { // rót cacao ọc ọc + mộc cầm ấm
    for (let i = 0; i < 5; i++) pop(o, t + i * 0.08, 300 + i * 60, 0.1);
    [0, 2, 4].forEach((k, i) => marimba(o, d(k), t + 0.5 + i * 0.18, 0.22));
  },
  "ca-si": (o, t, f, d) => { // "la la laa~" có rung giọng
    [0, 2, 4].forEach((k, i) => vowel(o, { f: d(k), t: t + i * 0.28, dur: i === 2 ? 0.7 : 0.26, vol: 0.13, formants: [[800, 1], [1200, 0.5]], vib: i === 2 ? 0.5 : 0.15 }));
  },
  "tho-chup-anh-noel": (o, t, f, d) => { // tách! màn trập + đèn flash rít lên
    noise(o, { t, dur: 0.05, vol: 0.2, f: 2500, q: 1 }); noise(o, { t: t + 0.07, dur: 0.04, vol: 0.15, f: 1500, q: 1 });
    tone(o, { f: d(0), t: t + 0.15, dur: 0.6, vol: 0.05, glide: d(0) * 6 });
    bell(o, d(4) * 2, t + 0.8, 0.1, 0.6);
  },
  "chuong-leng-keng": (o, t, f, d) => { // leng keng leng keng
    for (let i = 0; i < 6; i++) jingle(o, t + i * 0.13, 0.045);
    bell(o, d(4) * 2, t + 0.85, 0.12, 0.8);
  },
  "bong-tuyet": (o, t, f, d) => { // chuông thuỷ tinh rơi nhẹ đi xuống
    [7, 4, 2, 0].forEach((k, i) => glass(o, d(k) * 2, t + i * 0.18, 0.12));
  },
  "buu-ta-bac-cuc": (o, t, f, d) => { // chuông xe đạp "kính coong" + đóng dấu
    [0, 0.16].forEach((s) => partials(o, d(4) * 2, t + s, 0.14, [[1, 1, 0.25], [1.5, 0.7, 0.2], [2.7, 0.3, 0.12]]));
    knock(o, t + 0.55, 180, 0.3);
    marimba(o, d(7), t + 0.75, 0.18);
  },
  "tho-may-ao-cho-ong-gia-noel": (o, t, f, d) => { // kéo cắt xoẹt xoẹt + mũi kim tí tách
    [0, 0.18].forEach((s) => noise(o, { t: t + s, dur: 0.09, vol: 0.16, f: 5000, f2: 2500, q: 2 }));
    [0, 2, 4, 2, 0].forEach((k, i) => pluck(o, d(k) * 2, t + 0.45 + i * 0.09, 0.2, 0.12));
  },
  "chim-co-do": (o, t, f, d) => { // chim hót líu lo
    for (let i = 0; i < 5; i++) {
      const s = t + i * 0.16 + (i > 2 ? 0.15 : 0);
      tone(o, { f: d(4) * 2, t: s, dur: 0.1, vol: 0.18, glide: d(9) * 2 });
    }
  },
  "thien-than-nho": (o, t, f, d) => { // hợp xướng "aa" + đàn hạc lướt
    [0, 2, 4].forEach((k) => vowel(o, { f: d(k), t, dur: 1.1, vol: 0.09, formants: [[700, 1], [1100, 0.4]], vib: 0.25 }));
    [0, 2, 4, 7, 9, 11, 14].forEach((k, i) => pluck(o, d(k) * 2, t + 0.3 + i * 0.05, 0.13, 0.4));
  },
  "nang-truot-bang": (o, t, f, d) => { // lướt băng vút vút + lấp lánh
    noise(o, { t, dur: 0.35, vol: 0.08, type: "highpass", f: 2000, f2: 5000 });
    noise(o, { t: t + 0.35, dur: 0.35, vol: 0.08, type: "highpass", f: 5000, f2: 2000 });
    sparkle(o, t + 0.7, d(4) * 2, 5, 0.06);
  },
  "nguoi-viet-thiep-giang-sinh": (o, t, f, d) => { // bút sột soạt + chuông nhỏ dịu
    for (let i = 0; i < 4; i++) noise(o, { t: t + i * 0.1, dur: 0.08, vol: 0.06, f: 3000 + (i % 2) * 1500, q: 3 });
    [4, 2, 0].forEach((k, i) => bell(o, d(k) * 2, t + 0.5 + i * 0.22, 0.09, 0.8));
  },
  "keo-gay": (o, t, f, d) => { // mộc cầm nhảy lên xuống tinh nghịch + bụp
    [0, 4, 7, 9, 7, 4].forEach((k, i) => marimba(o, d(k) * 2, t + i * 0.09, 0.16));
    pop(o, t + 0.65, d(7) * 2, 0.16);
  },
  "hop-nhac": (o, t, f, d) => { // hộp nhạc chạy chậm dần như hết dây cót
    [0, 2, 4, 7, 4, 2].forEach((k, i) => musicBox(o, d(k) * 2, t + i * (0.13 + i * 0.025), 0.14));
  },
  "cong-chua-tuyet": (o, t, f, d) => { // băng ngân lướt lên + chuông lâu đài
    noise(o, { t, dur: 0.6, vol: 0.05, type: "highpass", f: 4000, f2: 8000 });
    [0, 4, 7, 11].forEach((k, i) => glass(o, d(k) * 2, t + 0.1 + i * 0.12, 0.1));
    bell(o, d(7), t + 0.65, 0.12, 1.0);
  },
  "tien-anh-sao": (o, t, f, d) => { // đũa phép vút lên + mưa sao
    tone(o, { f: d(0), t, dur: 0.5, vol: 0.06, glide: d(14) * 2, vib: 0.3 });
    sparkle(o, t + 0.35, d(4) * 2, 8, 0.06, 0.06);
    glass(o, d(7) * 2, t + 0.9, 0.12);
  },
};

/** Vẽ giọng nhân vật vào o tại thời điểm t (dùng chung cho phát thật và kiểm thử). */
export function renderVoice(o, character, t) {
  const fn = VOICES[character.id];
  if (!fn) return;
  const f = noteFreq(character.note), scale = character.mode === "minor" ? MINOR : MAJOR;
  fn(o, t, f, (k) => degree(f, scale, k));
}

let lastAt = 0;
/** Phát giọng nhân vật (chống bấm liên tục: tối thiểu 0,6 s giữa hai lần). */
export function playVoice(character, delay = 0) {
  const o = out();
  if (!o || !character) return;
  const t = o.ctx.currentTime + delay;
  if (t - lastAt < 0.6) return;
  lastAt = t;
  renderVoice(o, character, t);
}
