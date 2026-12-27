# Màu thẻ thông tin người chơi trên điện thoại

Ảnh QA POCO xác nhận thẻ lớn lẫn thẻ thu gọn dùng chung nền đen ở Signal sáng. Nền này trùng với nền trang ở Signal tối. Nhãn Tổng quan bị chìm khi được chọn. Giữ nguyên kích thước, bo góc, luồng dữ liệu, hỗ trợ giảm chuyển động và thao tác chuyển chế độ.

1. Thêm kiểm tra tương phản và đổi kỳ vọng màu cũ trong native-theme, profile-header-text-fit, profile-rank-cards và profile-unified-glass. Xác nhận lỗi trước khi cập nhật style.
2. Dùng nền SURFACE có viền cho ProfileHeroCard và CompactPlayerProfileCard. Tách màu nhãn, chỉ số tiền, rank và biểu tượng theo theme. Dùng màu chọn của Signal trong ProfileSegmentedControl, useProfileMotion và nút chọn mùa của PlayerInfoView. Tiêu chí là chữ có độ tương phản tối thiểu 4,5 trên 1 ở hai theme.
3. Chạy Jest theo nhóm, pnpm run check gồm xuất Android. So sánh ảnh trước và sau vshopqa://profile?demo=1 trên POCO ở cả hai trạng thái. Kiểm tra chuyển tab và chữ ký APK trước khi cài cập nhật.

## Bằng chứng

- Đã tái hiện nền đen cả khi mở rộng và thu gọn trên Signal sáng. Trên Signal tối, nhãn Tổng quan gần như biến mất trên nền trắng. Ảnh ban đầu trong thư mục bằng chứng cục bộ `matrix94` gồm `profile-original-light-expanded97.png`, `profile-original-light97.png` và `profile-original-dark97-compact.png`.
- Trước khi sửa, 15 bài trong nhóm kiểm tra giao diện thất bại. Sau khi sửa, cả 58 bài của 7 bộ đều đạt, gồm kiểm tra bố cục 320 dp, 411 dp, nhãn dài, màu avatar, cấp bậc và các cặp màu chữ trên nền.
- Đã mở lại bản QA trên POCO F5 Pro với dữ liệu mẫu và chuyển hai chế độ. Ảnh sau sửa là `profile-player-light97.png`, `profile-player-dark97.png`, `profile-expanded-light97.png` và `profile-expanded-dark97.png`. Bảng chọn mùa và nhãn Tổng quan, Chi tiết dùng chung cặp màu SELECTED và ON_SELECTED. Tỉ lệ tương phản tính từ màu thiết kế là 6,42 trên 1 ở theme sáng và 6,22 trên 1 ở theme tối.
- Cây trợ năng Android của bản QA ghi nhận các tab Trang bị, Skin, Bộ sưu tập, Tổng quan, Chi tiết có thể nhấn, với trạng thái chọn khớp màn hình. Chưa thử bằng giọng đọc TalkBack. Không thay đổi thời lượng, cử chỉ hay cơ chế hoạt ảnh.
- `pnpm run check` đạt TypeScript, ESLint, 3.323 bài kiểm thử thuộc 248 bộ, kiểm tra thư viện và xuất Android. Bản xuất 9,79 MB, JS/Hermes 7,81 MB. Đã xác minh thư mục xuất tạm được dọn.
- APK nội bộ 4.3.3 (97) đúng chữ ký, cài cập nhật trên POCO thành công, mã SHA-256 trùng tệp đã kiểm tra và thư mục dữ liệu cũ giữ nguyên. Mở Hồ sơ trên bản cài chính, xác minh nền thẻ lớn là màu panel, số dư và hạng là màu raised của Signal tối bằng đo màu tại chỗ. Thử cả hai theme bằng dữ liệu mẫu trên bản QA. Không lưu ảnh tài khoản thật.
