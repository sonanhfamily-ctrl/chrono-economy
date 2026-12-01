# Chrono Economy V3.15 · Bàn trực tuyến ổn định

Áp dụng cho Caro, cờ vua, cờ tướng, cờ vây 9×9, cờ lật và cờ cá ngựa. Bản nâng cấp dựa trên V3.14 tại commit `2f95741fb027940041b842ab2a5adef508f90424`.

## Chơi tiếp sau khi mất mạng

- Đăng nhập, vào **Khu Giải Trí → Bàn trực tuyến** rồi chọn trò. Chủ bàn gửi mã 10 ký tự. Người đã tham gia có thể nhập lại mã hoặc bấm **Vào lại bàn trước**.
- Tải lại trang khi đang mở bàn sẽ mở lại bàn của tab đó. Khi mạng trở lại, bảng trạng thái hiển thị lượt và kết quả hiện tại từ máy chủ.
- Nếu đường truyền ngắt lúc gửi, chọn **Thử gửi lại thao tác**. Yêu cầu giữ cùng mã sau khi tải lại trang trong tab, nên máy chủ có thể xác nhận nước đi đã ghi. Người chơi có thể xem bàn trong lúc chờ xác nhận.
- Giao diện đọc trạng thái mỗi 2,5 giây khi bàn đang mở và tab hiển thị. Khi lỗi liên tiếp, khoảng chờ tăng đến 30 giây. Tab đọc lại ngay khi hiển thị trở lại hoặc nhận tín hiệu có mạng. Đọc định kỳ dừng khi người chơi rời bàn, ván kết thúc hoặc bàn hết hạn.

## Tệp thay đổi

| Tệp | Nội dung |
| --- | --- |
| `arcade/room-session.mjs`, `arcade/room-api.mjs` | Đồng bộ bàn, hiển thị kết nối và lưu yêu cầu đang chờ. |
| `arcade/index.mjs`, `arcade/match.mjs`, `arcade/online.mjs`, `arcade/style.css` | Giao diện và vòng đời của sáu trò trực tuyến. |
| `social.js`, `index.html` | Khôi phục màn hình bàn theo tài khoản và tab, cập nhật phiên bản. |
| `supabase/migrations/25_arcade_request_receipts.sql` | Ghi mã yêu cầu cùng giao dịch tạo bàn hoặc thay đổi lượt cho năm trò qua Edge Function. Caro tiếp tục dùng mã giao dịch và thưởng theo ngày có sẵn. |
| `supabase/functions/arcade-match/index.ts` | Nhận mã yêu cầu ổn định và trả về trạng thái hiện tại khi yêu cầu đã được ghi. Hỗ trợ định dạng gọi của V3.14 trong lúc nâng cấp. |
| `supabase/ARCADE_STAGING_SMOKE.sql` | Kiểm tra quyền ghi, tạo bàn và gửi lại nước đi. Script kết thúc bằng `ROLLBACK`. |

## Triển khai trên môi trường thử nghiệm

1. Mở nhánh riêng từ bản nguồn V3.14 và đưa các tệp V3.15 vào nhánh đó. Xác nhận dự án Supabase thử nghiệm đã có các migration đến `24_city_life.sql`, rồi áp dụng `25_arcade_request_receipts.sql` một lần.
2. Từ thư mục gốc của mã nguồn, triển khai Edge Function vào đúng project ref thử nghiệm. [Tài liệu triển khai của Supabase](https://supabase.com/docs/guides/functions/deploy)

   ```sh
   supabase functions deploy arcade-match --project-ref <STAGING_PROJECT_REF>
   ```

3. Dùng URL và khóa publishable hoặc anon của Supabase thử nghiệm cho `social-config.js` trong bản preview. Triển khai giao diện sau migration và Edge Function. Giữ tệp cấu hình môi trường thử nghiệm trong nhánh preview.
4. Tạo hai tài khoản thử đã xác minh và tạo nhân vật ở mỗi tài khoản. Điền UUID của chúng vào `supabase/ARCADE_STAGING_SMOKE.sql` rồi chạy trên staging. Mở hai hồ sơ trình duyệt, tạo và vào bàn bằng mã cho từng trò. Tải lại giữa lượt, ngắt mạng một phía trong khi phía còn lại chơi, kết nối lại rồi kết thúc ván. Kiểm tra cả hai bàn hiển thị cùng thế cờ và kết quả. Khi giao diện hiện **Thử gửi lại thao tác**, kiểm tra gửi lại chỉ tạo một lượt hoặc một bản ghi thưởng Caro theo ngày cho mỗi tài khoản.
5. Trên mạng thử nghiệm, đối chiếu số lần đọc trạng thái, thời gian thấy nước đi ở phía còn lại và lỗi đồng bộ. Sau khi nghiệm thu, áp dụng migration và Edge Function trước khi hợp nhánh giao diện vào `main` để Cloudflare Pages triển khai. Nếu cần quay lại V3.14, quay lại giao diện trước. Migration bổ sung có thể giữ lại.

## Kết quả kiểm thử cục bộ

Chạy 24 tệp SQL của dự án, gồm migration 25, trên PostgreSQL 17.12. Kiểm thử qua GoTrue, PostgREST, Deno và hai hồ sơ Chromium ở độ rộng 1.440 px và 390 px. Tác vụ Cron được tắt trong môi trường thử cục bộ.

| Tình huống | Kết quả |
| --- | --- |
| Hai tài khoản chơi đủ sáu trò | Tạo bàn, nhập mã, tải lại giữa lượt, ngắt và nối mạng, đồng bộ thế cờ và kết quả cuối ván đều đạt. |
| Phản hồi bị mất sau khi máy chủ ghi | Tạo bàn Caro hoặc cờ vua vẫn trả cùng mã bàn. Gửi lại nước Caro kết thúc ván giữ nguyên số lượt và bản ghi thưởng của cả hai người. Gửi lại lượt gieo cá ngựa giữ nguyên kết quả xúc xắc. |
| Hai yêu cầu tạo bàn cùng mã và tám yêu cầu gieo cùng mã đồng thời | Chỉ tạo một bàn và ghi một lần gieo. |
| Kiểm tra phân quyền và tương thích | Tài khoản ngoài bàn không đọc được thế cờ. Các thao tác sai trò hoặc sai lượt bị từ chối. Edge Function nhận được định dạng yêu cầu V3.14. Script SQL kiểm tra thành công và hoàn tác dữ liệu thử. |
| Hai tab của cùng một tài khoản và bàn nhiều người | Hai tab tải lại đúng bàn riêng. Bàn cá ngựa ba người hiển thị cùng kết quả cho cả ba tài khoản. |
| Yêu cầu treo và bàn hết hạn | Sau 10 giây, yêu cầu treo có thể được gửi lại. Bàn hết hạn hiện trạng thái tương ứng sau khi tải lại. |
| Trò cùng thiết bị và trò một người | Caro cùng thiết bị và Sudoku mở và chơi được. |

Trong một lượt đo cục bộ, hai tab hiển thị tạo 6 lượt đọc trạng thái trong 7,6 giây. Năm nước đi đo từ lúc bấm tới lúc thấy lượt mới ở phía bên kia, khoảng 0,12–2,62 giây. Bộ hẹn giờ dừng khi cả hai rời màn hình bàn. Cần đo lại trên Supabase staging để có số liệu trên đường truyền thực tế.

Bản này được bàn giao dưới dạng mã nguồn. Nghiệm thu trên Supabase staging và phát hành lên Cloudflare Pages là các bước còn lại.
