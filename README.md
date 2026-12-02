# Chrono Economy

Chạy web từ thư mục này bằng `python -m http.server 8000`, rồi mở http://localhost:8000/. Môi trường đăng nhập và lưu tiến độ lấy từ social-config.js. Khi kiểm thử thao tác ghi, dùng dự án và tài khoản thử nghiệm.

## Kiểm tra trước phát hành

- `node tools/player_ux_smoke.mjs` kiểm tra Việt hóa 100% mã lỗi SQL, quy đổi CE$ ↔ cent, đếm ngược trực tiếp, 6 không gian điều hướng, tối ưu RPC tăng dần và khung cảnh vùng miền Nhà 3D.
- `node tools/regional_city_smoke.mjs` kiểm tra danh mục 34 địa phương, đủ 34/34 cảnh 3D/2.5D riêng, lối đi bộ đến ba điểm nhiệm vụ và dữ liệu thao tác nhiệm vụ.
- `node tools/chrono_ui_smoke.mjs` kiểm tra giao diện Chrono Đông Sơn.
- `node tools/arcade_board_smoke.mjs` kiểm tra bàn chơi.
- Trên Supabase staging, chạy `supabase/REGIONAL_CITY_LIFE_STAGING_SMOKE.sql` (tự hoàn tác dữ liệu) để xác nhận quay lại nơi cư trú cũ giữ đúng tiến độ và gửi lại thao tác sau mất mạng chỉ nhận thưởng một lần.

Cloudflare Pages tạo bản xem trước từ nhánh và phát hành từ main. So sánh trang chính cùng các tài nguyên có tham số phiên bản với mã nguồn trước khi xác nhận. V3.21–V3.24 dùng nguyên cấu trúc cơ sở dữ liệu V3.19 (đến migration `29_regional_city_life.sql`), nên có thể quay về bản trước chỉ bằng cách hoàn tác commit giao diện.
