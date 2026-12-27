# Expo Android build 4.3.0

Yêu cầu: tạo build trên Expo cho VShop đã áp dụng Signal sáng/tối.

## Cấu hình

- Profile: `production` trong `eas.json`; Android APK, remote signing, channel production.
- Project hiện có: `hyeon004/vshop`, ID `90bdf4e2-2472-4cd1-a168-4a5ee4e62218`.
- App/package version `4.3.0`, Android versionCode `94`, iOS buildNumber `45`.
- Runtime theo appVersion; không publish OTA, submit store hoặc commit/push trong tác vụ này.
- EAS CLI `27.10.0`, pnpm `11.24.0` theo packageManager.

## Tiến độ

- [x] Cập nhật metadata và kiểm tra signing không dùng debug fallback.
- [x] `.easignore` loại credentials.json, thư mục credentials, keystore, APK/AAB, log và dữ liệu response local.
- [x] Inspect gói upload: có source theme/font/patch/lockfile cần thiết; không có file nhạy cảm thuộc các nhóm trên. Git metadata do EAS tạo và source custom native module được giữ.
- [x] Install dependency từ frozen lockfile.
- [x] Android export/budget: 9,50 MiB tổng; 7,95 MiB JS/Hermes; asset lớn nhất 0,92 MiB. Output tạm đã dọn.
- [x] TypeScript, ESLint và Jest: 241 suites / 3.266 tests đạt. Gate `pnpm run check` dừng ở `audit:prod` do 23 advisory moderate/high ngoài allowlist trong dependency hiện có; không nới gate.
- [x] Đăng nhập CLI bằng hyeon004, EAS đọc được dự án cũ. Build Android gần nhất là 4.2.1 (93), FINISHED; metadata 4.3.0 (94) tăng đúng thứ tự.
- [x] Tạo EAS cloud build `6bb01d94-2228-4fab-857e-bf287b3d7829`, profile production, remote keystore hiện có.
- [ ] Theo dõi EAS cloud build đến trạng thái cuối.
- [ ] Tải APK, ghi hash và xác minh metadata/signing khi công cụ sẵn có.

## Bằng chứng

Thư mục local: `~/.codex/artifacts/vshop-eas-20261115/`.

- `archive-audit.json`: kết quả kiểm tra file upload.
- `build-evidence.json`: cấu hình và SHA-256 của các input build quan trọng.
- `check.log`, `android-export.log`, `install.log`: kết quả kiểm tra hiện tại.

Cloud build đã được gửi; đang chờ kết quả cuối và APK. Build/export không thay thế kiểm thử cài đặt và tương tác trên điện thoại thật.
