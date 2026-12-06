/**
 * Vòng nguyệt quế Noel chạy theo viền vòm trên của khối nút ghi âm:
 * lá thông 2 sắc xanh, quả mọng đỏ, chuông/quả châu vàng và nơ đỏ ở đỉnh. Vẽ SVG theo đúng kích thước khối.
 */
let seed = 3;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function build(w, h) {
  seed = 3;
  const r = Math.min(w / 2, h), cx = w / 2, cy = r, R = r - 1.5; // tâm & bán kính đường viền (giữa nét viền 3px)
  const pt = (a, rr = R) => [cx + Math.cos(a) * rr, cy - Math.sin(a) * rr];
  const leaves = [], berries = [], baubles = [];
  const N = Math.round(R * 1.15);
  for (let i = 0; i <= N; i++) {
    const a = Math.PI - (i / N) * Math.PI + (rnd() - 0.5) * 0.02;
    const off = (rnd() - 0.5) * 16;
    const [x, y] = pt(a, R + off);
    const tang = (-a * 180) / Math.PI + 90 + (rnd() - 0.5) * 70;
    const len = 9 + rnd() * 8;
    leaves.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${len.toFixed(1)}" ry="${(2.4 + rnd() * 1.3).toFixed(1)}" transform="rotate(${tang.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${rnd() < 0.55 ? "#2F6B4F" : "#1D4532"}"/>`);
  }
  // hai cạnh đứng: nối vòng lá từ chân vòm xuống gần đáy (trên hàng đá)
  const yEnd = h - 22, sideLen = Math.max(0, yEnd - cy);
  const leaf = (x, y, rot) => {
    const len = 9 + rnd() * 8;
    leaves.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${len.toFixed(1)}" ry="${(2.4 + rnd() * 1.3).toFixed(1)}" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${rnd() < 0.55 ? "#2F6B4F" : "#1D4532"}"/>`);
  };
  for (const sx of [cx - R, cx + R]) {
    const n = Math.round(sideLen / ((Math.PI * R) / N));
    for (let i = 0; i <= n; i++) leaf(sx + (rnd() - 0.5) * 16, cy + (i / Math.max(1, n)) * sideLen, 90 + (rnd() - 0.5) * 70);
    for (let y = cy + R * 0.21 * 0.6; y < yEnd - 6; y += R * 0.21) {
      for (let k = 0; k < 3; k++) berries.push(`<circle cx="${(sx + (rnd() - 0.5) * 9).toFixed(1)}" cy="${(y + (rnd() - 0.5) * 9).toFixed(1)}" r="${(3 + rnd() * 1.4).toFixed(1)}" fill="#B83A3A" stroke="#6E1F1F" stroke-width="1"/>`);
    }
  }
  const step = 0.21;
  for (let a = Math.PI - 0.12; a > 0.1; a -= step) {
    if (Math.abs(a - Math.PI / 2) < 0.22) continue; // chừa chỗ cho nơ
    const [x, y] = pt(a + (rnd() - 0.5) * 0.05, R + (rnd() - 0.5) * 8);
    for (let k = 0; k < 3; k++) berries.push(`<circle cx="${(x + (rnd() - 0.5) * 9).toFixed(1)}" cy="${(y + (rnd() - 0.5) * 9).toFixed(1)}" r="${(3 + rnd() * 1.4).toFixed(1)}" fill="#B83A3A" stroke="#6E1F1F" stroke-width="1"/>`);
  }
  if (sideLen > 120) for (const sx of [cx - R, cx + R]) baubles.push(`<g transform="translate(${(sx + (sx < cx ? 4 : -4)).toFixed(1)} ${(cy + sideLen * 0.5).toFixed(1)})"><rect x="-2.5" y="-1" width="5" height="4" rx="1" fill="#C9A13A"/><circle cy="9" r="7.5" fill="#E9B949" stroke="#7A4A2C" stroke-width="1.4"/><path d="M-5 7c3-2 7-2 10 0" stroke="#FFF3B8" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`);
  for (const a of [Math.PI * 0.82, Math.PI * 0.64, Math.PI * 0.36, Math.PI * 0.18]) {
    const [x, y] = pt(a, R + 4);
    baubles.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-2.5" y="-1" width="5" height="4" rx="1" fill="#C9A13A"/><circle cy="9" r="7.5" fill="#E9B949" stroke="#7A4A2C" stroke-width="1.4"/><path d="M-5 7c3-2 7-2 10 0" stroke="#FFF3B8" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`);
  }
  const [bx, by] = pt(Math.PI / 2, R);
  const bow = `<g transform="translate(${bx.toFixed(1)} ${(by - 2).toFixed(1)})" stroke="#6E1F1F" stroke-width="1.6" stroke-linejoin="round">
    <path d="M-3 4 -11 26 -4 22 0 28Z" fill="#9E2F2F"/><path d="M3 4 11 26 4 22 0 28Z" fill="#9E2F2F"/>
    <path d="M0 0C-8-12-26-12-24 0-22 10-8 6 0 0Z" fill="#C8443F"/><path d="M0 0C8-12 26-12 24 0 22 10 8 6 0 0Z" fill="#C8443F"/>
    <rect x="-6" y="-6" width="12" height="12" rx="4" fill="#B83A3A"/></g>`;
  // viền dưới: hàng đá to nhỏ xen kẽ, nằm vắt qua mép đáy
  const stones = [], COLS = [["#B9AFA4", "#D6CEC4"], ["#A39788", "#C4B9AC"], ["#C8BFB4", "#E2DBD2"], ["#9C9082", "#BDB2A5"]];
  let x = 6;
  while (x < w - 6) {
    const big = rnd() < 0.45, rw = big ? 16 + rnd() * 10 : 8 + rnd() * 6, rh = rw * (0.62 + rnd() * 0.2);
    const sx = Math.min(w - rw - 2, x + rw), sy = h - 2 + (rnd() - 0.3) * 4, [fill, hi] = COLS[Math.floor(rnd() * COLS.length)];
    const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, k = 0.86 + rnd() * 0.22; return [sx + Math.cos(a) * rw * k, sy + Math.sin(a) * rh * k]; });
    const d = pts.map((p, i) => { const n = pts[(i + 1) % pts.length], mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2; return `${i ? "" : `M${((pts[pts.length - 1][0] + p[0]) / 2).toFixed(1)} ${((pts[pts.length - 1][1] + p[1]) / 2).toFixed(1)}`}Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`; }).join("") + "Z";
    stones.push(`<path d="${d}" fill="${fill}" stroke="#4A2C1C" stroke-width="2"/><ellipse cx="${(sx - rw * 0.3).toFixed(1)}" cy="${(sy - rh * 0.35).toFixed(1)}" rx="${(rw * 0.3).toFixed(1)}" ry="${(rh * 0.2).toFixed(1)}" fill="${hi}"/>`);
    x = sx + rw * (0.55 + rnd() * 0.5);
  }
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${leaves.join("")}${berries.join("")}${baubles.join("")}${bow}${stones.join("")}</svg>`;
}

export function addWreath(arch) {
  const box = document.createElement("div");
  box.className = "arch-wreath";
  arch.prepend(box);
  let last = "";
  const draw = () => {
    const w = arch.offsetWidth, h = arch.offsetHeight;
    if (!w || !h || `${w}x${h}` === last) return;
    last = `${w}x${h}`;
    box.innerHTML = build(w, h);
  };
  new ResizeObserver(draw).observe(arch);
  draw();
}
