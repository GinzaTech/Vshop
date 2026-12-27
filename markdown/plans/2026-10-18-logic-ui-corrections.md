# Sửa logic và hành vi UI, giữ thiết kế hiện tại

**Trạng thái:** active — source/build hoàn tất; acceptance thiết bị còn pending.

**Mục tiêu:** Khắc phục lỗi trong `AUDIT_LOGIC_UI_2026-10-18.md` mà giữ thiết kế
đang có: card, typography, màu/radius, kích thước, glass/navigation, motion,
preview và bố cục Profile/Store. Không release, đổi native version hoặc commit.

**Nguồn chuẩn:** `AGENTS.md`, `BUILD_DESIGN_SYSTEM.md`, `constants/DesignSystem.ts`,
`constants/Motion.ts`, `markdown/UI_UX_WORKFLOW.md` và source hiện tại gồm thay đổi
chưa commit. Các test Profile cũ được đối chiếu với source/plan thiết kế hiện tại;
không đổi UI để khớp expectation lỗi thời, không nới gate để che lỗi.

## Baseline và giới hạn

- Audit: 11 lỗi cụ thể; đã tái hiện ngoại tuyến lỗi storage, freshness, chat và update.
- pnpm 11.24.0: typecheck/lint PASS; Jest 6 suite/25 test FAIL; audit FAIL;
  Android export PASS 9,19 MiB tổng, 7,88 MiB Hermes.
- Worktree đã có nhiều thay đổi của người dùng; giữ nguyên mọi phần không thuộc fix.
- Device screenshot/interaction/TalkBack/FPS chưa có; source/export không thay thế.

## Acceptance criteria

- [x] Hydration thất bại chuyển sang recovery hữu hạn; Retry đọc lại storage,
  không tự xóa dữ liệu đăng nhập còn tốt vì lỗi I/O tạm thời.
- [x] Kết quả chat cũ không ghi vào account/party mới; gửi dùng room đã xác nhận.
- [x] Self echo khớp tin optimistic, giữ hai tin thật có cùng body.
- [x] Màn phụ có Back và fallback deep link; giữ retained primary scenes,
  layout, glass, transition và Reduce Motion hiện tại.
- [x] Shop/ví chỉ fresh khi tải thành công; cache lỗi không bị xóa.
- [x] Countdown dùng mốc hết hạn lúc nhận dữ liệu, giữ đúng qua remount/cache.
- [x] Refresh Gallery/Agent/Equip tải metadata thật và dựng lại dữ liệu đang xem;
  có dedup/race guard, giữ cache khi một nguồn lỗi.
- [x] Wishlist có accessibility action/tình trạng đã lưu, giữ preview/double tap.
- [x] Recovery/update luôn kết thúc hữu hạn; không báo mới nhất khi không xác minh được.
- [x] Typecheck/lint/test/audit/export đạt; output tạm được dọn.
- [ ] Kiểm chứng thiết bị cho Back, TalkBack, refresh, small screen/font lớn:
  giữ pending nếu chưa có bằng chứng; không đánh dấu plan done chỉ từ source.

## File ownership và kiểm thử RED → GREEN

| Nhóm | Ownership | Regression dự kiến |
| --- | --- | --- |
| Session | useUserStore/useAccountStore, root layout, auth-session/data-sync và test | JSON/I/O lỗi, retry, fetch từng nguồn thất bại |
| Chat | chat-service/chat-store/XMPP, PartyChatPanel và test | đổi account/party khi promise chậm, self echo, gửi lặp hợp lệ |
| UI hành vi | LiquidNavigationShell/authenticated layout, SkinShowcaseCard, catalogue screens/hooks/assets và test | Back/deep link, action AT, metadata refresh cập nhật item |
| Timer/update/gates | storefront parser/types/countdown consumers, recovery/app-update, dependency policy, test cũ và docs | fake clock/remount, storage reject, offline version, suite baseline |

Mỗi nhóm viết regression, chạy RED do chính lỗi cần sửa, triển khai tối thiểu,
chạy targeted GREEN. Evidence nằm ngoài repo hoặc ghi tóm tắt dưới đây. Không tạo
checkpoint commit khi baseline/gate còn đỏ; giữ thay đổi reviewable trong worktree.

## Verification

- pnpm 11.24.0, Jest targeted theo ownership; strict TypeScript và ESLint không warning.
- Full `pnpm run check`; lệnh đã bao gồm Android Expo export/budget và tự dọn output.
- Native/account mutations chỉ dùng transport giả trong test; không gửi chat,
  equip, queue, purchase hoặc party action lên tài khoản thật.
- Review diff cuối: giữ token/layout hiện tại, không secret/log/artifact build.

## Risks và rollback

- Scope async liên module: kiểm tra generation/client/owner sau await, không chỉ
  khi bắt đầu; giữ dữ liệu phiên mới nhất.
- Legacy timer cache không có fetchedAt: không cộng duration cũ vào thời gian mở
  app; yêu cầu refresh hoặc hiển thị hết hạn/chưa rõ một cách bảo thủ.
- Dependency không có bản vá: đánh giá đường sử dụng và patch cục bộ có test nếu
  cần, không mở rộng allowlist để biến check thành xanh.
- Rollback từng nhóm bằng patch có phạm vi sau review; không reset/clean worktree.

## Evidence và completion audit

- [x] RED/GREEN từng nhóm được ghi nhận.
- [x] Full source/build gate đạt, diff được review.
- [x] README/CHANGELOG/kiến trúc được cập nhật theo hành vi đã sửa.
- [ ] Device acceptance có evidence; nếu chưa có giữ plan active và ghi giới hạn.

### RED → GREEN theo nhóm

| Nhóm | RED trước sửa | Test GREEN và evidence source |
| --- | --- | --- |
| Session/storage | 9 regression thất bại: hydration, freshness, profile rỗng | `session-hydration-recovery`, `auth-session`, `data-sync`, `loading-screen`; retry không ghi đè bản chưa đọc |
| Region/headless | region 5 lỗi; 3 store headless hydrate chưa thành công vẫn chạy | `startup-region`, `wishlist-recovery`; region I/O không đẩy nhầm setup, headless không renew khi account chưa đọc |
| Chat | 7 regression đầu thất bại, thêm A→B→A, echo đổi ID và rời party khi join pending | `chat-service-ownership`, `party-chat-ownership`, `xmpp-party-message`; giữ hai send thật, bỏ result cũ, reset loading đúng owner |
| UI/catalogue | 6 lỗi đầu: Back, action AT, metadata list; thêm cold-load/language races | `liquid-navigation-scenes`, `catalogue-refresh`, `catalogue-screens-refresh`, `skin-preview-commerce`; 8 suite/178 test mục tiêu PASS |
| Timer | remount khởi động lại 120s, legacy cache dựng deadline giả; receipt chờ sibling | `accessories-countdown`, `storefront-parser`, `storefront-deadlines`, `app-sync`, `auth-session`, `bundle-card` |
| Update | storage get/set/remove reject, cleanup reject, offline bị báo up-to-date | `recovery-update`, `recovery-update-ui`, `app-update`; error hữu hạn và retry được |
| Dependency/gate | sprintf precision gây RangeError; thiếu validator report | `sprintf-security`, `audit-response`, `braces-security`; bounded precision/hash, không coi error JSON là audit sạch |

Các suite mục tiêu chạy bằng `pnpm exec jest --runInBand --runTestsByPath ...`.
Test baseline Profile được đối chiếu với source hiện hành (label một dòng,
badge tách ảnh, minHeight96, cache key `profile-card-v2`) và giữ geometry/hitbox,
callback, material, motion. `stateful-icon-pairs` bổ sung mock ownership; budget
180 dòng giữ nguyên, chỉ rút block comment của `ProfileSegmentedControl`.

Review tích hợp độc lập xác nhận `DesignSystem`, `Motion`, runtime/style Profile
không đổi; Gallery chỉ thêm Back vào vùng intro, các màn phụ dùng header sẵn có.
LoadingScreen chỉ thêm lời giải thích lỗi storage bằng composition/style cũ.

Full source gate cuối (pnpm11.24.0, code đã đóng băng): TypeScript strict,
ESLint0 warning và **235/235 suite, 3.203/3.203 test PASS**; audit policy PASS với
7 advisory transitive có rationale/patch verification. Coverage statements79,16%,
branches73,01%, functions76,10%, lines80,22%; không tuyên bố đạt80% toàn bộ metric.
`pnpm run check` kết thúc exit0, gồm Android Expo export/budget:
tổng9,22/12MiB, JS/Hermes7,92/8MiB, asset lớn nhất0,92/1,5MiB.
Output `.codex-tmp/android-check-K03bns` đã được dọn và kiểm tra không còn.
Log cuối được giữ ngoài repository tại
`~/.codex/artifacts/vshop-logic-ui-fixes-20261018/final-check.log`.

Không tạo commit/release. `git diff --check` PASS; không thêm `any`, disable rule
hoặc raw hex trong các dòng TypeScript mới của diff. Review preservation xác nhận
token/motion và runtime/style Profile không bị sửa. Plan giữ active vì chưa có
device Back/TalkBack/font lớn/interaction; không suy ra các kết quả đó từ test/export.
