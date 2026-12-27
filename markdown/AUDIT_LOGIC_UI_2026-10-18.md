# Rà soát logic và UI VShop — 2026-10-18

> Follow-up: người dùng đã yêu cầu sửa trực tiếp, giữ UI hiện tại. Bản sửa và
> regression đang được xác minh theo
> [plan triển khai](plans/2026-10-18-logic-ui-corrections.md). Các kết quả FAIL và
> mô tả lỗi bên dưới là **baseline trước sửa**, được giữ làm bằng chứng audit.

## Follow-up sửa lỗi — source/build PASS

Đã sửa 11 finding chính với regression: hydration/retry, roster/party ownership,
self echo, Back, freshness, deadline, refresh catalogue, Wishlist accessibility
và update recovery/version check. Review bổ sung sửa đường lỗi preference region,
headless Wishlist khi chưa hydrate account và cleanup recovery marker.
Màu/motion token, runtime/style Profile và bố cục/card chính giữ nguyên; Gallery
chỉ thêm Back vào intro và header màn phụ dùng nút Back cùng design hiện tại.

- pnpm11.24.0 `pnpm run check`: **PASS / exit0**.
- TypeScript strict và ESLint0 warning: **PASS**.
- Jest: **235/235 suite, 3.203/3.203 test PASS**.
- Audit policy: **PASS**, 7 advisory transitive có rationale hoặc patch hash đã
  xác minh. Bốn dependency đã lên bản vá; sprintf dùng patch có test/hash; không
  thêm allowlist để bỏ advisory mới. Report lỗi/thiếu schema không được coi là sạch.
- Android export/budget: tổng9,22/12MiB; Hermes7,92/8MiB;
  asset lớn nhất0,92/1,5MiB; output tạm đã được dọn.
- Coverage: statements79,16%, branches73,01%, functions76,10%, lines80,22%;
  chưa đạt80% trên mọi metric toàn ứng dụng.
- Log: `~/.codex/artifacts/vshop-logic-ui-fixes-20261018/final-check.log`.

Chưa commit/release hoặc kiểm thử thiết bị thật. Device Back/TalkBack/font lớn
và tương tác mới nhất vẫn pending trong plan; các note route mission cũ là mục
theo dõi riêng, không được tuyên bố đã tích hợp dữ liệu mission thật.

## Phạm vi và kết luận

Rà soát checkout hiện tại, gồm thay đổi chưa commit và các file Battle Pass mới.
Đã đọc các luồng route/navigation, auth/session/storage, HTTP/API, cache/sync,
Store/ownership, Profile/loadout, matches/archive, combat/party/chat, catalogue,
UI primitives/motion, native glass boundary và cấu hình build/CI. Assets nhị phân,
dependency, backup và output build không được coi là source ứng dụng cần đọc từng file.

Kiến trúc chính phù hợp: route điều phối UI → component/store/hook → service →
HTTP client → Riot hoặc API metadata công khai. Ví dụ mở Shop lấy phiên từ
Zustand, service gọi storefront, parser chuyển response thành card và cache cho
UI. Những điểm cần sửa tập trung vào quyền sở hữu kết quả bất đồng bộ, phục hồi
lỗi và điều hướng; chưa có cơ sở để yêu cầu viết lại kiến trúc hoặc đổi toàn bộ thiết kế.

Hiện chưa đạt điều kiện bàn giao theo `AGENTS.md`: test và dependency audit còn lỗi.
Không sửa runtime code, test, dependency, lockfile hoặc thay đổi đang có của người dùng.
File này là báo cáo mới duy nhất của đợt rà soát.

## Kết quả kiểm tra hiện tại

Kết quả chốt bằng pnpm **11.24.0**, đúng `packageManager`. Launcher mặc định của
môi trường là 11.25.0; sau lượt đầu đã chạy lại toàn bộ check bằng binary 11.24.0
và đưa launcher tương ứng vào PATH cho các script con.

| Kiểm tra | Kết quả |
| --- | --- |
| TypeScript strict | PASS |
| ESLint `--max-warnings=0` | PASS |
| `pnpm run check` | FAIL ở Jest; các bước sau trong chuỗi không tự chạy |
| Jest đầy đủ | 218 suite PASS, 6 FAIL; 3.056 test PASS, 25 FAIL; tổng 224 suite / 3.081 test |
| Coverage toàn tập source được cấu hình | statements 75,38%; branches 70,79%; functions 71,85%; lines 75,96% |
| `pnpm run audit:prod` chạy riêng | FAIL: 5 advisory chưa được policy chấp nhận |
| `pnpm run check:android` chạy riêng | PASS; script thực hiện Expo Android export và bundle budget |
| Android export | tổng 9,19/12 MiB; JS/Hermes 7,88/8 MiB; asset lớn nhất 0,92/1,5 MiB |
| Output export tạm | được script tự dọn; đã kiểm tra lại đường dẫn không còn |
| `git diff --check` | PASS; chỉ có thông báo chuẩn hóa CRLF của Git |

Log kiểm tra được giữ ngoài repository, tại
`%TEMP%/vshop-pnpm-audit-*/`:
`check.log`, `android-export.log`, `audit-prod.log`, `audit-prod.json`.
Đây là đường dẫn tạm trên máy hiện tại, không phải artifact lâu dài trong Git.

### Những suite đang lỗi

| Suite | Bằng chứng lỗi hiện tại |
| --- | --- |
| `stateful-icon-pairs.test.tsx` | import Shop → ownership hook → Profile cache → storage làm Jest nạp AsyncStorage native chưa được mock; suite không chạy được |
| `profile-header-text-fit.test.tsx` | expectation width 144 nhưng source trả 177; `minWidth` region được kỳ vọng nhưng không có ở node đang kiểm tra |
| `compact-profile-skin-card.test.tsx` | cache ID kỳ vọng `display`, source dùng `profile-card-v2`; còn các expectation hình học cũ |
| `profile-collection-image-delivery.test.tsx` | cache key kỳ vọng `display`, source dùng `profile-card-v2` |
| `profile-unified-glass.test.tsx` | tỷ lệ diện tích và cỡ chữ khác acceptance cũ trong test |
| `architecture-boundaries.test.ts` | `ProfileSegmentedControl.tsx` 183 dòng vượt budget 180 |

Cần đối chiếu thay đổi Profile với thiết kế/acceptance đang được duyệt trước khi
cập nhật expectation. Không thể kết luận mọi mismatch là UI bị hỏng; cũng không
nên chỉ nới test để biến check thành xanh. Phần mock ownership/storage cần giữ
test độc lập khỏi native module thật.

### Dependency audit

Các đường dẫn dependency được registry trả về chủ yếu đi qua Expo/Metro/CLI,
Jest hoặc devtools. Kết quả dưới đây chứng minh policy hiện tại FAIL; chưa chứng
minh có đường khai thác trong APK production.

| Package đang cài | Mức registry | Advisory | Bản vá theo advisory |
| --- | --- | --- | --- |
| `shell-quote@1.9.0` | critical | [GHSA-pqg4-j6r4-53mv](https://github.com/advisories/GHSA-pqg4-j6r4-53mv) | 1.11.0 |
| `source-map-js@1.2.1` | high | [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) | 1.2.2 |
| `compression@1.7.4` | high | [GHSA-vc2v-76pw-4v95](https://github.com/advisories/GHSA-vc2v-76pw-4v95) | 1.8.2 |
| `joi@17.13.7` | moderate | [GHSA-wr44-6hxh-3jwq](https://github.com/advisories/GHSA-wr44-6hxh-3jwq) | 17.13.8 cho nhánh 17 |
| `sprintf-js@1.0.3` | moderate | [GHSA-hp3w-g68c-fv3c](https://github.com/advisories/GHSA-hp3w-g68c-fv3c) | registry chưa cung cấp |

Đã đối chiếu các trang advisory công khai. Override `shell-quote` và `joi` trong
`pnpm-workspace.yaml` đang giữ version nằm trong khoảng ảnh hưởng. Cần kiểm tra
tương thích, cập nhật dependency/override và lockfile cho các bản vá dùng được;
trường hợp chưa có bản vá cần đánh giá đường sử dụng cụ thể. Không thêm allowlist
chỉ để bỏ lỗi. Advisory `braces` cũ đã qua kiểm tra patch của policy trong lượt này.

## Các vấn đề cần sửa

P1: ưu tiên cao vì có thể chặn sử dụng hoặc làm lẫn phiên/phòng chat.
P2: lỗi hành vi có điều kiện cụ thể, nên xử lý tiếp sau P1.

### 1. P1 — Lỗi đọc storage làm startup kẹt Loading

- Vị trí: [useUserStore.ts](../hooks/useUserStore.ts#L63), dòng 63–65;
  [useAccountStore.ts](../hooks/useAccountStore.ts#L132), dòng 132–134;
  [root layout](../app/_layout.tsx#L383), dòng 383.
- Khi JSON lưu trên máy hỏng hoặc storage đọc thất bại, callback Zustand nhận
  `state = undefined`; `state?.setHydrated(true)` không chạy. Root đợi hai cờ
  hydration nên không bootstrap. Nút Retry chỉ resolve vòng recovery đã khởi tạo,
  không đọc lại storage trong nhánh này.
- Đã tái hiện ngoại tuyến bằng hai store hiện tại, Zustand thật và storage trả
  `"{broken-json"`: cả `hydrated` lẫn `persist.hasHydrated()` đều giữ `false`.
- Hướng sửa: có trạng thái kết thúc hydration kèm lỗi phục hồi; Retry gọi lại
  hydration. Cho phép sửa/xóa đúng bản ghi hỏng có chủ đích, giữ bản ghi còn dùng
  được. Test cả malformed JSON và read rejection, không ghi secret vào log.

### 2. P1 — Join party cũ có thể chọn lại phòng chat cũ

- Vị trí: [chat-service.ts](../utils/chat-service.ts#L800), dòng 800–819;
  [PartyChatPanel.tsx](../features/party/PartyChatPanel.tsx#L357), dòng 357–359.
- Hai lần join khác party chạy đồng thời. Response MUC token cũ hoàn tất sau sẽ
  dùng socket toàn cục rồi ghi `partyChatRoom` trở lại phòng cũ. Hàm gửi đọc chính
  room toàn cục này, tạo nguy cơ gửi nhầm nhóm.
- Đã tái hiện bằng source thật và XMPP/API giả: new-party chọn `new-room`, rồi
  old-party resolve khiến room thành `old-room`; thứ tự join là new → old.
- Hướng sửa: gắn request với party hiện tại, client, account và generation; kiểm
  tra sau mọi `await`, trước join và publication. Composer chỉ gửi vào room đã
  xác nhận thuộc party hiện tại. Test resolve đảo thứ tự và đổi account giữa join.

### 3. P1 — Tên bạn bè tài khoản cũ ghi vào tài khoản mới

- Vị trí: [chat-service.ts](../utils/chat-service.ts#L684), dòng 684–691.
- `resolveRosterNames()` chờ API rồi ghi vào store mà không kiểm tra connection
  còn sở hữu request. Khác các callback socket, resolver này thiếu guard phiên.
  `updateFriendNames()` còn có thể tạo entry mới nên reset roster chưa đủ.
- Đã tái hiện: lookup A đang chờ → disconnect/switch B → response A về → roster
  B chứa `a-only-friend` từ A.
- Hướng sửa: capture client/connection/account/generation và chỉ publish/retry
  khi còn hiện hành. Thêm regression deferred promise cho switch/logout.

### 4. P1 — Màn phụ thiếu nút quay lại trong ứng dụng

- Vị trí: [LiquidNavigationShell.tsx](../features/navigation/LiquidNavigationShell.tsx#L140),
  dòng 140–145; [authenticated layout](../app/(authenticated)/_layout.tsx#L105).
- Mở More → Equip/Accessories/Agent/Battle Pass chuyển sang sibling Tab và ẩn
  bottom bar. Header không được truyền `back` hay `headerLeft`; Header cài tại
  `node_modules/expo-router/build/react-navigation/elements/Header/Header.js`
  chỉ tạo Back mặc định khi có `back`. Header Stack cha cũng bị ẩn.
- Gallery còn tắt header và không có Back riêng. Android có System Back; iOS
  không có đường quay lại rõ ràng bằng giao diện hiện tại. Swipe pop của Stack
  không thay thế lịch sử giữa các Tab ngang cấp.
- Xác nhận bằng source và implementation dependency đang cài; chưa replay iOS.
- Hướng sửa: điều phối màn phụ bằng Stack hoặc thêm Back sử dụng history hiện
  có, có fallback khi mở deep link. Test nhấn Back thật từ mọi shortcut; test
  navigation hiện mock Header thành null nên không bao phủ nút này.

### 5. P2 — Fetch shop/ví thất bại vẫn bị đóng dấu fresh

- Vị trí: [auth-session.ts](../utils/auth-session.ts#L258), dòng 258–285;
  [data-sync.ts](../utils/data-sync.ts#L201), dòng 201.
- Build session bắt lỗi shop/ví và giữ seed/default, nhưng sync luôn đánh dấu
  hai nguồn đã fetch thành công. Refresh nền sau đó bỏ qua retry theo TTL.
- Đã tái hiện với ba module thật và API giả trả lỗi tạm thời: sync resolve,
  timestamp mới, `fullBackgroundSync()` tiếp theo không gọi lại shop/ví.
- Hướng sửa: trả outcome theo nguồn, giữ cache tốt nhưng chỉ stamp nguồn đã tải
  thành công. Thêm test tích hợp thay vì mock toàn bộ `buildAuthenticatedUser`.

### 6. P2 — Đồng hồ shop bị kéo dài khi mở lại màn hình

- Vị trí: [accessories.tsx](../app/(authenticated)/accessories.tsx#L55), dòng 55–60;
  [storefront-parser.ts](../services/riot/storefront-parser.ts#L330), dòng 330–344.
- Parser lưu duration, screen tính deadline bằng thời điểm mount + duration
  cache. Tải lúc 10:00 còn hai giờ; mở Accessories lúc 10:30 vẫn được báo còn hai
  giờ thay vì một giờ rưỡi. Màn phụ bị unmount khi blur nên mở lại lại cộng thêm.
- Shop/Night Market/Bundle cũng có mẫu tính tương tự. `useMemo` chỉ giữ mốc qua
  rerender của cùng instance, không giữ đúng thời gian qua remount/restart.
- Hướng sửa: lưu deadline tuyệt đối hoặc fetchedAt cùng duration ở lúc nhận
  storefront; dùng cùng mốc cho mọi màn. Test tiến fake clock, remount và hydrate
  cache; test countdown hiện tại chỉ chứng minh mốc ổn định trong cùng instance.

### 7. P2 — Refresh thư viện không làm mới dữ liệu đang xem

- Vị trí: [gallery.tsx](../app/(authenticated)/gallery.tsx#L67), dòng 67;
  [agent.tsx](../app/(authenticated)/agent.tsx#L46), dòng 46;
  [equip.tsx](../app/(authenticated)/equip.tsx#L51), dòng 51–75;
  [app-sync.ts](../utils/app-sync.ts#L257), dòng 257–273.
- Gesture gọi full background sync chỉ tải shop/balances và matches. Metadata
  skin/agent/equipment không được tải lại. Agent chụp dữ liệu một lần; Equip còn
  memo sectionData với `[]`, nên refresh cũng không xây lại catalogue.
- Khi catalogue rỗng/cũ, spinner chạy rồi người dùng vẫn thấy dữ liệu cũ/rỗng.
- Hướng sửa: refresh public metadata qua service hiện có, cung cấp revision hoặc
  subscription để màn dựng lại dữ liệu; giữ nội dung cũ khi mạng lỗi. Test refresh
  làm đổi chính item đang hiển thị, không chỉ assert callback được gọi.

### 8. P2 — Một tin party chat có thể hiển thị thành hai tin

- Vị trí: [chat-service.ts](../utils/chat-service.ts#L457), dòng 457–465 và 843–848;
  [chat-store.ts](../utils/chat-store.ts#L231), dòng 231–241.
- Tin optimistic và self echo được gán hai ID ngẫu nhiên khác nhau. Cả hai là
  `from: "me"`; store cố ý bỏ dedup theo body cho outgoing nên giữ cả hai.
- Đã tái hiện ngoại tuyến: một send + một callback echo → hai bubble cùng nội dung.
- Hướng sửa: dùng ID gửi được giữ tới echo hoặc reconcile từng optimistic entry.
  Phải giữ đúng hai tin nếu người dùng thực sự gửi cùng nội dung hai lần.

### 9. P2 — Wishlist thiếu thao tác cho screen reader

- Vị trí: [SkinShowcaseCard.tsx](../components/SkinShowcaseCard.tsx#L186),
  dòng 186–199 và 213–216.
- Favorite chỉ được toggle khi nhận hai `onPress` trong 220 ms. TalkBack/VoiceOver
  double-tap là một activation, dẫn tới preview; card không có nút yêu thích hoặc
  `accessibilityActions` được đặt tên. Trạng thái đã lưu cũng chưa được đọc ra.
- Hướng sửa: thêm nút hoặc accessibility action rõ ràng, label và trạng thái đã
  lưu; giữ double-tap như shortcut nếu cần. Test action bằng source rồi replay
  TalkBack/VoiceOver. Chưa coi audit source là bằng chứng thiết bị trợ năng.

### 10. P2 — Recovery update bị kẹt khi ghi storage thất bại

- Vị trí: [recovery-update.ts](../utils/recovery-update.ts#L188), dòng 188–195 và 207–209;
  [useRecoveryUpdate.ts](../hooks/useRecoveryUpdate.ts#L24), dòng 24–33.
- Storage write/remove nằm ngoài nhánh bắt lỗi. Nếu reject sau khi publish
  `downloading`, hook chỉ dọn runningRef trong finally và không đổi UI sang error.
  Button tiếp tục disabled vì state đang busy; Promise handler cũng reject.
- Đã tái hiện `runRecoveryUpdate` thật với storage giả reject: state tuần tự
  `checking → downloading`, sau đó rejection, không có error state.
- Hướng sửa: bao toàn bộ operation/storage bằng catch chuyển state hữu hạn;
  quy định retry khi không ghi được marker. Test cả setItem và removeItem reject.

### 11. P2 — Kiểm tra update báo đã mới nhất khi không kiểm tra được

- Vị trí: [app-update.ts](../utils/app-update.ts#L251), nhánh bắt lỗi GitHub và
  kết quả mặc định `up-to-date` ở cuối `checkForAppUpdate`.
- Với native build không bật OTA, GitHub request lỗi sẽ bị bỏ qua và hàm vẫn trả
  `up-to-date` dù không biết latestVersion. Điều tương tự xảy ra khi chỉ kiểm tra
  được OTA tương thích nhưng không truy cập được nguồn native release.
- Đã tái hiện hàm thật với Android production/OTA disabled và HTTP giả offline:
  `{ kind: "up-to-date", latestVersion: undefined }`.
- Hướng sửa: giữ trạng thái kiểm tra từng nguồn; nếu không có bằng chứng xác định
  native version thì báo chưa kiểm tra được hoặc lỗi, cho phép retry.

## Các điểm theo dõi thêm

- `contracts.tsx:151` hard-code tiến độ mission bằng 0. Route cũ này chưa có
  shortcut trong More, nhưng nếu vẫn hỗ trợ deep link thì cần hiển thị unavailable
  hoặc đối chiếu progress/mission definition đúng thay vì luôn vẽ 0%.
- `profile-cache.ts` có thể trả object với `updatedAt = 0` khi các nguồn đều lỗi;
  `data-sync.ts:220` chỉ kiểm tra object có tồn tại. Cần xác định tiêu chí dữ liệu
  Profile tối thiểu dùng được trước khi coi startup thành công. Đây là điểm
  source cần test tích hợp thêm, không nâng thành finding đã tái hiện trong app.
- JS/Hermes đang còn khoảng 0,12 MiB dưới budget; không tự tăng budget khi thêm
  feature. Đây là headroom build, không phải số đo tốc độ hay bộ nhớ thiết bị.

## Thứ tự xử lý đề xuất

1. Sửa hydration và hai race chat; thêm regression từ các chuỗi resolve đã tái hiện.
2. Bổ sung đường Back cho màn phụ và test từ shortcut/deep link.
3. Sửa freshness, deadline tuyệt đối và refresh đúng metadata.
4. Sửa echo reconciliation, wishlist accessibility và recovery/update error state.
5. Đối chiếu acceptance Profile, sửa các suite lỗi và xử lý dependency advisories.
6. Chạy lại check/export; replay startup, đổi account/party và UI trên thiết bị
   được người dùng cho phép, với test account phù hợp cho thao tác làm thay đổi dữ liệu.

## Giới hạn bằng chứng

Các tái hiện race/storage/update dùng source thật nhưng transport và dữ liệu giả
ngoại tuyến. Không gửi chat, mua, equip, queue, lock agent hoặc thay đổi tài khoản
Riot thật. Không chạy app trên thiết bị thật trong đợt này. Vì vậy chưa xác nhận
font lớn/màn nhỏ, TalkBack/VoiceOver, tương tác native mới nhất hoặc FPS/jank.
Kết quả export PASS chỉ chứng minh bundle xuất được và đạt budget.
