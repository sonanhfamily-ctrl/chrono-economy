# Chrono Economy V3.16.1 · Bàn cờ tướng và cờ cá ngựa

## Bản sửa

| Trò | Hiển thị ở V3.16 | Hiển thị ở V3.16.1 |
| --- | --- | --- |
| Cờ tướng | Quân nằm trong các ô vuông. Bàn cùng thiết bị chỉ có vạch sông đơn. Bàn trực tuyến thiếu hình sông và cung. | Quân đặt tại 9 × 10 giao điểm. Sông ngắt các đường dọc bên trong. Hai cung có đường chéo và các điểm Pháo, Tốt có dấu trên bàn. |
| Cờ cá ngựa | Đường chạy ôm viền hình vuông 14 × 14. Quân chưa ra bị ẩn và ô chuồng số 6 thiếu trên bàn. | Bàn chữ thập có 52 ô chạy, bốn bãi ngựa, bốn ô xuất phát và sáu ô chuồng mỗi đội. Các đội dùng màu xanh dương, đỏ, xanh lá và vàng theo ảnh mẫu. Ô số 6 hiển thị số quân đã về đích. |

Hai chế độ dùng cùng bộ vẽ bàn. Ở trò cá ngựa, người chơi có thể chạm vào quân được phép đi hoặc chọn nút **Đi quân**. Bàn trực tuyến nạp tọa độ logic của ván V3.16 và hiển thị trên bố cục mới.

## Kiểm thử cục bộ

- `node tools/arcade_board_smoke.mjs` kiểm tra giao điểm, sông, cung, ô xuất phát, đường chạy liền mạch, đường vào chuồng và vị trí các quân đã về đích.
- Đối chiếu với mã V3.16 qua 8.176 thao tác mô phỏng. Cả 15 ván cá ngựa 2–4 người kết thúc với tiến trình và kết quả trùng nhau ở hai bản.
- Chromium ở khổ 1.440 px và 390 px đã kiểm tra nước đi cờ tướng và bàn cá ngựa 2–4 người cùng thiết bị. Bản giao diện mới kết nối với Edge Function V3.16, đồng bộ vị trí và tải lại đúng bàn trực tuyến với hai tài khoản.
- Kiểm tra lại Sudoku và Dò mìn hằng ngày, gồm tải lại tiến độ, nộp bài và đọc lịch sử cá nhân.

## Triển khai

1. Với hạ tầng V3.16, đưa giao diện V3.16.1 lên nhánh xem trước. Các tệp chính là `arcade/board-layout.mjs`, `arcade/boards.mjs`, `arcade/match.mjs`, `arcade/index.mjs`, `arcade/style.css`, `social.js` và `index.html`. Có thể dùng Edge Function và cơ sở dữ liệu của V3.16 cho bản sửa này.
2. Với hạ tầng V3.14, áp dụng migration 25, triển khai `arcade-match` theo [RELEASE_V3.15.md](RELEASE_V3.15.md), rồi áp dụng migration 26 theo [RELEASE_V3.16.md](RELEASE_V3.16.md). Đưa giao diện V3.16.1 lên nhánh xem trước sau các bước trên.
3. Trên staging, mở cả hai chế độ ở máy tính và điện thoại. Đi vài nước, tải lại bàn trực tuyến, kiểm tra các góc cua, ô xuất phát và đủ sáu ô chuồng. Sau nghiệm thu, phát hành giao diện lên Cloudflare Pages.

Xem [lộ trình phát triển](ROADMAP_ARCADE.md) để tiếp tục với ghép bàn Caro.
