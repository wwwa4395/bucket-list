import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { profile } from "./config/profile";
export const cats = profile.categories;
export const current = new Date().getFullYear();
export const done = "completed";
export const statuses = {
  pending: "Chưa làm",
  in_progress: "Đang làm",
  completed: "Đã xong",
};
export const visibility = {
  completed_only: "Khi hoàn thành",
  always_public: "Luôn công khai",
  private: "Riêng tư",
};
export const priority = { low: "Thấp", medium: "Trung bình", high: "Cao" };
const date = z.iso.datetime({ offset: true });
const title = z.string().trim().min(1);
const goal = z
  .object({
    id: z.uuid(),
    title,
    description: z.string().nullable(),
    scope: z.enum(["yearly", "lifetime"]),
    target_year: z.int().min(1000).max(9999).nullable(),
    category: z.enum(cats),
    priority: z.enum(["low", "medium", "high"]),
    visibility: z.enum(["completed_only", "always_public", "private"]),
    status: z.enum(["pending", "in_progress", "completed"]),
    progress_current: z.number().nonnegative().nullable(),
    progress_target: z.number().positive().nullable(),
    progress_unit: z.string().nullable(),
    completed_at: date.nullable(),
    reflection: z.string().nullable(),
    proof_url: z.url({ protocol: /^https?$/ }).nullable(),
    sort_order: z.int32(),
    created_at: date,
    updated_at: date,
    subtasks: z.array(
      z.object({
        id: z.uuid(),
        title,
        is_done: z.boolean(),
        sort_order: z.int32(),
      }),
    ),
  })
  .refine((g) => (g.scope === "yearly") === (g.target_year !== null));
export const backup = z.array(goal).refine((a) => {
  const ids = a.flatMap((g) => [g.id, ...g.subtasks.map((s) => s.id)]);
  return ids.length === new Set(ids).size;
});
export type Goal = z.infer<typeof goal>;
export function blank(): Goal {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: "",
    description: null,
    scope: "yearly",
    target_year: current,
    category: cats[0],
    priority: "medium",
    visibility: "completed_only",
    status: "pending",
    progress_current: null,
    progress_target: null,
    progress_unit: null,
    completed_at: null,
    reflection: null,
    proof_url: null,
    sort_order: 0,
    created_at: now,
    updated_at: now,
    subtasks: [],
  };
}
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;
export const demo = !(url && key);
export const db = demo ? null : createClient(url, key);
const guest = demo
  ? null
  : createClient(url, key, {
      auth: {
        storageKey: "guest",
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
const storage = "diary-v1";
function local(): Goal[] {
  const raw = localStorage.getItem(storage);
  if (raw) return backup.parse(JSON.parse(raw));
  const titles = [
    "Đọc 12 cuốn sách",
    "Chạy 5 km đầu tiên",
    "Khám phá phố cổ Hội An",
    "Học chụp ảnh film",
    "Lập quỹ dự phòng",
    "Viết nhật ký 30 ngày",
    "Hoàn thành khóa học thiết kế",
    "Leo núi Bà Đen",
    "Học bơi sải",
    "Tự làm bánh mì",
    "Tiết kiệm cho chuyến đi xa",
    "Dành một ngày không mạng xã hội",
    "Thử sức với gốm",
    "Chạy giải 10 km",
    "Ngắm bình minh ở Tà Xùa",
    "Thuyết trình bằng tiếng Anh",
    "Đạp xe quanh hồ Tây",
    "Đi bộ 100 km",
    "Tập đàn piano",
    "Học tiếng Nhật",
    "Chụp ảnh gia đình",
    "Tập yoga",
    "Học lặn",
    "Mở sổ tiết kiệm",
    "Dự án cá nhân",
    "Chinh phục Fansipan",
    "Ngắm cực quang",
    "Đi xuyên Việt",
    "Trồng một khu vườn",
    "Xuất bản sách",
    "Ghé thăm Kyoto",
    "Ngủ dưới trời sao",
    "Chèo SUP",
    "Học làm cà phê",
    "Tặng sách cho thư viện",
    "Thử chạy trail",
    "Cắm trại bên biển",
    "Làm quen với thiền",
    "Tham gia câu lạc bộ sách",
    "Chăm sóc cây xanh",
  ];
  const rows = titles.map((title, i): Goal => {
    const life = i >= 25 && i < 33,
      year = i >= 33 ? current - 1 : current,
      ok = i < 15 || i >= 33 || (life && i < 30);
    const month =
      i < 15 ? [0, 1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 5, 5, 6, 6][i] : i % 10;
    return {
      ...blank(),
      title,
      sort_order: i,
      scope: life ? "lifetime" : "yearly",
      target_year: life ? null : year,
      category:
        cats[
          life
            ? 2
            : ([0, 1, 2, 3, 4, 5, 0, 2, 1, 3, 4, 5, 3, 1, 2, 0, 1, 1][i] ??
              i % 6)
        ] ?? cats[0],
      status: ok ? done : i < 19 ? "in_progress" : "pending",
      visibility:
        i === 24
          ? "private"
          : i >= 15 && i < 19
            ? "always_public"
            : "completed_only",
      completed_at: ok
        ? new Date(
            Date.UTC(life ? current - 2 : year, month, i + 2 > 28 ? 10 : i + 2),
          ).toISOString()
        : null,
      reflection:
        [
          "Lần đầu tự tay tạo ra một chiếc cốc nhỏ.",
          "Về đích chậm nhưng rất vui!",
          "Biển mây đẹp hơn cả những gì mình tưởng tượng.",
        ][i - 12] ?? null,
      ...(i === 17
        ? {
            progress_current: 68,
            progress_target: 100,
            progress_unit: "km",
            subtasks: [
              {
                id: crypto.randomUUID(),
                title: "Đi bộ 50 km",
                is_done: true,
                sort_order: 0,
              },
            ],
          }
        : {}),
    };
  });
  localStorage.setItem(storage, JSON.stringify(rows));
  return rows;
}
export const matches = (g: Goal, y: number) =>
  !y || g.target_year === y || (y === -1 && !g.target_year);
function aggregate(rows: Goal[], year: number) {
  const v = rows.filter((g) => g.visibility !== "private"),
    y = v.filter((g) => matches(g, year)),
    c = v.filter((g) => g.status === done),
    d = c.filter((g) => matches(g, year)),
    l = v.filter((g) => !g.target_year);
  return {
    year_total: y.length,
    year_completed: d.length,
    year_remaining: y.length - d.length,
    year_completion_rate: Math.round((100 * d.length) / (y.length || 1)),
    year_in_progress: y.filter((g) => g.status === "in_progress").length,
    lifetime_completed: l.filter((g) => g.status === done).length,
    lifetime_total: l.length,
    total_completed_all_time: c.length,
    by_category: Object.fromEntries(
      cats.map((k) => [k, d.filter((g) => g.category === k).length]),
    ),
    by_month: Array.from(
      { length: 12 },
      (_, i) =>
        c.filter(
          (g) =>
            g.completed_at &&
            +g.completed_at.slice(5, 7) === i + 1 &&
            (!year ||
              (year === -1 && !g.target_year) ||
              +g.completed_at.slice(0, 4) === year),
        ).length,
    ),
    available_years: v.flatMap((g) => (g.target_year ? [g.target_year] : [])),
  };
}
export type Stats = ReturnType<typeof aggregate>;
export async function read(admin: boolean, year: number) {
  const client = admin ? db : guest;
  if (!client) {
    const rows = local();
    return {
      rows: admin
        ? rows
        : rows.filter(
            (g) =>
              matches(g, year) &&
              (g.visibility === "always_public" ||
                (g.visibility === "completed_only" && g.status === done)),
          ),
      stats: aggregate(rows, year),
    };
  }
  const rows: Goal[] = [];
  for (;;) {
    let q = client
      .from("goals")
      .select("*,subtasks(*)")
      .order("sort_order")
      .order("id")
      .range(rows.length, rows.length + 499);
    if (!admin && year)
      q = year === -1 ? q.is("target_year", null) : q.eq("target_year", year);
    const { data, error } = await q;
    if (error) throw error;
    rows.push(...backup.parse(data));
    if (data.length < 500) break;
  }
  rows.forEach((g) => g.subtasks.sort((a, b) => a.sort_order - b.sort_order));
  if (admin) return { rows, stats: aggregate(rows, year) };
  const { data, error } = await client.rpc("get_public_stats", {
    p_year: year,
  });
  if (error) throw error;
  return { rows, stats: data as Stats };
}
export async function write(items: Goal[], replace = false, remove?: string) {
  const clean = backup.parse(items);
  if (db) {
    const { error } = remove
      ? await db.from("goals").delete().eq("id", remove).select().single()
      : await db.rpc("save_goals", { items: clean, replace_all: replace });
    if (error) throw error;
  } else {
    const rest = replace
      ? []
      : local().filter(
          (g) => g.id !== remove && !items.some((i) => i.id === g.id),
        );
    localStorage.setItem(
      storage,
      JSON.stringify(backup.parse([...clean, ...rest])),
    );
  }
}
