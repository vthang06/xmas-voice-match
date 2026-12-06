# Quy trình làm web trong 6 bước

Cài xong các skill mà không biết dùng theo thứ tự nào thì vẫn ra kết quả lộn xộn. Làm lần lượt, mỗi bước là một câu nhắn cho Claude.

## 1. Khai báo bối cảnh một lần

Chạy `/impeccable init`. Nó hỏi sản phẩm là gì, ai dùng, giọng điệu thế nào, rồi ghi vào `PRODUCT.md`. Bước này tốn 3 phút nhưng tiết kiệm rất nhiều, vì mọi lệnh sau đều đọc file này nên không còn trả lời chung chung.

## 2. Chốt hướng thiết kế trước khi code

Nhắn kiểu: "Làm trang landing bán khoá học tiếng Anh, phong cách như Linear nhưng ấm hơn. Đưa mình xem hướng thiết kế trước khi code."

Awesome Design lo phần tham chiếu thương hiệu, Taste Skill lo phần bố cục và nhịp thị giác. Chưa cho nó viết code ở bước này.

## 3. Vẽ ảnh thiết kế rồi mới code

Nhắn: "follow the skill: Generate images, then analyze, then code".

Image to Code sẽ vẽ ảnh từng section, phân tích, rồi mới dựng (cần công cụ sinh ảnh, xem mục 7). Nếu đã có ảnh thiết kế sẵn thì kéo ảnh vào và bỏ qua bước vẽ.

## 4. Dọn bố cục và chữ

Chạy `/impeccable layout` rồi `/impeccable typeset`. Hai lệnh này sửa khoảng cách, nhịp thị giác, font và cỡ chữ, mấy thứ dễ bị lệch nhất khi code nhanh.

## 5. Thêm chuyển động, rồi soi lại chuyển động

Nhắn: "Thêm animation cho các phần cần thiết, rồi soi lại toàn bộ theo luật của Emil".

Skill của Emil Kowalski vừa dựng vừa chấm. Nó sẽ trả về bảng Trước / Sau / Vì sao: chỗ nào `ease-in` thì đổi thành `ease-out`, chỗ nào `scale(0)` thì đổi thành `scale(0.95)`.

## 6. Tự nhìn, tự sửa, rồi mới giao

Nhắn: "Dùng playwright-cli mở trang này, chụp ảnh ở cả máy tính và điện thoại, tìm lỗi hiển thị rồi tự sửa. Sau đó soi lại giao diện theo chuẩn Vercel."

Playwright nhìn, Web Design Guidelines chấm điểm. Đây là bước anh em hay bỏ qua nhất mà lại hiệu quả nhất.

---

```
Mỗi khi làm hoặc sửa giao diện: Chốt hướng thiết kế trước, dọn bố cục và chữ
bằng Impeccable, soi animation theo luật Emil, cuối cùng dùng playwright-cli tự
chụp ảnh kiểm tra ở cả máy tính và điện thoại rồi tự sửa trước khi báo xong.
```
