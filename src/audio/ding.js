/** Tiếng chuông ngắn mỗi nhịp đếm ngược (brief mục 4). Tắt được trong màn quản trị. */
import { out, unlockAudio } from "./engine.js";
import { partials } from "./synth.js";

export { unlockAudio };

export function ding(freq = 880) {
  const o = out();
  if (!o) return;
  partials(o, freq, o.ctx.currentTime, 0.2, [[1, 1, 0.9], [2.01, 0.35, 0.9], [3.02, 0.15, 0.9]]);
}
