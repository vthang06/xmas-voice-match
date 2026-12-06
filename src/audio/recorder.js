/**
 * Thu âm 5 giây (brief mục 4, 8.1): tắt tự tăng âm lượng, tắt khử vang, bật giảm ồn.
 * Âm thanh chỉ nằm trong bộ nhớ trang, phân tích xong là bỏ — không lưu, không gửi đi.
 */
import workletUrl from "./capture.worklet.js?url";
import settings from "../config/settings.json" with { type: "json" };

export const isSupported = () =>
  !!(navigator.mediaDevices?.getUserMedia && (window.AudioContext || window.webkitAudioContext));

export class MicError extends Error {
  constructor(kind, cause) { super(kind); this.kind = kind; this.cause = cause; }
}

/**
 * @param {{onLevel:(rms:number)=>void, onTick:(elapsed:number)=>void, signal?:AbortSignal}} hooks
 * @returns {Promise<{samples: Float32Array, sampleRate: number}>}
 */
export async function record({ onLevel, onTick, signal } = {}) {
  const r = settings.record;
  if (!isSupported()) throw new MicError("unsupported");
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: r.echoCancellation, autoGainControl: r.autoGainControl, noiseSuppression: r.noiseSuppression, channelCount: 1 },
    });
  } catch (e) {
    throw new MicError(e && (e.name === "NotAllowedError" || e.name === "SecurityError") ? "denied" : e?.name === "NotFoundError" ? "nomic" : "denied", e);
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  if (ctx.state === "suspended") await ctx.resume();
  const src = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  src.connect(analyser);

  const chunks = [];
  let node = null;
  if (ctx.audioWorklet) {
    try {
      await ctx.audioWorklet.addModule(workletUrl);
      node = new AudioWorkletNode(ctx, "leu1-capture");
      node.port.onmessage = (e) => chunks.push(e.data);
      const mute = ctx.createGain(); mute.gain.value = 0;
      src.connect(node).connect(mute).connect(ctx.destination);
    } catch { node = null; }
  }
  const level = new Float32Array(analyser.fftSize);
  const t0 = performance.now(), dur = r.seconds * 1000;

  try {
    await new Promise((resolve, reject) => {
      const abort = () => reject(new DOMException("aborted", "AbortError"));
      signal?.addEventListener("abort", abort, { once: true });
      const tick = () => {
        if (signal?.aborted) return;
        analyser.getFloatTimeDomainData(level);
        if (!node) chunks.push(level.slice(0)); // dự phòng khi trình duyệt không có AudioWorklet
        let s = 0; for (let i = 0; i < level.length; i++) s += level[i] * level[i];
        onLevel?.(Math.sqrt(s / level.length));
        const el = performance.now() - t0;
        onTick?.(Math.min(el, dur));
        if (el >= dur) resolve(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  } finally {
    stream.getTracks().forEach((t) => t.stop());
    node?.port.close();
    ctx.close().catch(() => {});
  }
  const len = chunks.reduce((a, c) => a + c.length, 0), samples = new Float32Array(len);
  let o = 0; for (const c of chunks) { samples.set(c, o); o += c.length; }
  return { samples, sampleRate: ctx.sampleRate };
}
