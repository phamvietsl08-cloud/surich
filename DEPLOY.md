# Hướng dẫn Deploy Surich English LMS lên Vercel + Neon PostgreSQL (Miễn phí lâu dài)

Hệ thống đã được nâng cấp toàn bộ sang **PostgreSQL + lưu ảnh trực tiếp trong Database (`MediaAsset`)** và tự động tạo bảng + nạp dữ liệu mẫu khi deploy trên **Vercel**.

- **100% Miễn phí lâu dài** (không hết hạn 30 ngày như Railway Trial, không ngủ sau 15 phút như Render Free).
- **HTTPS tự động**, chạy nhanh 24/7 trên máy tính, điện thoại và iPad.

---

## Các bước triển khai (chỉ mất ~3 phút)

### Bước 1: Import repo lên Vercel
1. Truy cập https://vercel.com và bấm **Sign Up / Log In** → đăng nhập bằng tài khoản **GitHub** (`phamvietsl08-cloud`).
2. Bấm **Add New...** → **Project**.
3. Tìm repo **`surich`** (`phamvietsl08-cloud/surich`) → bấm **Import**.
4. Mở mục **Environment Variables**, thêm 1 biến bảo mật:
   - Key: `AUTH_SECRET`
   - Value: *(nhập một chuỗi ngẫu nhiên dài 32+ ký tự, ví dụ `surich-english-secret-2026-x9k2m8p4q7w1`)*
5. Bấm **Deploy** (lần đầu build xong trong ~1 phút, chưa cần nối database ngay).

---

### Bước 2: Tạo Database PostgreSQL miễn phí (Neon) ngay trong Vercel
1. Khi project `surich` vừa deploy xong, bấm vào tab **Storage** trên thanh menu của project.
2. Bấm **Create Database** → chọn **Neon** (*Serverless Postgres*, chọn gói **Free**, khu vực gần Việt Nam như **Singapore `ap-southeast-1`**).
3. Bấm **Create** → **Connect Project** (Neon sẽ tự động gắn biến `DATABASE_URL` vào project Vercel của bạn!).

---

### Bước 3: Redeploy 1 lần để tự khởi tạo dữ liệu
1. Vào tab **Deployments** của project `surich`.
2. Bấm dấu `...` ở bản deploy mới nhất → chọn **Redeploy**.
3. Trong lúc build, Vercel sẽ tự động chạy `scripts/vercel-build.mjs`:
   - Tạo toàn bộ bảng PostgreSQL (`prisma db push`)
   - Tự nạp sẵn tài khoản quản trị & 12 bài học mẫu (`prisma/seed.ts`)
4. Đợi ~1 phút báo **Ready** là xong! Mở link `https://surich-....vercel.app` để sử dụng ngay!

---

## Tài khoản quản trị mặc định sau khi deploy
- **Super Admin (`/superadmin`)**: `superadmin@littlek.edu` / `super123`
- **Giáo viên / Admin (`/admin`)**: `teacher@littlebees.edu` / `admin123`
- **Học sinh mẫu (`/`)**: `demolittlek` / `123456`

> Lưu ý: Sau khi đăng nhập thành công, bạn nên vào `/superadmin` tạo tài khoản Super Admin riêng có mật khẩu mạnh rồi xóa tài khoản mẫu `superadmin@littlek.edu`.
