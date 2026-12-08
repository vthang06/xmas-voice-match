/**
 * Lõi âm thanh dùng chung: một AudioContext cho cả web, một nút âm lượng tổng.
 * Toàn bộ âm thanh được tổng hợp bằng Web Audio (không tải file), nên nhẹ, chơi được khi mất mạng và không vướng bản quyền.
 */
import settings from "../config/settings.json" with { type: "json" };
import { prefs } from "../services/prefs.js";

let ctx = null, master = null;

/** iOS/Chrome chỉ cho phát âm sau một lần chạm: gọi hàm này ngay trong sự kiện chạm. */
export function unlockAudio() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = Math.min(1, (settings.sound.volume ?? 0.18) * 5);
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
  } catch { /* trình duyệt không có Web Audio: im lặng */ }
}

/** Điểm xuất âm hiện tại, hoặc null khi chưa mở khoá / đã tắt âm thanh trong màn quản trị. */
export function out() {
  // "suspended" vẫn được: ngay sau lần chạm đầu, Safari cần một nhịp để resume; âm đã hẹn sẽ phát khi chạy
  if (!ctx || !prefs.sound || ctx.state === "closed") return null;
  return { ctx, dest: master };
}

/** Như out() nhưng dành cho nhạc nền: còn phụ thuộc công tắc "Nhạc nền". */
export function musicOut() {
  return prefs.music ? out() : null;
}

export const now = () => (ctx ? ctx.currentTime : 0);
