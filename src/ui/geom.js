import { asset } from "../asset.js";
/**
 * Hệ toạ độ màn chờ theo hướng màn hình: ngang 2880×1620 (kiosk/laptop), dọc 1620×2880 (điện thoại).
 * Kích thước vật (phụ kiện, nhân vật) giữ theo đơn vị poster; chữ/khung lời/nút trên bản dọc phóng thêm (ui) cho dễ đọc trên điện thoại.
 * Đổi hướng màn hình → tải lại để dựng đúng bố cục.
 */
const query = matchMedia("(max-aspect-ratio: 1/1)");
export const PORTRAIT = query.matches;
export const G = PORTRAIT
  ? { W: 1620, H: 3240, ui: 1.6, char: 1.45, dir: asset("/mood/edit/portrait/"), layout: asset("/mood/edit/layout-portrait.json") }
  : { W: 2880, H: 1620, ui: 1, char: 1, dir: asset("/mood/edit/"), layout: asset("/mood/edit/layout.json") };
// màn ghi âm: nền + bố cục riêng; px thiết kế = bề rộng khung khi thiết kế (1440 ngang, 390 dọc)
export const R = PORTRAIT
  ? { dir: asset("/mood/edit/record/portrait/"), layout: asset("/mood/edit/layout-record-portrait.json"), designW: 390, compW: 330 }
  : { dir: asset("/mood/edit/record/"), layout: asset("/mood/edit/layout-record.json"), designW: 1440, compW: 520 };
export const GEO = 2880 / G.W; // % theo chiều rộng: giữ cùng kích thước đơn vị như bản ngang
export const VGEO = 1620 / G.H; // % theo chiều cao
export const UI = GEO * G.ui;
query.addEventListener("change", () => location.reload());
