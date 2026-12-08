/** Thiết lập trên máy (màn quản trị) — lưu localStorage, bản mặc định lấy từ settings.json. */
import settings from "../config/settings.json" with { type: "json" };

const KEY = "leu1:prefs";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export const prefs = {
  get majorSd() { return read().majorSd ?? settings.analysis.majorSdSemitones; },
  get sound() { return read().sound ?? settings.sound.countdownDing; },
  get music() { return read().music ?? settings.sound.music ?? true; },
  get kiosk() {
    const q = new URLSearchParams(location.search).get("kiosk");
    if (q === "1" || q === "0") return q === "1";
    return read().kiosk ?? false;
  },
  set(patch) {
    try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch })); } catch { /* bộ nhớ đầy/khóa: bỏ qua */ }
  },
};
