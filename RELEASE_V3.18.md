# Chrono Economy V3.18 · Quản lý bàn trực tuyến

Khi thấy **Bạn đã có 3 bàn mở**, mở **Bàn của tôi** và chọn **Đóng bàn chờ** ở bàn đã bỏ dở. Bạn có thể tạo bàn mới ngay sau khi đóng. Danh sách tự mở khi chạm giới hạn, hiển thị bàn riêng còn hiệu lực của bạn ở các trò trực tuyến và cho phép **Vào lại** mà không cần nhớ mã.

| Tình huống | Hành vi |
| --- | --- |
| Chủ bàn chờ bấm **Thoát bàn** hoặc **Đóng bàn chờ** | Bàn đóng sau khi xác nhận. Chỗ tạo bàn được giải phóng ngay. |
| Khách bấm **Thoát bàn** khi Cờ cá ngựa còn thiếu người | Trả lại ghế của khách. Chủ bàn có thể mời người khác qua cùng mã. |
| Chủ bàn chờ rời màn hình, đóng tab hoặc mất mạng | Bàn chờ hết hạn trong tối đa hai phút kể từ lần được gia hạn cuối. Chỉ màn hình bàn đang mở của chủ bàn mới gia hạn. |
| Ván đủ người bị gián đoạn | Tải lại hoặc vào **Bàn của tôi → Vào lại** để tiếp tục khi bàn còn hiệu lực. |
| Người chơi chủ động thoát ván đủ người | Xác nhận để đầu hàng ở bàn hai người hoặc đóng ván Cờ cá ngựa ba hay bốn người. Nếu bàn vừa đủ người trong lúc xác nhận đóng bàn chờ, màn hình yêu cầu kiểm tra lại. |

Giới hạn ba bàn vẫn được tính theo bàn bạn tạo. Cờ vua, Cờ tướng, Cờ vây, Cờ lật và Cờ cá ngựa dùng chung một giới hạn. Caro qua mã mời dùng giới hạn riêng. Caro theo mùa giữ luồng ghép bàn và đầu hàng của V3.17.

## Triển khai

1. Trên Supabase staging của V3.17, áp dụng một lần `supabase/migrations/28_arcade_room_management.sql`. Ghi chú phát hành V3.15, V3.16 và V3.17 liệt kê các bước nếu cần nâng từ bản cũ hơn. V3.18 tương thích với Edge Function `arcade-match` của V3.17.
2. Phát hành giao diện V3.18 lên bản xem trước dùng cấu hình staging. Sau khi giao diện được cập nhật, tải lại các tab đang mở để bàn chờ tiếp tục được gia hạn. Migration đặt lại hạn cho bàn chờ cũ còn hiệu lực về tối đa hai phút. Bàn riêng đã đủ người tiếp tục theo hạn hiện có.
3. Dùng hai tài khoản staging đã xác minh, có nhân vật và danh sách bàn trống. Điền UUID vào `supabase/ARCADE_ROOMS_STAGING_SMOKE.sql` rồi chạy. Script hoàn tác dữ liệu thử khi hoàn tất.
4. Từ hai trình duyệt, tạo ba bàn chờ ở ba trò, thử tạo bàn thứ tư, đóng một bàn từ danh sách rồi thử lại. Thử khách rời bàn Cờ cá ngựa còn thiếu người. Rời màn hình bàn chờ của chủ bàn và kiểm tra danh sách sau hai phút. Với ván đủ người, xác nhận tải lại vẫn vào đúng ván, bấm hủy xác nhận thoát vẫn chơi tiếp và bấm đồng ý cho đối thủ thấy kết quả.
5. Sau khi staging đạt, áp dụng migration trên dự án đích rồi phát hành giao diện lên Cloudflare Pages. Kiểm tra tiêu đề trang hiển thị **V3.18** và thử **Đóng bàn chờ** bằng tài khoản thử nghiệm.

## Tệp chính

| Tệp | Thay đổi |
| --- | --- |
| `arcade/room-list.mjs` | Danh sách bàn, đóng và mở lại bàn qua nhiều trò. |
| `arcade/room-session.mjs`, `arcade/room-api.mjs` | Thoát bàn, xác nhận theo trạng thái, đồng bộ và thử lại khi mất phản hồi. |
| `supabase/migrations/28_arcade_room_management.sql` | Thời hạn bàn chờ, danh sách theo thành viên và ghi thao tác thoát một lần. |
| `supabase/ARCADE_ROOMS_STAGING_SMOKE.sql` | Kiểm tra quyền, gia hạn và đóng đúng bàn trên staging. |
| `ROADMAP_ARCADE.md` | Mốc tiếp theo V3.19 dành cho tái đấu và lịch sử. |

## Kiểm thử cục bộ

- Áp dụng 27 tệp SQL trên PostgreSQL 17.12 và chạy script kiểm thử staging với tài khoản xác minh. Kiểm tra các bàn chờ tạo trước migration được giới hạn còn hai phút, còn ván đủ người giữ nguyên hạn.
- Kiểm tra API với Supabase Auth, PostgREST và Edge Function V3.17. Tái hiện giới hạn ba bàn, tạo lại sau khi đóng bàn, khách rời bàn chờ, chủ bàn gia hạn và hai lần gửi cùng thao tác chỉ ghi một lần. Bàn Caro theo mùa tiếp tục ghi đúng điểm khi đầu hàng.
- Dùng Chromium ở khổ 1.440 px và 390 px để kiểm tra danh sách bàn, vào lại bàn, mất phản hồi đóng bàn, mất mạng và tải lại giữa ván. Kiểm tra lại bố cục và quân cờ của Cờ tướng và Cờ cá ngựa ở cả hai chế độ.

## Trạng thái bàn giao

Gói V3.18 chứa mã nguồn và migration. Staging và website công khai cần được cập nhật trên môi trường dự án đích.
