import {
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartColumn,
  ChartPie,
  Compass,
  Flag,
  Target,
  Trophy,
  Sparkles,
} from "lucide-react";
import { cats, type Stats } from "./data";
import { profile } from "./config/profile";
export const colors = [
  "#497ce1",
  "#28b59a",
  "#f7a349",
  "#9677df",
  "#f17483",
  "#6ebddf",
];
export function Dashboard({ s, year }: { s: Stats; year: number }) {
  const pct = s.year_completion_rate;
  const data = cats.map((name, i) => ({
    name,
    value: s.by_category[name] || 0,
    fill: colors[i % colors.length],
  }));
  const scope = year > 0 ? year : year ? "cả đời" : "tổng thể";
  return (
    <>
      <section className="hero">
        <div className="eyebrow">
          <Compass size={17} /> NHẬT KÝ MỤC TIÊU
        </div>
        <h1>Hành trình của tôi</h1>
        <p>{profile.bio}</p>
      </section>
      <section className="metrics">
        <article>
          <div>
            <h3>
              <Target />
              Tiến độ {scope}
            </h3>
            <strong>
              {s.year_completed} <small>/ {s.year_total}</small>
            </strong>
            <p>Còn lại {s.year_remaining} mục tiêu</p>
          </div>
          <div
            className="progressRing"
            style={{
              background:
                "conic-gradient(var(--blue) " + pct + "%,var(--pale) 0)",
            }}
          >
            <b>{pct}%</b>
          </div>
        </article>
        <article>
          <div>
            <h3>
              <Trophy color="#e99125" />
              Tổng thành tựu
            </h3>
            <strong>{s.total_completed_all_time}</strong>
            <p>Đã hoàn thành từ trước đến nay</p>
          </div>
          <div className="award">
            <Trophy size={66} strokeWidth={1.5} />
            <Sparkles size={20} />
            <Sparkles size={15} />
          </div>
        </article>
        <article>
          <div>
            <h3>
              <Flag color="#169980" />
              Bucket List cả đời
            </h3>
            <strong>
              {s.lifetime_completed} <small>/ {s.lifetime_total}</small>
            </strong>
            <p>Cột mốc đã chinh phục</p>
          </div>
          <svg className="peak" viewBox="0 0 150 110">
            <circle cx="91" cy="68" r="47" fill="#dff7ef" />
            <path
              fill="#99ded0"
              d="M0 110L55 50L104 110M78 110L134 61L166 92V110"
            />
            <path fill="#47b59f" d="M30 110L93 32L157 110" />
            <path fill="#e4fff6" d="M70 60L93 32L115 59L99 53L90 63L85 53" />
            <path stroke="#158675" strokeWidth="3" d="M93 33V5" />
            <path fill="#1aa18a" d="M94 5L122 13L94 22" />
          </svg>
        </article>
      </section>
      <section className="charts">
        <article>
          <h3>
            <ChartColumn />
            Hoàn thành theo tháng{" "}
            <span className="ml-auto text-xs muted">
              {year > 0 ? year : "Mọi năm"}
            </span>
          </h3>
          <div className="plot">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={s.by_month.map((n, i) => ({ m: "T" + (i + 1), n }))}
                margin={{ top: 9, right: 0, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="4 4"
                  stroke="var(--line)"
                />
                <XAxis
                  dataKey="m"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  tickMargin={10}
                />
                <YAxis
                  width={26}
                  allowDecimals={false}
                  tickCount={6}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, (v: number) => Math.max(4, v + 1)]}
                />
                <Tooltip
                  cursor={{ fill: "var(--pale)" }}
                  contentStyle={{ background: "var(--card)", borderRadius: 10 }}
                />
                <Bar
                  animationDuration={480}
                  dataKey="n"
                  name="Đã xong"
                  fill="#5485ea"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={29}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article>
          <h3>
            <ChartPie />
            Phân bổ danh mục
          </h3>
          <div className="distribution">
            <div className="donut">
              <PieChart width={162} height={162}>
                <Pie
                  animationDuration={480}
                  data={
                    s.year_completed
                      ? data.filter((d) => d.value)
                      : [{ value: 1, fill: "var(--line)" }]
                  }
                  dataKey="value"
                  innerRadius={55}
                  outerRadius={76}
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={2}
                  stroke="none"
                  cornerRadius={3}
                />
              </PieChart>
              <div>
                <strong>{s.year_completed}</strong>
                <p>Đã xong</p>
              </div>
            </div>
            <div className="legend">
              {data.map((d) => (
                <div key={d.name}>
                  <i style={{ background: d.fill }} />
                  {d.name}
                  <b className="ml-auto">{d.value}</b>
                </div>
              ))}
            </div>
          </div>
        </article>
      </section>
    </>
  );
}
