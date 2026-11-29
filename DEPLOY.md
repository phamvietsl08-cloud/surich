# Hướng dẫn đưa Little K English LMS lên mạng (Deploy Online)

Dự án đã được cấu hình sẵn **Docker + SQLite Persistent Volume + Upload ảnh an toàn + Healthcheck (`/api/health`)** để bạn đưa lên **Railway**, **Render**, hoặc **Fly.io** trong vài phút với **HTTPS miễn phí tự động** (đảm bảo tính năng Micro / Luyện nói hoạt động trên cả điện thoại, iPad và máy tính).

---

## Bước 1: Đẩy mã nguồn lên GitHub

1. Tạo một tài khoản miễn phí tại https://github.com (nếu chưa có).
2. Bấm **New repository**, đặt tên `little-k-lms` (có thể chọn **Private** để bảo mật code), rồi bấm **Create repository**.
3. Mở PowerShell tại thư mục dự án (`C:\Users\phamp\.gemini\antigravity\scratch\little-k-lms`) và chạy:

```powershell
git init
git add .
git commit -m "Initial Little K English LMS"
git branch -M main
git remote add origin https://github.com/<TEN-GITHUB-CUA-BAN>/little-k-lms.git
git push -u origin main
```

---

## Cách A: Deploy lên Railway (Nhanh & Dễ nhất — Khuyên dùng)

1. Truy cập https://railway.app và đăng nhập bằng **GitHub**.
2. Bấm **New Project** → **Deploy from GitHub repo** → chọn repo `little-k-lms`.
   - Railway sẽ tự động đọc file `railway.toml` và `Dockerfile` để build.
3. **Gắn ổ đĩa lưu dữ liệu bền vững (Rất quan trọng để không mất database & ảnh upload khi restart)**:
   - Trong service vừa tạo, vào tab **Volumes** (hoặc chuột phải trên canvas → **Add Volume**).
   - Đặt **Mount Path** là: `/app/data`
4. Vào tab **Variables**, thêm biến môi trường bảo mật:
   - `DATABASE_URL` = `file:/app/data/dev.db`
   - `UPLOAD_DIR` = `/app/data/uploads`
   - `AUTH_SECRET` = *(nhập một chuỗi ngẫu nhiên dài 32+ ký tự, ví dụ `littlek-prod-secret-9823471238947`)*
5. Vào tab **Settings** → mục **Networking** → bấm **Generate Domain**.
6. Xong! Bạn sẽ nhận được link HTTPS công khai dạng `https://little-k-lms-production.up.railway.app`.

---

## Cách B: Deploy lên Render (Có sẵn Blueprint `render.yaml`)

1. Truy cập https://render.com và đăng nhập bằng **GitHub**.
2. Bấm **New +** → **Blueprint** → chọn repo `little-k-lms`.
3. Render sẽ tự động đọc file `render.yaml` (tạo sẵn web service Docker, tự sinh `AUTH_SECRET`, và gắn ổ đĩa 1GB vào `/app/data`).
4. Bấm **Apply** và chờ khoảng 2–3 phút là có link HTTPS `https://little-k-lms.onrender.com`.

---

## Cách C: Deploy lên Fly.io (Server đặt tại Singapore — cực nhanh từ Việt Nam)

1. Cài Fly CLI: `powershell -Command "iwr https://fly.io/install.ps1 -useb | iex"`
2. Mở PowerShell trong thư mục dự án:

```powershell
fly auth login
fly volumes create little_k_data --region sin --size 1
fly secrets set AUTH_SECRET="thay-bang-chuoi-bi-mat-dai-32-ky-tu"
fly deploy
```

3. Sau khi deploy xong, mở web tại `https://little-k-lms.fly.dev` (có thể đổi tên `app` trong `fly.toml` nếu tên bị trùng).

---

## Lưu ý bảo mật sau khi đưa lên mạng
- Đăng nhập `/superadmin` (`superadmin@littlek.edu` / `super123`) để tạo tài khoản Super Admin mới với mật khẩu mạnh rồi xóa tài khoản demo mặc định.
- Đổi mật khẩu hoặc xóa các tài khoản học sinh/giáo viên demo trong `/admin/dashboard`.
