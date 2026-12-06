/**
 * Phân tích giọng → 1 nhân vật (brief mục 8), có cải tiến chống ồn và ổn định:
 *  1. Cắt khung (frameSize, hopSize). Bỏ khung nhỏ tiếng: RMS < max(rmsMin, sàn ồn × noiseFloorFactor).
 *  2. Cao độ mỗi khung bằng McLeod (thư viện pitchy), chỉ nhận 70–500 Hz và độ rõ ≥ clarityMin
 *     (loại khung nhạc nền/tiếng ồn không có cao độ rõ).
 *  3. Trung vị → bỏ khung lệch quá 12 nửa cung → tính lại trung vị. Cần ≥ minFrames khung hợp lệ.
 *  4. Nốt: so trung vị với bảng Hz (notes.json).
 *  5. Trưởng/thứ: độ lệch chuẩn (nửa cung) quanh trung vị ≥ majorSdSemitones → trưởng.
 *     Khung nhảy quãng tám (lệch ~12 nửa cung) được gập về trước khi tính, để lỗi đo không bị tính là "giọng lên xuống".
 * Module thuần, không dùng API trình duyệt → chạy được trong Node để kiểm thử.
 */
import { PitchDetector } from "pitchy";

export const median = (arr) => {
  if (!arr.length) return NaN;
  const s = [...arr].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const semitones = (f, ref) => 12 * Math.log2(f / ref);
export const rms = (buf) => {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
};

const detectors = new Map();
function detectorFor(size) {
  if (!detectors.has(size)) detectors.set(size, PitchDetector.forFloat32Array(size));
  return detectors.get(size);
}

/** Đo cao độ từng khung của một đoạn PCM mono. Trả về [{hz, clarity, rms}] cho khung có giọng. */
export function pitchTrack(samples, sampleRate, cfg) {
  const { frameSize, hopSize, rmsMin, noiseFloorFactor, clarityMin, fMin, fMax } = cfg;
  const frames = [];
  for (let i = 0; i + frameSize <= samples.length; i += hopSize) {
    const f = samples.subarray(i, i + frameSize);
    frames.push({ f, rms: rms(f) });
  }
  if (!frames.length) return [];
  // sàn ồn = mức RMS của 20% khung yên nhất (giây đầu khách thường chưa nói)
  const sorted = frames.map((x) => x.rms).sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.2)] || 0;
  const gate = Math.max(rmsMin, floor * noiseFloorFactor);
  const det = detectorFor(frameSize);
  const out = [];
  for (const { f, rms: r } of frames) {
    if (r < gate) continue;
    const [hz, clarity] = det.findPitch(f, sampleRate);
    if (clarity >= clarityMin && hz >= fMin && hz <= fMax) out.push({ hz, clarity, rms: r });
  }
  return out;
}

/** Chọn nốt theo bảng Hz: nốt đầu tiên có median < maxHz; maxHz null = nốt cao nhất. */
export function pickNote(notes, hz) {
  return notes.find((n) => n.maxHz != null && hz < n.maxHz) || notes[notes.length - 1];
}

/**
 * Từ danh sách cao độ (Hz) → kết quả. Trả null nếu "chưa nghe rõ".
 * @returns {{noteId, mode:'major'|'minor', medianHz, sd, frames}}
 */
export function classify(pitches, notes, cfg) {
  const { outlierSemitones, minFrames, majorSdSemitones } = cfg;
  if (pitches.length < minFrames) return null;
  let med = median(pitches);
  const kept = pitches.filter((p) => Math.abs(semitones(p, med)) <= outlierSemitones);
  if (kept.length < minFrames) return null;
  med = median(kept);
  const st = kept.map((p) => {
    let d = semitones(p, med);
    if (d > 9) d -= 12;            // gập lỗi nhảy quãng tám
    else if (d < -9) d += 12;
    return d;
  });
  const mean = st.reduce((a, b) => a + b, 0) / st.length;
  const sd = Math.sqrt(st.reduce((a, b) => a + (b - mean) ** 2, 0) / st.length);
  const note = pickNote(notes, med);
  return { noteId: note.id, mode: sd >= majorSdSemitones ? "major" : "minor", medianHz: med, sd, frames: kept.length };
}

/** Toàn bộ: PCM → kết quả (hoặc null). */
export function analyse(samples, sampleRate, notes, cfg) {
  const track = pitchTrack(samples, sampleRate, cfg);
  return classify(track.map((t) => t.hz), notes, cfg);
}
