# Chrono Economy V3.19 · Bản đồ và Thành phố sống

Vào **Bản đồ Việt Nam**, tìm tỉnh hoặc thành phố bằng tên có dấu hay không dấu. Chọn **Xem nhiệm vụ** để xem ba chặng và hai phương án tại địa phương đang xem. Ở nơi cư trú, nút **Mở nhiệm vụ** đưa bạn vào chặng hiện tại. Thành tích được ghi theo địa phương để bạn tiếp tục khi quay lại.

| Phần | Thay đổi |
| --- | --- |
| Bản đồ | Danh sách 34 địa phương, lọc theo miền, tìm không dấu và trở lại địa phương vừa xem. Thông tin nhiệm vụ, xưởng và hoạt động có vị trí riêng. |
| Thành phố sống | 34 nội dung địa phương với người hướng dẫn, ba điểm dừng, hai lựa chọn và kết quả tương ứng. Người chơi làm nhiệm vụ tại nơi cư trú và xem trước được các địa phương khác. |
| 2.5D và 3D | Sáu nhóm cảnh mô phỏng cung cấp mô hình cơ bản cho cả 34 địa phương. Dùng **Mở 3D** để tải Babylon. Khi tải lỗi hoặc WebGL gián đoạn, có thể tiếp tục bằng cảnh 2.5D. |
| Tiến độ | Đã bắt đầu hay hoàn thành ở Hà Nội trước đây đều được giữ theo tài khoản. Thưởng áp dụng một lần cho mỗi địa phương. |

Lộ trình giao diện toàn app và các đợt làm cảnh riêng ở `Lo_Trinh_Giao_Dien_Va_34_Dia_Phuong.md`.

## Triển khai

1. Áp dụng một lần `supabase/migrations/29_regional_city_life.sql` trên Supabase staging đã chạy V3.18. Migration gắn bản ghi Hà Nội cũ vào mã `hanoi`, rồi lưu tiến độ mới theo cặp tài khoản và mã địa phương.
2. Phát hành giao diện lên bản xem trước dùng Supabase staging. Với tài khoản thử nghiệm đã xác minh, có nhân vật và chưa nhận nhiệm vụ, điền UUID vào `supabase/REGIONAL_CITY_LIFE_STAGING_SMOKE.sql` rồi chạy. Script hoàn tác dữ liệu kiểm thử khi kết thúc.
3. Thử tìm địa phương không dấu, xem nhiệm vụ, chuyển cư trú và chơi ba chặng. Tải lại giữa chặng hai và chặng ba để kiểm tra tiến độ. Thử chế độ 3D và thử tiếp bằng 2.5D khi thiết bị thiếu WebGL.
4. Sau khi staging đạt, áp dụng migration lên dự án đích, phát hành giao diện trên Cloudflare Pages rồi kiểm tra tiêu đề **V3.19** và một luồng nhiệm vụ với tài khoản thử.

Kiểm tra nhanh danh mục và màn nhiệm vụ bằng `node tools/regional_city_smoke.mjs`. Bản đồ cờ tướng và cờ cá ngựa có kiểm tra riêng trong `tools/arcade_board_smoke.mjs`.

## Kiểm thử cục bộ

- Áp dụng 28 tệp SQL trên PostgreSQL 17.12 và xác minh dữ liệu nhiệm vụ Hà Nội tạo trước migration. Thử trả đúng tiến độ khi chuyển cư trú rồi quay lại, giữ nguyên cách thu phí chuyển cư trú.
- Hoàn thành cả 34 nhiệm vụ qua Supabase Auth và PostgREST cục bộ. Kiểm tra chặn thao tác ngoài nơi cư trú, giữ phương án đã chọn, chặn bỏ chặng và chỉ ghi thưởng một lần khi gửi lại yêu cầu.
- Thử bảng tìm kiếm, xem trước và lưu tiến độ trên Chromium ở khổ 1.440 px và 390 px. Dựng sáu nhóm cảnh qua Babylon.js 9.38.0 với WebGL, kiểm tra dọn cảnh khi chuyển địa phương và chuyển về 2.5D khi mô phỏng lỗi tải engine.

Gói V3.19 đã sẵn sàng cho staging. Website công khai cần được cập nhật trên môi trường dự án đích.
