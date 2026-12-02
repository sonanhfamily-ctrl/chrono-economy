# Chrono Economy V3.23 · Hoàn thiện 6 địa phương miền Nam và nghiệm thu toàn quốc 34/34

V3.23 hoàn thiện sáu địa phương miền Nam còn lại, chốt đủ **34/34 cảnh riêng** (3D thin instances + 2.5D dự phòng) cùng đầy đủ ba điểm nhiệm vụ có thể tương tác bằng chuột, cảm ứng, bàn phím và chế độ đi bộ.

## Sáu địa phương miền Nam hoàn thiện (28 → 34/34)

| Địa phương | Điểm nhận diện 3D và 2.5D | Điểm nhiệm vụ |
| --- | --- | --- |
| **Đồng Nai** | Khu công nghiệp – logistics dài, đài kiểm soát không lưu mái vòm hoa sen và sông Đồng Nai | Cổng cụm xưởng · Bàn điều độ · Sân đón ca |
| **Tây Ninh** | Núi Bà Đen vươn cao bên hồ Dầu Tiếng, tuyến cáp treo và cụm tháp cổng trắng vàng | Sân thu gom · Bàn cân · Nhà chờ |
| **Đồng Tháp** | Đầm sen Đồng Tháp Mười, cầu gỗ qua kênh, giàn hoa Sa Đéc và chòi ngắm sếu | Sân vườn · Bàn chuẩn bị · Lối dạo bờ kênh |
| **Vĩnh Long** | Lò gạch gốm đỏ Mang Thít dọc sông Cổ Chiên, cầu dây văng Mỹ Thuận và ghe trái cây | Sân vườn · Bàn xếp giỏ · Bến giao hàng |
| **An Giang** | Dãy Bảy Núi, hàng cây thốt nốt cao vút và cụm nhà bè nổi nhiều màu trên sông Hậu | Nhà trực · Bàn cộng tác · Sân dừng chân |
| **Cà Mau** | Biểu tượng Mũi Tàu Cà Mau cánh buồm trắng, cột mốc tọa độ, rừng đước ngập mặn và chòi canh biển | Sân tiếp nhận · Bàn kiểm thùng · Kho mát |

## Xác nhận luồng cư trú và mất mạng (V3.23)

- **Quay lại nơi cư trú cũ giữ đúng tiến độ**: Cơ sở dữ liệu `game_v23.city_life_quest` lưu tiến độ theo khóa `(uid, city)`, RPC `ce39_city_life_state()` trả đầy đủ `step` và `route` của nơi cư trú hiện tại cùng toàn bộ `progress` các địa phương khác. Khi chuyển cư trú (`city_move`), giao diện xóa `cityStop` và `cityPreview` cũ để mở thẳng đúng tiến độ đã lưu khi quay lại.
- **Gửi lại thao tác sau mất mạng chỉ nhận thưởng một lần**: `social.js` lưu giao dịch đang chờ kèm `p_request` UUID vào `localStorage` trước khi gọi `ce23_action`, chặn thao tác mới khi còn giao dịch chờ và cho phép gửi lại cùng mã qua nút **Thử lại giao dịch đang chờ** (kể cả sau khi tải lại trang). Máy chủ khóa giao dịch và đối chiếu `game_v23.requests(uid, request_id)` để trả lại kết quả cũ mà không cộng thưởng lần hai.

## Phát hành và kiểm tra

1. Không có migration mới; dùng nguyên dự án Supabase đã áp dụng đến `29_regional_city_life.sql`.
2. Chạy kiểm thử tự động:
   - `node tools/regional_city_smoke.mjs` (34/34 hồ sơ, 34/34 cảnh 3D/2.5D độc nhất, lối đi bộ và khoảng cách điểm nhiệm vụ).
   - `node tools/chrono_ui_smoke.mjs` và `node tools/arcade_board_smoke.mjs`.
3. Trên Supabase staging, điền UUID tài khoản thử vào `supabase/REGIONAL_CITY_LIFE_STAGING_SMOKE.sql` và chạy kiểm tra (tự hoàn tác dữ liệu) để nghiệm thu chuyển cư trú quay lại Hà Nội và gửi lại thưởng Cà Mau / Đà Nẵng / Hà Nội.
4. Trên nhánh xem trước Cloudflare Pages, kiểm tra trên máy tính và điện thoại thật (cảm ứng, đổi 2.5D/3D, WebGL lỗi, quay lại nơi cư trú cũ và thử lại sau khi mất mạng), sau đó gộp vào `main`.
