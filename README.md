# Lều 1 · Giọng bạn là nhân vật nào?

Web game cho Xmas Pop Up Market (B.Village): khách đọc một câu Noel 5 giây, web đo cao độ và độ lên xuống của giọng rồi xếp vào 1 trong 40 nhân vật. Làm theo `Brief web game Lều 1 Giọng bạn là nhân vật nào.pdf`.

## Chạy

```bash
npm install
npm run dev        # http://localhost:5173 (micro chỉ chạy trên localhost hoặc https)
npm test           # kiểm thử thuật toán + dữ liệu
npm run build      # bản chính thức vào dist/
npm run preview    # xem thử bản build
```

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `index.html`, `src/main.js` | Game: màn chờ → giới thiệu → ghi âm → đếm ngược → kết quả → cùng vibe → kết thúc |
| `keep.html`, `src/keep.js` | Trang kỷ niệm mở bằng mã QR |
| `src/config/settings.json` | Thông số: thời gian ghi âm, ngưỡng trưởng/thứ, số khung tối thiểu, khoảng Hz, 45 giây tự về màn chờ, hashtag, link công khai |
| `src/i18n/vi.json`, `en.json` | Toàn bộ chữ tiếng Việt / tiếng Anh |
| `src/data/notes.json` | Bảng 20 nốt và khoảng Hz |
| `src/data/characters/NN-ten/` | Mỗi nhân vật: `character.json` (chữ, độ hiếm, bài hát, người cùng vibe) + `art.svg` |
| `src/audio/` | Thu âm (`recorder.js`) và phân tích giọng (`analyse.js`) |
| `tools/detail_art.py` | Sinh lại 40 hình tạm (thay bằng hình họa sĩ khi có) |
| `tests/` | Kiểm thử tự động |

Marketing sửa chữ trong các file JSON, không cần đụng code.

## Lưu trữ (đếm lượt, % độ hiếm thật)

- Mặc định lưu trên máy (localStorage), chơi được hoàn toàn khi mất mạng.
- Dùng Firebase: chép `.env.example` thành `.env` và điền cấu hình project. Firestore tự lưu tạm khi mất mạng và gửi lên khi có mạng lại.
- Thử trên máy với Firebase Emulator: `npm run emulators`, rồi chạy dev với `VITE_USE_EMULATOR=true`.
- Chỉ lưu mã nhân vật, tone, ngày giờ. Không lưu ghi âm hay thông tin cá nhân (luật trong `firestore.rules`).
- Từ 300 lượt trở lên, % độ hiếm chuyển sang số đếm thật.

## Mã QR và trang kỷ niệm

Kết quả được mã hoá ngay trong link QR, nên trang kỷ niệm mở lại được mãi, không cần máy chủ lưu. Trước sự kiện, đặt `event.publicUrl` trong `settings.json` thành địa chỉ https đã đưa lên mạng, để điện thoại khách quét được (link `localhost` chỉ mở được trên chính máy đó).

## Vận hành tại lều

1. Mở trang bằng Chrome (Android/laptop) hoặc Safari (iPad), bật toàn màn hình và khóa máy vào trang (Guided Access trên iPad, Screen pinning trên Android).
2. Mở trang với `?kiosk=1` hoặc chạm logo 5 lần → bật "Chế độ máy tại lều". Ở chế độ này nút chính là phóng to QR, có nút Nhận quà.
3. Cấp quyền micro một lần trước giờ mở cửa. Nên dùng micro cài áo hoặc cầm tay cắm vào máy.
4. Màn quản trị (chạm logo 5 lần): số lượt hôm nay, tổng lượt, tỷ lệ trưởng/thứ, chỉnh ngưỡng trưởng (mục tiêu ~50/50 sau 10–20 lượt thử), bật/tắt chuông.
5. Chuẩn bị 2 máy: 1 chính, 1 dự phòng đã mở sẵn trang.
