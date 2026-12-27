# Signal native — sáng và tối

Yêu cầu: áp dụng phong cách Signal đã duyệt từ prototype vào VShop thật, với hai theme sáng/tối. Đây là thay đổi giao diện; giữ route, dữ liệu, quyền sở hữu, refresh, Back, state của tab và nghiệp vụ hiện tại.

## Brief / hợp đồng thiết kế

- Người dùng kiểm tra shop, bộ sưu tập, hồ sơ và trận đấu hằng ngày. Ưu tiên ảnh vật phẩm, tên, giá, trạng thái và thao tác đang có.
- Technical editorial / Swiss industrial: nền ngà hoặc mực, chữ tương phản, nhấn cam có tiết chế, viền mảnh, góc gọn và typography rõ phân cấp. Không đưa bố cục marketing của web demo vào ứng dụng.
- Theme sáng mặc định để giữ trải nghiệm khởi động quen thuộc. Cài đặt có hai lựa chọn Sáng/Tối, cập nhật ngay và lưu qua AsyncStorage; thay theme không remount navigator, mất bộ lọc hay gọi API.
- Tất cả chrome, card, popup, loading/empty/error, profile và match chuyển theo theme. Màu ảnh/vật phẩm, đội và trạng thái vẫn mang đúng ý nghĩa.
- Màu/shape nằm trong DesignSystem; theme-value cache tạo đúng hai bản bất biến, hook subscribe mode thay cho mutable global colors. Không thêm dependency.
- Native touch target >=44dp; role/state chọn theme; Reduce Motion giữ nguyên. Kiểm tra màn hẹp 320/390px, web 1440px với app viewport hiện có; không thay giới hạn app bằng layout desktop demo.

## Các trạng thái cần giữ

| Trạng thái | Phản hồi / đường tiếp theo |
|---|---|
| Loading | Skeleton và text đọc được trong cả hai theme; bootstrap hiện có |
| Empty | Giữ mô tả và nút reset/refresh hiện tại |
| Error | Không xóa cache; giữ retry; lưu theme thất bại có phản hồi |
| Partial | Dữ liệu/ảnh thiếu có fallback giữ kích thước |
| Success | Theme áp dụng ngay, dấu chọn rõ, lưu thành công |
| Permission | Luồng đăng nhập và quyền thông báo hiện có; QA không dùng tài khoản thật |

## Thực hiện / bằng chứng

- [x] Token sáng/tối và kiểm thử contrast.
- [x] Store theme: hydrate hợp lệ, không ghi đè lựa chọn mới bằng read cũ, serialize write, phục hồi lỗi.
- [x] Migrate mọi consumer style/token sang hook phản ứng theo theme; giữ identity của navigation/state.
- [x] Cài đặt + Paper/navigation/system chrome; i18n Việt/Anh.
- [x] Hoàn thiện Signal card/button/title; profile/match đồng bộ.
- [x] Kiểm tra render, đổi theme, reload, điều hướng, keyboard, loading/empty/error/partial trên web fixture không có tài khoản.
- [x] Chạy `pnpm run check`: typecheck, ESLint và toàn bộ test đạt; audit dependency chặn gate tổng (chi tiết dưới).
- [x] Chạy riêng `pnpm run check:android`: export/budget đạt, output tạm đã được script dọn.
- [ ] Native TalkBack/VoiceOver, font scaling và tương tác trên thiết bị: chỉ xác nhận nếu có bằng chứng trực tiếp.

Artifact kiểm thử để ngoài repo; không commit tài khoản, log, build hay screenshot có dữ liệu cá nhân.

## Kết quả xác minh — 2026-11-13

- pnpm 11.24.0 đúng packageManager. TypeScript strict và ESLint --max-warnings=0 đạt.
- Jest: **241 suites / 3.266 tests đạt**; gồm persistence/race/retry, giữ state khi chuyển theme, contrast semantic >=4.5:1, optical backend chỉ opt-in và policy DEV handoff.
- Chrome/Playwright: **43 kiểm tra đạt**, không có pageerror. Viewport 320×740, 390×844, 1440×1000; cả sáng/tối không tràn ngang, hai nút theme >=44px. Space/mũi tên đổi lựa chọn, focus outline 2px; reload giữ theme, chuyển theme giữ filter. Storage failure có thông báo và retry phục hồi.
- Popup skin, profile/history ở hai mode và Back về preview hoạt động. Đã sửa startup handoff chỉ trong DEV khi browser Back công bố đường dẫn cũ trước đường dẫn thật; production authentication giữ nguyên policy.
- Trạng thái loading/empty/error/partial được render cả hai mode; reduced motion được bật trong browser QA. Các ảnh đã xem trực tiếp, bao gồm màn 320px, web rộng, popup, hồ sơ, lịch sử và lỗi lưu.
- Browser QA dùng dữ liệu mẫu, chặn mọi HTTP ngoài localhost; lịch sử/hồ sơ có ảnh từ media.valorant-api.com bị chặn và hiện fallback. Không dùng phiên Riot, không mua/equip/queue hay gửi tin nhắn thật.
- Android export production đạt: **9,50 MiB / 12 MiB**, JS/Hermes **7,95 MiB / 8 MiB**, asset lớn nhất **0,92 MiB / 1,50 MiB**. Thư mục android-check-9tiuPt đã dọn. Đây là export, chưa build/cài APK mới.
- **Gate tổng chưa đạt:** audit:prod phát hiện 23 advisory moderate/high ngoài allowlist trong dependency hiện có (zod, fast-uri, qs, decode-uri-component, follow-redirects, joi, glob, node-forge, minimatch). Không thêm dependency, không nới allowlist hoặc che lỗi.
- Chưa xác minh TalkBack/VoiceOver, font scale, bàn phím và hiệu năng trên thiết bị vật lý; không coi web/export là bằng chứng cho các mục này.

Artifact máy hiện tại: ~/.codex/artifacts/vshop-signal-native-20261113/

- browser-qa.json: 43 kết quả và danh sách ảnh.
- design-evidence.json: hợp đồng và các trạng thái đã render, phạm vi browser rõ ràng.
- check-final.log: source checks đạt và audit gate thất bại.
- android-export-final.log: export và budget.

Mở bản xem component thật: chạy `pnpm start --web --port 8088`, vào http://127.0.0.1:8088/ui-qa?demo=1&appearance=1. Trong ứng dụng: Cài đặt → Giao diện → Signal Sáng / Signal Tối.
