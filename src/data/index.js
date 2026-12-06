/** Nạp dữ liệu 40 nhân vật + hình (mỗi nhân vật một thư mục). */
import notesFile from "./notes.json" with { type: "json" };

const jsons = import.meta.glob("./characters/*/character.json", { eager: true, import: "default" });
const arts = import.meta.glob("./characters/*/art.svg", { eager: true, query: "?url", import: "default" });

export const NOTES = notesFile.notes;
export const CHARACTERS = Object.entries(jsons)
  .map(([path, c]) => ({ ...c, art: arts[path.replace("character.json", "art.svg")] }))
  .sort((a, b) => a.order - b.order);

const byId = new Map(CHARACTERS.map((c) => [c.id, c]));
export const characterById = (id) => byId.get(id);
export const noteById = (id) => NOTES.find((n) => n.id === id);
export const characterFor = (noteId, mode) => CHARACTERS.find((c) => c.note === noteId && c.mode === mode);

/** Màu nền ô kệ theo nhân vật (4 màu pastel quả châu, xoay vòng). */
const SHELF = ["#F2B8C6", "#A9D8E6", "#BFE3C8", "#F5D77A"];
export const shelfColor = (c) => SHELF[(c.order - 1) % SHELF.length];
