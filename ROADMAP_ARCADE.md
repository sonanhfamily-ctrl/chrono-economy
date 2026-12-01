# Lộ trình Khu giải trí Chrono Economy

V3.14 có 10 trò và ba cách chơi. Sáu trò cờ dùng chung biểu tượng giữa bàn trực tuyến và bàn cùng thiết bị. Bốn trò giải đố có biểu tượng riêng. Tên trò hiển thị cạnh hình và trình đọc màn hình bỏ qua hình trang trí trùng nghĩa.

## Các mốc đề xuất sau V3.14

| Phiên bản | Thay đổi cho người chơi | Điều kiện nghiệm thu trước khi phát hành |
| --- | --- | --- |
| V3.15 · Bàn trực tuyến ổn định | Vào lại bàn bằng mã, xem trạng thái kết nối và đồng bộ lượt sau khi mất mạng. | Hai tài khoản thử đủ sáu trò, tải lại giữa lượt và kết thúc ván. Hai phía thấy cùng bàn, lượt, kết quả. Gửi lại thao tác sau mất mạng không tạo lượt hoặc thưởng trùng. |
| V3.16 · Thử thách mỗi ngày | Bắt đầu với Sudoku và Dò mìn. Cư dân nhận cùng một đề theo ngày game, có lịch sử hoàn thành cá nhân. | Cùng ngày và độ khó cho cùng mã đề. Sudoku có nghiệm duy nhất. Dò mìn có ô mở đầu chung an toàn. Chỉ ghi hoàn thành một lần cho mỗi tài khoản và đề. |
| V3.17 · Thi đấu cộng đồng | Thí điểm ghép bàn tự nguyện và bảng điểm theo mùa cho Caro rồi đánh giá trước khi mở rộng. | Ghép hai người khác nhau đúng một lần, hủy chờ được, xử lý bỏ cuộc và xác nhận kết quả phía máy chủ. Đo thời gian chờ và tỉ lệ ván hoàn thành trong đợt thử. |

### Căn cứ và thứ tự triển khai

Hiện hai mô-đun bàn trực tuyến trong arcade/online.mjs và arcade/match.mjs yêu cầu cập nhật sau mỗi 2,5 giây. Nếu có 100 người đang mở bàn, riêng bộ hẹn giờ có thể tạo khoảng 40 lần kiểm tra mỗi giây. Đây là ước tính thiết kế. Đo số yêu cầu, độ trễ nước đi và lỗi đồng bộ trước khi chọn có chuyển sang thông báo Realtime theo phòng hay không. Nếu dùng Realtime, giới hạn kênh theo thành viên và đọc lại trạng thái đã lưu sau khi kết nối lại.

Ưu tiên V3.15 vì các thử nghiệm giao diện trước đây dùng bàn mô phỏng. Thử thách một người có thể thu hút người chơi khi ít người đồng thời trực tuyến. Chỉ mở ghép bàn theo mùa khi số liệu thử nghiệm cho thấy người chơi thực sự tìm được đối thủ trong thời gian chấp nhận được.

### Tài liệu tham khảo

- [W3C WAI — Hình trang trí đi kèm chữ](https://www.w3.org/WAI/tutorials/images/decorative/)
- [Supabase — Đăng ký nhận thay đổi cơ sở dữ liệu](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes)
