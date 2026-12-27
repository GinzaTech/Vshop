# VShop Signal — interactive web theme

Chạy tại root với đúng phiên bản pnpm trong `packageManager`:

```powershell
pnpm run web:theme
```

Mở <http://127.0.0.1:4173>. Server chỉ bind loopback. Có thể chọn cổng khác bằng
`PORT`; Ctrl+C dừng server. Không cần Expo, Riot account hoặc cài thêm dependency.
TypeScript được chuyển sang browser ESM trong bộ nhớ; không tạo output build.

## Nội dung

- **Store:** featured Kuronami, bốn ưu đãi mẫu, đồng hồ đếm ngược, wishlist.
- **Bundles:** bộ Kuronami năm vật phẩm và chi tiết từng thiết kế.
- **Night Market:** mở từng thẻ hoặc cả sáu, giá sau giảm nhất quán với inspector.
- **Profile:** KONA#DEV, thống kê/biểu đồ, chọn trang bị cho hồ sơ mẫu.
- **Collection:** tìm kiếm không phân biệt dấu, lọc vũ khí, sắp xếp giá/tên, wishlist.
- **History:** danh sách trận, bảng điểm và số vòng thắng/thua khớp kết quả mẫu.
- **More:** lối đi nhanh, tùy chọn chuyển động, thông báo trong demo, thông tin tài khoản.

Inspector có ảnh biến thể Kuronami thật trong bộ asset; skin khác có thể chỉ có ảnh
gốc (được ghi rõ). Cấp độ là mô tả minh họa, không phát video. Không có thao tác mua,
equip tài khoản thật, gửi chat hoặc request API Riot. Tất cả số dư, giá, sở hữu,
ưu đãi, account và trận đấu là fixture; đây không phải ảnh chụp live của tài khoản.

Wishlist và preference chỉ lưu trong hai key `vshop-signal-demo:*` ở trình duyệt.
Không đọc/ghi Zustand hoặc kho credentials của ứng dụng. Browser Back/Forward,
deep link hash, keyboard focus, Escape đóng dialog và phím `/` tìm kiếm được hỗ trợ.
Reduce Motion của OS luôn được tôn trọng, kể cả khi tùy chọn demo đang tắt.

## Design và nguồn gốc

Brief: [2026-10-23-signal-theme-web-demo.md](../../markdown/plans/2026-10-23-signal-theme-web-demo.md).
Palette/typography lấy cảm hứng từ
[mexicat/pdoom-video](https://github.com/mexicat/pdoom-video), commit
`fa164b74fd0b26a99375715b619c55b4a0fb3d05`, đặc biệt `docs/TREATMENT.md`.
Demo viết lại bố cục và đường vẽ SVG cho VShop; không nhúng renderer, nhạc hay lyrics.
Nút cam dùng chữ ink; bone trên cam không đạt tương phản cho chữ thường.

- Font Archivo, IBM Plex Mono, Cormorant Garamond: nguồn, SHA và SIL OFL tương ứng
  tại [assets/fonts/PROVENANCE.md](assets/fonts/PROVENANCE.md).
- Artwork VALORANT thuộc Riot Games, được lấy từ public metadata/media của
  valorant-api.com cho bản xem trước companion; nguồn/UUID/SHA ở
  [assets/PROVENANCE.md](assets/PROVENANCE.md). Không suy diễn quyền phân phối thương mại.
- Không có bitmap AI/canvas mới; SVG contour và glyph hình học được tạo bằng code.

## Ranh giới xác minh

Target browser: 1440×1000, 768×1024, 390×844, 320×740. Kiểm tra helper và server
nằm tại `__tests__/signal-demo-*`; token contrast tại `__tests__/signal-theme.test.ts`.
`pnpm run check` vẫn bao gồm strict TypeScript, zero-warning ESLint, test suite,
dependency audit và Android export/budget/cleanup của dự án.

Đây là web prototype, chưa promote vào theme native. Browser screenshot, keyboard
và Reduce Motion không thay thế TalkBack/VoiceOver, font scaling, gesture hoặc frame
metrics trên điện thoại thật. Plan giữ những acceptance này ở trạng thái chưa xác minh.
