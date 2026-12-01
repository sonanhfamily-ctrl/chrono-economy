# Chrono Economy V3.21b · Giao diện Chrono Đông Sơn

V3.21b đổi giao diện sang phong cách **Chrono Đông Sơn**. Phong cách này dùng khung kiểu bảng điều khiển tương lai, góc vát, chữ Chakra Petch cho tiêu đề và Be Vietnam Pro cho nội dung. Điểm nhận diện là mặt trống đồng Ngọc Lũ với ngôi sao 14 cánh. Giao diện cũ vẫn chọn được trong **Tài khoản → Giao diện**.

| Phần | Thay đổi |
| --- | --- |
| Màu và biến | Tệp mới `ce-tokens.css` gom màu, phông, góc vát và thời lượng chuyển động. Chữ chính đạt 16,1:1, chữ phụ 8,8:1, nhãn nhỏ 5,4:1 trên nền thẻ. Viền ô nhập và nút viền đạt 4,1:1. |
| Khung | `chrono-theme.css` chỉ áp dụng khi `<html data-theme="chrono">`. Thẻ, thanh công cụ, menu bên và khung chào có góc vát. Chrome và Edge từ bản 139 vẽ góc vát bằng `corner-shape`, nên viền đi theo cạnh vát. Trình duyệt khác dùng `clip-path`. |
| Logo và nhiệm vụ | Logo CE đổi thành mặt trống. Thẻ nhiệm vụ địa phương ở Trang chủ có vòng ba cung cho ba chặng: cung đầy là chặng đã xong, cung nét đứt là chặng đang làm. Khi xong cả ba chặng, vòng đổi sang màu đồng thau. |
| Số liệu | Tiền mặt và danh mục đầu tư màu đồng thau, xếp hạng màu lam, giờ máy chủ màu tím. Thanh nhu cầu chia 10 ô. |
| Chuyển mục | Khi đổi mục, chỉ vùng nội dung hiện dần và trượt lên 8 px trong 240 ms. Hiệu ứng tắt khi người dùng bật giảm chuyển động, chọn Giao diện đơn giản, hoặc khi trình duyệt chưa hỗ trợ View Transitions. |
| Lựa chọn giao diện | **Chrono Đông Sơn** (mặc định), **Giao diện đơn giản** (nền đặc, không lưới, không vạch quét, không làm mờ), **Giao diện cũ** (như V3.21a). Lựa chọn lưu ở `ce.theme`. Mức đồ họa 3D **Thấp** (`ce32.quality`) cũng bật chế độ đơn giản từ lần tải trang sau. |

Các màn chưa được thiết kế lại riêng như Học viện, Thư viện, Khu Giải Trí và Nhà ở dùng chung màu, chữ, nút và ô nhập mới. Bố cục và cách hoạt động của các màn này không đổi.

## Phát hành

1. Không có migration. Dùng dự án Supabase V3.19 đã áp dụng đến `29_regional_city_life.sql`, giống V3.20 và V3.21a.
2. Chép lên nhánh xem trước. Tệp mới: `ce-tokens.css`, `chrono-theme.css`, `chrono-ui.js`, `tools/chrono_ui_smoke.mjs`. Tệp sửa: `index.html`, `social.js`, `virtual-society.js`.
3. Trên bản xem trước, đăng nhập bằng tài khoản thử:
   - Mở Trang chủ, đổi qua vài mục rồi quay lại.
   - Vào **Tài khoản → Giao diện**, thử cả ba lựa chọn rồi tải lại trang.
   - Trên điện thoại, mở Menu và thanh điều hướng dưới.
4. Khi đạt, phát hành bằng quy trình Cloudflare Pages hiện có và xác nhận tiêu đề **V3.21b**.

Phông chữ tải từ Google Fonts. Nếu không tải được, chữ hiện bằng phông hệ thống, vẫn đủ dấu tiếng Việt. Có thể tự lưu trữ phông ở bản sau.

## Kiểm thử cục bộ

- `node tools/chrono_ui_smoke.mjs` kiểm tra:
  - ba lựa chọn giao diện và giá trị lạ;
  - đồ họa Thấp bật chế độ đơn giản;
  - nhãn đọc màn hình và số cung của vòng tiến độ ở cả bốn trạng thái;
  - chuyển mục chạy thẳng khi trình duyệt không hỗ trợ, khi giảm chuyển động và khi ở chế độ đơn giản.
- `node tools/regional_city_smoke.mjs` và `node tools/arcade_board_smoke.mjs` vẫn đạt.
- Chrome không giao diện, dữ liệu mẫu, khổ 1.440 px và 390 px. Đã mở Trang chủ ở cả ba lựa chọn giao diện, Menu điện thoại, bảng Tài khoản, màn Đăng nhập, Bản đồ Việt Nam và Thành phố sống. Không có lỗi JavaScript và không có thanh cuộn ngang.
- Đi Trang chủ bằng phím Tab: mọi nút và liên kết có viền tiêu điểm 2 px. Viền tiêu điểm đi theo góc vát và không bị cắt.

## Tệp thay đổi

| Tệp | Nội dung |
| --- | --- |
| `ce-tokens.css` | Mới. Biến màu, phông, góc vát, chuyển động. |
| `chrono-theme.css` | Mới. Giao diện Chrono Đông Sơn, chế độ đơn giản, hiệu ứng chuyển mục. |
| `chrono-ui.js` | Mới. Chọn giao diện, vòng tiến độ mặt trống, View Transitions. Nạp trong `<head>` để không nháy giao diện cũ. |
| `index.html` | Phông chữ, ba tệp mới, logo mặt trống, nhãn V3.21b. |
| `social.js` | Chuyển mục qua `CEChrono.transition`. Thêm ô **Giao diện** vào bảng Tài khoản. |
| `virtual-society.js` | Thẻ nhiệm vụ có vòng tiến độ mặt trống. |
| `tools/chrono_ui_smoke.mjs` | Mới. Kiểm thử giao diện. |
