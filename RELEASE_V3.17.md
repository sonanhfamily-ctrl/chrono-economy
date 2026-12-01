# Chrono Economy V3.17 · Caro theo mùa

Trong **Khu Giải Trí → Bàn trực tuyến → Caro theo mùa**, chọn **Ghép bàn** để tìm đối thủ. Khi ghép thành công, cả hai người vào cùng bàn. Có thể tải lại trang để quay về lượt tìm hoặc ván đang diễn ra.

| Tình huống | Cách xử lý |
| --- | --- |
| Đang tìm đối thủ | Lượt tìm kéo dài tối đa 90 giây. Hủy tìm có hiệu lực khi máy chủ chưa ghép bàn. |
| Mất kết nối lúc tìm | Máy chủ giữ lượt tìm tối đa 20 giây kể từ tín hiệu cuối. Kết nối lại kịp thì tiếp tục lượt tìm đó. |
| Mất kết nối trong ván | Vào lại **Caro theo mùa** để mở bàn đang dở. Ván có tối đa 20 phút kể từ lúc ghép. |
| Kết thúc hoặc đầu hàng | Thắng 3 điểm, hòa 1 điểm, thua 0 điểm. Máy chủ lưu kết quả một lần cho mỗi ván ghép. |
| Ván hết hạn | Hai người có thể tìm bàn mới và ván hết hạn được tính riêng trong thống kê thí điểm. |
| Mùa kết thúc | Dừng tạo bàn ghép mới. Ván đã ghép vẫn có thể hoàn thành trong thời hạn của bàn và tính vào mùa ban đầu. |

**Bảng điểm mùa** hiển thị 20 người đầu theo điểm và số ván thắng. Người có cùng điểm và số thắng chia sẻ cùng hạng. Sau khi có kết quả ván đầu tiên, người chơi xem được hàng của mình cả khi đứng ngoài 20 người đầu. Màn hình ghép bàn cũng hiển thị kết quả ván ghép gần nhất và cho phép mở lại bàn đó. Bàn Caro qua mã mời có lối vào riêng trong danh sách và được theo dõi như ván giao hữu.

## Triển khai staging

1. Chuẩn bị nhánh riêng dựa trên bản V3.16.1. Nếu dự án đích còn ở V3.14, cài migration 25, Edge Function `arcade-match` và migration 26 theo các ghi chú phát hành trước. V3.17 dùng lại Edge Function hiện có.
2. Áp dụng một lần `supabase/migrations/27_caro_season.sql`. Migration tạo mùa, hàng chờ, kết quả và hai RPC Caro theo mùa. Phát hành giao diện V3.17 lên nhánh xem trước với cấu hình Supabase staging. [Tài liệu hàm cơ sở dữ liệu của Supabase](https://supabase.com/docs/guides/database/functions)
3. Khi sẵn sàng thí điểm, tạo một mùa trong SQL Editor của staging. Chọn tên và thời hạn phù hợp. Ví dụ sau tạo mùa bắt đầu ngay và kéo dài 14 ngày.

   ```sql
   insert into game_v23.caro_season(name,starts_at,ends_at)
   values ('Thí điểm Caro', now(), now() + interval '14 days');
   ```

4. Tạo hai tài khoản đã xác minh và có nhân vật thử nghiệm. Điền hai UUID vào `supabase/CARO_SEASON_STAGING_SMOKE.sql` và chạy khi hàng chờ staging đang trống. Script hoàn tác dữ liệu do nó tạo. Sau đó thử ghép đồng thời, hủy tìm, tải lại và kết thúc ván từ hai trình duyệt. Kiểm tra một lượt tìm hết hạn và một ván kết thúc sau thời điểm đóng mùa.
5. Sau nghiệm thu, áp dụng migration trên dự án đích rồi phát hành giao diện lên Cloudflare Pages. Tạo mùa trên dự án đích khi người phụ trách bắt đầu đợt thí điểm. Nếu quay lại giao diện V3.16.1, giữ dữ liệu mùa để sử dụng tiếp.

## Theo dõi đợt thử

Bảng điểm hiển thị số ván được ghép, số ván có kết quả, số ván hết hạn và tỷ lệ chờ tối đa 60 giây trong các lượt ghép thành công. Theo lộ trình, đánh giá sau ít nhất 30 ván ghép. Ngưỡng đề xuất là ít nhất 90% lượt ghép thành công chờ tối đa 60 giây, ít nhất 85% ván có kết quả và 0 kết quả ghi trùng.

## Tệp chính

| Tệp | Nội dung |
| --- | --- |
| `arcade/caro-season.mjs` | Màn hình ghép bàn, lượt tìm đang chờ, ván gần nhất và bảng điểm. |
| `arcade/online.mjs`, `arcade/room-session.mjs` | Dùng chung bàn Caro và cơ chế đồng bộ ván đã ghép. |
| `arcade/index.mjs`, `arcade/style.css`, `social.js`, `index.html` | Lối vào Caro theo mùa, giao diện và khôi phục sau tải lại. |
| `supabase/migrations/27_caro_season.sql` | Lịch mùa, ghép bàn, ghi kết quả và truy vấn thứ hạng. |
| `supabase/CARO_SEASON_STAGING_SMOKE.sql` | Kiểm tra lượt tìm gửi lại, ghép bàn và kết quả đầu hàng trên staging. |

## Kiểm thử cục bộ

- Áp dụng 26 tệp SQL của dự án trên PostgreSQL 17.12. Dùng Supabase Auth, PostgREST và Deno cục bộ để kiểm tra từ giao diện đến cơ sở dữ liệu. Script kiểm thử staging đã chạy và hoàn tác các bản ghi thử thành công.
- Thử ba tài khoản tìm đồng thời, gửi lại cùng mã tìm, hủy ngay trước lúc ghép, hết hạn lượt tìm và tải lại sau khi mất phản hồi ghép bàn. Hai tài khoản dùng cùng mã bàn và khôi phục đúng lượt sau mất mạng.
- Kiểm tra thắng theo bàn cờ, hòa, đầu hàng, ván hết hạn và ván kết thúc sau khi mùa đóng. Kết quả mỗi ván ghi một lần. Mùa mới có bảng điểm riêng và người chơi vẫn xem được ván gần nhất của mùa trước.
- Kiểm tra lại các trò qua mã mời, Caro cùng thiết bị và thử thách Sudoku, Dò mìn hằng ngày. Bảng điểm mùa được kiểm tra trên Chromium ở khổ 1.440 px và 390 px.

## Trạng thái bàn giao

Bản V3.17 được bàn giao dưới dạng mã nguồn. Nghiệm thu Supabase staging, phát hành Cloudflare Pages và mở mùa công khai là các bước còn lại.
