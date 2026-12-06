/**
 * Đếm lượt chơi + độ hiếm thật (brief mục 8, 11).
 * Chỉ lưu: mã nhân vật, tone, thời gian. Không lưu ghi âm, không thông tin cá nhân.
 *
 * Hai cách lưu, cùng một giao diện:
 *  - Firebase Firestore (khi có cấu hình VITE_FIREBASE_* hoặc chạy Emulator): đếm chung mọi máy.
 *    Firestore tự lưu tạm trên máy khi mất mạng và gửi lên khi có mạng lại.
 *  - Cục bộ (localStorage): dùng khi chưa cấu hình Firebase; vẫn chơi được hoàn toàn offline.
 */
import settings from "../config/settings.json" with { type: "json" };

const LKEY = "leu1:plays";
const dayKey = (d = new Date()) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;

// ---------------- Cục bộ ----------------
function localAdapter() {
  const read = () => { try { return JSON.parse(localStorage.getItem(LKEY)) || []; } catch { return []; } };
  const summarise = () => {
    const plays = read(), today = dayKey(), byChar = {};
    let tonight = 0, major = 0;
    for (const p of plays) {
      byChar[p.c] = (byChar[p.c] || 0) + 1;
      if (p.d === today) tonight++;
      if (p.m === "major") major++;
    }
    return { total: plays.length, tonight, major, byChar };
  };
  return {
    name: "local",
    async record({ characterId, mode }) {
      const plays = read();
      plays.push({ c: characterId, m: mode, t: Date.now(), d: dayKey() });
      try { localStorage.setItem(LKEY, JSON.stringify(plays.slice(-20000))); } catch { /* đầy: bỏ qua */ }
    },
    async summary() { return summarise(); },
  };
}

// ---------------- Firebase ----------------
async function firebaseAdapter() {
  const env = import.meta.env;
  const useEmu = env.VITE_USE_EMULATOR === "true";
  if (!useEmu && !env.VITE_FIREBASE_PROJECT_ID) return null;
  const [{ initializeApp }, fs] = await Promise.all([import("firebase/app"), import("firebase/firestore")]);
  const app = initializeApp(useEmu
    ? { projectId: env.VITE_FIREBASE_PROJECT_ID || "demo-leu1", apiKey: "demo-key" }
    : { apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID });
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentSingleTabManager() }) });
  if (useEmu) fs.connectFirestoreEmulator(db, env.VITE_EMULATOR_HOST || location.hostname, Number(env.VITE_EMULATOR_PORT || 8080));
  const statsRef = fs.doc(db, "stats", "all");
  const dayRef = () => fs.doc(db, "stats", `day-${dayKey()}`);
  let cache = null;
  fs.onSnapshot(statsRef, (s) => { cache = s.data() || null; }, () => {});
  return {
    name: useEmu ? "firebase-emulator" : "firebase",
    async record({ characterId, mode }) {
      const inc = fs.increment(1);
      // không await: ghi vào hàng đợi offline của Firestore, không chặn màn kết quả
      fs.addDoc(fs.collection(db, "plays"), { c: characterId, m: mode, t: fs.serverTimestamp(), d: dayKey() }).catch(() => {});
      // setDoc + merge: map lồng nhau được gộp, increment chỉ cộng đúng ô byChar của nhân vật này
      fs.setDoc(statsRef, { total: inc, byChar: { [characterId]: inc }, ...(mode === "major" ? { major: inc } : {}) }, { merge: true }).catch(() => {});
      fs.setDoc(dayRef(), { total: inc }, { merge: true }).catch(() => {});
    },
    async summary() {
      let all = cache, day = null;
      try { all = (await fs.getDoc(statsRef)).data() || all; } catch { /* offline: dùng cache */ }
      try { day = (await fs.getDoc(dayRef())).data(); } catch { /* offline */ }
      return { total: all?.total || 0, tonight: day?.total || 0, major: all?.major || 0, byChar: all?.byChar || {} };
    },
  };
}

let adapterPromise = null;
export function stats() {
  if (!adapterPromise) {
    adapterPromise = firebaseAdapter().catch((e) => { console.warn("[stats] Firebase lỗi, dùng lưu cục bộ", e); return null; })
      .then((fb) => fb || localAdapter());
  }
  return adapterPromise;
}

/** % độ hiếm: ước tính ban đầu; từ realAfterPlays lượt trở lên dùng số đếm thật (làm tròn, tối thiểu 1%). */
export function rarityPct(character, summary) {
  const { realAfterPlays, minPct } = settings.rarity;
  if (summary && summary.total >= realAfterPlays) {
    const n = summary.byChar?.[character.id] || 0;
    return { pct: Math.max(minPct, Math.round((n / summary.total) * 100)), real: true };
  }
  return { pct: character.rarityPct, real: false };
}

/** Bậc hiếm theo %: ≤1 Sao Bắc Đẩu, 2 Chuông bạc, còn lại Tuyết đầu mùa. */
export const tierOf = (pct) => (pct <= 1 ? 0 : pct <= 2 ? 1 : 2);
