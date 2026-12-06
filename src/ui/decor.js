/**
 * Trang trí lấy thẳng từ MOOD.pdf (nét vẽ của họa sĩ key visual, tách nền, lưu WebP trong public/mood/):
 * quả châu, Gnome, nhà tuyết, cây thông "Ho Ho Ho", người tuyết, cổng Gnome Market, chuông, mái nhà vảy.
 * Phần vẽ bằng SVG chỉ còn dải mây tuyết + cành thông (co giãn theo bề ngang màn hình).
 */
import { asset } from "../asset.js";
const W = "#4A2C1C";
export const MOOD = (name) => asset(`/mood/${name}.webp`);

const BAUBLES = ["bauble-yellow", "bauble-blue", "bauble-pink", "bauble-mint"];

/** Quả châu thật treo dây đỏ, đung đưa từ móc trên dải mây. */
const bauble = (x, len, size, name, i) => `
  <g class="orn" style="--d:${(i * 0.37) % 1.3}s;--t:${3 + (i % 3) * 0.45}s;transform-origin:${x}px 40px">
    <path d="M${x} 40 V${len + 4}" stroke="#B83A3A" stroke-width="2.5"/>
    <path d="M${x - 7} ${len - 2} h14 v9 h-14 Z" fill="#E9B949" stroke="${W}" stroke-width="2"/>
    <image href="${MOOD(name)}" x="${x - size / 2}" y="${len + 4}" width="${size}" height="${size * 1.03}" />
  </g>`;

/**
 * Dải mây tuyết + cành thông + quả châu, dựng theo đúng tỷ lệ màn hình
 * (cao 200 đơn vị, rộng theo màn) nên không bị cắt hay méo ở màn dọc lẫn màn ngang.
 */
export function garlandSVG(aspect = 4) {
  const H = 200, Wd = Math.round(H * Math.max(2, aspect));
  let cloud = `M0 0 H${Wd} V54`;
  for (let x = Wd, i = 0; x > 0; x -= 52, i++) cloud += ` q-13 ${i % 2 ? 30 : 38} -26 4 q-13 ${i % 2 ? 26 : 34} -26 -4`;
  cloud += " Z";
  let pine = "";
  for (let x = 8, i = 0; x < Wd; x += 30, i++) {
    const y = 54 + (i % 3) * 3, len = 22 + (i % 4) * 5;
    for (let k = -2; k <= 2; k++) pine += `M${x + 12} ${y} l${k * 7} ${len - Math.abs(k) * 4} `;
  }
  const n = Math.max(3, Math.round(Wd / 190)), gap = Wd / n;
  const b = Array.from({ length: n }, (_, i) => [Math.round(gap * (i + .5)), 62 + ((i * 37) % 5) * 11, 62 + (i % 3) * 8, BAUBLES[i % 4]]);
  return `<svg viewBox="0 0 ${Wd} ${H}" preserveAspectRatio="xMidYMin meet" xmlns="http://www.w3.org/2000/svg">
    <path d="${pine}" stroke="#2F4A3A" stroke-width="3.2" stroke-linecap="round" fill="none"/>
    <path d="${cloud}" fill="#FFFDF8" stroke="${W}" stroke-width="3"/>
    ${b.map(([x, l, s, name], i) => bauble(x, l, s, name, i)).join("")}
  </svg>`;
}

/** Các bạn Gnome đứng xem ở góc dưới (hình gốc poster). */
export const GNOMES = ["gnome-red", "gnome-blue", "gnome-yellow"];
export const gnomeHTML = (name, i) => `<div class="gn gn--${i + 1}"><img src="${MOOD(name)}" alt="" width="200" height="270" decoding="async" /></div>`;

/** Làng Noel hai bên (màn ngang rộng): nhà tuyết, cây thông Ho Ho Ho, người tuyết, cổng Gnome Market. */
export function villageHTML(side) {
  const pieces = side === "left"
    ? [["tree-hohoho", "v-tree"], ["house-blue", "v-house"], ["snowman", "v-snowman"]]
    : [["gnome-market", "v-arch"], ["house-red", "v-house"], ["house-green", "v-house2"]];
  return pieces.map(([n, c]) => `<img class="${c}" src="${MOOD(n)}" alt="" decoding="async" />`).join("");
}
