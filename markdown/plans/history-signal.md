# Lịch sử đấu trên điện thoại

Mục tiêu là đọc nhanh trận từ danh sách, sau một lần chạm thấy kết quả, đội của mình, thành tích và bảng điểm. Tôn trọng hai theme Signal, Matrix, cỡ chữ, vùng chạm 44 dp và các thao tác cũ. Không đổi API hay tự gửi dữ liệu.

1. MatchCard, DailyMatchSummaryCard, MatchHistoryHeader. Thêm test cho thẻ không lặp chỉ số và hiển thị RR đúng. Gom nhận diện và kết quả, làm rõ tín hiệu có thể mở, giảm khoảng trống, giữ tóm tắt từng ngày.
2. MatchDetailHeader, ScoreboardTable, match_details/[id]. Thêm test cho đội B, kết quả chưa biết, không có người dùng và thao tác xem cá nhân. Đưa tỉ số và bảng điểm lên đầu, thêm lối vào hiệu suất từ hàng cá nhân. Giữ biểu đồ kinh tế, sắp xếp, chia sẻ và chuyển tab. Kiểm tra chữ trên nền sáng và tối.
3. Kiểm tra Jest chọn lọc, pnpm run check, xem trước POCO bằng dữ liệu mẫu, kiểm tra mở thẻ, quay lại, chuyển tab và ảnh chụp ở hai theme. Không dùng dữ liệu cá nhân trong ảnh. Kiểm tra chữ ký bản cài.

## Kết quả kiểm tra trên Android 96

- POCO F5 Pro, bản QA với dữ liệu mẫu. Đã mở Breeze 13–7 và Ascent 9–13 từ lịch sử, quay lại, sắp xếp ACS, chọn người chơi và chuyển giữa Bảng điểm, Hiệu suất và Kinh tế. Đã kiểm tra cả Signal sáng và tối. Màn hình có dữ liệu thật không được dùng làm ảnh minh họa.
- Ảnh chụp tại thư mục bằng chứng cục bộ `matrix94` gồm `final-list-light-96.png`, `final-list-dark-96.png`, `final-detail-dark-96.png`, `loss-light96-cold.png`, `performance-light96-cold.png`, `jett-dark-96.png` và `economy-dark-96.png`. Khi khởi động lại bản QA có lần thanh trạng thái vẫn sáng trên nền tối. Chọn lại Signal tối đã đồng bộ màu. Chưa xác nhận tình huống này trên bản cài chính.
- Đã sửa trường hợp cùng một tài khoản chơi hai đặc vụ khác nhau nhưng dùng chung ảnh. Bài kiểm thử tái hiện lỗi trước khi sửa và đạt sau khi khóa bộ nhớ đệm chuyển sang URL của ảnh. Đã kiểm tra trực tiếp KAY/O và Jett sau khi đổi trận.
- `pnpm run check` đạt 248 bộ, 3.320 bài kiểm thử, kiểm tra thư viện và xuất Android. Dung lượng xuất 9,78 MB, trong đó JS/Hermes 7,80 MB. Sau lần chỉnh chữ cuối, TypeScript, ESLint các tệp thay đổi và 113 bài kiểm thử liên quan đều đạt.
- Ở bản QA, gfxinfo ghi nhận 165/1.415 khung hình chậm trong cả phiên gồm khởi động và thao tác ở nhiều màn hình. Không thể quy số liệu này cho riêng lịch sử hoặc dùng để so sánh tốc độ bản phát hành.
- Bản cài nội bộ 4.3.2 (96) arm64-v8a đã được kiểm tra chữ ký, mã gói, nội dung bundle và cài cập nhật thành công. Mã SHA-256 của APK trên máy trùng tệp đã kiểm tra. Ứng dụng khởi động thành công, không thấy lỗi JS hoặc crash trong log khởi động. Chưa xác minh dữ liệu trận Riot thật trên bản cài.
