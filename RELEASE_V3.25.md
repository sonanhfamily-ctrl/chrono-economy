# Chrono Economy V3.25.0 · Pha 3 (Chiều sâu Kinh tế Vùng miền & Hộ chiếu 34 Tỉnh) + Bản đồ Việt Nam Chữ S

V3.25.0 triển khai trọn vẹn **Pha 3** cùng cuộc nâng cấp toàn diện **bản đồ Việt Nam hình chữ S và sự khác biệt kiến trúc – sinh thái – kinh tế của cả 34 tỉnh thành**, đồng thời giữ nguyên cơ chế **tương thích ngược an toàn** (web hoạt động bình thường, không lỗi trên Cloudflare Pages kể cả trước khi chạy migration `30_phase3_regional_identity.sql`).

## 1. Bản đồ Việt Nam hình chữ S & Khác biệt rõ rệt của từng tỉnh thành

1. **Bản đồ địa hình Việt Nam hình chữ S (`world.js`, `world-view.css`)**:
   - Thay thế nền lưới chấm cũ bằng bản đồ địa hình cách điệu hình chữ S gồm đất liền phân lớp 3 vùng sinh thái, dải sông Hồng & sông Cửu Long, Phú Quốc, Côn Đảo, ô phóng to **Quần đảo Hoàng Sa** và **Quần đảo Trường Sa**, hoa gió Trống Đồng và ghi chú minh họa rõ ràng (*"Bản đồ minh họa cách điệu · Không thể hiện địa giới pháp lý"*).
   - Xác minh toàn bộ 34/34 tọa độ tỉnh thành nằm chính xác bên trong đường bờ biển chữ S.
   - **3 chế độ xem bản đồ**: *Hành trình* (tiến độ nhiệm vụ 3 chặng & vòng vàng Đông Sơn), *Thương mại* (mã màu theo lợi thế kinh tế vùng + cung đường vận chuyển liên tỉnh kèm mức phí thực tế), *Đặc sản* (màu kỷ vật bản địa).
   - **6 hình dạng ghim theo địa hình**: `★` Đô thị (`metro`), `◆` Cảng biển (`port`), `▲` Miền núi (`hills`), `⬡` Cao nguyên (`plateau`), `■` Cụm xưởng (`works`), `●` Đồng bằng (`delta`).
   - **Thẻ Bản sắc & So sánh tuyến giao thương** trên từng tỉnh: hiển thị biểu tượng, danh hiệu, đặc sản, vi khí hậu, kiến trúc – loài cây bản địa, kỷ vật 3D và so sánh trực tiếp phí ship / chênh giá xưởng từ nơi cư trú hiện tại.
2. **Cơ sở dữ liệu bản sắc 34/34 địa phương (`city-profiles.js`)**:
   - Đủ 34 hồ sơ riêng biệt về danh hiệu, biểu tượng, đặc sản, 8 phong cách đô thị (`colonial`, `imperial`, `modern`, `coastal`, `highland`, `plateau`, `industrial`, `canal`), 7 loài cây bản địa (`pine`, `palm`, `ban`, `flamboyant`, `mangrove`, `peach`, `orchard`), 8 bảng màu vi khí hậu ngày/đêm và 34 **Kỷ vật 3D độc bản**.
3. **Khác biệt toàn diện trong cả cảnh 3D Babylon.js & 2.5D (`babylon-city.js`, `virtual-society.js`)**:
   - **8 mẫu Tòa thị chính & toàn bộ 24 khối phố ngoại vi** thay đổi hình khối – mái – mặt đứng theo từng vùng (nhà sàn cao nguyên/miền núi, nhà cổ mái ngói Huế, mái châu Âu Đà Lạt, tháp kính hiện đại TP.HCM/Đà Nẵng, nhà mái bằng năng lượng mặt trời cụm công nghiệp, nhà ven kênh rạch miền Tây…).
   - **3 mẫu Xưởng sản xuất theo ngành**: Silo nông sản (`food`), xưởng gỗ (`wood`), nhà máy công nghệ sạch có pin mặt trời (`tech`).
   - **7 loài cây 3D & 2.5D riêng biệt**, viền địa hình sinh thái (kênh nước, dải cát biển, đá bazan, bậc núi) và **8 bảng màu bầu trời & sương mù vi khí hậu**.

## 2. Pha 3 · Chiều sâu Gameplay & Kinh tế Vùng miền

1. **Lợi thế kinh tế & Giao thương liên tỉnh (`vn_region_perks`, `vn_workshop_price`, `intercity_shipping_bps`)**:
   - Đồng bằng (`delta`): Xưởng nông sản ưu đãi **-15%** (`0,98×` giá tham chiếu).
   - Cao nguyên (`plateau`): Xưởng đặc sản ưu đãi **-13%** (`1,00×` giá tham chiếu) & cộng **+5%** thưởng công ích.
   - Cụm xưởng (`works`): Xưởng công nghiệp ưu đãi **-11%** (`1,02×` giá tham chiếu) & cộng **+5%** thưởng việc chuyên môn.
   - Cảng biển (`port`): Giảm **45% phí vận chuyển liên tỉnh** khi gửi hoặc nhận hàng đi/đến cảng (từ 2,00% còn 1,10%).
   - Đô thị trung tâm (`metro`): Thưởng việc làm chuyên môn **+15%**.
   - Miền núi (`hills`): Thưởng công ích **+20%** (chi từ ngân sách thành phố, giữ cân bằng sổ cái kép) & xưởng địa phương ưu đãi **-6%**.
2. **Hộ chiếu Trống Đồng (34 Con dấu) & Kệ Kỷ Vật 3D Nhà ở (`world.js`, `virtual-home.js`)**:
   - Tab mới **Hộ chiếu 34 tỉnh** dưới không gian *Việt Nam & Đô thị* chia 3 chương vùng miền với vòng tròn tiến độ Đông Sơn và **4 mốc thưởng từ ngân khố**: 5 tỉnh (`CE$25`), 12 tỉnh (`CE$60`), 24 tỉnh (`CE$120`), 34/34 tỉnh (`CE$250`), kèm thưởng khám phá `CE$15` khi hoàn thành nhiệm vụ địa phương.
   - Hoàn thành mỗi tỉnh mở khóa **Kỷ vật 3D** trưng bày trên **Kệ Kỷ Vật Trống Đồng** gắn tường trong Nhà ở 3D (giữa hai cửa sổ sau, bấm trực tiếp vào kệ để xem bộ sưu tập) và dải trưng bày Tủ Kỷ Vật bên dưới.
3. **Nghỉ linh hoạt (`nap` / `wake`)**:
   - Thêm *Nghỉ ngắn 15 phút* (`+25` năng lượng) và *Thức dậy sớm* (nhận hồi phục năng lượng theo tỷ lệ thời gian thực đã nghỉ, không còn bị khóa cứng nhân vật).
4. **Chỉ số Chứng chỉ & Uy tín có tác dụng thực tế (`playerBuffs`, `buffsCard`)**:
   - `manufacturing`: Giảm **5%/cấp** thời gian mẻ sản xuất (tối đa 40%).
   - `green`: Giảm **4%/cấp** phí tiện ích (tối đa 32%).
   - `finance`: Giảm **5%/cấp** phí vay ngân hàng (tối đa 40%).
   - `policy` / `leadership`: Tăng thưởng công ích **+6%/cấp** (tối đa 36%).
   - Uy tín (`reputation`): Cộng thưởng thanh toán việc nghề.
5. **Mở rộng Sự nghiệp đủ 10/10 ngành Học viện**: Bổ sung 16 nhiệm vụ nghề nghiệp mới (tổng 20 đầu việc phủ đủ cả 10 chứng chỉ Học viện).
6. **Dự báo Mùa Chrono (`chronoForecast`) & Bảng xếp hạng 34 Tỉnh thành**:
   - Thẻ dự báo mùa tiếp theo hiển thị trước mặt hàng sắp tăng/giảm giá tại Giao thương & Thị trường.
   - Bảng xếp hạng **34 Tỉnh thành** tổng hợp ngân sách công, cư dân, doanh nghiệp, nhiệm vụ hoàn thành và điểm Khu Giải trí (Thử thách hằng ngày + Caro mùa).

## 3. Triển khai cơ sở dữ liệu (Supabase SQL Migration)

- Tệp migration mới: [`supabase/migrations/30_phase3_regional_identity.sql`](supabase/migrations/30_phase3_regional_identity.sql).
- Toàn bộ thao tác tiền tệ tuân thủ nghiêm ngặt sổ cái kép (`game_v23.wallets` / `journal` / `requests`), bật RLS, `security definer set search_path=''`, và kết thúc bằng `notify pgrst,'reload schema'`.
- **Trình tự phát hành khuyến nghị**:
  1. Gộp mã nguồn lên `main` để Cloudflare Pages phát hành giao diện V3.25.0 (giao diện tự chạy mượt ở chế độ tương thích ngược ngay cả trước khi chạy SQL).
  2. Mở **Supabase SQL Editor** và chạy trọn vẹn tệp `supabase/migrations/30_phase3_regional_identity.sql`.
  3. Tải lại trang web — RPC tùy chọn `public.ce40_phase3_state()` tự động kích hoạt đầy đủ mốc nhận thưởng Hộ chiếu, phí vận chuyển ưu đãi cảng biển, Nghỉ ngắn 15p/Thức dậy sớm, buff chứng chỉ và Xếp hạng 34 Tỉnh kèm Arcade.

## 4. Kiểm tra tự động

- `node tools/phase3_smoke.mjs` (34/34 bản sắc & kỷ vật, 34/34 tọa độ nằm trong đa giác chữ S, 3 chế độ bản đồ, Hộ chiếu, Buffs, Dự báo mùa, đối chiếu SQL migration 30).
- `node tools/player_ux_smoke.mjs` (120/120 mã lỗi SQL Việt hóa, 6 không gian, CE$ ↔ cent, đếm ngược, RPC tăng dần, Nhà 3D & Tủ Kỷ Vật).
- `node tools/regional_city_smoke.mjs`, `node tools/chrono_ui_smoke.mjs`, `node tools/arcade_board_smoke.mjs`.
- Kiểm thử trình duyệt Playwright toàn diện:
  - Luồng Pha 3 cả ở trạng thái trước & sau migration 30 (Desktop 1366×900 & Mobile 390×844, 0 lỗi, 0 tràn ngang).
  - Hồi quy 34/34 cảnh 3D/2.5D + cảm ứng + dự phòng WebGL + lưu cư trú & chống trùng thưởng V3.23.
  - Hồi quy toàn bộ Pha 1 & Pha 2.
