/**
 * Trang kỷ niệm mở bằng mã QR (brief mục 5): thẻ nhân vật, thẻ cùng vibe, bài hát, ngày giờ chơi, logo,
 * nút Tải ảnh về máy (1080×1920) và Chia sẻ. Hiện đúng ngôn ngữ khách đã chơi. Không chứa ghi âm hay thông tin cá nhân.
 */
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/600-italic.css";
import "@fontsource/be-vietnam-pro/800.css";
import "./styles/main.css";
import { t, setLang, applyDom } from "./i18n/index.js";
import { characterById } from "./data/index.js";
import { tierOf } from "./services/stats.js";
import { parseLink } from "./services/result-link.js";
import { garlandSVG } from "./ui/decor.js";
import { resultCardHTML, vibeCardHTML } from "./ui/cards.js";
import { renderShareImage, downloadOrShare } from "./ui/share-image.js";
import { unlockAudio } from "./audio/engine.js";
import { playVoice } from "./audio/voices.js";

const $ = (s) => document.querySelector(s);
const r = parseLink();
const c = r && characterById(r.characterId);
setLang(r?.lang || "vi");
document.documentElement.lang = r?.lang || "vi";
$("#garland").innerHTML = garlandSVG(innerWidth / Math.max(1, $("#garland").offsetHeight));
applyDom();

if (!c) {
  $("#result-card").innerHTML = `<div class="card card--snow"><p class="desc">${t("memento.invalid")}</p></div>`;
  $("#keep-actions").innerHTML = `<a class="btn btn--primary btn--lg" href="./">${t("memento.playAgain")}</a>`;
} else {
  const lang = r.lang, tier = tierOf(r.pct);
  document.title = `${t("memento.title")} · ${c.name[lang]}`;
  $("#result-card").innerHTML = resultCardHTML(c, { pct: r.pct, tier, lang });
  $("#vibe-card").innerHTML = vibeCardHTML(c, lang);
  if (r.time) {
    const d = new Date(r.time);
    $("#played").textContent = t("memento.playedAt", { time: d.toLocaleString(lang === "en" ? "en-GB" : "vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }) });
  }
  $("#keep-actions").innerHTML =
    `<button class="btn btn--primary btn--lg" id="dl" type="button">${t("memento.download")}</button>` +
    (navigator.share ? `<button class="btn btn--ghost btn--md" id="sh" type="button">${t("memento.share")}</button>` : "");
  const go = async (share, btn) => {
    btn.setAttribute("aria-busy", "true");
    try {
      const blob = await renderShareImage(c, { pct: r.pct, tier, lang, time: r.time });
      await downloadOrShare(blob, `leu1-${c.id}.png`, { share, title: t("memento.title") });
    } finally { btn.removeAttribute("aria-busy"); }
  };
  // chạm vào hình nhân vật → nghe "giọng" của nhân vật
  $("#result-card").addEventListener("click", (e) => {
    const art = e.target.closest(".art");
    if (!art) return;
    unlockAudio(); playVoice(c);
    art.classList.remove("is-talking"); void art.offsetWidth; art.classList.add("is-talking");
  });
  $("#dl").addEventListener("click", (e) => go(false, e.currentTarget));
  $("#sh")?.addEventListener("click", (e) => go(true, e.currentTarget));
}
