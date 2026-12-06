/** Ngôn ngữ: mọi chữ lấy từ vi.json / en.json (brief mục 3.3). */
import vi from "./vi.json" with { type: "json" };
import en from "./en.json" with { type: "json" };

const DICTS = { vi, en };
let lang = "vi";
const listeners = new Set();

export const getLang = () => lang;
export function setLang(l) {
  if (!DICTS[l] || l === lang) return;
  lang = l;
  document.documentElement.lang = l;
  listeners.forEach((fn) => fn(l));
}
export const onLang = (fn) => (listeners.add(fn), () => listeners.delete(fn));

/** t("record.listening", {s: 3}) → chuỗi; trả mảng/đối tượng nguyên vẹn nếu khoá trỏ tới đó. */
export function t(key, vars, l = lang) {
  let v = key.split(".").reduce((o, k) => (o == null ? o : o[k]), DICTS[l]);
  if (v == null) { console.warn("[i18n] thiếu khoá", key, l); return key; }
  if (typeof v === "string" && vars) v = v.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
  return v;
}

/** Chữ của nhân vật theo ngôn ngữ. */
export const loc = (obj, l = lang) => (obj && typeof obj === "object" ? obj[l] ?? obj.vi : obj);

/** Gắn chữ cho mọi phần tử có data-i18n="khoá". */
export function applyDom(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
}

/** Ngôn ngữ mặc định: máy tại lều → tiếng Việt; điện thoại khách để tiếng Anh → tiếng Anh. */
export function defaultLang(isKiosk) {
  if (isKiosk) return "vi";
  const nav = (navigator.languages && navigator.languages[0]) || navigator.language || "vi";
  return nav.toLowerCase().startsWith("vi") ? "vi" : nav.toLowerCase().startsWith("en") ? "en" : "vi";
}
