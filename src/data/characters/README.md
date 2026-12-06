# Dữ liệu 40 nhân vật

Mỗi nhân vật nằm trong một thư mục riêng, đặt tên `<số thứ tự>-<tên không dấu>`, ví dụ `03-vua-tuyet/`. Thư mục chứa:

- `character.json`: chữ và thông số của nhân vật.
- `art.svg` hoặc `art.webp`: hình nhân vật (thêm sau, khi có hình).

Thứ tự xếp từ giọng trầm nhất (01) đến cao nhất (40). Mỗi nốt có 2 nhân vật: trưởng rồi thứ.

## Các trường trong `character.json`

| Trường | Ý nghĩa | Ví dụ |
| --- | --- | --- |
| `id` | Mã không dấu, không đổi sau khi lên sóng | `"vua-tuyet"` |
| `order` | Số thứ tự 1–40, khớp số đầu tên thư mục | `3` |
| `note` | Mã nốt, lấy từ `../notes.json` | `"sol-tram"` |
| `mode` | `"major"` (trưởng) hoặc `"minor"` (thứ) | `"major"` |
| `rarityPct` | % độ hiếm ước tính; tổng 40 nhân vật = 100 | `3` |
| `name.vi` / `name.en` | Tên nhân vật | `"Vua Tuyết"` |
| `desc.vi` / `desc.en` | Mô tả một câu | |
| `song.title` / `song.artist` | Bài hát hợp giọng; `artist` để `null` nếu là bài Noel truyền thống | `"We Will Rock You"`, `"Queen"` |
| `vibe.celeb` | Tên người nổi tiếng cùng vibe (giữ nguyên, không dịch) | `"Barry White"` |
| `vibe.why.vi` / `vibe.why.en` | Lý do cùng vibe | |

Marketing chỉ sửa chữ trong các file này, không cần đụng code. Không đổi `id`, `order`, `note`, `mode`.
