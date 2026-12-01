# Lộ trình phát triển Chrono Economy

V3.18 xử lý giới hạn bàn mở bằng mục **Bàn của tôi**, nút **Thoát bàn** và thời hạn cho bàn chờ. V3.19 ưu tiên bản đồ và Thành phố sống. Hạng mục tiếp theo của Arcade là **Tái đấu và lịch sử**, theo thứ tự dưới đây.

| Mốc | Người chơi nhận được | Điều kiện hoàn thành |
| --- | --- | --- |
| **V3.16.1 · Sửa bàn cờ** | Cờ tướng có giao điểm, sông và cung. Cờ cá ngựa có đường chạy chữ thập, bãi ngựa và sáu ô chuồng mỗi màu. | Xác nhận bố cục ở khổ điện thoại và máy tính. Chơi hai chế độ, vào lại bàn đang dở và đối chiếu vị trí quân, lượt và kết quả ở hai máy. |
| **V3.17 · Thí điểm ghép bàn Caro** | Nút **Ghép bàn** tự nguyện, trạng thái đang tìm, hủy tìm và bảng điểm theo mùa cho người tham gia thí điểm. | Hai người khác nhau vào cùng một bàn một lần. Hủy tìm, hết thời gian và mất mạng đều có kết quả rõ ràng. Máy chủ xác nhận kết quả và ghi một lần mỗi ván. |
| **V3.18 · Quản lý bàn trực tuyến** | Tìm và đóng bàn chờ cũ từ **Bàn của tôi**, vào lại bàn đang chơi và trở về màn tạo bàn sau khi thoát. Bàn chờ hết hạn trong tối đa hai phút khi chủ bàn rời màn hình. | Tái hiện giới hạn ba bàn, đóng một bàn rồi tạo lại ngay. Khách rời bàn chờ giải phóng đúng ghế. Ván đủ người mở lại được sau khi tải lại hoặc mất mạng ngắn. Xác nhận thoát bàn chờ hết hiệu lực khi ván đủ người. |
| **Sau V3.19 · Tái đấu và lịch sử** | Chơi lại với cùng đối thủ, xem kết quả theo trò và lọc lịch sử Sudoku, Dò mìn theo độ khó. | Hai bên xác nhận tái đấu để tạo ván mới. Lịch sử hiển thị đúng trò, ngày, đối thủ và kết quả. Tải lại giữa luồng vẫn xem được ván phù hợp. |
| **Khi kết thúc thí điểm Caro · Mở rộng Arcade** | Thí điểm ghép bàn cờ tướng hoặc cờ vua, chọn trò dựa trên nhu cầu thực tế. | Thí điểm Caro đạt ngưỡng đã thống nhất. Trò được chọn có đủ người chờ ghép và có kịch bản nghiệm thu cho nhập bàn, bỏ cuộc, kết thúc và tải lại. |
| **Sau nghiệm thu Thành phố sống · Nhiệm vụ hằng ngày** | Một vòng nhiệm vụ hằng ngày gắn với hoạt động cư dân, có tiến độ và kết quả trong bảng điều khiển. | Thử trước ở một khu vực. Người chơi tiếp tục được sau tải lại, nhận kết quả một lần và hiểu điều kiện hoàn thành ngay từ bảng nhiệm vụ. |

## Việc cần làm trước khi mở thí điểm

1. **Nghiệm thu bản đang có.** Làm theo `RELEASE_V3.18.md` để thử đóng bàn cũ và mở lại ván đủ người. Dùng `RELEASE_V3.17.md` để kiểm tra ghép, hủy, hết thời gian tìm, tải lại khi vừa có đối thủ và kết thúc ván sau khi mùa đóng.
2. **Mở mùa và theo dõi số liệu.** Dùng bảng điểm để theo dõi tỷ lệ lượt ghép thành công chờ trong 60 giây, tỷ lệ ván có kết quả và số ván hết hạn. Ngưỡng đề xuất là ít nhất 30 ván ghép, 90% lượt ghép thành công chờ tối đa 60 giây, ít nhất 85% ván có kết quả và 0 kết quả ghi trùng. Nếu mẫu còn ít, kéo dài thí điểm và xem lại khung giờ có người chơi.
3. **Tiếp tục tái đấu và lịch sử.** Từ ván gần nhất, cho cả hai người xác nhận tái đấu. Dùng kết quả đã chốt của ván ghép để bổ sung lịch sử theo mùa và theo trò. Nghiệm thu tải lại giữa lúc chờ xác nhận, hủy đề nghị và ghi đúng một ván mới khi cả hai đồng ý.

V3.15 đọc trạng thái bàn đang hiển thị theo nhịp 2,5 giây. Theo dõi số yêu cầu đọc và độ trễ người chơi thực sự thấy trước khi đổi cơ chế đồng bộ. Nếu chọn Realtime, kiểm tra quyền theo thành viên bàn và lấy lại trạng thái từ máy chủ sau khi nối mạng. [Tài liệu Supabase Realtime](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes)
