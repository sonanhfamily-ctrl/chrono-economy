# Chrono Economy V3.16 · Thử thách hằng ngày

Mở **Khu Giải Trí → Thử thách hằng ngày** rồi chọn **Sudoku** hoặc **Dò mìn**. Mỗi trò có hai mức độ. Người chơi trong cùng thế giới nhận cùng mã đề và cùng bàn khi chọn cùng ngày game, trò và độ khó.

| Thử thách | Cơ bản | Nâng cao |
| --- | --- | --- |
| Sudoku | 42 ô cho sẵn | 28 ô cho sẵn |
| Dò mìn 9×9 | 10 mìn | 16 mìn |

- Một ngày game kéo dài 8 giờ thực và theo đồng hồ máy chủ. Mã đề, ngày game và thời điểm đổi đề hiện phía trên bàn. Thời điểm đổi đề hiển thị theo giờ Việt Nam.
- Sudoku có đúng một nghiệm. Điền đủ 81 ô rồi bấm **Gửi lời giải**. Bạn có thể tải lại trang để tiếp tục bản nháp trong cùng trình duyệt.
- Dò mìn bắt đầu tại ô giữa có dấu `◎`. Ô giữa và tám ô kề đều an toàn. Tiến độ mở ô đi theo tài khoản. Cờ đánh dấu lưu trong trình duyệt. Khi chạm mìn, **Chơi lại cùng đề** mở lại bàn của ngày đó.
- **Lịch sử của tôi** lưu riêng theo tài khoản và có thể xem các ngày trước. Máy chủ chỉ ghi một lần hoàn thành cho mỗi tài khoản và mỗi mã đề.

## Triển khai

1. Đưa mã V3.16 vào nhánh riêng trên nền V3.15. Nếu dự án đích đang ở V3.14, kiểm tra migration 25 và triển khai `arcade-match` theo [RELEASE_V3.15.md](RELEASE_V3.15.md) trước khi phát hành giao diện.
2. Trên Supabase staging, áp dụng một lần `supabase/migrations/26_arcade_daily.sql`. Migration tạo dữ liệu thử thách, lịch sử và các RPC mà giao diện V3.16 gọi. [Tài liệu SQL Editor của Supabase](https://supabase.com/docs/guides/database/overview)
3. Phát hành bản xem trước của nhánh trên Cloudflare Pages. Đặt URL và khóa publishable hoặc anon của Supabase staging trong `social-config.js` trên nhánh thử nghiệm.
4. Tạo hai tài khoản staging đã xác minh, tạo nhân vật và điền hai UUID vào `supabase/DAILY_STAGING_SMOKE.sql`. Chạy script trước khi dùng hai tài khoản để chơi. Script hoàn tác dữ liệu do nó tạo.
5. Với cả hai tài khoản, đối chiếu hai mức độ, mã đề, ô mở đầu chung và lịch sử riêng. Tải lại khi chơi dở rồi thực hiện lại thao tác hoàn thành để kiểm tra số bản ghi. Sau nghiệm thu, áp dụng các migration còn thiếu và Edge Function V3.15 nếu cần trước khi đưa giao diện V3.16 lên `main`. Nếu cần quay lại, phát hành lại giao diện trước đó và giữ dữ liệu thử thách.

## Tệp chính

| Tệp | Nội dung |
| --- | --- |
| `arcade/daily.mjs` | Chọn độ khó, chơi thử thách, gửi kết quả và xem lịch sử. |
| `arcade/puzzles.mjs` | Bộ điều khiển Sudoku dùng chung với chế độ chơi một mình. |
| `arcade/index.mjs`, `arcade/style.css`, `social.js`, `index.html` | Mục thử thách hằng ngày, khôi phục trò khi tải lại và xử lý danh sách cư dân, kịch bản rỗng trên staging mới. |
| `supabase/migrations/26_arcade_daily.sql` | Đề theo ngày game, lưu tiến độ Dò mìn, xác nhận hoàn thành và lịch sử cá nhân. |
| `supabase/DAILY_STAGING_SMOKE.sql` | Kiểm tra hai tài khoản, quyền đọc, ô mở đầu và gửi lại lời giải. |

## Kết quả kiểm thử cục bộ

- Áp dụng 25 tệp SQL của dự án đến migration 26 trên PostgreSQL 17.12. Kiểm thử giao diện và RPC với Supabase Auth, PostgREST và Deno của môi trường cục bộ.
- Kiểm tra 240 đề Sudoku, gồm 120 ngày game ở cả hai mức. Mỗi đề có một nghiệm và trong mẫu thử không có hai đề trùng nhau.
- Kiểm tra hai tài khoản nhận cùng đề, Dò mìn mở đúng ô an toàn, nộp đồng thời chỉ tạo một bản ghi, lịch sử riêng có phân trang và chuyển sang đề mới khi qua ngày game.
- Hai hồ sơ Chromium ở độ rộng 1.440 px và 390 px đã tải lại tiến độ, chơi hết hai trò, mở lịch sử và xử lý phản hồi nộp Sudoku bị mất sau khi máy chủ đã ghi. Script SQL thử nghiệm đã chạy và hoàn tác thành công.
- Chạy lại các luồng của V3.15 cho sáu trò trực tuyến, Caro cùng thiết bị và Sudoku chơi một mình.

Bản này được bàn giao dưới dạng mã nguồn. Nghiệm thu trên Supabase staging và phát hành công khai lên Cloudflare Pages là các bước còn lại.
