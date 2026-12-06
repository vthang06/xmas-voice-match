/** Thẻ kết quả (ô kệ gỗ) + thẻ cùng vibe — dùng chung cho màn kết quả và trang kỷ niệm. */
import { t, loc } from "../i18n/index.js";
import { noteById, shelfColor } from "../data/index.js";
import settings from "../config/settings.json" with { type: "json" };
import { asset } from "../asset.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const songTitle = (c) => (c.song.artist ? `${c.song.title} – ${c.song.artist}` : c.song.title);
export const songUrl = (c) => `https://www.youtube.com/results?search_query=${encodeURIComponent(songTitle(c))}`;
export const toneText = (c, l) => {
  const n = noteById(c.note);
  return t("result.tone", { note: l === "en" ? n.en : n.vi, mode: t(`result.${c.mode}`, null, l) }, l);
};

/** Tên dài thì nhỏ lại để không vỡ dòng (vẫn ≥ 40px theo brief). */
const nameSize = (name) => (name.length > 26 ? "name--xs" : name.length > 18 ? "name--sm" : "");

export function resultCardHTML(c, { pct, tier, lang, showPct = true }) {
  const name = loc(c.name, lang);
  return `
  <article class="shelf has-roof tier-${tier + 1}" style="--cell:${shelfColor(c)}">
    <img class="shelf__roof" src="${asset("/mood/roof.webp")}" alt="" width="520" height="165" />
    ${tier === 0 ? `<span class="shine" aria-hidden="true"><i></i></span>` : ""}
    <div class="shelf__cell">
      ${tier === 0 ? `<span class="stamp pulp">${esc(t("result.ultraStamp", null, lang))}</span>` : ""}
      <p class="label">${esc(t("result.yourVoice", null, lang))}</p>
      <p class="tone">${esc(toneText(c, lang))}</p>
      <img class="art" src="${c.art}" alt="" width="220" height="220" decoding="async" />
      <h2 class="name pulp ${nameSize(name)}">${esc(name)}</h2>
      <p class="desc">${esc(loc(c.desc, lang))}</p>
      <div class="rarity">
        <span class="rarity__pct pulp" data-pct="${pct}">${showPct ? pct : 100}%</span>
        <span class="rarity__text">
          <span class="badge badge--t${tier + 1}">${esc(t("result.tiers", null, lang)[tier])}</span>
          <span>${esc(t("result.share", null, lang))}</span>
        </span>
      </div>
      <p class="song">${esc(t("result.song", null, lang))}
        <a href="${songUrl(c)}" target="_blank" rel="noopener">${esc(songTitle(c))}</a></p>
      <p class="brandline">${esc(settings.event.brandTag)} · ${esc(t("common.tent", null, lang))} · ${esc(settings.event.hashtag)}</p>
    </div>
  </article>`;
}

export function vibeCardHTML(c, lang) {
  return `
  <article class="vibe">
    <p class="label label--gold">${esc(t("vibe.label", null, lang))}</p>
    <p class="vibe__name pulp">${esc(c.vibe.celeb)}</p>
    <p class="vibe__why">${esc(loc(c.vibe.why, lang))}</p>
    <p class="vibe__note">${esc(t("vibe.note", null, lang))}</p>
  </article>`;
}
