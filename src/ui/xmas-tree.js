/**
 * Cây thông Noel rực rỡ cho màn trình diễn: 4 tầng lá có tuyết, dây kim tuyến vàng, quả châu,
 * dây đèn nhấp nháy, ngôi sao đỉnh toả sáng và hộp quà dưới gốc. SVG thuần, nét nâu đồng bộ phong cách vẽ tay.
 */
const INK = "#3A2418";
let seed = 21;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// tầng lá: [đỉnh y, đáy y, nửa rộng đáy]
const TIERS = [[70, 170, 92], [130, 250, 128], [200, 335, 162], [280, 420, 196]];
const CX = 200;

// một tầng lá đối xứng: cạnh có 2 khấc cành, mép dưới gợn đều; tuyết phủ theo đúng mép dưới
function tier([top, bot, hw], i) {
  const h = bot - top, n = 6 + i * 2, w = (hw * 2) / n;
  // cạnh phải từ đỉnh xuống (2 khấc cành), cạnh trái là bản đối xứng
  const side = [[0.30, 0.34, 0.24], [0.62, 0.68, 0.56], [1, 1, 1]];
  let right = "", left = "";
  for (const [fy, fx, back] of side) {
    const y = top + h * fy, x = hw * fx;
    if (fy < 1) { right += ` L${(CX + x).toFixed(1)} ${y.toFixed(1)} L${(CX + hw * back).toFixed(1)} ${(y - 4).toFixed(1)}`; }
    else right += ` L${(CX + x).toFixed(1)} ${y.toFixed(1)}`;
  }
  for (const [fy, fx, back] of [...side].reverse()) {
    const y = top + h * fy, x = hw * fx;
    if (fy < 1) left += ` L${(CX - hw * back).toFixed(1)} ${(y - 4).toFixed(1)} L${(CX - x).toFixed(1)} ${y.toFixed(1)}`;
  }
  let edge = "";
  for (let k = 0; k < n; k++) { const x1 = CX + hw - (k + 1) * w; edge += ` Q${(x1 + w / 2).toFixed(1)} ${(bot + 13).toFixed(1)} ${x1.toFixed(1)} ${bot}`; }
  const body = `M${CX} ${top}${right}${edge}${left} Z`;
  // tuyết: dải bám mép dưới, gợn trùng nhịp với lá, mép trên lượn nhẹ, hai đầu thu gọn
  const sh = 15, sw = hw - 4;
  let snow = `M${(CX - sw).toFixed(1)} ${bot - 2}`;
  for (let k = 0; k < n; k++) { const x0 = CX - sw + k * ((sw * 2) / n), ww = (sw * 2) / n; snow += ` Q${(x0 + ww / 2).toFixed(1)} ${(bot + 11).toFixed(1)} ${(x0 + ww).toFixed(1)} ${bot - 2}`; }
  snow += ` Q${(CX + sw - 6).toFixed(1)} ${bot - sh} ${(CX + sw * 0.5).toFixed(1)} ${bot - sh + 2}`;
  snow += ` Q${CX} ${bot - sh - 4} ${(CX - sw * 0.5).toFixed(1)} ${bot - sh + 2}`;
  snow += ` Q${(CX - sw + 6).toFixed(1)} ${bot - sh} ${(CX - sw).toFixed(1)} ${bot - 2} Z`;
  return `<path d="${body}" fill="url(#tg${i % 2})" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M${CX + 4} ${top + 10} L${(CX + hw * 0.5).toFixed(1)} ${(bot - 14).toFixed(1)}" stroke="rgba(255,255,255,.10)" stroke-width="12" stroke-linecap="round"/>
    <path d="${snow}" fill="#FFFDF8" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M${(CX - sw * 0.55).toFixed(1)} ${bot - sh + 6} Q${CX} ${bot - sh + 1} ${(CX + sw * 0.4).toFixed(1)} ${bot - sh + 6}" stroke="#E4EEF2" stroke-width="3" fill="none" stroke-linecap="round"/>`;
}

function garland([top, bot, hw], i) {
  const y1 = top + (bot - top) * 0.55, y2 = top + (bot - top) * 0.78, a = hw * 0.62;
  const d = i % 2 ? `M${CX - a} ${y1} Q${CX} ${y2 + 22} ${CX + a * 1.05} ${y1 + 8}` : `M${CX + a} ${y1} Q${CX} ${y2 + 22} ${CX - a * 1.05} ${y1 + 8}`;
  return `<path d="${d}" stroke="#B88A1E" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="${d}" stroke="#F5D77A" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="2 7"/>`;
}

function lights([top, bot, hw], i) {
  const y = top + (bot - top) * 0.36, out = [];
  const cols = ["#FF6B6B", "#FFD84D", "#6FD3FF", "#9BFF8A", "#FF9DE2"];
  const pts = 5 + i * 2;
  for (let k = 0; k <= pts; k++) {
    const t = k / pts, x = CX - hw * 0.55 + t * hw * 1.1, yy = y + Math.sin(t * Math.PI) * 26 + (i % 2 ? 0 : 6);
    out.push(`<circle class="tl" cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="5.5" fill="${cols[(k + i) % cols.length]}" style="animation-delay:${(-rnd() * 1.6).toFixed(2)}s"/>`);
  }
  return `<path d="M${CX - hw * 0.55} ${y + (i % 2 ? 0 : 6)} Q${CX} ${y + 60} ${CX + hw * 0.55} ${y + (i % 2 ? 0 : 6)}" stroke="${INK}" stroke-width="1.5" fill="none" opacity=".6"/>${out.join("")}`;
}

function baubles([top, bot, hw], i) {
  const cols = [["#D84A4A", "#8E2424"], ["#F2B83B", "#A9741A"], ["#4FA3E0", "#24618F"], ["#C86BD8", "#7A3388"]];
  const out = [];
  const n = 2 + i;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, y = top + (bot - top) * (0.58 + ((k % 2) ? 0.12 : 0.02)), half = hw * ((y - top) / (bot - top)) * 0.72;
    const x = CX - half + t * half * 2, r = 9 + rnd() * 4, [c, d] = cols[(k + i) % cols.length];
    out.push(`<g><line x1="${x.toFixed(1)}" y1="${(y - r - 6).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y - r).toFixed(1)}" stroke="${INK}" stroke-width="1.5"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" stroke="${d}" stroke-width="2.5"/>
      <circle cx="${(x - r * 0.35).toFixed(1)}" cy="${(y - r * 0.35).toFixed(1)}" r="${(r * 0.28).toFixed(1)}" fill="#FFFFFF" opacity=".75"/></g>`);
  }
  return out.join("");
}

function gift(x, w, h, box, rib) {
  const y = 470 - h;
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${box}" stroke="${INK}" stroke-width="3"/>
    <rect x="${x + w / 2 - 5}" y="${y}" width="10" height="${h}" fill="${rib}"/><rect x="${x}" y="${y + h * 0.3}" width="${w}" height="8" fill="${rib}"/>
    <path d="M${x + w / 2} ${y} c-10 -14 -24 -10 -18 0 c4 6 12 4 18 0 c6 4 14 6 18 0 c6 -10 -8 -14 -18 0z" fill="${rib}" stroke="${INK}" stroke-width="2"/></g>`;
}

export function xmasTreeSVG() {
  seed = 21;
  const star = `<g class="tree-star" transform="translate(${CX} 52)">
    <circle r="46" fill="url(#glow)"/>
    <path d="M0 -38 L11 -12 L40 -11 L17 7 L25 36 L0 19 L-25 36 L-17 7 L-40 -11 L-11 -12Z" fill="#FFD84D" stroke="#9C6A12" stroke-width="4" stroke-linejoin="round"/>
    <path d="M0 -24 L6 -9 L-4 -2Z" fill="#FFF6C8"/></g>`;
  return `<svg viewBox="0 0 400 480" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="tg0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3E9A6B"/><stop offset="1" stop-color="#1F5E3F"/></linearGradient>
      <linearGradient id="tg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#349060"/><stop offset="1" stop-color="#1A5136"/></linearGradient>
      <radialGradient id="glow"><stop offset="0" stop-color="#FFF4B0" stop-opacity=".95"/><stop offset=".5" stop-color="#FFE27A" stop-opacity=".35"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></radialGradient>
    </defs>
    <rect x="182" y="418" width="36" height="48" rx="4" fill="#7A4A2C" stroke="${INK}" stroke-width="4"/>
    ${[...TIERS].reverse().map((t, k) => tier(t, TIERS.length - 1 - k)).join("")}
    ${TIERS.map(garland).join("")}
    ${TIERS.map(lights).join("")}
    ${TIERS.map(baubles).join("")}
    ${gift(96, 70, 52, "#D84A4A", "#F5D77A")}${gift(236, 62, 42, "#4FA3E0", "#FFFDF8")}${gift(160, 46, 32, "#F2B83B", "#C8443F")}
    ${star}
  </svg>`;
}
