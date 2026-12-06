/**
 * Ảnh kết quả dọc 1080×1920 (khung story Facebook/Instagram/TikTok — brief mục 7):
 * thẻ nhân vật + thẻ người nổi tiếng + logo + hashtag. Vẽ bằng canvas trên trình duyệt.
 * Font phải tải xong trước khi vẽ để không lỗi dấu (brief mục 11).
 * Nội dung chính nằm trong vùng an toàn (cách mép trên/dưới ~250px, chỗ story đặt avatar và ô trả lời).
 */
import { t, loc } from "../i18n/index.js";
import { shelfColor } from "../data/index.js";
import { toneText, songTitle } from "./cards.js";
import settings from "../config/settings.json" with { type: "json" };
import { asset } from "../asset.js";

const W = 1080, H = 1920, BROWN = "#4A2C1C", WOOD = "#7A4A2C";
const TIER_COL = ["#E9B949", "#C9D1D8", "#DDEFF5"];

function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function wrap(g, text, x, y, maxW, lh) {
  const words = text.split(" "), lines = [];
  let line = "";
  for (const w of words) { const tl = line ? `${line} ${w}` : w; if (g.measureText(tl).width > maxW && line) { lines.push(line); line = w; } else line = tl; }
  lines.push(line);
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  return y + (lines.length - 1) * lh;
}
function pulp(g, text, x, y, size, fill, stroke, maxW) {
  let s = size;
  g.font = `${s}px Pulp`;
  while (maxW && g.measureText(text).width > maxW && s > 40) { s -= 4; g.font = `${s}px Pulp`; }
  g.lineJoin = "round"; g.lineWidth = s / 6.5; g.strokeStyle = stroke; g.strokeText(text, x, y);
  g.fillStyle = fill; g.fillText(text, x, y);
  return s;
}
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

export async function renderShareImage(c, { pct, tier, lang, time }) {
  // phải nạp cả phần font tiếng Việt (font được chia theo bảng chữ): truyền kèm chữ có dấu, nếu không canvas sẽ vẽ dấu lệch
  const VI = "ĂÂĐÊÔƠƯăâđêôơư ẰẮẲẴẶẦẤẨẪẬỀẾỂỄỆỒỐỔỖỘỜỚỞỠỢỪỨỬỮỰỲỴỶỸ ằắẳẵặầấẩẫậềếểễệồốổỗộờớởỡợừứửữựỳỵỷỹ Aa1";
  await Promise.all(['120px "Pulp"', '800 40px "Be Vietnam Pro"', '600 40px "Be Vietnam Pro"']
    .map((f) => document.fonts.load(f, VI))).catch(() => {});
  await document.fonts.ready;
  const [art, roof] = await Promise.all([loadImg(c.art).catch(() => null), loadImg(asset("/mood/roof.webp")).catch(() => null)]);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  g.textAlign = "center"; g.textBaseline = "alphabetic";

  // nền 2 tầng như poster: tường sọc be + tuyết chấm bi
  for (let x = 0; x < W; x += 72) { g.fillStyle = "#E6CFAB"; g.fillRect(x, 0, 48, 980); g.fillStyle = "#D9BC92"; g.fillRect(x + 48, 0, 24, 980); }
  g.fillStyle = "#F4E6D0"; g.fillRect(0, 940, W, H - 940);
  g.fillStyle = "#FFFDF8"; g.beginPath(); g.moveTo(0, 960);
  for (let x = 0; x <= W; x += 90) g.quadraticCurveTo(x + 45, 920, x + 90, 960);
  g.lineTo(W, 1000); g.lineTo(0, 1000); g.fill();
  g.fillStyle = "#FFFFFF";
  for (let y = 1030; y < H; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < W; x += 64) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }


  // mái nhà vảy (hình gốc poster) trên ô kệ gỗ
  if (roof) { const rw = 1010, rh = rw * roof.height / roof.width; g.drawImage(roof, (W - rw) / 2, 306 - rh, rw, rh); }
  // ô kệ gỗ
  const tc = TIER_COL[tier];
  if (tier < 2) { g.fillStyle = tc; rr(g, 78, 288, 924, 1064, 64); g.fill(); }
  g.fillStyle = WOOD; rr(g, 90, 300, 900, 1040, 56); g.fill();
  g.fillStyle = shelfColor(c); rr(g, 116, 326, 848, 988, 40); g.fill();
  g.fillStyle = "#FFFDF8";
  for (let x = 140; x < 940; x += 56) { g.beginPath(); g.ellipse(x + 28, 330, 30, 18, 0, 0, Math.PI * 2); g.fill(); }

  g.font = '800 34px "Be Vietnam Pro"'; g.fillStyle = "#B83A3A";
  g.fillText(t("result.yourVoice", null, lang).toUpperCase(), W / 2, 420);
  g.font = '800 34px "Be Vietnam Pro"'; g.fillStyle = WOOD; g.fillText(toneText(c, lang), W / 2, 468);
  if (art) g.drawImage(art, W / 2 - 190, 486, 380, 380);
  const name = loc(c.name, lang);
  pulp(g, name, W / 2, 950, 104, "#FFFDF8", BROWN, 800);
  g.font = '600 36px "Be Vietnam Pro"'; g.fillStyle = WOOD;
  const yDesc = wrap(g, loc(c.desc, lang), W / 2, 1018, 760, 48);
  const yPct = Math.min(yDesc + 150, 1200);
  pulp(g, `${pct}%`, W / 2 - 150, yPct, 130, "#B83A3A", BROWN);
  g.textAlign = "left"; g.font = '800 32px "Be Vietnam Pro"'; g.fillStyle = BROWN;
  g.fillText(t("result.tiers", null, lang)[tier], W / 2 - 40, yPct - 50);
  g.font = '600 30px "Be Vietnam Pro"'; g.fillStyle = WOOD; g.fillText(t("result.share", null, lang), W / 2 - 40, yPct - 8);
  g.textAlign = "center"; g.font = '600 30px "Be Vietnam Pro"';
  g.fillText(`♪ ${songTitle(c)}`, W / 2, Math.min(yPct + 70, 1290));

  // thẻ cùng vibe
  g.fillStyle = WOOD; rr(g, 132, 1380, 816, 250, 40); g.fill();
  g.fillStyle = "#2F6B4F"; rr(g, 144, 1392, 792, 226, 30); g.fill();
  g.font = '800 30px "Be Vietnam Pro"'; g.fillStyle = "#F5D77A";
  g.fillText(t("vibe.label", null, lang).toUpperCase(), W / 2, 1446);
  pulp(g, c.vibe.celeb, W / 2, 1530, 72, "#FFFDF8", "#1D4532", 720);
  g.font = '600 30px "Be Vietnam Pro"'; g.fillStyle = "#FFFDF8"; g.fillText(loc(c.vibe.why, lang), W / 2, 1586);

  // chân ảnh: logo + hashtag + sự kiện
  pulp(g, "b.", 150, 1690, 70, "#F5D77A", BROWN);
  g.textAlign = "left"; g.font = '800 34px "Be Vietnam Pro"'; g.fillStyle = "#B83A3A";
  g.fillText(`${settings.event.brandTag} · ${t("common.tent", null, lang)} · ${settings.event.hashtag}`, 200, 1676);
  g.font = '600 26px "Be Vietnam Pro"'; g.fillStyle = WOOD;
  g.fillText(t("image.footer", null, lang) + (time ? ` · ${new Date(time).toLocaleDateString(lang === "en" ? "en-GB" : "vi-VN")}` : ""), 200, 1714);

  return new Promise((res) => cv.toBlob(res, "image/png"));
}

export async function downloadOrShare(blob, filename, { share = false, title = "" } = {}) {
  const file = new File([blob], filename, { type: "image/png" });
  if (share && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return "shared"; } catch (e) { if (e?.name === "AbortError") return "cancel"; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "downloaded";
}
