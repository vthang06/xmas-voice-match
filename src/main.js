/**
 * Lều 1 · Giọng bạn là nhân vật nào? — điều phối hành trình người chơi (brief mục 2):
 * Màn chờ → Giới thiệu 3 bước → Ghi âm 5 giây → (nghe rõ?) → Đếm ngược 3-2-1 → Kết quả → Cùng vibe → Kết thúc.
 */
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/600-italic.css";
import "@fontsource/be-vietnam-pro/800.css";
import "./styles/main.css";
import QRCode from "qrcode";

import settings from "./config/settings.json" with { type: "json" };
import { t, loc, setLang, getLang, onLang, applyDom, defaultLang } from "./i18n/index.js";
import { NOTES, CHARACTERS, characterFor } from "./data/index.js";
import { analyse } from "./audio/analyse.js";
import { record, isSupported } from "./audio/recorder.js";
import { ding, unlockAudio } from "./audio/ding.js";
import { sfx, startAmbient, stopAmbient, startShowMusic, stopShowMusic, duckAmbient, santaMerry, stopSantaMerry, startCardMusic, stopCardMusic, startIntroMusic, stopIntroMusic, drumroll, fanfare, santaIn, bubble as sayPip } from "./audio/sfx.js";
import { playVoice } from "./audio/voices.js";
import { stats, rarityPct, tierOf } from "./services/stats.js";
import { prefs } from "./services/prefs.js";
import { buildLink, newPlayCode } from "./services/result-link.js";
import { garlandSVG, gnomeHTML, GNOMES, villageHTML } from "./ui/decor.js";
import { initFx, setAmbientSnow, celebrate } from "./ui/effects.js";
import { initCrowd, DEFAULT_LANES, laneZ, nearestLane, makeBubble, showBubble } from "./ui/crowd.js";
import { initDayCycle } from "./ui/daycycle.js";
import { initSleigh } from "./ui/sleigh.js";
import { snowWipe } from "./ui/snow-wipe.js";
import { addWreath } from "./ui/wreath.js";
import { G, GEO, UI, PORTRAIT, R } from "./ui/geom.js";
import { resultCardHTML, vibeCardHTML, toneText, songTitle } from "./ui/cards.js";
import { createShow, runShow } from "./ui/reveal-show.js";
import { renderShareImage, downloadOrShare } from "./ui/share-image.js";
import { asset } from "./asset.js";

const $ = (s, r = document) => r.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let crowd = null, day = null, sleigh = null;
// Nhân vật chỉ bắt đầu đi dạo khi các lớp phụ kiện đã lên đủ: nếu không, họ đi trên ảnh dự phòng (đã in sẵn ông già Noel) nên trông như đứng trước ông.
let sceneReady = false;
const sceneDone = () => { sceneReady = true; if (state.screen === "s-attract") crowd?.start(); };

const state = {
  screen: "s-attract",
  lineIdx: 0,
  result: null,        // {character, pct, tier, code, time, link}
  recording: null,     // AbortController
  revealRun: 0,        // tăng mỗi lần về màn chờ/chơi lại → huỷ chuỗi hiệu ứng đang chạy
};

/* ================= Khởi tạo ================= */
// màn chờ dựng từ ảnh nền + từng lớp phụ kiện; độ sâu = chân lớp (px trên poster 1620), nhân vật cùng đơn vị nên che nhau đúng
const SCENE_TOP = { "house-group": 9000, "santa-sign": 9200, title: 9500, hat: 9501, bow: 9502 };
// 12 giờ đêm: cả làng (kể cả Gnome ở cửa sổ) chúc Giáng Sinh, ông già Noel bay qua mái nhà
function midnight() {
  const merry = t("attract.merry"), ms = 6000;
  crowd?.chorus(merry, ms);
  teaserHoldUntil = Date.now() + ms;
  rotateTeaser(merry);
  setTimeout(() => { if (state.screen === "s-attract") rotateTeaser(); }, ms);
  sleigh?.run();
}
// rê chuột vào nút đỏ: ông già Noel nhô lên sau nút và giục bấm
function initStartPeek() {
  const wrap = $("#start-wrap"), frame = $(".poster__frame"), bubble = makeBubble();
  bubble.classList.add("is-cheer");
  frame.appendChild(bubble);
  let i = 0;
  wrap.addEventListener("mouseenter", () => {
    if (rulesOpen) return;
    const f = frame.getBoundingClientRect(), r = wrap.querySelector(".start-peek").getBoundingClientRect();
    const lines = t("attract.cheer");
    // khung bên phải phía trên, đuôi chỉ vào đầu ông (không che chữ tiêu đề)
    showBubble(bubble, ((r.left + r.width * 0.62 - f.left) / f.width) * 100, ((r.top + r.height * 0.06 - f.top) / f.height) * 100, lines[i++ % lines.length], true);
  });
  wrap.addEventListener("mouseleave", () => { bubble.hidden = true; });
}
let rulesOpen = false, rulesTimer = 0;
function openRules() {
  const wrap = $("#start-wrap"), card = $("#rules"), frame = $(".poster__frame");
  $("#rules-steps").innerHTML = t("intro.steps").map((st, i) => `<li><span class="rules-card__num">${i + 1}</span><div><b>${st.t}</b><small>${st.d}</small></div></li>`).join("");
  // thẻ đặt bên phải ông già Noel (đang ló ra ở đầu phải nút), giữ trong khung poster
  const f = frame.getBoundingClientRect(), b = wrap.querySelector(".poster__start").getBoundingClientRect();
  const left = Math.min(74, ((b.right - f.left) / f.width) * 100 + 5.5);
  const headY = ((b.top - f.top) / f.height) * 100 - 9; // đầu ông già Noel đang ló ra
  const top = Math.max(4, Math.min(55, headY - 14));
  if (PORTRAIT) {
    // điện thoại: thẻ nằm giữa, ngay dưới dòng đếm (hoặc dưới nút)
    const c = $("#counter"), below = (c.hidden ? b : c.getBoundingClientRect()).bottom;
    Object.assign(card.style, { left: "50%", top: `${((below - f.top) / f.height) * 100 + 2}%`, translate: "-50% 0" });
  } else Object.assign(card.style, { left: `${left}%`, top: `${top}%` });
  card.style.setProperty("--tail", `${Math.max(12, Math.min(80, ((headY - top) / 38) * 100))}%`);
  rulesOpen = true;
  document.querySelector(".crowd__bubble.is-cheer")?.setAttribute("hidden", "");
  wrap.classList.add("is-rules");
  card.hidden = false;
  card.classList.remove("is-in"); void card.offsetWidth; card.classList.add("is-in");
  sfx.rules();
  clearTimeout(rulesTimer);
  rulesTimer = setTimeout(closeRules, 40000); // không ai bấm thì tự cất
}
function closeRules() {
  rulesOpen = false;
  clearTimeout(rulesTimer);
  $("#start-wrap").classList.remove("is-rules");
  $("#rules").hidden = true;
}
// màn ghi âm dựng như màn chờ: khung phủ màn hình (nền + phụ kiện) và 2 thành phần kéo thả được (thẻ câu, khối nút ghi âm)
// màn kết quả (màn 3): tạm để trống, chỉ có nền — thiết kế lại từ đầu
function placeResultStage() {
  const stage = document.createElement("div"), frame = document.createElement("div"), base = document.createElement("img");
  stage.className = "res-stage"; stage.setAttribute("aria-hidden", "true");
  frame.className = "rec-frame"; base.className = "rec-frame__base"; base.alt = ""; base.src = `${R.dir}base.png`;
  frame.appendChild(base); stage.appendChild(frame); document.body.appendChild(stage);
  resultShow = createShow(stage);
}
let resultShow = null;
// thẻ kết quả trên màn ngang (kiosk/laptop): thu nhỏ vừa đúng 1 màn hình, không phải cuộn
function fitResult() {
  const sc = $("#s-result");
  if (PORTRAIT || !document.body.classList.contains("res-card")) { sc.style.transform = ""; sc.style.paddingTop = ""; return; }
  sc.style.transform = "none";
  // mái nhà của thẻ nhô lên trên khung (định vị tuyệt đối) → chừa thêm chỗ phía trên để không bị cắt, hạ thẻ xuống một chút
  sc.style.paddingTop = "0px";
  const roof = sc.querySelector(".shelf__roof");
  const over = roof ? Math.max(0, sc.getBoundingClientRect().top - roof.getBoundingClientRect().top) : 0;
  sc.style.paddingTop = `${Math.ceil(over + 24)}px`;
  const k = Math.min(1, (innerHeight - 36) / sc.offsetHeight, (innerWidth - 24) / sc.offsetWidth);
  sc.style.transformOrigin = "top center";
  sc.style.transform = `scale(${k.toFixed(3)})`;
}
function placeRecordStage() {
  const sec = $("#s-record"), stage = document.createElement("div"), frame = document.createElement("div");
  stage.className = "rec-stage"; frame.className = "rec-frame";
  const base = document.createElement("img");
  base.className = "rec-frame__base"; base.alt = ""; base.src = `${R.dir}base.png`;
  frame.appendChild(base); stage.appendChild(frame); document.body.appendChild(stage); // ngoài khung .app (có transform) để phủ đúng màn hình
  const comps = { line: sec.querySelector(".line-card"), arch: sec.querySelector(".arch") };
  addWreath(comps.arch);
  for (const el of Object.values(comps)) { el.classList.add("rec-comp"); el.style.width = `${R.compW}px`; frame.appendChild(el); }
  const layout = { line: { x: G.W / 2, y: G.H * 0.2, s: 1, on: true }, arch: { x: G.W / 2, y: G.H * 0.66, s: 1, on: true } };
  const fit = () => {
    const k = frame.clientWidth / R.designW;
    for (const [id, el] of Object.entries(comps)) {
      const l = layout[id];
      el.style.display = l.on === false ? "none" : "";
      Object.assign(el.style, { left: `${(l.x / G.W) * 100}%`, top: `${(l.y / G.H) * 100}%` });
      el.style.setProperty("--k", String(k * l.s));
    }
  };
  new ResizeObserver(fit).observe(frame); // khung ẩn lúc khởi động (rộng 0) → tính lại khi hiện ra
  fetch(R.layout).then((r) => (r.ok ? r.json() : [])).then(async (saved) => {
    for (const l of saved) if (layout[l.id]) Object.assign(layout[l.id], l);
    fit();
    const parts = saved.filter((l) => !l.box && l.on && l.src);
    const imgs = await Promise.all(parts.map((l) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = asset(l.src); })));
    parts.forEach((l, i) => {
      const im = imgs[i]; if (!im) return;
      const w = im.naturalWidth * l.s, h = im.naturalHeight * l.s;
      im.className = "scene-layer"; im.alt = ""; im.dataset.id = l.id;
      Object.assign(im.style, { left: `${(l.x / G.W) * 100}%`, top: `${(l.y / G.H) * 100}%`, width: `${(w / G.W) * 100}%`,
        transform: `translate(-50%, -50%) rotate(${l.r}deg)`, zIndex: String(Math.round(l.y + h / 2)), pointerEvents: "none" });
      frame.appendChild(im);
      if (RECORD_WANDER[l.id]) im.style.zIndex = String(9100 + Math.round(l.y / 10)); // Gnome đi dạo nằm trên khối nút ghi âm
      if (l.id === "gnome-red") im.dataset.behind = "tree#2"; // Gnome đỏ khuất sau cây thông bên trái của nó
      if (RECORD_WANDER[l.id]) wanderers.push({ id: l.id, el: im, x: l.x, y: l.y, r: l.r, dir: Math.random() < 0.5 ? 1 : -1, speed: 70 + Math.random() * 60, phase: Math.random() * 6, pause: 0 });
    });
    // phạm vi đi dạo: từ cây thông góc trái (tree#3) đến người tuyết góc phải (snowman#3)
    const at = (id, d) => saved.find((l) => l.id === id && l.on)?.x ?? d;
    // lớp nằm sau một phụ kiện: lấy độ sâu của phụ kiện đó trừ 1
    for (const w of wanderers) {
      const ref = w.el.dataset.behind && [...frame.querySelectorAll(".scene-layer")].find((e) => e.dataset.id === w.el.dataset.behind);
      if (ref) w.el.style.zIndex = String(+ref.style.zIndex - 1);
    }
    for (const w of wanderers) { const [a, b] = RECORD_WANDER[w.id].map((id, k) => at(id, k ? G.W * 0.82 : G.W * 0.12)); w.lo = Math.min(a, b); w.hi = Math.max(a, b); }
    if (wanderers.length) requestAnimationFrame(wanderTick);
  }).catch(fit);
  fit();
  // 3 chú Gnome đi qua lại trên nền tuyết màn ghi âm
  const wanderers = [];
  let last = performance.now();
  function wanderTick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (document.body.dataset.screen === "record") {
      for (const w of wanderers) {
        let bob = 0, tilt = 0;
        if (w.pause > 0) { w.pause -= dt; if (w.pause <= 0 && Math.random() < 0.4) w.dir *= -1; }
        else {
          w.x += w.dir * w.speed * dt; w.phase += dt * 9;
          if (w.x < w.lo) { w.x = w.lo; w.dir = 1; } else if (w.x > w.hi) { w.x = w.hi; w.dir = -1; }
          if (Math.random() < dt * 0.15) w.pause = 0.8 + Math.random() * 2;
          if (!reduceMotion.matches) { bob = -Math.abs(Math.sin(w.phase)) * 6; tilt = Math.sin(w.phase) * 4; }
        }
        w.el.style.left = `${(w.x / G.W) * 100}%`;
        w.el.style.transform = `translate(-50%, calc(-50% + ${bob}%)) rotate(${w.r + tilt}deg) scaleX(${w.dir})`;
      }
    }
    requestAnimationFrame(wanderTick);
  }
}
// Gnome đi dạo ở màn ghi âm: [mốc trái, mốc phải] theo vị trí phụ kiện
const RECORD_WANDER = {
  "gnome-blue": ["tree#3", "snowman#3"], "gnome-pink": ["tree#3", "snowman#3"], "gnome-yellow": ["tree#3", "snowman#3"],
  "gnome-red": ["tree#2", "tree"], // giữa 2 cây thông bên phải
};
// mã QR trên bảng ông già Noel: khách quét để chơi trên điện thoại (trỏ về địa chỉ web công khai)
async function drawSignQR() {
  const el = $("#poster-qr");
  const url = settings.event.publicUrl || location.origin + location.pathname.replace(/[^/]*$/, "");
  el.innerHTML = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#3A2418", light: "#FFFDF8" } });
  el.setAttribute("aria-label", `${t("attract.scan")}: ${url}`);
}
function placeScene() {
  const { W, H } = G, frame = $(".poster__frame");
  document.body.classList.toggle("is-portrait", PORTRAIT);
  frame.style.setProperty("--g", String(GEO));
  frame.style.setProperty("--u", String(UI));
  if (PORTRAIT) frame.querySelector(".poster__img").src = `${G.dir}base.png`;
  const load = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  fetch(G.layout).then((r) => (r.ok ? r.json() : null)).then(async (layout) => {
    if (!layout) return sceneDone();
    const box = layout.find((l) => l.id === "teaser");
    // nút bắt đầu & dòng đếm: tâm khung + cỡ chỉnh trong trang chỉnh
    for (const [id, sel] of [["start", "#start-wrap"], ["counter", "#counter"], ["kicker", "#poster-kicker"], ["scan", "#poster-scan"], ["signqr", "#poster-qr"]]) {
      const b = layout.find((l) => l.id === id);
      if (b?.on) {
        Object.assign($(sel).style, { left: `${(b.x / W) * 100}%`, top: `${(b.y / H) * 100}%`, bottom: "auto", translate: "-50% -50%" });
        $(sel).style.setProperty("--s", String(b.s * GEO));
      }
      else if (b) $(sel).style.display = "none";
    }
    if (box) {
      const w = 260 * box.s, h = 230 * box.s;
      Object.assign($("#teaser").style, { left: `${((box.x - w / 2) / W) * 100}%`, top: `${((box.y - h / 2) / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`, fontSize: `${1.02 * box.s * GEO}cqw` });
    }
    const lanes = [...(layout.find((l) => l.id === "lanes")?.lanes || DEFAULT_LANES)].sort((a, b) => a - b);
    crowd?.setLanes(lanes);
    crowd?.setHouse(layout.find((l) => l.id === "house-group" && l.on));
    const parts = layout.filter((l) => !l.box && l.on && l.src);
    const [base, ...imgs] = await Promise.all([load(`${G.dir}base.png`), ...parts.map((l) => load(asset(l.src)))]);
    if (!base || imgs.some((im) => !im)) return sceneDone();
    const holder = document.createElement("div");
    holder.className = "scene-layers";
    holder.setAttribute("aria-hidden", "true");
    parts.forEach((l, i) => {
      const im = imgs[i], w = im.naturalWidth * l.s, h = im.naturalHeight * l.s;
      im.className = "scene-layer"; im.alt = ""; im.dataset.id = l.id;
      Object.assign(im.style, { left: `${(l.x / W) * 100}%`, top: `${(l.y / H) * 100}%`, width: `${(w / W) * 100}%`,
        transform: `translate(-50%, -50%) rotate(${l.r}deg)`, zIndex: String(SCENE_TOP[l.id.split("#")[0]] ?? laneZ(nearestLane(lanes, l.y + h / 2), false)) });
      holder.appendChild(im);
    });
    // nút bắt đầu nằm ngay dưới cụm chữ tiêu đề (đi theo vị trí tiêu đề trong trang chỉnh)
    const ti = parts.indexOf(parts.find((l) => l.id === "title"));
    if (ti >= 0 && !layout.some((l) => l.id === "start")) {
      const tl = parts[ti], th = imgs[ti].naturalHeight * tl.s;
      Object.assign($("#start-wrap").style, { left: `${(tl.x / W) * 100}%`, top: `${((tl.y + th / 2) / H) * 100 + 3}%` });
    }
    // tiêu đề theo ngôn ngữ: bản EN đã vẽ sẵn mũ + nơ, nên ẩn mũ/nơ rời của bản VI
    const titleEl = holder.querySelector('[data-id="title"]'), viSrc = titleEl?.src;
    // bản EN: mũ & nơ là hai lớp rời đặt theo toạ độ trong ảnh chữ EN (nên đi theo chữ khi chỉnh vị trí tiêu đề); bản VI dùng vị trí đã lưu trong layout
    const tl = parts.find((l) => l.id === "title"), viW = imgs[parts.indexOf(tl)]?.naturalWidth;
    const EN_W = 1276, EN_H = 594;
    const EN_ADORN = {
      hat: { px: [160, 88], s: 0.7, r: -22 },   // đội lên chữ W, nghiêng theo mép chữ
      bow: { px: [1208, 326], s: 0.48, r: 32 },   // thắt ở góc trên dấu "?", đuôi rủ xuống
    };
    const placeAdorn = (el, en) => {
      const l = parts.find((x) => x.id === el.dataset.id), a = EN_ADORN[el.dataset.id];
      if (!en || !a || !tl || !viW) {
        Object.assign(el.style, { display: "", left: `${(l.x / W) * 100}%`, top: `${(l.y / H) * 100}%`, width: `${((el.naturalWidth * l.s) / W) * 100}%`, transform: `translate(-50%, -50%) rotate(${l.r}deg)` });
        return;
      }
      const k = (viW * tl.s) / EN_W, th = (tl.r * Math.PI) / 180;       // 1 điểm ảnh EN = k đơn vị poster
      const u = (a.px[0] - EN_W / 2) * k, v = (a.px[1] - EN_H / 2) * k;
      const x = tl.x + u * Math.cos(th) - v * Math.sin(th), y = tl.y + u * Math.sin(th) + v * Math.cos(th);
      Object.assign(el.style, { display: "", left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${((el.naturalWidth * a.s * k) / W) * 100}%`, transform: `translate(-50%, -50%) rotate(${tl.r + a.r}deg)` });
    };
    const applyTitleLang = () => {
      if (!titleEl) return;
      const en = getLang() === "en";
      titleEl.src = en ? asset("/mood/edit/title-en.png") : viSrc;
      holder.querySelectorAll('[data-id="hat"], [data-id="bow"]').forEach((el) => placeAdorn(el, en));
    };
    applyTitleLang();
    onLang(applyTitleLang);
    const img = frame.querySelector(".poster__img");
    img.after(holder);
    img.src = base.src;
    const house = parts.find((l) => l.id === "house-group");
    day?.destroy(); sleigh?.destroy();
    day = initDayCycle(frame, img, house, midnight);
    sleigh = initSleigh(frame, house, () => t("attract.merry"), day.sky, {
      onStart: () => duckAmbient(true),      // ông già Noel bay tới: nhạc nền nhỏ lại
      onTalk: santaMerry,                    // đáp xuống mái nhà: "Ho ho ho! Merry Christmas!"
      onEnd: () => { stopSantaMerry(); duckAmbient(false); },       // bay đi (hoặc bị ngắt): nhạc nền trở lại như cũ
    });
    if (state.screen === "s-attract") day.start();
    sceneDone();
  }).catch(sceneDone);
}

function init() {
  document.body.classList.toggle("is-kiosk", prefs.kiosk);
  placeScene();
  drawSignQR();
  placeRecordStage();
  placeResultStage();
  addEventListener("resize", fitResult);
  new ResizeObserver(() => requestAnimationFrame(fitResult)).observe($("#s-result"));
  initStartPeek();
  setLang(defaultLang(prefs.kiosk));
  document.documentElement.lang = getLang();
  const drawGarland = () => { const g = $("#garland"); g.innerHTML = garlandSVG(innerWidth / Math.max(1, g.offsetHeight)); };
  drawGarland();
  let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(drawGarland, 150); });
  $(".scene__side--left").innerHTML = villageHTML("left");
  $(".scene__side--right").innerHTML = villageHTML("right");
  $("#gnomes").innerHTML = GNOMES.map(gnomeHTML).join("");
  initFx($("#fx"));
  crowd = initCrowd($(".poster__frame"), CHARACTERS, reduceMotion, getLang);
  applyDom();
  renderSteps();
  pickLine(Math.floor(Math.random() * t("record.lines").length));
  bind();
  goAttract();
  if (!isSupported()) showUnsupported();
}

/* ================= Chuyển màn ================= */
function show(id) {
  const prev = state.screen;
  state.screen = id;
  document.querySelectorAll(".screen").forEach((s) => {
    const on = s.id === id;
    s.hidden = !on;
    s.classList.toggle("is-on", on);
  });
  document.body.dataset.screen = id.replace("s-", "");
  if (id !== "s-result") { document.body.classList.remove("res-card"); stopCardMusic(); }
  if (prev !== id) window.scrollTo({ top: 0, behavior: "instant" });
  setAmbientSnow(id === "s-attract");
  // mỗi màn một bài nhạc; màn ghi âm im lặng để không lẫn vào giọng khách
  if (id === "s-attract") startAmbient(); else stopAmbient();
  if (id === "s-intro") startIntroMusic(); else stopIntroMusic();
  if (id !== "s-result") stopShowMusic(0.3);
  if (id === "s-attract") { if (sceneReady) crowd?.start(); day?.start(); } else { crowd?.stop(); day?.stop(); sleigh?.stop(); closeRules(); }
  if (id === "s-attract") clearIdle(); else armIdle();
}

/* ================= 3.1 Màn chờ ================= */
let teaserTimer = 0, teaserIdx = 0;
function teaserText() {
  const tpl = t("attract.teasers")[teaserIdx % t("attract.teasers").length];
  const c1 = pick(CHARACTERS), c2 = pick(CHARACTERS.filter((c) => c !== c1));
  return tpl.replace("{name}", loc(c1.name)).replace("{a}", loc(c1.name)).replace("{b}", loc(c2.name));
}
// đổi câu: mờ câu cũ 150 ms rồi hiện câu mới 250 ms (không cắt ngang)
let teaserHoldUntil = 0;
function rotateTeaser(text) {
  if (!text && Date.now() < teaserHoldUntil) return;
  const el = $("#teaser");
  const swap = () => { el.classList.remove("out", "swap"); void el.offsetWidth; el.textContent = text || teaserText(); el.classList.add("swap"); if (!text) teaserIdx++; };
  if (!el.textContent || reduceMotion.matches) return swap();
  el.classList.add("out");
  setTimeout(swap, 150);
}
async function refreshCounter() {
  const s = await (await stats()).summary().catch(() => null);
  const el = $("#counter");
  el.hidden = !s;
  if (s) el.textContent = t("attract.counter", { n: (s.tonight || 0).toLocaleString(getLang() === "en" ? "en-US" : "vi-VN") });
}
function goAttract() {
  state.revealRun++;
  abortRecording();
  hideCountdown();
  $("#qr-modal").open && $("#qr-modal").close();
  show("s-attract");
  rotateTeaser();
  clearInterval(teaserTimer);
  teaserTimer = setInterval(rotateTeaser, settings.flow.teaserEveryMs);
  refreshCounter();
  document.body.classList.remove("gn-dance", "gn-clap");
}

/* ================= 3.2 Giới thiệu ================= */
function renderSteps() {
  $("#steps").innerHTML = t("intro.steps").map((s, i) =>
    `<li class="step card card--snow" style="--i:${i}"><b class="step__num pulp">${i + 1}</b><span><span class="step__t">${s.t}</span><span class="step__d">${s.d}</span></span></li>`).join("");
}
function goIntro() {
  clearInterval(teaserTimer);
  renderSteps();
  show("s-intro");
}

/* ================= 4 Ghi âm ================= */
function pickLine(i) {
  const lines = t("record.lines");
  state.lineIdx = i ?? (state.lineIdx + 1 + Math.floor(Math.random() * (lines.length - 1))) % lines.length;
  $("#line").textContent = `“${lines[state.lineIdx]}”`;
}
function setRec(stateName, status, hint) {
  const b = $("#btn-rec");
  b.dataset.state = stateName;
  b.disabled = stateName === "analysing" || stateName === "unsupported";
  $("#status").textContent = status ?? "";
  $("#hint").textContent = hint ?? "";
}
function resetRec() {
  $("#btn-retry").hidden = true;
  $("#mic-help").hidden = true;
  $("#btn-rec").hidden = false;
  setRing(0);
  setBars(null);
  setRec("idle", t("record.idle"), t("record.idleHint"));
}
// từ màn chờ sang màn ghi âm: bão tuyết che màn, đổi màn lúc trắng xoá
let wiping = false;
function goRecordSnow() {
  if (wiping) return;
  wiping = true;
  stopAmbient(); sfx.wind();
  snowWipe(() => { goRecord({ newLine: true }); wiping = false; }, { reduce: reduceMotion.matches }); // mỗi lượt chơi một câu mới
}
function goRecord({ newLine = false } = {}) {
  state.revealRun++;
  if (newLine) pickLine();
  show("s-record");
  if (!isSupported()) return showUnsupported();
  resetRec();
}
const bars = () => document.querySelectorAll("#btn-rec .wave i");
// vạch nhảy theo độ to giọng: co giãn bằng transform (không đổi chiều cao → không tính lại bố cục mỗi khung hình)
const REST = [0.32, 0.62, 0.92, 0.62, 0.32];
function setBars(level) {
  bars().forEach((b, i) => {
    const k = 1 - Math.abs(i - 2) * 0.22;
    b.style.setProperty("--lv", level == null ? "" : (Math.min(1, 0.18 + level * 9 * k) / REST[i]).toFixed(3));
  });
}
// vòng tiến độ: đặt thẳng lên circle (không dùng biến CSS ở nút cha → không tính lại style cả cây con)
const setRing = (p) => { $("#btn-rec .rec__ring circle").style.strokeDashoffset = (100 - 100 * p).toFixed(2); };
function abortRecording() { state.recording?.abort(); state.recording = null; }

async function startRecording() {
  if ($("#btn-rec").dataset.state !== "idle") return;
  unlockAudio();
  const ac = new AbortController();
  state.recording = ac;
  const total = settings.record.seconds;
  setRec("recording", t("record.listening", { s: total }), t("record.listeningHint"));
  let pcm;
  try {
    pcm = await record({
      signal: ac.signal,
      onLevel: (r) => setBars(r),
      onTick: (ms) => {
        setRing(ms / (total * 1000));
        $("#status").textContent = t("record.listening", { s: Math.max(1, Math.ceil(total - ms / 1000)) });
      },
    });
  } catch (e) {
    if (e?.name === "AbortError") return;
    state.recording = null;
    if (e?.kind === "unsupported") return showUnsupported();
    return showMicDenied();
  }
  state.recording = null;
  setBars(null);
  sfx.recDone();
  setRec("analysing", t("countdown.sorting"), "");
  await sleep(30); // cho trạng thái kịp vẽ trước khi phân tích
  const cfg = { ...settings.analysis, majorSdSemitones: prefs.majorSd };
  const res = analyse(pcm.samples, pcm.sampleRate, NOTES, cfg);
  pcm.samples.fill(0); // bỏ ngay dữ liệu âm thanh (brief mục 11)
  if (!res) return showUnclear(); // chưa nghe rõ → báo ngay, không đếm ngược
  const character = characterFor(res.noteId, res.mode);
  if (!(await countdown())) return;     // bị huỷ giữa chừng (về màn chờ)
  reveal(character, res.mode);
}
function showUnclear() {
  sfx.oops();
  setRec("error", t("errors.unclear"), t("errors.unclearHint"));
  $("#btn-retry").hidden = false;
}
function showMicDenied() {
  sfx.oops();
  setRec("error", t("errors.noMic"), t("errors.noMicHint"));
  $("#mic-steps").innerHTML = t("errors.noMicSteps").map((s) => `<li>${s}</li>`).join("");
  $("#mic-help").hidden = false;
  $("#btn-retry").hidden = false;
}
function showUnsupported() {
  if (state.screen !== "s-record") return;
  setRec("unsupported", t("errors.unsupported"), "");
  $("#btn-rec").hidden = true;
}

/* ================= Đếm ngược 3 – 2 – 1 ================= */
async function countdown() {
  const run = state.revealRun, cd = $("#countdown"), num = $("#cd-num");
  cd.hidden = false; void cd.offsetWidth; cd.classList.add("is-on");
  document.body.classList.add("gn-dance");
  for (let n = settings.flow.countdownFrom; n >= 1; n--) {
    if (run !== state.revealRun) { hideCountdown(); return false; }
    num.textContent = n;
    [num, $("#cd-glow"), $("#cd-bells")].forEach((e) => e.classList.remove("beat")); void num.offsetWidth;
    [num, $("#cd-glow"), $("#cd-bells")].forEach((e) => e.classList.add("beat")); // chuông lắc cùng tiếng "ding"
    if (prefs.sound) ding(n === 1 ? 1318.5 : 987.8);
    await sleep(1000);
  }
  document.body.classList.remove("gn-dance");
  const fl = $("#flash");
  fl.classList.remove("go"); void fl.offsetWidth; fl.classList.add("go");
  hideCountdown();
  return run === state.revealRun;
}
function hideCountdown() {
  const cd = $("#countdown");
  cd.classList.remove("is-on"); cd.hidden = true;
}

/* ================= 5 · 6 · 7 Kết quả ================= */
// âm thanh theo từng mốc của màn trình diễn
function showCue(name, v, character, run) {
  if (run !== state.revealRun) { stopShowMusic(0.2); return; }
  if (name === "start") startShowMusic();
  else if (name === "santa") santaIn();
  else if (name === "say") sayPip();
  else if (name === "dim") { stopShowMusic(0.8); drumroll(v); }
  else if (name === "reveal") {
    fanfare(v);
    state.voiced = run; playVoice(character, 1.5);          // nhân vật "lên tiếng" khi hợp âm công bố vừa lắng xuống
  } else if (name === "end") stopShowMusic(0.4);
}
async function reveal(character, mode) {
  const run = ++state.revealRun;
  const st = await stats();
  const summary = await Promise.race([st.summary().catch(() => null), sleep(700).then(() => null)]);
  const { pct } = rarityPct(character, summary);
  const tier = tierOf(pct);
  const code = newPlayCode(), time = Date.now(), lang = getLang();
  st.record({ characterId: character.id, mode }).catch(() => {});
  state.result = { character, pct, tier, code, time, lang, gift: null };
  state.result.link = buildLink({ characterId: character.id, pct, time, lang, code });

  renderResult();
  document.body.classList.remove("res-card"); stopCardMusic(0.2);
  show("s-result");
  // màn trình diễn: đêm hội → ông già Noel nhận xét → công bố nhân vật & độ hiếm (≤ 15 s, chạm để tua)
  if (resultShow) {
    const lang2 = getLang();
    await runShow(resultShow, {
      characters: CHARACTERS, character, pct, tier, reduce: reduceMotion.matches, celebrate,
      isLive: () => run === state.revealRun,
      cue: (name, v) => showCue(name, v, character, run),
      lines: {
        s1: t("show.s1", { tone: toneText(character, lang2).replace(/^Tone\s+/i, "") }), s2: t("show.s2", { song: songTitle(character) }),
        s3: t("show.s3", { celeb: character.vibe.celeb }), s4: t("show.s4"), skip: t("show.skip"),
        name: loc(character.name), rare: t("show.rare", { pct }), tierText: t("result.tiers")[tier],
      },
    });
    if (run !== state.revealRun) return;
  }
  document.body.classList.add("res-card");                 // hiện thẻ nhân vật để tải về
  startCardMusic();
  window.scrollTo(0, 0);
  fitResult(); setTimeout(fitResult, 120); setTimeout(fitResult, 1200);
  armIdle(settings.flow.resultSeconds ?? 30);               // thẻ & mã QR ở lại 30 giây rồi mới về màn chờ
  const scr = $("#s-result");
  scr.classList.remove("phase-1", "phase-2", "phase-3"); void scr.offsetWidth;
  scr.classList.add("phase-1");
  sfx.card();
  if (state.voiced !== run) { state.voiced = run; playVoice(character, 0.35); } // tua qua màn trình diễn: vẫn nghe giọng nhân vật                           // thẻ phóng 94% → 100% + hiện dần (0,35 s)
  const pctEl = $(".rarity__pct", scr);
  await sleep(300); if (run !== state.revealRun) return;
  scr.classList.add("phase-2");
  sfx.name();                           // tên nhân vật hiện sau cùng, sớm hơn % ~0,3 s
  await sleep(300); if (run !== state.revealRun) return;
  countDownPct(pctEl, pct, run);                          // % đếm lùi 100 → số thật trong 0,8 s
  await sleep(Math.max(0, settings.flow.celebDelayMs - 600)); if (run !== state.revealRun) return;
  if (!resultShow) { sfx.confetti(tier === 0); const r = $(".shelf", scr).getBoundingClientRect(); celebrate({ ultra: tier === 0, origin: { x: r.left + r.width / 2, y: r.top + r.height * .45 } }); }
  document.body.classList.add("gn-clap");
  scr.classList.add("phase-3");
  sfx.flip();                           // thẻ cùng vibe lật xuống + dải QR + nút kết thúc
  // máy tại lều: nếu dải QR nằm dưới mép màn hình thì cuộn nhẹ để khách thấy mã QR mà không phải tự cuộn
  setTimeout(() => {
    if (run !== state.revealRun || !prefs.kiosk) return;
    const k = $("#keep-strip").getBoundingClientRect(), footer = $(".footer").offsetHeight;
    const overflow = k.bottom - (innerHeight - footer - 16);
    if (overflow > 0) window.scrollBy({ top: overflow, behavior: reduceMotion.matches ? "auto" : "smooth" });
  }, 700);
  setTimeout(() => document.body.classList.remove("gn-clap"), 1600);
}
function countDownPct(el, target, run) {
  if (reduceMotion.matches) { el.textContent = `${target}%`; return; }
  const t0 = performance.now(), dur = 800;
  const step = (now) => {
    if (run !== state.revealRun) return;
    const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
    el.textContent = `${Math.round(100 - (100 - target) * e)}%`;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function renderResult(keepPhase = false) {
  const r = state.result; if (!r) return;
  const lang = getLang();
  $("#result-card").innerHTML = resultCardHTML(r.character, { pct: r.pct, tier: r.tier, lang, showPct: keepPhase });
  $("#vibe-card").innerHTML = vibeCardHTML(r.character, lang);
  r.link = buildLink({ characterId: r.character.id, pct: r.pct, time: r.time, lang, code: r.code });
  drawQR($("#qr"), r.link, 230);
  renderEnd();
}
async function drawQR(el, text, size) {
  el.innerHTML = await QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#3A2418", light: "#FFFFFF" } });
  el.setAttribute("aria-label", t("keep.scan"));
  el.style.setProperty("--qr", `${size}px`);
}
function renderEnd() {
  const kiosk = prefs.kiosk, r = state.result;
  const btn = (id, cls, key) => `<button class="btn ${cls}" id="${id}" type="button">${t(key)}</button>`;
  $("#end-actions").innerHTML = kiosk
    ? btn("btn-scan", "btn--primary btn--lg", "end.scanBig") + btn("btn-again", "btn--ghost btn--md", "end.again") + btn("btn-gift", "btn--ghost btn--md", "end.gift") + btn("btn-home", "btn--ghost btn--md", "end.home")
    : btn("btn-save", "btn--primary btn--lg", "end.save") + (navigator.share ? btn("btn-share", "btn--ghost btn--md", "end.share") : "") + btn("btn-again", "btn--ghost btn--md", "end.again") + btn("btn-home", "btn--ghost btn--md", "end.home");
  $("#gift").hidden = !(kiosk && r?.gift);
  if (r?.gift) $("#gift-code").textContent = r.gift;
  $("#cta").innerHTML = t("end.cta").map((s) => `<li>${s.replace("{hashtag}", settings.event.hashtag).replace("{brand}", settings.event.brandTag)}</li>`).join("");
}
async function saveImage(share) {
  const r = state.result; if (!r) return;
  const b = $(share ? "#btn-share" : "#btn-save");
  b?.setAttribute("aria-busy", "true");
  try {
    const blob = await renderShareImage(r.character, { pct: r.pct, tier: r.tier, lang: getLang(), time: r.time });
    await downloadOrShare(blob, `leu1-${r.character.id}.png`, { share, title: t("meta.title") });
  } finally { b?.removeAttribute("aria-busy"); }
}

/* ================= Tự về màn chờ (45 s, 10 s cuối đếm ngược nhỏ) ================= */
let idleTimer = 0, idleLeft = 0;
function clearIdle() { clearInterval(idleTimer); idleTimer = 0; $("#idle").hidden = true; }
function armIdle(seconds = settings.flow.idleSeconds) {
  clearIdle();
  idleLeft = seconds;
  idleTimer = setInterval(() => {
    // không đếm khi đang ghi âm, đếm ngược hoặc đang xem màn trình diễn kết quả
    const showing = document.body.dataset.screen === "result" && !document.body.classList.contains("res-card");
    if (state.recording || !$("#countdown").hidden || showing) { idleLeft = seconds; return; }
    idleLeft--;
    const pill = $("#idle");
    if (idleLeft <= settings.flow.idleWarnSeconds) { pill.hidden = false; pill.textContent = t("end.idle", { s: idleLeft }); }
    if (idleLeft <= 0) goAttract();
  }, 1000);
}

/* ================= Quản trị ẩn: chạm logo 5 lần ================= */
let taps = 0, tapTimer = 0;
async function openAdmin() {
  const s = await (await stats()).summary().catch(() => ({ total: 0, tonight: 0, major: 0, byChar: {} }));
  const ratio = s.total ? `${Math.round((s.major / s.total) * 100)} / ${100 - Math.round((s.major / s.total) * 100)}` : "–";
  const real = s.total >= settings.rarity.realAfterPlays;
  $("#admin-stats").innerHTML = [
    [t("admin.tonight"), s.tonight], [t("admin.total"), s.total], [t("admin.ratio"), ratio],
    [t("admin.rarityMode"), real ? t("admin.rarityReal") : `${t("admin.rarityEstimate")} (${s.total}/${settings.rarity.realAfterPlays})`],
    [t("admin.backend"), (await stats()).name],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  $("#thr").value = prefs.majorSd; $("#thr-label").textContent = t("admin.threshold", { v: prefs.majorSd });
  $("#snd").checked = prefs.sound; $("#bgm").checked = prefs.music; $("#kiosk").checked = prefs.kiosk;
  $("#admin").showModal();
}

/* ================= Sự kiện ================= */
function bind() {
  // chạm bất kỳ đâu trên màn chờ → giới thiệu
  $("#s-attract").addEventListener("click", () => { unlockAudio(); goIntro(); });
  // màn chờ: chỉ nút đỏ mới gọi ông già Noel ra giảng luật; chạm ra ngoài thẻ để đóng
  $("#poster").addEventListener("click", () => { if (rulesOpen) closeRules(); }); // chỗ trống chỉ đóng thẻ luật; mở luật phải bấm nút đỏ
  $("#btn-start").addEventListener("click", (e) => { e.stopPropagation(); unlockAudio(); if (rulesOpen) goRecordSnow(); else openRules(); });
  $("#rules").addEventListener("click", (e) => e.stopPropagation());
  $("#rules-close").addEventListener("click", () => closeRules());
  $("#rules-go").addEventListener("click", () => goRecordSnow());
  $("#btn-ready").addEventListener("click", () => goRecord());
  $("#btn-newline").addEventListener("click", () => pickLine());
  $("#btn-rec").addEventListener("click", () => {
    if ($("#btn-rec").dataset.state === "error") resetRec(); // nút to cũng là "Thử lại"
    startRecording();
  });
  $("#btn-retry").addEventListener("click", resetRec);

  $("#end-actions").addEventListener("click", (e) => {
    const id = e.target.closest("button")?.id;
    if (id === "btn-again") goRecord({ newLine: true });
    else if (id === "btn-home") goAttract();      // về màn hình chờ
    else if (id === "btn-scan") { drawQR($("#qr-big"), state.result.link, 320); $("#qr-modal").showModal(); }
    else if (id === "btn-save") saveImage(false);
    else if (id === "btn-share") saveImage(true);
    else if (id === "btn-gift") {
      state.result.gift ||= settings.event.giftPrefix + state.result.code.slice(0, 4);
      renderEnd();
      $("#gift").scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "center" });
    }
  });
  $("#qr-close").addEventListener("click", () => $("#qr-modal").close());
  $("#result-card").addEventListener("click", (e) => {
    const art = e.target.closest(".art");
    if (!art || !state.result) return;
    unlockAudio(); playVoice(state.result.character);
    art.classList.remove("is-talking"); void art.offsetWidth; art.classList.add("is-talking");
  });
  // nút bấm: tiếng "bụp" nhẹ
  ["#btn-newline", "#btn-retry", "#rules-close", "#qr-close", "#end-actions"].forEach((s) => $(s).addEventListener("click", (e) => { if (e.target.closest("button")) sfx.tap(); }));
  // trình duyệt chỉ cho phát âm sau lần chạm đầu tiên: mở khoá ngay lần chạm đầu ở bất kỳ đâu
  addEventListener("pointerdown", unlockAudio, { passive: true });

  document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); sfx.tap(); setLang(b.dataset.lang); }));
  onLang((l) => {
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
    document.title = t("meta.title");
    applyDom(); renderSteps();
    $("#line").textContent = `“${t("record.lines")[state.lineIdx]}”`;
    if (state.screen === "s-attract") { $("#teaser").textContent = teaserText(); refreshCounter(); }
    if (state.screen === "s-record") {
      const st = $("#btn-rec").dataset.state;
      if (st === "idle") resetRec();
      else if (st === "error" && !$("#mic-help").hidden) showMicDenied();
      else if (st === "error") showUnclear();
      else if (st === "unsupported") showUnsupported();
    }
    if (state.screen === "s-result") renderResult(true);
  });

  $("#logo").addEventListener("click", (e) => {
    e.stopPropagation();
    taps++; clearTimeout(tapTimer); tapTimer = setTimeout(() => (taps = 0), 1500);
    if (taps >= 5) { taps = 0; openAdmin(); }
  });
  $("#thr").addEventListener("input", (e) => { prefs.set({ majorSd: +e.target.value }); $("#thr-label").textContent = t("admin.threshold", { v: e.target.value }); });
  $("#snd").addEventListener("change", (e) => { prefs.set({ sound: e.target.checked }); if (!e.target.checked) { stopAmbient(); stopIntroMusic(0.2); stopShowMusic(0.2); stopCardMusic(0.2); } else if (state.screen === "s-attract") startAmbient(); });
  $("#bgm").addEventListener("change", (e) => { prefs.set({ music: e.target.checked }); if (!e.target.checked) { stopAmbient(); stopIntroMusic(0.2); stopShowMusic(0.2); stopCardMusic(0.2); } else if (state.screen === "s-attract") startAmbient(); });
  $("#kiosk").addEventListener("change", (e) => { prefs.set({ kiosk: e.target.checked }); document.body.classList.toggle("is-kiosk", e.target.checked); renderEnd(); });
  $("#admin-close").addEventListener("click", () => $("#admin").close());

  // mọi lần chạm/phím đều giữ lại màn hiện tại
  ["pointerdown", "keydown"].forEach((ev) => addEventListener(ev, () => { if (idleTimer) armIdle(); }, { passive: true }));
  // tab bị ẩn khi đang ghi âm → huỷ cho sạch micro
  document.addEventListener("visibilitychange", () => { if (document.hidden && state.recording) { abortRecording(); resetRec(); } });
}

init();

// Chỉ khi phát triển: lối vào kiểm thử (không có trong bản build)
if (import.meta.env.DEV) {
  window.__leu1 = { midnight, celebrate, reveal: (id, mode) => reveal(CHARACTERS.find((c) => c.id === id), mode), goAttract, goRecord, state };
}
