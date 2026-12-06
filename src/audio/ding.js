/** Tiếng chuông ngắn mỗi nhịp đếm ngược (brief mục 4). Âm lượng vừa phải, tắt được trong màn quản trị. */
import settings from "../config/settings.json" with { type: "json" };

let ctx = null;
export function unlockAudio() {
  // iOS chỉ cho phát âm sau một lần chạm: tạo/resume context ngay trong sự kiện chạm
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
  } catch { /* không có Web Audio */ }
}
export function ding(freq = 880) {
  if (!ctx) return;
  const t = ctx.currentTime, v = settings.sound.volume;
  for (const [f, g] of [[freq, v], [freq * 2.01, v * 0.35], [freq * 3.02, v * 0.15]]) {
    const o = ctx.createOscillator(), gain = ctx.createGain();
    o.type = "sine"; o.frequency.value = f;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(g, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(gain).connect(ctx.destination);
    o.start(t); o.stop(t + 0.95);
  }
}
