# Chrono Economy

Chạy web từ thư mục này bằng `python -m http.server 8000`, rồi mở http://localhost:8000/. Môi trường đăng nhập và lưu tiến độ lấy từ social-config.js. Khi kiểm thử thao tác ghi, dùng dự án và tài khoản thử nghiệm.

## Kiểm tra trước phát hành

- `node tools/regional_city_smoke.mjs` kiểm tra danh mục địa phương, ba cảnh V3.21c và dữ liệu thao tác nhiệm vụ.
- `node tools/chrono_ui_smoke.mjs` kiểm tra giao diện Chrono Đông Sơn.
- `node tools/arcade_board_smoke.mjs` kiểm tra bàn chơi.

Cloudflare Pages tạo bản xem trước từ nhánh và phát hành từ main. So sánh trang chính cùng các tài nguyên có tham số phiên bản với mã nguồn trước khi xác nhận. Để quay về V3.21b, hoàn tác commit phát hành V3.21c và xác nhận lại trên Pages. V3.21c dùng cấu trúc cơ sở dữ liệu đang có.
