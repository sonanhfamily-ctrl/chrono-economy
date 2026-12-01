# Chrono Economy V3.21 · Hoàn thiện 9 cảnh đại diện đầu tiên

V3.21 hoàn chỉnh bổ sung sáu cảnh riêng cho **Bắc Ninh**, **Ninh Bình**, **Huế**, **Đà Nẵng**, **Lâm Đồng** và **TP. Hồ Chí Minh**, nâng tổng số cảnh chi tiết lên **9/34** cùng với Hà Nội, Hải Phòng và Cần Thơ từ V3.21c.

| Địa phương | Điểm nhận diện (3D và 2.5D) | Điểm nhiệm vụ |
| --- | --- | --- |
| **Hà Nội** | Cầu sắt, đường tàu trên cao, Hồ Gươm và Tháp Rùa | Quảng trường · Chợ · Công viên |
| **Hải Phòng** | Cổng trục container, tàu hàng và bến cảng | Sân điều phối · Bến nhận hàng · Kho cộng đồng |
| **Cần Thơ** | Chợ nổi ghe hàng, cây bẹo và cầu bến gỗ | Sân bến · Bàn tiểu thương · Cầu giao hàng |
| **Bắc Ninh** | Khu xưởng điện tử hai cánh nối cầu kính, pin mặt trời và đình mái đao | Cổng xưởng · Bàn kỹ thuật · Phòng thực hành |
| **Ninh Bình** | Núi đá vôi Tràng An trên mặt nước, thuyền nan và chùa bậc thang | Nhà tiếp khách · Bàn chuẩn bị tour · Sân đón đoàn |
| **Huế** | Cầu Tràng Tiền sáu nhịp, Ngọ Môn mái ngói vàng và tháp Thiên Mụ 7 tầng | Sân đón khách · Bàn nghệ nhân · Hiên ven sông |
| **Đà Nẵng** | Cầu Rồng vòm vàng, vòng quay ven bờ và cụm Ngũ Hành Sơn | Quảng trường bến · Bàn tình nguyện · Lối dạo ven biển |
| **Lâm Đồng** | Hồ Xuân Hương, khối nụ hoa Quảng trường Lâm Viên, nhà kính và đồi thông | Cổng vườn · Bàn chăm cây · Nhà kính |
| **TP. Hồ Chí Minh** | Đường chân trời tháp cao, tháp sân đỗ trực thăng, cầu dây văng Ba Son và tháp đồng hồ | Sân khu phố · Bàn tiểu thương · Gian sinh hoạt |

## Chuột, cảm ứng và dự phòng WebGL

- **Chuột và cảm ứng**: Cảnh 3D mở rộng vùng chạm ẩn cho biển chỉ dẫn nhiệm vụ, phân biệt chạm đơn với kéo xoay hoặc chụm hai ngón (`touch` dung sai 16 px, `mouse` 8 px) và căn nhãn HTML theo cả hai trục khung hình. Cảnh 2.5D thêm vùng chạm ẩn đường kính 56 đơn vị SVG quanh từng điểm nhiệm vụ.
- **Dự phòng khi WebGL lỗi**: Khi trình duyệt không hỗ trợ WebGL, phát sinh `webglcontextcreationerror`, mất ngữ cảnh hoặc lỗi lúc vẽ khung hình, khung 3D tự giải phóng, gỡ nhãn nổi và chuyển sang cảnh 2.5D. Người chơi vẫn chọn được cả ba điểm nhiệm vụ từ bản đồ 2.5D, thanh nút điểm nhiệm vụ hoặc thẻ nhiệm vụ.

## Kiểm thử nghiệm thu đợt V3.21

- `node tools/regional_city_smoke.mjs` xác nhận đủ 9/34 cảnh riêng khớp giữa `city-profiles.js`, `babylon-city.js` và `virtual-society.js`, kiểm tra khoảng cách điểm và lối đi bộ không bị chắn.
- Kiểm thử Chromium (1.440 × 900 và 390 × 844 cảm ứng) mở đủ 9 cảnh, bấm chuột và chạm cảm ứng vào điểm nhiệm vụ, mô phỏng chụm hai ngón không kích hoạt nhầm và mô phỏng WebGL lỗi chuyển sang 2.5D vẫn vào được nhiệm vụ.
