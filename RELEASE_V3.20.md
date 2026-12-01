# Chrono Economy V3.20 · Trang chủ và điều hướng

Trang chủ hiển thị nhiệm vụ ở nơi cư trú và điểm đến của chặng tiếp theo. Chọn **Bắt đầu nhiệm vụ**, **Tiếp tục nhiệm vụ** hoặc **Xem kết quả** để vào thẳng trạng thái tương ứng. Từ Trang chủ, chọn **Xem cảnh đô thị** để mở mô hình địa phương trên Bản đồ.

| Phần | Thay đổi |
| --- | --- |
| Trang chủ | Nhiệm vụ, tài sản, nhu cầu nhân vật và thị trường có thẻ riêng. Trang chủ đọc tiến độ từ máy chủ trước khi hiện nút làm nhiệm vụ. |
| Điều hướng | Thanh dưới ở khổ điện thoại và máy tính bảng có **Trang chủ**, **Bản đồ**, **Nhiệm vụ**, **Giải trí** và **Menu**. Menu chứa đầy đủ mục theo nhóm. **Tài khoản** mở đổi mật khẩu, gửi link đặt lại và đăng xuất. |
| Bản đồ | Tỉnh đang xem, bộ lọc miền và từ khóa được khôi phục khi đổi mục hoặc tải lại cùng tab. Thông tin này lưu riêng theo tài khoản và dự án. Nút **Nơi cư trú** mở địa phương của nhân vật. |
| Phản hồi | Nút báo **Đang gửi** hoặc **Đang tải** theo thao tác. Nếu lần tải đầu hoặc dữ liệu nhiệm vụ gặp lỗi, giao diện hiện nút thử lại. Kết quả đọc cũ về sau một lần cập nhật mới sẽ bị bỏ qua. |

## Phát hành

1. Dùng dự án Supabase V3.19 đã áp dụng đến `29_regional_city_life.sql` và cấu hình `social-config.js` tương ứng. V3.20 là bản giao diện sử dụng các RPC của V3.19.
2. Phát hành mã nguồn lên nhánh xem trước. Đăng nhập bằng tài khoản thử và kiểm tra ba trạng thái **Bắt đầu nhiệm vụ**, **Tiếp tục nhiệm vụ** và **Xem kết quả**. Trên thiết bị hẹp, thử mở và đóng Menu bằng phím rồi quay lại Bản đồ để đối chiếu tỉnh và bộ lọc.
3. Khi nhánh xem trước đạt, phát hành giao diện bằng quy trình Cloudflare Pages hiện có. Xác nhận tiêu đề **V3.20** sau lần tải lại và thử một luồng nhiệm vụ với tài khoản thử.

## Kiểm thử cục bộ

- Đăng nhập bằng Supabase Auth và dùng PostgREST thật trên bộ kiểm thử cục bộ. Mở đúng chặng từ Trang chủ bằng một thao tác, lưu lựa chọn và đọc kết quả từ cơ sở dữ liệu. Mô phỏng tải lỗi, gửi chậm và phản hồi về sai thứ tự.
- Thử các màn chính trên Chromium ở khổ 360, 390, 768 và 1.440 px. Kiểm tra đầy đủ mục người chơi ở khổ 360 px, thao tác Menu bằng phím, khôi phục tiêu điểm và giữ tỉnh đang xem theo tài khoản.
- Kiểm tra lại luồng địa phương, sáu nhóm cảnh WebGL và chuyển về 2.5D khi tải lỗi. Kiểm tra lại luồng Cờ cá ngựa và các bàn riêng khi đóng bàn hoặc mất kết nối.

Mốc kế tiếp là **V3.21**, làm cảnh chi tiết cho chín địa phương trong `Lo_Trinh_Giao_Dien_Va_34_Dia_Phuong.md`.
