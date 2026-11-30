# Chrono Economy V3.4 · Virtual Home & Living World

Mở **Nhà ở** từ thanh điều hướng hoặc chọn **Vào nhà 3D** trên Bảng điều khiển. Kéo khung 3D để xoay camera và cuộn hoặc chụm để thu phóng. Bấm vào khung rồi dùng WASD hoặc phím mũi tên. Màn hình cảm ứng có nút đi bộ.

Để dùng đồ, chạm vào vật trong phòng hoặc chọn tên trong danh sách. Để sắp xếp, chọn **Sắp xếp đồ**, bấm ô sàn hoặc dùng các nút dịch chuyển, xoay và lưu. Nhà hai tầng cho phép chuyển đồ giữa các tầng. Các vị trí đã lưu đi theo tài khoản.

| Nhà | Sức chứa | Món lắp thêm | Giá nâng cấp |
| --- | ---: | ---: | ---: |
| Phòng khởi đầu | 1 | 1 | CE$0 |
| Căn hộ nhỏ | 2 | 3 | CE$250 |
| Căn hộ cao cấp | 3 | 6 | CE$550 |
| Nhà phố | 4 | 8 | CE$900 |
| Biệt thự | 6 | 10 | CE$1.800 |

Giá là mức thử nghiệm theo thang kinh tế V3.3. Phòng khởi đầu có giường và bàn ăn. Mua hàng nội thất từ niêm yết trong mục Nhà ở, sau đó chọn món cần lắp. Giường dùng cơ chế nghỉ 8 giờ game. Tủ lạnh dùng 1 nông sản để tăng no bụng. Các món còn lại có thời gian chờ 20 phút thực tính theo từng món. Máy tính và tủ sách có lối mở Học viện.

Bố trí dùng lưới. Các mô hình và thành viên gia đình hiển thị theo phong cách low-poly. Bạn đời và con xuất hiện ở tầng trệt. Sân và gara biệt thự là chi tiết cảnh 3D. Ánh sáng tự động theo giờ máy chủ quy đổi về Việt Nam, có chế độ ngày và đêm để xem trước.

## Triển khai

1. Áp dụng `supabase/migrations/19_virtual_home.sql` sau migration 18 trên môi trường thử nghiệm. Migration giữ mã nhà cũ `studio`, `flat` và `house`.
2. Phát hành toàn bộ tệp web trên Cloudflare Pages theo cấu hình hiện có. Khi chưa có migration 19, mục Nhà ở vẫn mở được 3D, và giao diện hiện các nút sinh hoạt cũ.
3. Với tài khoản thử nghiệm, kiểm tra mua/lắp, dùng vật, sắp xếp đồ và tải lại trang để xác minh vị trí. Kiểm tra thêm thiết bị cảm ứng thật và các mức giá dựa trên dữ liệu kinh tế trước khi phát hành rộng.

Kiểm thử cục bộ gồm Chromium WebGL ở khổ màn hình điện thoại với Supabase mô phỏng và PostgreSQL với chuỗi migration của dự án. Máy chủ Supabase và Cloudflare đang phục vụ người chơi chưa được cập nhật.
