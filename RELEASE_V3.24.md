# Chrono Economy V3.24.1 · Nâng cấp trải nghiệm người chơi (Pha 1 & Pha 2) & 3D 34/34 tỉnh thành

V3.24.1 triển khai trọn vẹn **Pha 1 (Quick Wins UX)**, **Pha 2 (Tái cấu trúc 6 không gian, đồng bộ Chrono Đông Sơn, tối ưu RPC và khung cảnh vùng miền cho Nhà 3D)** cùng **chế độ 3D mặc định + nạp mô hình GLB/GLTF + 34/34 tiểu cảnh Công viên 3D ngang chuẩn Hà Nội** — hoàn toàn tương thích ngược với cơ sở dữ liệu hiện tại (không có migration SQL mới).

## Pha 1 · Trải nghiệm rõ ràng & thân thiện với người chơi (`player-ux.js`)

1. **Việt hóa 100% mã lỗi máy chủ (116/116 mã SQL)** kèm nút hành động khắc phục trực tiếp (`#noticeAction`) trong thanh thông báo (ví dụ `INSUFFICIENT_STOCK` → nút *Mua hàng ngay* mở thẳng Giao thương, `INSUFFICIENT_FUNDS` → *Kiếm thu nhập / Ngân hàng*, `HOME_REQUIRED` → *Nâng cấp nhà*).
2. **Đổi toàn bộ 6 biểu mẫu nhập tiền từ `cent` sang `CE$`** (`city_donate`, Ngân hàng `deposit`/`withdraw`/`borrow`/`repay`, `create_company`, `fund_company`/`withdraw_company`, `list_goods` kèm hiển thị biên độ giá hợp lệ 50%–200%, và `sl_service_list`). Tự động quy đổi sang số nguyên cent bằng `CEPlayerUX.toCents()` trước khi gọi `ce23_action`.
3. **Đồng hồ đếm ngược trực tiếp theo thời gian máy chủ** (`CEPlayerUX.countdownTag` + vòng lặp 1 giây) cho ca làm việc, việc công ích, mẻ sản xuất, thời gian nghỉ, bài thi Học viện, bài luyện Thư viện, đơn dịch vụ, chu kỳ bỏ phiếu và thời gian chờ dùng nội thất 3D — tự động đồng bộ đúng một lần khi hết giờ.
4. **Checklist tân thủ 5 bước & dải hoạt động hôm nay** (`todayStrip` + `onboardingCard`) ngay trên Trang chủ: hiển thị timer đang chạy, cảnh báo nhu cầu thấp (`<35%` đói, `<30%` năng lượng/vệ sinh) kèm nút xử lý 1 chạm, tiến độ `X/34 tỉnh`, tự ẩn khi hoàn thành đủ 5/5 bước hoặc khi người chơi bấm *Ẩn gợi ý*.
5. **Đồng bộ điểm đến 2.5D và 3D**: Khối *Thư viện* (`library`) và *Trạm y tế* (`life`) trong cảnh 2.5D nay khớp hoàn toàn với cảnh 3D và chế độ đi bộ.

## Pha 2 & V3.24.1 · 6 không gian, đồng bộ 3D 34/34 tỉnh & tối ưu hiệu năng

1. **Gom 20 mục rời rạc thành 6 không gian chính** trên thanh bên (`Trang chủ`, `Việt Nam & Đô thị`, `Kinh tế & Tài chính`, `Nhà & Cuộc sống`, `Học viện & Sự nghiệp`, `Giải trí & Xếp hạng`, cùng `Quản trị` nếu được cấp quyền) kết hợp thanh **sub-tab ngang** (`#subnav`) và ngăn kéo Menu di động truy cập 1 chạm toàn bộ 20 màn hình.
2. **Đồng bộ thiết kế Chrono Đông Sơn** trên toàn bộ màn hình cũ (Ngân hàng & Xưởng, Giao thương, Đầu tư, Dịch vụ, Hội đồng & Công ích, Cư dân NPC, Nhu cầu, Gia đình, Bạn bè, Học viện, Thư viện, Cánh bướm, Bảng xếp hạng, Dữ liệu cũ) với `.ce-view-head`, `.ce-stat-strip`, `.ce-form-grid` và `.ce-chip`.
3. **3D mặc định & đầy đủ mô hình chi tiết cho cả 34/34 tỉnh thành** (`babylon-city.js`): Toàn bộ 34 tỉnh mở thẳng chế độ 3D Babylon.js trên máy tính (tự dự phòng 2.5D khi WebGL lỗi), nạp đầy đủ bộ mô hình GLB/GLTF (`townhouses.glb`, `riverside-plaza.glb`, `townhouse.gltf`, `shop.gltf` và `metro-station.glb` cho đô thị có đường sắt trên cao), cùng 34/34 tiểu cảnh Công viên 3D riêng biệt ngang chuẩn Hà Nội.
4. **Nhà ở 3D gắn với địa phương cư trú** (`virtual-home.js`): Cắt ô cửa sổ thực trên tường sau với kính bán trong suốt nhìn ra khung cảnh 3D ngoài trời theo đúng 6 loại địa hình vùng miền (`metro`, `port`, `hills`, `plateau`, `works`, `delta`), đồng bộ ánh sáng Ngày / Đêm / Theo giờ máy chủ.
5. **Tối ưu tải RPC theo lát cắt** (`refresh(scope)` + `CEPlayerUX.rpcPlanForAction`): Chỉ tải 1–6 RPC thực sự bị ảnh hưởng sau mỗi hành động (ví dụ `eat`, `rest`, `deposit`, `produce` chỉ gọi **1 RPC `ce23_state`** thay vì cả 12 RPC), lưu đệm `ce281_academic_state` theo phiên và chỉ làm mới `ce29_state` khi vào Bảng xếp hạng sau 60 giây.

## Kiểm tra tự động

- `node tools/player_ux_smoke.mjs` (116/116 mã lỗi SQL, đổi CE$ ↔ cent, đếm ngược, kế hoạch RPC tăng dần, 6 không gian, onboarding, khung cảnh vùng miền Nhà 3D).
- `node tools/regional_city_smoke.mjs` (34/34 cảnh, mặc định 3D trên máy tính & đối chiếu điểm đến 2.5D/3D cho Thư viện & Trạm y tế).
- `node tools/chrono_ui_smoke.mjs` và `node tools/arcade_board_smoke.mjs`.
- Kiểm thử trình duyệt Playwright toàn diện (Desktop 1440×900 & Mobile 390×844, toàn bộ 20 màn hình, chuyển đổi CE$ → cent, nút CTA sửa lỗi, RPC tăng dần, 34/34 cảnh + luồng V3.23).
