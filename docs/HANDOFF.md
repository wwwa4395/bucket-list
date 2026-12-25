# Bàn giao kỹ thuật · Hành trình của tôi

Mốc mã nguồn trước khi thêm tài liệu là commit `14825db` trên `main`. Git cục bộ báo nhánh theo dõi `origin/main`. Chưa đối chiếu trực tiếp với GitHub. Đọc [AGENTS.md](../AGENTS.md) trước khi sửa và xem [README](../README.md) để cài đặt.

## 1. Trạng thái ứng dụng

Ứng dụng React phía trình duyệt có hai nhánh lưu trữ đã được cài đặt. Bản build kiểm tra trong lần bàn giao này chạy **Demo local**. **Chưa kiểm chứng** chế độ của bản đang dùng trên máy hoặc website đã triển khai. Có tệp `.env.local` trên máy, không đọc nội dung. Không thể xác nhận kết nối thật từ sự tồn tại của tệp.

| Địa chỉ | Thành phần và hành vi trong mã |
|---|---|
| `#/` | `Page` mặc định chọn năm hiện tại. Hiện hồ sơ, tiến độ, tổng thành tựu, Bucket List, biểu đồ tháng và danh mục, danh sách, tìm kiếm, lọc danh mục, sắp theo ngày và xem chi tiết. |
| `#/admin` | `Admin` mở thẳng quản trị khi Demo. Với Supabase, `Login` dùng `signInWithPassword`, `onAuthStateChange` theo dõi phiên và RPC `is_owner` xác nhận quyền trước khi mở `Page admin`. Mặc định chọn tất cả, thứ tự thủ công. |
| Hash khác | Route `*` hiển thị trang công khai. |

[Điểm vào](../index.html) nạp [src/main.tsx](../src/main.tsx). Chủ có thể thêm nhanh, lọc, đổi thứ tự bằng nút lên/xuống, sửa, xóa, tăng giảm tiến độ, nhập xuất JSON, bật tắt hiệu ứng, chuyển sang trang công khai và đăng xuất. Khi đạt đích định lượng, ứng dụng lưu tiến độ rồi mở hộp thoại hoàn thành.

[Editor](../src/Editor.tsx) có bốn chế độ `view`, `edit`, `complete` và `move`. Khi sửa có thể thêm, tick và xóa việc nhỏ. Chuyển năm cập nhật cùng mục sang `yearly`. Hoàn thành có thể lưu ngày, cảm nhận và URL hoặc bỏ qua phần nhập. [Dashboard](../src/Dashboard.tsx) nhận `Stats` và năm để vẽ Recharts. [CSS](../src/style.css) dùng Tailwind và các mốc responsive 1050, 870, 680 px.

## 2. Dữ liệu và quyền truy cập

### 2.1. Luồng đọc và ghi

Trong [src/data.ts](../src/data.ts), `demo = !(url && key)`. Khi thiếu một biến Supabase, ứng dụng hiện banner Demo. Nếu đủ biến nhưng cấu hình sai, mã vẫn chọn Supabase. Không có thao tác tự đồng bộ từ Demo lên máy chủ.

| Thao tác | Demo local | Supabase |
|---|---|---|
| Đọc | `local()` tạo 40 mục mẫu nếu chưa có dữ liệu. `read` lọc theo năm và quyền hiển thị cho khách. | `db` cho quản trị, `guest` cho khách. Đọc `goals` với `select("*,subtasks(*)")` theo `sort_order` rồi `id`, từng trang 500 mục. Khách có điều kiện năm khi cần. RLS quyết định dòng được trả về. |
| Thống kê | `aggregate` tính trên dữ liệu cục bộ, loại mục riêng tư. | Khách gọi `get_public_stats`. Nhánh quản trị tính `aggregate` từ các dòng đã tải. |
| Ghi | `write` kiểm tra Zod, thay dòng theo ID, xóa hoặc ghi đè mảng. | `save_goals` lưu mục và việc nhỏ. Xóa riêng dùng `delete().eq("id", remove)` trên `goals`. |
| Sau lưu | `Page.save` tăng `revision` để đọc lại. | Cùng cơ chế đọc lại. Không có đăng ký Realtime trong mã ứng dụng. |

Các khóa `localStorage` do mã ứng dụng trực tiếp dùng gồm `diary-v1` cho mảng JSON Demo, `theme` cho `dark` hoặc `light` và `party` cho `on` hoặc `off`. Demo không cách ly dữ liệu giữa những người dùng chung trình duyệt và cùng origin. Client `guest` đặt `storageKey: "guest"` với `persistSession`, `autoRefreshToken` và `detectSessionInUrl` đều tắt. Client `db` dùng mặc định SDK cho phiên đăng nhập.

### 2.2. Schema và RLS

[SQL khởi tạo](../supabase/schema.sql) chạy trong một giao dịch. **Hàm `is_owner` trong bản Git này đã chứa UID cố định.** Hướng dẫn thay chuỗi toàn số 0 trong README dành cho mẫu ban đầu. Với dự án mới, kiểm tra biểu thức so sánh trong hàm và đặt đúng User UID ở bản SQL sẽ chạy. Với dự án đã có bảng, dùng migration riêng. Chưa xác minh UID trên máy chủ.

- `public.goals` có `id` UUID khóa chính, `owner_id` tham chiếu `auth.users(id)` với xóa dây chuyền, `title` bắt buộc, `description`, `category` dạng text không rỗng và cặp duy nhất `(id, owner_id)`.
- `scope` là `yearly` với `target_year` từ 1000 đến 9999 hoặc `lifetime` với năm null. `priority` nhận `low`, `medium` (mặc định), `high`. `visibility` nhận `completed_only` (mặc định), `always_public`, `private`. `status` nhận `pending` (mặc định), `in_progress`, `completed`. Đây là các ràng buộc CHECK trên text.
- `progress_current` không âm và `progress_target` dương khi có giá trị. Các cột khác gồm `progress_unit`, `completed_at`, `reflection`, `proof_url`, `sort_order` mặc định 0, `created_at` và `updated_at` mặc định `now()`.
- `public.subtasks` có `id` UUID khóa chính, `goal_id`, `owner_id`, `title`, `is_done` mặc định false và `sort_order` mặc định 0. Khóa ngoại ghép `(goal_id, owner_id)` tới `goals(id, owner_id)` bắt buộc cùng chủ và xóa dây chuyền.
- Chỉ mục bổ sung trên `goals(owner_id, sort_order)`, `goals(target_year, visibility, status)` và `subtasks(goal_id, sort_order)`.

Cả hai bảng bật RLS. `anon` và `authenticated` có quyền SELECT. Chỉ `authenticated` được cấp INSERT, UPDATE, DELETE và vẫn phải qua policy.

| Policy | Điều kiện |
|---|---|
| `goals.visible` | SELECT cho hai vai trò khi `visibility = 'always_public'` hoặc `visibility = 'completed_only' AND status = 'completed'`. |
| `subtasks.visible` | SELECT khi tồn tại mục cha thỏa cùng điều kiện công khai. |
| `own` trên mỗi bảng | FOR ALL cho `authenticated`. Cả USING và WITH CHECK yêu cầu `public.is_owner() AND owner_id = auth.uid()`. Cho phép chủ đọc cả mục ẩn của mình. |

RLS bảo vệ theo dòng. Với dòng đã công khai, mô tả, việc nhỏ, cảm nhận, liên kết và các trường do `select("*")` truy vấn có thể xuất hiện trong Network dù giao diện chỉ hiển thị một phần. Không đặt ghi chú bí mật trong mục sẽ công khai.

### 2.3. Các hàm SQL

Các hàm đều đặt `search_path=''`.

- `public.is_owner() → boolean`, STABLE, SECURITY INVOKER, cấp EXECUTE cho `authenticated`. So sánh `auth.uid()` với UID duy nhất, trả false khi UID null.
- `public.save_goals(items jsonb, replace_all boolean default false) → void`, SECURITY INVOKER, chỉ cấp cho `authenticated`. Kiểm tra chủ và đầu vào mảng. Gán `owner_id` theo phiên và cập nhật `updated_at`. Xóa rồi chèn lại mỗi mục cùng việc nhỏ trong giao dịch. Nếu `replace_all` đúng, xóa toàn bộ mục của chủ trước khi nhập.
- `public.get_public_stats(p_year integer) → jsonb`, STABLE, SECURITY DEFINER, cấp cho `anon` và `authenticated`. Loại `private` ngay từ tập đầu vào. Mục `completed_only` chưa xong vẫn tăng tổng và còn lại. Không trả danh sách, tiêu đề, nội dung hay ID mục tiêu.

| Trường JSON thống kê | Ý nghĩa |
|---|---|
| `year_total`, `year_completed`, `year_in_progress`, `year_remaining`, `year_completion_rate` | Trong phạm vi chọn. Còn lại bằng tổng trừ đã xong. Phần trăm làm tròn, bằng 0 khi tổng rỗng. |
| `lifetime_completed`, `lifetime_total`, `lifetime_remaining` | Toàn bộ mục cả đời sau khi loại riêng tư. |
| `total_completed_all_time` | Tổng đã xong trên cả hai phạm vi, mọi năm. |
| `by_category` | Đối tượng ánh xạ danh mục sang số mục đã xong trong phạm vi chọn. |
| `by_month` | Mảng 12 số theo tháng của `completed_at` quy về UTC. Khi chọn năm cụ thể, đếm cả mục cả đời hoàn thành trong năm đó. |
| `available_years` | Các năm đích khác null, phân biệt, tăng dần. |

`p_year = 0` chọn tất cả, `-1` chọn cả đời. Hai chế độ này cộng các tháng qua nhiều năm trong phạm vi tương ứng. Với năm cụ thể, thẻ tiến độ và biểu đồ danh mục dựa vào năm đích nên không nhất thiết bằng tổng biểu đồ tháng.

### 2.4. Hồ sơ và sao lưu

[src/config/profile.ts](../src/config/profile.ts) xuất `profile` gồm `name`, `bio`, `avatar` và `categories`. Ảnh thực tế là [public/avatar.jpg](../public/avatar.jpg) và [public/cover.png](../public/cover.png). Ví dụ SVG trong README chỉ minh họa cú pháp. Danh mục được dùng làm enum Zod. Chuyển dữ liệu cũ trước khi đổi hoặc bỏ danh mục.

`src/main.tsx` xuất `muc-tieu.json` từ toàn bộ `rows` quản trị, gồm mục riêng tư dù đang lọc. Gốc là mảng `Goal[]`, không có trường phiên bản. Mỗi phần tử có các trường của `goals` ở trên trừ `owner_id`, thêm `subtasks` là mảng các đối tượng `{ id, title, is_done, sort_order }`. Các trường nullable vẫn cần có mặt, có thể mang giá trị null.

`backup.parse` kiểm tra cấu trúc, UUID duy nhất trong cả hai loại đối tượng, quan hệ năm và phạm vi, ngày giờ ISO, danh mục, số và URL HTTP(S). Nhập yêu cầu xác nhận **ghi đè toàn bộ**, kể cả khi mảng hợp lệ là `[]`. Sao lưu trước khi nhập và giữ tệp ngoài Git.

## 3. Biến môi trường và triển khai

Đối chiếu [.env.example](../.env.example), [vite.config.ts](../vite.config.ts) và [workflow](../.github/workflows/deploy.yml). Cấu hình local qua `.env.local` hoặc `.env`, không commit.

| Biến | Mục đích | GitHub Actions |
|---|---|---|
| `VITE_SUPABASE_URL` | Project URL cho hai client | Repository Secret cùng tên, truyền khi build |
| `VITE_SUPABASE_ANON_KEY` | Publishable key hoặc anon công khai | Repository Secret cùng tên, truyền khi build |
| `VITE_BASE_PATH` | Đường dẫn gốc Vite, mặc định `./` | Workflow hiện không truyền biến này |

Tên `ANON_KEY` vẫn được dùng dù giá trị có thể là publishable key. Nếu muốn chuẩn hóa sang `VITE_SUPABASE_PUBLISHABLE_KEY` khi chuyển dự án, đổi đồng bộ code, tệp mẫu, môi trường local, workflow, Secrets và hướng dẫn rồi build lại. Chỉ đổi tên trong Secrets sẽ kích hoạt Demo. Không đưa khóa đặc quyền vào biến Vite.

Workflow `GitHub Pages` chạy khi push `main` hoặc `workflow_dispatch`. Job `publish` dùng Ubuntu, Node 24, cache npm, `npm ci` và `npm run build`. Các action cấu hình Pages, tải `dist` lên dưới dạng artifact rồi triển khai vào environment `github-pages`. Quyền gồm `contents: read`, `pages: write` và `id-token: write`. Không có bước chạy SQL.

`HashRouter` và base tương đối hỗ trợ `username.github.io/repo-name/` và domain riêng. Khi đổi domain, kiểm tra DNS, HTTPS, Site URL trong Supabase, đường dẫn ảnh, tải lại `#/admin` và cả trang công khai. Dữ liệu Demo theo origin sẽ không tự đi theo tên miền mới. Nếu dùng base cố định, kiểm tra lại `/repo-name/` hoặc `/` trước khi build.

## 4. Kết quả kiểm tra khi bàn giao

| Kiểm tra | Kết quả |
|---|---|
| TypeScript | `.\node_modules\.bin\tsc.cmd --noEmit` tại repo trả mã 0. `tsconfig.json` bật strict, bao gồm `src` và `vite.config.ts`. |
| Build | `npm run build` thành công trên bản sao tạm chỉ chứa đầu vào build, dùng thư viện đã cài, không nạp tệp môi trường thật. Node 26.13.0, npm 11.20.0, Vite 8.4.6, 2.991 module, không thấy lỗi hoặc cảnh báo. Chưa chạy lại `npm ci` trên Node 24 như CI. |
| Demo | Playwright/Chromium tải bản build tại đường dẫn con mô phỏng. Trang công khai có 19 thẻ, không có checkbox. Tải lại quản trị thấy 40 mục. Thêm một mục mặc định, kiểm tra ẩn trước khi hoàn thành và hiện sau khi tick, lưu. |
| SQL cục bộ | PGlite trong bộ nhớ, giả lập vai trò, `auth.uid()` và thay UID bằng giá trị thử trong bộ nhớ. Chủ đọc 4 mục. Khách đọc đúng 2 mục và 2 việc nhỏ, RPC trả tổng 3, còn 2. Người đăng nhập khác xóa được 0 dòng. |
| Lint và kiểm thử tự động | **Chưa kiểm chứng** lint. Không có script lint, test hoặc typecheck riêng. Playwright và PGlite chỉ được dùng để thử cục bộ, không có trong dependencies khai báo hoặc bộ test theo dõi bởi Git. |

**Chưa kiểm chứng trên dịch vụ thật**. Không suy ra các bước dưới đây đã làm hay chưa làm từ trạng thái Git. Kiểm tra hiện trạng trước khi thực hiện, tránh khởi tạo lại.

- [ ] Project Supabase, tài khoản chủ và UID khớp, Email được bật, đăng ký công khai và đăng nhập ẩn danh đã tắt.
- [ ] Schema, quyền, RLS và RPC triển khai đúng. Thử đăng nhập, đọc ghi và đăng xuất với dữ liệu thử được phép. Kiểm tra cả phản hồi Network của khách khi chủ đang đăng nhập và trong cửa sổ ẩn danh.
- [ ] Hai Repository Secrets, nguồn Pages là GitHub Actions, lần chạy workflow thành công, URL thật tải được cả hai route và không có banner Demo nếu dự kiến dùng Supabase.

## 5. Hạn chế và đề xuất tiếp theo

Các điểm sau là nhận xét từ mã. Các đề xuất chưa được triển khai.

1. **Tương thích dữ liệu** — `src/data.ts` kiểm tra toàn bộ trang bằng Zod. SQL chấp nhận danh mục text ngoài danh sách của profile. Một dòng lệch cấu trúc có thể làm cả trang báo lỗi tải. Nên kiểm thử migration danh mục và định dạng sao lưu.
2. **Khác biệt thống kê** — `aggregate` không trả `lifetime_remaining`, có thể lặp `available_years` trước khi giao diện dùng Set và cắt chuỗi ngày thay vì đổi về UTC như SQL. `get_public_stats` được ép kiểu `Stats` mà chưa kiểm tra Zod. Nên thêm kiểm thử đối chiếu, đặc biệt ở ranh giới tháng.
3. **Ghi đồng thời** — `save_goals` xóa và chèn lại. Không kiểm tra xung đột bằng `updated_at`. Hai tab có thể ghi đè thay đổi của nhau. Đánh giá lại xóa dây chuyền trước khi thêm bảng tham chiếu.
4. **Hiệu năng và bảo trì** — `src/main.tsx` gom điều hướng, xác thực, danh sách, bộ lọc và sao lưu. Có thể tách từng phần sau khi có kiểm thử. `read` tải hết các trang trước khi lọc văn bản. Nên đo khi dữ liệu tăng và xem xét giảm cột tải cho khách.
5. **Chưa hoàn thiện về kiểm thử** — Chưa có bộ kiểm thử hồi quy được quản lý trong repo. Ưu tiên các tổ hợp quyền riêng tư, quan hệ mục cha và việc nhỏ, nhập mảng rỗng và tải lại ở đường dẫn con.

## 6. Prompt mở đầu cho Antigravity

```text
Đọc AGENTS.md và docs/HANDOFF.md trước khi đề xuất thay đổi.
Kiểm tra trạng thái Git và đối chiếu mã hiện tại, không đọc tệp môi trường thật.
Tóm tắt phạm vi sửa, ảnh hưởng tới Demo, HashRouter, RLS và RPC trước khi thực hiện.
Sau khi sửa, chạy build và báo rõ các luồng đã thử cùng phần chưa kiểm chứng.
```
