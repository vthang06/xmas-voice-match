/**
 * Link trang kỷ niệm trong mã QR (brief mục 5).
 * Kết quả được mã hoá ngay trong link → không cần máy chủ để mở lại, không hết hạn,
 * và không chứa ghi âm hay thông tin cá nhân (chỉ nhân vật, %, thời gian, ngôn ngữ, mã lượt chơi).
 */
import settings from "../config/settings.json" with { type: "json" };

export const newPlayCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");

export function buildLink({ characterId, pct, time, lang, code }) {
  const base = (settings.event.publicUrl || location.origin + location.pathname.replace(/[^/]*$/, "")).replace(/\/?$/, "/");
  const q = new URLSearchParams({ c: characterId, p: String(pct), t: Math.floor(time / 1000).toString(36), l: lang, k: code });
  return `${base}keep.html?${q}`;
}

export function parseLink(search = location.search) {
  const q = new URLSearchParams(search);
  const c = q.get("c"), p = Number(q.get("p")), t = parseInt(q.get("t") || "", 36);
  if (!c || !Number.isFinite(p) || p < 1 || p > 100) return null;
  return { characterId: c, pct: p, time: Number.isFinite(t) ? t * 1000 : null, lang: q.get("l") === "en" ? "en" : "vi", code: q.get("k") || "" };
}
