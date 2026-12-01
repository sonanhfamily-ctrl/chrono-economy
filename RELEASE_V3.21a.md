# Chrono Economy V3.21a · Bộ vẽ 3D mới cho cảnh đô thị

V3.21a thay cách vẽ cảnh 3D trong `babylon-city.js`. Cảnh vẫn dùng chín lô, các điểm tương tác, nhân vật đi bộ và mô hình GLB như V3.20. Phần thay đổi là cách dựng và chiếu sáng, nên cảnh có chiều sâu hơn mà vẫn nhẹ. Đây là bước chuẩn bị cho **V3.21 · Chín cảnh đầu tiên**.

| Phần | Thay đổi |
| --- | --- |
| Dựng cảnh | Nhà ống, cây, đèn đường, cửa sổ, xe và người đi bộ được vẽ theo lô bằng thin instances. Mỗi loại vật liệu chỉ còn một lần vẽ thay vì một lần cho từng khối. |
| Ánh sáng | Bầu trời chuyển màu theo giờ, sương khớp màu chân trời, tông màu ACES, bóng mềm PCF. Ban đêm cửa sổ, đèn đường và tàu điện phát sáng nhẹ. |
| Hà Nội | Bờ sông có cầu sắt, đường tàu trên cao với đoàn tàu chạy, hồ có tháp giữa đảo, dãy nhà ống mái ngói và bể nước trên mái. |
| 33 địa phương khác | Dùng cùng bộ vẽ. Màu tường, mái và công trình chính đổi theo địa hình. Phía sau thành phố là dãy đồi, luống rau và nhà kính với rừng thông, bãi hàng, hoặc cầu tàu có thuyền và cần cẩu, tùy hồ sơ địa phương. |
| Nhãn trên cảnh | Chín nhãn HTML bám theo lô khi xoay camera. Chọn nhãn có tác dụng như chọn nút bên dưới cảnh. Phím Tab vẫn đi qua các nút bên dưới. |
| Mức đồ họa | **Thấp** tắt bóng và hậu kỳ nặng, giảm độ phân giải trên màn hình mật độ cao. **Vừa** có bóng 1024 và FXAA. **Cao** thêm SSAO, MSAA 4x, bóng 2048 và độ sâu trường ảnh. Lựa chọn lưu ở `ce32.quality` như trước. |

Giao diện gọi cảnh qua `window.CE3D` với các hàm như V3.20: `markup`, `mount`, `dispose`, `toggle`, `reset`, `build`, `load`, `setClock`, `setQuality`, `walk`, `enter`. `city-life.js`, `character-life.js` và `social.js` không đổi.

## Phát hành

1. Không có migration. Dùng dự án Supabase V3.19 đã áp dụng đến `29_regional_city_life.sql`, giống V3.20.
2. Chép ba tệp `babylon-city.js`, `babylon-city.css` và `index.html` lên nhánh xem trước. `index.html` đã đổi tham số tải thành `?v=3.21.0a` để trình duyệt lấy tệp mới.
3. Trên nhánh xem trước, mở Bản đồ → Hà Nội → **Xem cảnh đô thị**. Đổi ngày và đêm, đổi ba mức đồ họa, chọn vài nhãn trên cảnh và thử đi bộ vào một lô bằng phím E.
4. Mở thêm một địa phương mỗi nhóm địa hình, ví dụ Hải Phòng, Bắc Ninh, Lâm Đồng, Lai Châu và Cần Thơ. Khi đạt, phát hành bằng quy trình Cloudflare Pages hiện có và xác nhận tiêu đề **V3.21a**.

Muốn quay lại V3.20, chép lại ba tệp trên từ gói V3.20. Không cần đổi dữ liệu.

## Kiểm thử cục bộ

- `node --check babylon-city.js`, `node tools/regional_city_smoke.mjs` (34 hồ sơ, 34 điểm đến) và `node tools/arcade_board_smoke.mjs` đều đạt.
- Nạp tệp mới vào trang đang chạy trên Chromium, khung 1.280 × 900, với dữ liệu mẫu. Đã thử Hà Nội, Hải Phòng, Bắc Ninh, Lâm Đồng, Lai Châu và Cần Thơ, cả ngày và đêm. Cả năm mô hình GLB đều tải, chín nhãn hiện đúng lô, không có lỗi JavaScript.
- Chọn nhãn mở đúng mục. Chọn khối trên cảnh mở đúng mục. Nhân vật đi bộ di chuyển và báo **Gần Nhà ở · E để vào**. `dispose()` gỡ nhãn và giải phóng cảnh. Khi giả lập WebGL không hỗ trợ, cảnh chuyển về 2.5D.

Thời gian CPU của một lần `scene.render()` đo trên máy thử (tab nền nên không đo FPS):

| Cảnh | Mức | Lần vẽ (draw calls) | Thời gian |
| --- | --- | --- | --- |
| Hà Nội, ngày | Cao | 170 | 3,3 ms |
| Hà Nội, đêm | Vừa | 121 | khoảng 2 ms |
| Hà Nội, đêm | Thấp | 59 | 1,7 ms |
| Năm địa phương khác, ngày | Vừa | 49–52 | 1–1,6 ms |
| Lai Châu, đêm | Vừa | 64 | — |

Số lần vẽ đã gồm bóng, glow, hậu kỳ, mô hình GLB và nhân vật.

## Còn lại

- Chưa thử trên điện thoại thật. Cần mở Hà Nội ở mức **Vừa** trên một máy Android tầm trung và một iPhone trước khi phát hành chính thức.
- Chưa có môi trường phản chiếu cho vật liệu PBR của mô hình GLB, nên độ kim loại được giới hạn ở 0,2 để mô hình không bị tối.
- Phần còn lại của V3.21 là bố cục riêng cho tám địa phương đại diện ngoài Hà Nội, theo `Lo_Trinh_Giao_Dien_Va_34_Dia_Phuong.md`.

## Tệp thay đổi

| Tệp | Nội dung |
| --- | --- |
| `babylon-city.js` | Viết lại bộ vẽ, giữ nguyên `window.CE3D`. Bản V3.20 nằm trong gói V3.20. |
| `babylon-city.css` | Thêm kiểu cho lớp nhãn `.ce31-labels` và `.ce31-label`. |
| `index.html` | Tiêu đề và nhãn phiên bản V3.21a, tham số tải `?v=3.21.0a`. |
| `RELEASE_V3.21a.md`, `BAT_DAU_BAN_GIAO.txt` | Ghi chú phát hành và hướng dẫn bàn giao. |
