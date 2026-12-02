# Lộ trình giao diện và 34 địa phương · Chrono Economy

V3.18 có 34 địa phương trên sơ đồ điểm. Chuỗi **Thành phố sống** và khung Babylon 3D khi đó chỉ mở cho Hà Nội. V3.19 đưa **34/34 địa phương trong game** đến mức chơi được, với nhiệm vụ ba chặng, hai phương án kết quả và cảnh mô phỏng theo sáu nhóm địa hình. Tiến độ được lưu theo tài khoản và địa phương.

Từ **Bản đồ Việt Nam**, tìm địa phương và chọn **Xem nhiệm vụ** để đọc trước. Chọn **Mở nhiệm vụ** ở nơi cư trú để chơi. Sơ đồ vị trí dùng các điểm đại diện gần đúng và cảnh đô thị dùng địa hình mô phỏng. Kế hoạch dưới đây hoàn thiện cảnh và điểm tương tác riêng cho toàn bộ danh mục trong game.

V3.20 đã đưa chặng hiện tại lên Trang chủ, bổ sung Menu trên điện thoại và lưu tỉnh, bộ lọc, từ khóa trên Bản đồ. Bản V3.21a đã thay bộ vẽ 3D (thin instances, bầu trời, bóng, ba mức đồ họa, nhãn trên cảnh), bản V3.21b đổi giao diện sang phong cách Chrono Đông Sơn và bản V3.21c gắn tọa độ điểm nhiệm vụ cho 3 địa phương đầu tiên. Các đợt **V3.21 hoàn chỉnh (9/34)**, **V3.22 (28/34)** và **V3.23 (34/34)** đã hoàn thiện đầy đủ 34 cảnh riêng (3D thin instances + 2.5D dự phòng), hỗ trợ chuột/cảm ứng, chuyển về 2.5D khi WebGL lỗi, giữ nguyên tiến độ khi quay lại nơi cư trú cũ và chống cộng thưởng trùng khi gửi lại thao tác sau mất mạng.

## Các mốc nâng cấp

| Phiên bản | Giao diện app | Nội dung địa phương | Nghiệm thu |
| --- | --- | --- | --- |
| **V3.19 · Bản đồ và nhiệm vụ** | Đưa tìm kiếm lên đầu, lọc theo miền, mở chi tiết tỉnh và xem trước nhiệm vụ. Trên điện thoại, mở sơ đồ khi cần. | Hoàn tất nhiệm vụ địa phương ở 34/34 nơi. Cảnh 2.5D và tùy chọn 3D theo sáu nhóm, có lối mở nhiệm vụ ngay từ cảnh. | Danh mục và mã khớp 34/34. Chọn và xem được mọi địa phương. Đổi nơi cư trú rồi quay lại giữ đúng tiến độ. Mất WebGL vẫn mở được cảnh 2.5D. |
| **V3.20 · Điều hướng và màn chính** | Trang chủ mới, thanh điều hướng dưới, Menu theo nhóm và phản hồi khi tải hay gửi dữ liệu. | Hiện chặng đang làm ở nơi cư trú ngay trên Trang chủ. Lưu lựa chọn Bản đồ khi chuyển mục và tải lại cùng tab. | Đã kiểm thử mở đúng chặng trong một thao tác, dùng Menu bằng phím và các màn chính ở 360, 390, 768 và 1.440 px. |
| **V3.21 · Chín cảnh đầu tiên** | Thống nhất thanh chuyển 2.5D/3D, các điểm tương tác và cách hiển thị chặng trên cảnh. | Hoàn thiện Hà Nội và tám địa phương đại diện cho sáu nhóm địa hình ở bảng dưới. | Mỗi cảnh có bố cục nhận ra được, ít nhất ba điểm tương tác khớp ba chặng và đầy đủ phương án 2.5D. |
| **V3.22 · Miền Bắc và miền Trung** | Giữ bố cục ổn định khi chuyển địa phương. Tải cảnh theo nhu cầu và dùng lại những mô hình dùng chung. | Hoàn thiện 11 địa phương miền Bắc và 8 địa phương miền Trung, Tây Nguyên. | Duyệt 19/19 hồ sơ, kiểm tra nội dung địa phương, mở từng cảnh và đi hết nhiệm vụ ở từng nhóm cảnh mới. |
| **V3.23 · Miền Nam và nghiệm thu toàn quốc** | Kiểm tra các luồng chính của app trên điện thoại thật và máy tính, gồm tải chậm và quay lại trạng thái trước đó. | Hoàn thiện 6 địa phương miền Nam còn lại. Chốt đủ 34 cảnh địa phương và quy trình kiểm tra trước phát hành. | 34/34 cảnh đạt tiêu chí. Kiểm thử chuyển nơi cư trú, khôi phục bản cũ, mất kết nối và gửi lại yêu cầu nhận thưởng. |

Các mốc đi theo thứ tự nghiệm thu. Tái đấu và lịch sử Arcade tiếp tục trong lộ trình Arcade sau V3.19.

## Phân đợt xây dựng cảnh chi tiết

| Phiên bản | Nhóm trong game | Số nơi | Địa phương |
| --- | --- | ---: | --- |
| V3.21 | Mẫu đại diện | 9 | Hà Nội, Hải Phòng, Bắc Ninh, Ninh Bình, Huế, Đà Nẵng, Lâm Đồng, TP. Hồ Chí Minh, Cần Thơ |
| V3.22 | Miền Bắc | 11 | Quảng Ninh, Lai Châu, Điện Biên, Sơn La, Lào Cai, Tuyên Quang, Cao Bằng, Lạng Sơn, Thái Nguyên, Phú Thọ, Hưng Yên |
| V3.22 | Miền Trung và Tây Nguyên | 8 | Thanh Hóa, Nghệ An, Hà Tĩnh, Quảng Trị, Quảng Ngãi, Gia Lai, Đắk Lắk, Khánh Hòa |
| V3.23 | Miền Nam | 6 | Đồng Nai, Tây Ninh, Đồng Tháp, Vĩnh Long, An Giang, Cà Mau |
| | **Tổng** | **34** | Hoàn thiện thêm 33 nơi và nâng cấp cảnh Hà Nội |

Một cảnh được nghiệm thu khi người chơi nhận ra địa phương qua bố cục và chi tiết, bấm được điểm tương tác bằng chuột, cảm ứng hoặc bàn phím, đi hết ba chặng và xem lại được kết quả. Mỗi cảnh cần phương án 2.5D để tiếp tục khi thiết bị thiếu WebGL. Các thay đổi nội dung và thưởng phải được thử qua máy chủ trước khi đưa lên website.
