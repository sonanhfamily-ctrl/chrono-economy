# Chrono Economy

Chạy web từ thư mục này bằng `python -m http.server 8000`, rồi mở http://localhost:8000/. Môi trường đăng nhập và lưu tiến độ lấy từ social-config.js. Khi kiểm thử thao tác ghi, dùng dự án và tài khoản thử nghiệm.

## Kiểm tra trước phát hành

- `node tools/phase3_smoke.mjs` kiểm tra 34/34 bản sắc & kỷ vật địa phương, 34/34 tọa độ bên trong bản đồ chữ S, 3 chế độ bản đồ, Hộ chiếu Trống Đồng, buff chứng chỉ, dự báo mùa Chrono và đối chiếu migration `30_phase3_regional_identity.sql`.
- `node tools/player_ux_smoke.mjs` kiểm tra Việt hóa 100% mã lỗi SQL (120/120 mã), quy đổi CE$ ↔ cent, đếm ngược trực tiếp, 6 không gian điều hướng, tối ưu RPC tăng dần và khung cảnh vùng miền / Tủ Kỷ Vật Nhà 3D.
- `node tools/regional_city_smoke.mjs` kiểm tra danh mục 34 địa phương, đủ 34/34 cảnh 3D/2.5D riêng, lối đi bộ đến ba điểm nhiệm vụ và dữ liệu thao tác nhiệm vụ.
- `node tools/chrono_ui_smoke.mjs` kiểm tra giao diện Chrono Đông Sơn.
- `node tools/arcade_board_smoke.mjs` kiểm tra bàn chơi.
- Trên Supabase staging, chạy `supabase/REGIONAL_CITY_LIFE_STAGING_SMOKE.sql` (tự hoàn tác dữ liệu) để xác nhận quay lại nơi cư trú cũ giữ đúng tiến độ và gửi lại thao tác sau mất mạng chỉ nhận thưởng một lần.

Cloudflare Pages tạo bản xem trước từ nhánh và phát hành từ `main`. So sánh trang chính cùng các tài nguyên có tham số phiên bản với mã nguồn trước khi xác nhận. V3.25.0 bổ sung migration tùy chọn `supabase/migrations/30_phase3_regional_identity.sql` (chạy trên Supabase SQL Editor để kích hoạt đầy đủ lợi thế kinh tế vùng miền, nghỉ linh hoạt, buff chứng chỉ, 10/10 ngành sự nghiệp, mốc nhận thưởng Hộ chiếu và Xếp hạng 34 tỉnh kèm Arcade); trước khi chạy SQL, giao diện V3.25.0 vẫn hoạt động tương thích ngược an toàn trên cơ sở dữ liệu V3.19–V3.24.

