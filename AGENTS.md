# Hướng dẫn cho agent

- Đọc [bàn giao kỹ thuật](docs/HANDOFF.md) và kiểm tra `git status -sb` trước khi sửa. Giữ thay đổi riêng của người dùng.
- Ứng dụng tiếng Việt cho một chủ tài khoản quản lý mục tiêu năm và Bucket List cả đời, có trang công khai.
- Khoảng phiên bản trong `package.json` gồm React và React DOM `^19.3.1`, React Router DOM `^7.18.8`, Vite `^8.4.6`, TypeScript `^7.1.2`, Tailwind CSS `^4.3.5`, Supabase JS `^2.121.0`, Zod `^4.6.7`, Recharts `^3.11.3`, Lucide React `^1.96.0` và canvas-confetti `^1.9.4`.

## Tìm đúng nơi sửa

- `index.html` → `src/main.tsx` dựng `App`, `HashRouter`, `Login`, `Admin` và `Page` dùng chung cho khách và chủ. Bộ lọc, thao tác danh sách và nhập xuất JSON nằm tại đây.
- `src/Dashboard.tsx` hiển thị thống kê công khai. `src/Editor.tsx` chứa hộp thoại xem, sửa, hoàn thành, chuyển năm và quản lý việc nhỏ.
- `src/data.ts` định nghĩa Zod, `Goal`, `backup`, dữ liệu mẫu, `local()`, `aggregate()`, client Supabase và `read()/write()`.
- `src/config/profile.ts` cấu hình hồ sơ và danh mục. `src/style.css` chứa Tailwind và CSS. Ảnh nằm trong `public/`.
- `supabase/schema.sql` khởi tạo bảng, RLS và RPC. `vite.config.ts` cấu hình build. `.github/workflows/deploy.yml` triển khai Pages từ `main`.

## Giữ nguyên trừ khi người dùng yêu cầu rõ

- Giữ `HashRouter` với `#/` công khai và `#/admin` quản trị. Vite dùng `base: loadEnv(mode, process.cwd()).VITE_BASE_PATH || "./"`. Thử cả đường dẫn con khi thay đổi tài nguyên hoặc router.
- Thiếu hoặc rỗng `VITE_SUPABASE_URL` hoặc `VITE_SUPABASE_ANON_KEY` thì chạy Demo local, hiện banner và dùng `localStorage` khóa `diary-v1`. Demo cho phép quản trị trực tiếp. Không chuyển lỗi kết nối thật thành Demo.
- Chỉ dùng publishable key hoặc anon công khai. Không đưa `service_role`, khóa bắt đầu bằng `sb_secret_` hay mật khẩu vào frontend, log hoặc Git. Tham khảo `.env.example`, tránh đọc tệp môi trường thật.
- Khách dùng client `guest` riêng, không dùng phiên `db` của chủ. Giữ RLS cho cả hai bảng. Chỉ đọc `always_public` hoặc `completed_only` có `status = 'completed'`. Việc nhỏ tuân theo mục cha. Không tải dữ liệu ẩn về trình duyệt khách để lọc.
- Giữ `get_public_stats(p_year)` cho khách. Loại `private` khỏi mọi thống kê, tính `completed_only` chưa xong vào tổng và còn lại. Không trả tiêu đề, mô tả hay ghi chú qua RPC thống kê.
- Chỉ chủ được ghi khi `is_owner()` đúng và `owner_id = auth.uid()`. Không dựa riêng vào việc ẩn nút hay tắt đăng ký.
- Khi đổi bảng, cột, RLS hoặc RPC, tạo migration mới có ngày hoặc số thứ tự trong `supabase/`. Giải thích tác động và nhắc người dùng chạy bằng Supabase SQL Editor. Không âm thầm sửa schema đã triển khai hay chạy lại toàn bộ SQL khởi tạo. Đồng bộ Zod và dữ liệu cũ.

## Lệnh và kiểm tra trước khi bàn giao

- Dùng Node 24 như CI. `npm ci` cài theo lockfile. Ba script hiện có là `npm run dev` → `vite`, `npm run build` → `tsc --noEmit && vite build`, `npm run preview` → `vite preview`.
- Chạy `npm run build`. Có thể kiểm riêng bằng `npx tsc --noEmit`. Không có script lint, test hoặc typecheck riêng.
- Thử Demo với dữ liệu tạm, tải lại, thêm và hoàn thành mục. Kiểm tra khách không có thao tác ghi, bộ lọc và thống kê đúng, tải lại `#/admin` không lỗi.
- Với Supabase thử nghiệm được phép dùng, xác minh đăng nhập, lưu, đăng xuất, RLS và phản hồi Network trong cửa sổ ẩn danh cho cả ba chế độ hiển thị. Không thử nhập ghi đè trên dữ liệu thật.
- Rà `git diff --check` và `git status -sb`. Báo rõ lệnh đã chạy, lỗi và phần chưa kiểm chứng.
