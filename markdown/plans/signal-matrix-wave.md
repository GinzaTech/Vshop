# Signal Matrix trên điện thoại

Thay dải DotScope 38–40 × 7–8 dp bằng một đợt pixel sáng từ tâm tới viền của chính ô được nhấn. Giữ nguyên màu Signal, icon, chữ và thao tác hiện tại.

1. Trong signal-press và crosshair-phone, yêu cầu lớp phủ khớp bốn cạnh, góc bo, màu và không chặn thao tác. Test cũ với dải ảnh phải thất bại khi kiểm tra kích thước mới.
2. Dùng chung một shader Skia ở SignalTab và SignalPress. Mỗi ô lưới có thời điểm sáng theo khoảng cách tới tâm, rồi mờ đi. Không tạo từng view cho từng pixel. Tôn trọng Reduce Motion và lần nhấn kế tiếp. Giữ web nguyên trạng.
3. Chạy Jest, pnpm run check và export Android. Trên bản QA của POCO, kiểm tra tab và nút dài ở hai theme bằng video và cây accessibility. Chỉ cài bản mới khi đã xác minh chữ ký.

## Kết quả kiểm tra

- Test ban đầu bắt được dải cũ thiếu cạnh trên, cách đáy 1 dp và không khớp góc bo. Bản mới qua pnpm run check, 3.302 test trong 247 suite. Android export 9,78 MB, gồm 7,81 MB Hermes.
- Video POCO F5 Pro ở bản QA cho thấy sóng lan từ tâm tới mép nút Sáng và Tối, thẻ skin, tab Trang bị và tab Hồ sơ. Khi chuyển từ Tối sang Sáng, pixel nâu đậm hiện trên nền ngà sau khi ô được đo. Không phát sinh thêm cảnh báo LayoutMetrics sau khi dùng onLayout của lớp phủ.
- Ba lần nhấn Trang bị trên bản QA ghi nhận 5/197 khung hình chậm theo gfxinfo, p90 10 ms. Đây là mẫu ngắn của cả màn hình QA. Giảm chuyển động đã kiểm tra bằng Jest. Chưa kiểm tra TalkBack và Reduce Motion trên thiết bị.
