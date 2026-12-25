import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { HashRouter, Link, Routes, Route } from "react-router-dom";
import {
  Moon,
  Sun,
  LockKeyhole,
  CalendarDays,
  ChevronDown,
  Eye,
  LogOut,
  Search,
  Plus,
  Minus,
  Upload,
  Download,
  ArrowUp,
  ArrowDown,
  CalendarArrowUp,
  Trash2,
  Pencil,
  ChevronRight,
  BookOpen,
  CheckCircle2,
  CircleDashed,
  Database,
  PartyPopper,
  SlidersHorizontal,
  ArrowDownUp,
} from "lucide-react";
import confetti from "canvas-confetti";
import { ZodError } from "zod";
import { Dashboard, colors } from "./Dashboard";
import { Editor, Period, options, dateText, type Mode } from "./Editor";
import { profile } from "./config/profile";
import {
  db,
  demo,
  backup,
  read,
  write,
  blank,
  current,
  cats,
  done,
  matches,
  statuses,
  visibility,
  type Goal,
  type Stats,
} from "./data";
import "@fontsource-variable/manrope";
import "./style.css";

function Icon({
  title,
  children,
  click,
  disabled,
}: {
  title: string;
  children: ReactNode;
  click: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      className="icon"
      title={title}
      aria-label={title}
      onClick={click}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
function Login() {
  const [error, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <article className="login">
      <LockKeyhole />
      <h2>Đăng nhập quản trị</h2>
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          wait(true);
          try {
            const r = await db!.auth.signInWithPassword({
              email: String(f.get("email")),
              password: String(f.get("password")),
            });
            if (r.error) throw r.error;
          } catch {
            set("Không đăng nhập được. Kiểm tra kết nối, email và mật khẩu.");
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          Email
          <input name="email" type="email" required autoComplete="username" />
        </label>
        <label>
          Mật khẩu
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          Đăng nhập
        </button>
      </form>
    </article>
  );
}
function Admin() {
  const [state, set] = useState(demo ? "owner" : "loading");
  useEffect(() => {
    if (!db) return;
    let version = 0;
    const { data } = db.auth.onAuthStateChange((_, session) => {
      const token = ++version;
      if (!session) {
        set("login");
        return;
      }
      setTimeout(async () => {
        const r = await db!.rpc("is_owner");
        if (version === token) set(r.data ? "owner" : "denied");
      }, 0);
    });
    return () => {
      version++;
      data.subscription.unsubscribe();
    };
  }, []);
  return state === "owner" ? (
    <Page admin />
  ) : state === "login" ? (
    <Login />
  ) : state === "loading" ? (
    <Skeleton />
  ) : (
    <article>
      Không xác minh được quyền chủ sở hữu.{" "}
      <button onClick={() => db?.auth.signOut()}>Đăng xuất</button>
    </article>
  );
}
function Skeleton() {
  return (
    <div className="animate-pulse grid gap-4">
      <article className="h-52" />
      <article className="h-40" />
    </div>
  );
}
function Page({ admin = false }: { admin?: boolean }) {
  const [year, choose] = useState(admin ? 0 : current),
    [result, show] = useState<{ rows: Goal[]; stats: Stats }>(),
    [revision, reload] = useState(0);
  const [query, search] = useState(""),
    [cat, filter] = useState(""),
    [status, setStatus] = useState(""),
    [vis, setVis] = useState(""),
    [scope, setScope] = useState(""),
    [order, sort] = useState(admin ? "manual" : "desc");
  const [quick, update] = useState(blank),
    [modal, open] = useState<{ g: Goal; mode: Mode }>(),
    [error, fail] = useState(false),
    [message, say] = useState(""),
    timer = useRef(0),
    busy = useRef(false);
  const [party, toggle] = useState(localStorage.party !== "off");
  function toast(msg: string) {
    say(msg);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => say(""), 3200);
  }
  useEffect(() => {
    let active = true;
    fail(false);
    read(admin, year)
      .then((r) => {
        if (active) show(r);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [year, revision]);
  async function save(
    items: Goal[],
    replace = false,
    remove?: string,
    after?: () => void,
  ) {
    if (busy.current) return;
    busy.current = true;
    try {
      await write(
        items.map((g) => ({ ...g, updated_at: new Date().toISOString() })),
        replace,
        remove,
      );
      open(undefined);
      reload((v) => v + 1);
      after?.();
      toast(
        remove
          ? "Đã xóa mục tiêu"
          : replace
            ? "Đã khôi phục dữ liệu"
            : "Đã lưu mục tiêu",
      );
      if (
        party &&
        !replace &&
        items.some(
          (g) =>
            g.status === done &&
            result?.rows.find((r) => r.id === g.id)?.status !== done,
        )
      )
        confetti({
          particleCount: 48,
          spread: 64,
          disableForReducedMotion: true,
        });
    } catch (e) {
      toast(
        e instanceof ZodError
          ? "Kiểm tra tiêu đề, năm, liên kết và đích lớn hơn 0."
          : "Không thể lưu. Kiểm tra kết nối và quyền truy cập.",
      );
    } finally {
      busy.current = false;
    }
  }
  if (error)
    return (
      <article>
        Không tải được dữ liệu.{" "}
        <button onClick={() => reload((v) => v + 1)}>Thử lại</button>
      </article>
    );
  if (!result) return <Skeleton />;
  const { rows, stats } = result;
  const years = [
    ...new Set([
      current,
      current + 1,
      ...stats.available_years,
      ...rows.flatMap((g) => (g.target_year ? [g.target_year] : [])),
    ]),
  ].sort((a, b) => b - a);
  const period = (
    <div className="picker">
      <CalendarDays />
      <select
        aria-label="Chọn năm"
        value={year}
        onChange={(e) => {
          choose(+e.target.value);
          if (!admin) show(undefined);
        }}
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
        <option value="-1">Cả đời</option>
        <option value="0">Tất cả</option>
      </select>
      <ChevronDown size={15} />
    </div>
  );
  const list = rows
    .filter(
      (g) =>
        matches(g, year) &&
        (!scope || scope === g.scope) &&
        (!status || status === g.status) &&
        (!vis || vis === g.visibility) &&
        (!cat || cat === g.category) &&
        [g.title, g.description, g.reflection]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      order === "manual"
        ? a.sort_order - b.sort_order
        : (order === "desc" ? 1 : -1) *
          ((b.completed_at || "").localeCompare(a.completed_at || "") ||
            b.created_at.localeCompare(a.created_at)),
    );
  function shift(i: number, j: number) {
    const all = [...rows].sort((a, b) => a.sort_order - b.sort_order);
    const x = all.indexOf(list[i]),
      y = all.indexOf(list[j]);
    [all[x], all[y]] = [all[y], all[x]];
    save(
      all
        .map((g, k) => ({ ...g, sort_order: k }))
        .filter((g, k) => g.sort_order !== all[k].sort_order),
    );
  }
  const selectCats = cats.map((c) => <option key={c}>{c}</option>);
  return (
    <>
      {!admin ? (
        <>
          <div className="topPeriod">{period}</div>
          <Dashboard s={stats} year={year} />
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-5">
            <h2 className="mr-auto">Quản lý mục tiêu</h2>
            <Icon
              title={party ? "Tắt ăn mừng" : "Bật ăn mừng"}
              click={() => {
                localStorage.party = party ? "off" : "on";
                toggle(!party);
              }}
            >
              <PartyPopper opacity={party ? 1 : 0.35} />
            </Icon>
            <button
              onClick={() => {
                const a = document.createElement("a");
                a.download = "muc-tieu.json";
                a.href = URL.createObjectURL(
                  new Blob([JSON.stringify(rows, null, 2)], {
                    type: "application/json",
                  }),
                );
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              <Download />
              Xuất JSON
            </button>
            <label className="btn">
              <Upload />
              Nhập JSON
              <input
                hidden
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    const data = backup.parse(JSON.parse(await file.text()));
                    if (
                      confirm(
                        "Ghi đè toàn bộ " +
                          rows.length +
                          " mục hiện có bằng " +
                          data.length +
                          " mục trong tệp? Không thể hoàn tác.",
                      )
                    )
                      save(data, true);
                  } catch {
                    toast("Tệp JSON không đúng cấu trúc hoặc trùng ID.");
                  }
                }}
              />
            </label>
            <Icon
              title="Đăng xuất"
              click={async () => {
                if (db) {
                  const { error } = await db.auth.signOut();
                  if (error) {
                    toast("Không thể đăng xuất");
                    return;
                  }
                }
                location.hash = "/";
              }}
            >
              <LogOut />
            </Icon>
          </div>
          <article>
            <h3>
              <Plus />
              Thêm nhanh mục tiêu
            </h3>
            <form
              className="quick"
              onSubmit={(e) => {
                e.preventDefault();
                save(
                  [
                    {
                      ...quick,
                      sort_order:
                        Math.min(0, ...rows.map((g) => g.sort_order)) - 1,
                    },
                  ],
                  false,
                  undefined,
                  () => {
                    update({
                      ...quick,
                      id: crypto.randomUUID(),
                      title: "",
                      created_at: new Date().toISOString(),
                    });
                    choose(0);
                    setScope("");
                    setVis("");
                    setStatus("");
                    filter("");
                    search("");
                  },
                );
              }}
            >
              <input
                required
                placeholder="Tên mục tiêu mới"
                value={quick.title}
                onChange={(e) => update({ ...quick, title: e.target.value })}
              />
              <Period g={quick} set={update} />
              <select
                aria-label="Danh mục mới"
                value={quick.category}
                onChange={(e) =>
                  update({
                    ...quick,
                    category: e.target.value as Goal["category"],
                  })
                }
              >
                {selectCats}
              </select>
              <select
                aria-label="Hiển thị"
                value={quick.visibility}
                onChange={(e) =>
                  update({
                    ...quick,
                    visibility: e.target.value as Goal["visibility"],
                  })
                }
              >
                {options(visibility)}
              </select>
              <button className="primary">
                <Plus />
                Thêm
              </button>
            </form>
          </article>
        </>
      )}
      <section className="journal">
        <div className="filters">
          <h2>
            {admin ? "Danh sách" : "Dấu mốc hành trình"}{" "}
            <span>{list.length}</span>
          </h2>
          <div className="search">
            <Search />
            <input
              type="search"
              aria-label="Tìm kiếm"
              placeholder="Tìm kiếm..."
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <div className="picker">
            <SlidersHorizontal />
            <select
              aria-label="Danh mục"
              value={cat}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">Tất cả danh mục</option>
              {selectCats}
            </select>
            <ChevronDown size={15} />
          </div>
          <div className="picker">
            <ArrowDownUp />
            <select
              aria-label="Sắp xếp"
              value={order}
              onChange={(e) => sort(e.target.value)}
            >
              {admin && <option value="manual">Thủ công</option>}
              <option value="desc">Mới nhất</option>
              <option value="asc">Cũ nhất</option>
            </select>
            <ChevronDown size={15} />
          </div>
          {admin && (
            <div className="params">
              {period}
              <select
                aria-label="Lọc phạm vi"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
              >
                {options({
                  "": "Mọi phạm vi",
                  yearly: "Theo năm",
                  lifetime: "Cả đời",
                })}
              </select>
              <select
                aria-label="Lọc trạng thái"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {options({ "": "Mọi trạng thái", ...statuses })}
              </select>
              <select
                aria-label="Lọc hiển thị"
                value={vis}
                onChange={(e) => setVis(e.target.value)}
              >
                {options({ "": "Mọi hiển thị", ...visibility })}
              </select>
            </div>
          )}
        </div>
        {!list.length && (
          <article className="empty">
            <BookOpen />
            <h3>Chưa có mục tiêu phù hợp</h3>
            <p>Thử chọn năm khác hoặc thay đổi bộ lọc.</p>
          </article>
        )}
        <div className={admin ? "management" : "entries"}>
          {list.map((g, i) => {
            const ok = g.status === done;
            function progress(delta: number) {
              const n = Math.max(0, (g.progress_current || 0) + delta);
              const changed = {
                ...g,
                progress_current: n,
                status: n ? ("in_progress" as const) : g.status,
              };
              save([changed], false, undefined, () => {
                if (n >= g.progress_target!)
                  open({ g: changed, mode: "complete" });
              });
            }
            return admin ? (
              <article key={g.id} className="row">
                <input
                  type="checkbox"
                  aria-label={"Hoàn thành " + g.title}
                  checked={ok}
                  onChange={() =>
                    ok
                      ? save([{ ...g, status: "pending", completed_at: null }])
                      : open({ g, mode: "complete" })
                  }
                />
                <div className="grow">
                  <b>{g.title}</b>
                  <p>
                    {g.target_year || "Cả đời"} · {g.category} ·{" "}
                    {statuses[g.status]} · {visibility[g.visibility]}
                  </p>
                </div>
                {g.progress_target && !ok && (
                  <div className="flex gap-2 items-center">
                    <Icon title="Giảm" click={() => progress(-1)}>
                      <Minus />
                    </Icon>
                    {g.progress_current || 0}/{g.progress_target}{" "}
                    {g.progress_unit}
                    <Icon title="Tăng" click={() => progress(1)}>
                      <Plus />
                    </Icon>
                  </div>
                )}
                <div className="flex gap-1 ml-auto">
                  {order === "manual" && (
                    <>
                      <Icon
                        title="Lên"
                        disabled={!i}
                        click={() => shift(i, i - 1)}
                      >
                        <ArrowUp />
                      </Icon>
                      <Icon
                        title="Xuống"
                        disabled={i === list.length - 1}
                        click={() => shift(i, i + 1)}
                      >
                        <ArrowDown />
                      </Icon>
                    </>
                  )}
                  {!ok && (
                    <Icon
                      title="Chuyển năm"
                      click={() => open({ g, mode: "move" })}
                    >
                      <CalendarArrowUp />
                    </Icon>
                  )}
                  <Icon title="Sửa" click={() => open({ g, mode: "edit" })}>
                    <Pencil />
                  </Icon>
                  <Icon
                    title="Xóa"
                    click={() => {
                      if (confirm("Xóa “" + g.title + "” cùng các việc nhỏ?"))
                        save([], false, g.id);
                    }}
                  >
                    <Trash2 />
                  </Icon>
                </div>
              </article>
            ) : (
              <article
                key={g.id}
                className="entry"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ")
                    open({ g, mode: "view" });
                }}
                onClick={() => open({ g, mode: "view" })}
              >
                <div className="flex items-center gap-2">
                  <i style={{ background: colors[cats.indexOf(g.category)] }} />
                  {g.category}
                  <ChevronRight className="ml-auto" />
                </div>
                <h3>{g.title}</h3>
                <p>
                  {ok ? <CheckCircle2 color="#19a284" /> : <CircleDashed />}
                  {dateText(g)}
                </p>
                {g.reflection && <blockquote>{g.reflection}</blockquote>}
                {g.proof_url && (
                  <a
                    href={g.proof_url}
                    onClick={(e) => e.stopPropagation()}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Xem đính kèm ↗
                  </a>
                )}
              </article>
            );
          })}
        </div>
      </section>
      {modal && (
        <Editor
          initial={modal.g}
          mode={modal.mode}
          save={(g) => save([g])}
          close={() => open(undefined)}
        />
      )}
      {message &&
        createPortal(
          <div role="status" className="toast">
            {message}
          </div>,
          document.querySelector("dialog") || document.body,
        )}
    </>
  );
}
function App() {
  const [dark, set] = useState(localStorage.theme === "dark");
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <main>
      <header>
        {profile.avatar.startsWith(".") || profile.avatar.includes("/") ? (
          <img src={profile.avatar} alt="" />
        ) : (
          <span className="text-3xl">{profile.avatar}</span>
        )}
        <b>{profile.name}</b>
        {demo && (
          <span className="badge">
            <Database />
            Đang ở chế độ Demo local
          </span>
        )}
        <div className="ml-auto flex gap-2">
          <Icon title="Đổi giao diện" click={() => set(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </Icon>
          <Routes>
            <Route
              path="/admin"
              element={
                <Link className="icon" title="Xem công khai" to="/">
                  <Eye />
                </Link>
              }
            />
            <Route
              path="*"
              element={
                <Link className="icon" title="Đăng nhập quản trị" to="/admin">
                  <LockKeyhole />
                </Link>
              }
            />
          </Routes>
        </div>
      </header>
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Page />} />
      </Routes>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <HashRouter>
    <App />
  </HashRouter>,
);
