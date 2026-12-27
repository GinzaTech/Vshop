# Đánh giá bố cục điện thoại VShop 4.3.0 (94)

Phạm vi Android và iOS trên điện thoại. Chỉ Combat Session dùng ngang. Đánh giá dựa trên mã React Native, tính toán từ token và test component. Không dùng ảnh web, tablet hay ảnh Liquid Glass của phiên bản trước để kết luận về Signal. Chưa xác minh trên điện thoại thật. ADB không thấy thiết bị, bản 4.3.0 trên EAS đã FINISHED nhưng tải artifact trả NoSuchKey. Không tạo build mới trong lần đánh giá này.

## Kết luận thiết kế

Giữ lưới shop 2 × 2 ở cỡ chữ thường, ảnh làm trọng tâm, điều hướng dưới, nền ngà/mực và thứ bậc thông tin của hồ sơ. Nên sửa khả năng nhận ra lựa chọn, vị trí cài đặt và cách co giãn nội dung trên màn hẹp trước khi đổi phong cách. Mức ưu tiên dưới đây dựa trên khả năng đọc và hoàn thành thao tác. Không có bằng chứng để kết luận toàn bộ trải nghiệm trên thiết bị đã đạt.

## Phát hiện theo thứ tự ưu tiên

| Mức | Màn và bằng chứng | Tác động | Thay đổi đề xuất và điều kiện đạt |
|---|---|---|---|
| P1 | Tâm ngắm tối, app/(authenticated)/crosshair.tsx dòng 188–191, 250, components/ui/LiquidGlassSurface.tsx dòng 61. Tên đội khi chọn là #0A0A0B trên #151517, tỷ lệ 1,09:1. Viền chọn cũng là màu mực. | Tên đội gần như mất khi chọn. Người dùng cần nhận ra lựa chọn trước khi chạm lần nữa để sao chép. | Dùng SELECTED và ON_SELECTED, thêm dấu chọn. Kiểm tra chữ ≥4,5:1 và vẫn nhận ra trạng thái khi bỏ màu. |
| P1 | Bạn bè, friends.tsx dòng 325–338, 408–409. Nút Thử lại dùng TEXT_PRIMARY trên ACCENT. Sáng 3,02:1, tối 1,94:1. | Đúng lúc lỗi mạng, thao tác phục hồi khó đọc ở cả hai theme. | Dùng nút chính chung hoặc SIGNAL với ON_SIGNAL. Test màu cuối của nút ở trạng thái lỗi, không chỉ test token rời. |
| P1 | Bảng xếp hạng, leaderboard.tsx dòng 227–247, 360–378. Mùa được chọn có chữ 12 màu mực trên #AD3008 ở theme sáng, 3,02:1. | Mùa đang xem khó đọc hơn các mùa khác. | Dùng cặp màu chọn chung và đánh dấu lựa chọn. Kiểm tra cả mùa có tên dài. |
| P1 cần đo máy | Tâm ngắm, crosshair.tsx dòng 105–109, 150–176, 234–242. Bốn nhãn tiếng Việt cùng hàng, không xuống hàng giữa các nút, không cuộn ngang. | Ở 320 dp chỉ còn 138 dp cho cả bốn chuỗi sau khi trừ lề 32, đệm 112, gap 30 và viền 8. Có nguy cơ mất nút cuối. Preview cao tối thiểu 200 dp nằm ngoài danh sách, bàn phím càng thu hẹp vùng kết quả. | Cho hàng lọc cuộn ngang, đưa lựa chọn vào vùng nhìn thấy, giữ cao tối thiểu 44 dp. Thu preview khi tìm kiếm. Thử đủ bốn nhóm với bàn phím mở. |
| P2 | Cài đặt, settings.tsx dòng 298–314, 410–445, 625–643. 11 ô rộng 48%, 6 hàng × (112 + 10) = 732 dp, chưa tính tiêu đề, cảnh báo pin, lề và thanh dưới. | Trên màn cao 640–720 dp phải cuộn mới thấy Giao diện. Hàng cuối chỉ có một ô cập nhật. | Đặt Giao diện và tùy chọn thường dùng ngay sau tiêu đề. Chuyển Kiểm tra cập nhật thành hàng trong Thông tin. Chia 10 lối tắt theo nhu cầu, giữ đủ đường vào. |
| P2 | Shop, shop.tsx dòng 102–123, 216–255, 296–352. Avatar, lời chào và số dư cùng một hàng. Khối tên thiếu flexShrink. Bộ lọc và đồng hồ cố định cao 44 nằm cùng hàng. | Rủi ro ép số dư hoặc tràn bộ lọc với Riot ID dài và chữ lớn. Card ở 320 dp rộng 134 dp theo công thức dòng 74–81. | Ưu tiên số dư và giá, cho lời chào co/dùng hai dòng. Cho đồng hồ xuống hàng khi không đủ chỗ. Kiểm tra 99.999 VP, tên dài, không che giá hay nút yêu thích. |
| P2 | Shop dòng 320, Gallery dòng 199, Equip dòng 187, Crosshair dòng 241 dùng nền và viền PURE_BLACK khi chọn. Theme tối có BACKGROUND cùng màu mực. | Trên nền mực nút chọn mất đường bao, nút chưa chọn có thể trông nổi hơn. | Dùng một kiểu tab chọn chung có dấu gạch hoặc dấu chọn. Giữ role và selected. |
| P2 cần đo máy | Gallery dòng 136–146, 197–201, Crosshair dòng 161–167, 239–243, Leaderboard dòng 227–247, 360–378. Vùng bấm phụ thuộc chữ và padding, thiếu minHeight 44 và hitSlop riêng. | Nhãn ngắn có thể tạo vùng bấm nhỏ. Không thể kết luận kích thước thực chỉ từ fontSize. | Đo khung nút thực, đặt tối thiểu 44 × 44 dp theo quy ước dự án, kiểm tra cạnh giữa hai nút. |
| P3 | Chi tiết trận, components/match-detail/ScoreboardTable.tsx dòng 231–254, 376–431, 569–617. Cột người chơi 150 dp ở màn ≤380 dp, các cột khác cuộn ngang, một số chữ 9–11. | Trên 320 dp còn tối đa 170 dp trước lề cho số liệu. Khó so sánh nhiều chỉ số một lúc. | Giữ tên cố định, ưu tiên ACS và K/D ở phần đầu, cho biết còn cột bên phải. Giữ thao tác sắp xếp và đọc hướng sắp xếp. |

Tỷ lệ được tính bằng độ chói tương đối sRGB của màu chữ và nền khai báo ở trạng thái thường. Mốc 4,5:1 áp dụng cho chữ nhỏ trong báo cáo. Không dùng mốc đó để chấm viền trang trí. Số đo dp là phép tính trên quy tắc bố cục, chưa phải đo pixel trên thiết bị.

## Rà soát các luồng còn lại

| Nhóm | Điểm nên giữ và kiểm tra tiếp |
|---|---|
| Khởi động, thiết lập, đăng nhập lại, ngôn ngữ, chuyển phiên | Setup tính chiều cao theo inset và footer. Kiểm tra nút cuối với chữ lớn, bàn phím, thông báo lỗi dài và Back khi đăng nhập. |
| Điều hướng, hồ sơ | FloatingTabBar có vùng chạm tối thiểu 44 × 48, nhãn một dòng. Test Profile kiểm tra nhãn và nút gạt với nhiều cỡ chữ. Thử nhãn dài, chuyển giữa trang bị và thông tin, khôi phục tab đang xem. |
| Bundle, Phụ kiện, Chợ đêm, popup | Night Market đo vùng còn lại theo chiều cao, fontScale và thanh dưới. MediaPopup giới hạn chiều cao và có vùng cuộn. Giữ cơ chế này, kiểm tra giá giảm, sở hữu, đóng popup và ảnh thiếu. |
| Kho, trang bị, đặc vụ, nâng cấp, hợp đồng, Battle Pass | Gallery chuyển 3 xuống 2 cột khi tăng chữ trên điện thoại. Equip vẫn dùng 2 cột. Agent có bốn vai trò cùng hàng. Battle Pass tách cấp và XP. Kiểm tra tên dịch dài, vật phẩm thiếu ảnh và trạng thái khóa. |
| Lịch sử, chi tiết, xếp hạng | Giữ hàng tổng kết theo ngày và tên cố định. Đo khả năng đọc số nhỏ khi tăng cỡ chữ, kiểm tra biểu đồ không chỉ dựa vào màu. |
| Bạn bè, chat, nhóm, Combat | Friends có hàng tối thiểu 68 dp. Chat dùng KeyboardAvoidingView và inset. Party bù đáy, Combat Session chuyển bố cục gọn khi rộng dưới 800 hoặc cao dưới 380. Kiểm tra bàn phím, tin dài, modal và xoay về dọc. |
| Cài đặt, giới thiệu, cập nhật | Giữ lựa chọn sáng/tối có trạng thái được chọn và thử lưu lại. Đo khả năng tìm đổi tài khoản, cập nhật và nhận biết hành động nguy hiểm. |

## Phạm vi và độ tin cậy

Quét tự động 832 tệp mã, cấu hình, test và tài liệu trong phạm vi dự án ứng dụng, gồm 29 tệp app (có layout và QA), 108 components, 90 features, 32 hooks, 43 services và 76 utils. Đọc sâu các màn và style dẫn chứng ở trên. Không đọc thủ công từng dòng của 832 tệp. Không tính bản web độc lập, tệp .web riêng, bí mật, dependency cài sẵn và đầu ra build. Các route QA không được tính là màn sản phẩm.

Đã chạy 15 bộ Jest, 215 kiểm tra đạt. Các test gồm navigation, profile, night market, popup, match detail, battle pass, party, lọc gallery, theme và ownership. Chúng không đo toàn bộ layout native hoặc giọng đọc. Bằng chứng tại ~/.codex/artifacts/vshop-layout-review/inventory.json và native-tests.log.

Skill dùng ở phạm vi người dùng gồm ui-ux-pro-max và mobile-accessibility theo SHA trong markdown/UI_UX_SKILL_MANIFEST.md, cùng expo-native-ui từ expo/skills. Không đưa skill vào app.

## Ma trận xác minh điện thoại đề xuất

- Android dọc 320 × 640, 360 × 800, 412 × 915 dp. iPhone 375 × 667 và 390 × 844 pt. Thử sáng/tối, tiếng Việt, cỡ chữ mặc định, 130% và 200% hoặc mức trợ năng tương đương.
- Kiểm tra từng màn có dữ liệu, trống, lỗi có thể thử lại và thiếu ảnh. Đo vùng chạm, thứ tự TalkBack/VoiceOver và khả năng tiếp cận mục cuối khi bàn phím mở.
- Combat Session ngang với chiều cao dưới 380 dp. Thoát về dọc và kiểm tra safe area, thanh tab và trạng thái trước đó.
