# Điểm dừng hiện tại

Cập nhật: 11/11/2026. Đã review script cấp mật khẩu demo; typecheck/build và 12 kiểm tra giả lập đạt. Không đọc .env, không truy vấn hoặc ghi database thật trong lượt review.

## Mở lại thì đọc gì?

1. File này để biết việc tiếp theo.
2. [README](../README.md) để nhớ mô hình và luồng.
3. [Script cấp mật khẩu](../src/scripts/demo-password-setup.ts), [module mật khẩu](../src/security/password.ts), [schema](../prisma/schema.prisma).

## Mốc vừa review: cấp mật khẩu demo

- Script đọc đủ ba biến môi trường trước khi truy vấn database; chỉ tìm ba username cố định admin_a, homeowner_a, homeowner_b.
- Hash đã có thì bỏ qua; hash null mới băm và updateMany với where id/passwordHash:null. Data chỉ có passwordHash, giữ role/status và các quan hệ.
- Không ghi mật khẩu/hash vào log; xử lý từng tài khoản độc lập và có thể chạy tiếp sau khi lỗi giữa chừng. Cuối main luôn disconnect; thất bại đặt exit code 1.
- Gợi ý nhỏ: nhánh DemoPasswordSetupError ở catch dùng console.log; nên dùng console.error cho thông báo thất bại. Chưa sửa thay người học; không ảnh hưởng việc tránh ghi đè.
- `npx tsc --noEmit` và `npx tsc` đều đạt.
- 12 kiểm tra giả lập trên script build thực tế đạt: cấp lần đầu, chạy lại, trạng thái có/không hash trộn lẫn, thiếu/rỗng biến cuối trước mọi query, thiếu tài khoản, hash bị tiến trình khác cấp, tài khoản bị xóa, lỗi hash/read/update không lộ chi tiết, tiếp tục sau lỗi giữa chừng. Luôn kiểm tra disconnect.
- Người học báo đã chạy trên DB demo lần đầu và chạy lại đúng kết quả; agent chưa xác minh DB thật.

## Bài mới: xác thực thông tin đăng nhập trong service

Người học tự viết, agent chưa tạo các file dưới đây:

1. `src/errors/auth.error.ts`: AuthError có code INVALID_CREDENTIALS, message chung Invalid username or password.
2. `src/services/auth.service.ts`: export AuthenticateAccountInput và AuthenticatedAccount; authenticateAccount(input) trả id/username/displayName/role string. Tìm theo username và select đúng các trường, kiểm tra password bằng verifyPassword và chỉ nhận status ACTIVE. Giữ nguyên password.
3. Tạo dummy hash một lần bằng top-level await trong service để nhánh không có tài khoản/hash vẫn thực hiện verify. Các trường hợp không có tài khoản, hash null, sai mật khẩu hoặc locked cùng ném AuthError. Giảm khác biệt thời gian lớn và không tiết lộ trạng thái tài khoản qua thông báo.
4. Không catch lỗi Prisma/Argon2 thành INVALID_CREDENTIALS; lỗi kỹ thuật truyền nguyên ra ngoài. Không trả passwordHash, password hoặc object account đầy đủ.
5. `src/scripts/auth-check.ts`: dùng DEMO_ADMIN_PASSWORD từ .env local; xác nhận admin hợp lệ trả thông tin an toàn, sai mật khẩu và username không tồn tại đều ném AuthError. Chỉ đọc database, không tạo phiên hoặc đổi trạng thái tài khoản.

Bài này hoàn thiện xác thực credential ở service. Sau khi review sẽ triển khai lưu phiên/expiry/revoke rồi nối login HTTP với validation và error mapping. Hiện chưa có HTTP login, session model hoặc token đăng nhập.

## Ngữ cảnh cần giữ

- Chuyển chủ vẫn chỉ được gọi từ script. Danh tính gọi service qua HTTP sau này phải đến từ phiên đã xác thực.
- UserAccount có passwordHash nullable và status ACTIVE/LOCKED; hash null phải bị từ chối đăng nhập.
- Argon2id dùng memoryCost 19 * 1024 KiB, timeCost 2, parallelism 1; năm assertions module mật khẩu đã được chạy đạt ngày 01/11.
- Snapshot DB kiểm tra bởi agent gần nhất ngày 28/10: A có A102; B có A101 và B201. Không coi đây là dữ liệu mới truy vấn.

## Git


## Ghi cuối buổi (3–5 phút)

```text
Ngày:
Mục tiêu chức năng:
Đã thay đổi gì / vì sao:
Đã kiểm tra bằng lệnh nào / kết quả:
Đang dở hoặc còn chưa hiểu:
Bước đầu tiên buổi tới (file + hành động cụ thể):
```
