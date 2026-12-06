/** Đường dẫn file trong public/ theo base của bản build (GitHub Pages chạy trong thư mục con /xmas-voice-match/). */
const BASE = import.meta.env?.BASE_URL || "/";
export const asset = (p) => (typeof p === "string" && p.startsWith("/") ? BASE + p.slice(1) : p);
