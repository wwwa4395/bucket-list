# Hành trình của tôi

Ứng dụng tiếng Việt cho một chủ tài khoản, dùng React, TypeScript, Vite, Tailwind CSS, Lucide, Recharts và Supabase. Hai địa chỉ dùng HashRouter nên có thể tải lại trên GitHub Pages.

## Bàn giao kỹ thuật

Trước khi phát triển tiếp, đọc [quy tắc cho agent](AGENTS.md) và [bản bàn giao kỹ thuật](docs/HANDOFF.md) để nắm kiến trúc, quyền truy cập và các bước còn cần kiểm chứng.

## Chạy thử

Cài Node.js 24 và npm, sau đó chạy trong thư mục dự án.

```sh
npm install
npm run dev
```

Mở URL mà Vite in ra. Trang `#/` hiển thị hồ sơ và thống kê. Biểu tượng khóa dẫn đến `#/admin`.

Khi thiếu một trong hai biến Supabase, ứng dụng tự mở Demo local. Bạn có thể vào quản trị mà không cần mật khẩu. Dữ liệu mẫu chỉ lưu trong localStorage của trình duyệt ở khóa `diary-v1`. Người dùng chung trình duyệt có thể đọc tất cả dữ liệu demo. Đừng lưu thông tin nhạy cảm ở chế độ này. Để tạo lại dữ liệu mẫu, xuất bản sao nếu cần, xóa riêng khóa đó trong DevTools rồi tải lại.

## Kết nối Supabase

1. Tạo project mới trong [Supabase Dashboard](https://supabase.com/dashboard). Lưu mật khẩu cơ sở dữ liệu bên ngoài mã nguồn.
2. Trong Authentication, tìm cấu hình đăng ký người dùng (Sign In / Providers). Bật Email, tắt Allow new users to sign up và đăng nhập ẩn danh. Không bật thêm nhà cung cấp đăng nhập.
3. Vào Authentication → Users → Add user → Create new user. Nhập email, mật khẩu mạnh, chọn tự xác nhận email và sao chép **User UID** của tài khoản vừa tạo.
4. Mở [supabase/schema.sql](supabase/schema.sql), thay UUID toàn số 0 trong hàm `is_owner` bằng UID vừa sao chép. Dán toàn bộ SQL đã thay vào SQL Editor, chạy một lần với quyền postgres trên project mới. Nếu bỏ qua bước thay UID thì đăng nhập vẫn không có quyền quản trị. Mã SQL tạo bảng và chính sách mới, không chạy lại trên bảng có sẵn.
5. Trong Project Settings hoặc Connect, lấy Project URL và khóa publishable hoặc anon công khai. Sao chép `.env.example` thành `.env.local`, điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`. Không dùng khóa secret, service_role, mật khẩu hay chuỗi kết nối Postgres. Mọi biến VITE đều có thể đọc được trong trình duyệt.
6. Khởi động lại Vite, kiểm tra banner demo đã biến mất. Đăng nhập tại `#/admin`. Dự án thật ban đầu trống. Dữ liệu demo không tự đồng bộ sang Supabase.

## Quyền truy cập và cách kiểm tra

- Trang công khai dùng Supabase client riêng không lưu hoặc đọc phiên quản trị. RLS giới hạn cả truy vấn trực tiếp đến goals và subtasks. Quyền ghi đòi hỏi đúng UID đã cấu hình và owner_id bằng UID của phiên. Khóa ngoại ghép buộc việc nhỏ và mục tiêu có cùng chủ.
- Mỗi mục luôn công khai sẽ hiện cả mô tả, việc nhỏ, cảm nhận và liên kết. Mục chỉ công khai khi hoàn thành sẽ hiển thị các trường đó sau khi đánh dấu xong. Mục riêng tư không được tính vào bất kỳ thống kê công khai nào.
- RPC `get_public_stats(p_year)` tổng hợp số liệu. Chọn năm để xem mục tiêu của năm đó, dùng -1 cho cả đời và 0 cho tất cả. Biểu đồ danh mục đếm mục đã xong trong phạm vi. Biểu đồ tháng theo ngày hoàn thành UTC, gồm cả các cột mốc cả đời hoàn thành trong năm được chọn. Khi chọn Cả đời hoặc Tất cả, các tháng được cộng qua các năm thuộc phạm vi đó.
- Thử tạo ba mục ở ba chế độ hiển thị cùng một năm, mỗi mục có một việc nhỏ. Trong cửa sổ ẩn danh, trước khi hoàn thành phải thấy một mục và tổng tăng hai. Sau khi hoàn thành cả ba phải thấy hai mục, tổng vẫn tăng hai. Kiểm tra phản hồi REST trong Network để xác nhận các tiêu đề ẩn không xuất hiện.
- Khi nhập JSON, ứng dụng kiểm tra cấu trúc, ID, ngày, liên kết và danh mục rồi yêu cầu xác nhận **thay thế toàn bộ**. Hãy xuất bản sao trước. Tệp chứa cả mục riêng tư nên cất ở nơi an toàn. RPC save_goals chạy trong một giao dịch có RLS và lấy chủ sở hữu từ phiên hiện tại. Tránh sửa cùng một mục từ nhiều tab vì bản lưu sau cùng sẽ ghi đè bản trước.

## Cá nhân hóa

Sửa [src/config/profile.ts](src/config/profile.ts) để đổi tên, bio, avatar và danh mục. Avatar nhận emoji, URL HTTPS hoặc đường dẫn dạng `./avatar.svg` trong public. Thay `public/cover.png` để đổi tranh bìa. Giữ ít nhất một danh mục. Trước khi xóa hay đổi tên danh mục đang sử dụng, hãy chuyển các mục tiêu sang danh mục khác. Tệp nhập cũng cần khớp danh mục hiện tại.

## Triển khai GitHub Pages

1. Kiểm tra tại máy bằng `npm run build` (bao gồm TypeScript) rồi `npm run preview`.
2. Tạo kho GitHub. Đưa mã nguồn gồm package-lock.json và .github/workflows/deploy.yml lên nhánh main. Không commit tệp môi trường thật hoặc bản sao lưu.
3. Vào Settings → Secrets and variables → Actions → New repository secret. Tạo hai secret `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` với cùng giá trị như khi chạy cục bộ. Thiếu một trong hai sẽ xuất bản bản demo.
4. Vào Settings → Pages → Build and deployment, chọn Source là GitHub Actions. Trong Actions chọn GitHub Pages → Run workflow trên main, hoặc push thêm commit vào main. Mỗi lần đổi secret cần build lại.
5. Mở URL ở bước deploy và thử tải lại `#/admin`. Đặt Site URL trong Supabase Authentication → URL Configuration thành URL trang thật. Kiểm tra lại ở cửa sổ ẩn danh trước khi chia sẻ.
6. Mặc định Vite dùng đường dẫn tương đối `./`, phù hợp với cả `https://username.github.io/repo-name/` và tên miền riêng. Nếu cần cố định, đặt `VITE_BASE_PATH` thành `/repo-name/` hoặc `/` trong môi trường bước build, hoặc sửa mặc định trong vite.config.ts. Với tên miền riêng, cấu hình Custom domain và HTTPS trong Pages cùng bản ghi DNS tương ứng.
