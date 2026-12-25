import { useState, useRef, useEffect, type ReactNode } from "react";
import { X, Trash2, ExternalLink, Plus } from "lucide-react";
import {
  type Goal,
  cats,
  done,
  statuses,
  visibility,
  priority,
  current,
} from "./data";
export function options(values: Record<string, string>) {
  return Object.entries(values).map(([v, l]) => (
    <option key={v} value={v}>
      {l}
    </option>
  ));
}
export function Period({ g, set }: { g: Goal; set: (g: Goal) => void }) {
  return (
    <div className="flex gap-2">
      <select
        aria-label="Phạm vi"
        value={g.scope}
        onChange={(e) =>
          set({
            ...g,
            scope: e.target.value as Goal["scope"],
            target_year: e.target.value === "yearly" ? current : null,
          })
        }
      >
        {options({ yearly: "Theo năm", lifetime: "Cả đời" })}
      </select>
      {g.scope === "yearly" && (
        <input
          className="year"
          aria-label="Năm"
          type="number"
          min={1000}
          max={9999}
          required
          value={g.target_year || ""}
          onChange={(e) => set({ ...g, target_year: +e.target.value })}
        />
      )}
    </div>
  );
}
export type Mode = "edit" | "complete" | "move" | "view";
export function dateText(g: Goal) {
  return g.completed_at
    ? g.completed_at.slice(0, 10).split("-").reverse().join("/")
    : statuses[g.status];
}
const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export function Modal({
  close,
  children,
}: {
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <button className="icon float-right" aria-label="Đóng" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function Editor({
  initial: g,
  mode,
  save,
  close,
}: {
  initial: Goal;
  mode: Mode;
  save: (g: Goal) => void;
  close: () => void;
}) {
  const complete = mode === "complete",
    edit = mode === "edit",
    move = mode === "move";
  const [a, set] = useState<Goal>(
    move
      ? {
          ...g,
          target_year: g.target_year ? g.target_year + 1 : current,
          scope: "yearly",
        }
      : complete
        ? { ...g, status: done }
        : g,
  );
  const [step, change] = useState("");
  function patch(x: Partial<Goal>) {
    set({ ...a, ...x });
  }
  function finish(v: Goal) {
    save({
      ...v,
      completed_at:
        v.status === done ? v.completed_at || today() + "T12:00:00Z" : null,
      subtasks: v.subtasks.map((s, i) => ({ ...s, sort_order: i })),
    });
  }
  function add() {
    if (step.trim()) {
      patch({
        subtasks: [
          ...a.subtasks,
          {
            id: crypto.randomUUID(),
            title: step.trim(),
            is_done: false,
            sort_order: 0,
          },
        ],
      });
      change("");
    }
  }
  return (
    <Modal close={close}>
      {mode === "view" ? (
        <div className="grid gap-4 detail">
          <p>
            {g.category} · {g.target_year || "Cả đời"}
          </p>
          <h2>{g.title}</h2>
          <b>{dateText(g)}</b>
          {g.description && <div>{g.description}</div>}
          {g.progress_target && (
            <div>
              {g.progress_current || 0} / {g.progress_target} {g.progress_unit}
            </div>
          )}
          {g.subtasks.map((s) => (
            <div key={s.id}>
              {s.is_done ? "✓" : "○"} {s.title}
            </div>
          ))}
          {g.reflection && <blockquote>{g.reflection}</blockquote>}
          {g.proof_url && (
            <a
              className="flex gap-2"
              href={g.proof_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Xem ảnh hoặc bài viết <ExternalLink />
            </a>
          )}
        </div>
      ) : (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            finish(a);
          }}
        >
          <h2>
            {edit
              ? "Sửa mục tiêu"
              : move
                ? "Chuyển năm"
                : "Hoàn thành mục tiêu"}
          </h2>
          {!edit && <b>{g.title}</b>}
          {move && (
            <label>
              Năm đích
              <input
                required
                type="number"
                min={1000}
                max={9999}
                value={a.target_year || ""}
                onChange={(e) => patch({ target_year: +e.target.value })}
              />
            </label>
          )}
          {edit && (
            <>
              <label>
                Tiêu đề
                <input
                  required
                  pattern=".*\S.*"
                  value={a.title}
                  onChange={(e) => patch({ title: e.target.value })}
                />
              </label>
              <label>
                Mô tả
                <textarea
                  value={a.description || ""}
                  onChange={(e) => patch({ description: e.target.value })}
                />
              </label>
              <Period g={a} set={set} />
              <div className="fields">
                {(
                  ["category", "visibility", "status", "priority"] as const
                ).map((k, i) => (
                  <label key={k}>
                    {["Danh mục", "Hiển thị", "Trạng thái", "Ưu tiên"][i]}
                    <select
                      value={a[k]}
                      onChange={(e) => patch({ [k]: e.target.value })}
                    >
                      {options(
                        [
                          Object.fromEntries(cats.map((c) => [c, c])),
                          visibility,
                          statuses,
                          priority,
                        ][i],
                      )}
                    </select>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(["progress_current", "progress_target"] as const).map(
                  (k, i) => (
                    <label key={k}>
                      {i ? "Đích" : "Hiện tại"}
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={a[k] ?? ""}
                        onChange={(e) =>
                          patch({
                            [k]: e.target.value === "" ? null : +e.target.value,
                          })
                        }
                      />
                    </label>
                  ),
                )}
                <label>
                  Đơn vị
                  <input
                    value={a.progress_unit || ""}
                    onChange={(e) => patch({ progress_unit: e.target.value })}
                  />
                </label>
              </div>
              <b>Việc nhỏ</b>
              {a.subtasks.map((s) => (
                <div key={s.id} className="flex gap-2 items-center">
                  <input
                    type="checkbox"
                    checked={s.is_done}
                    onChange={() =>
                      patch({
                        subtasks: a.subtasks.map((t) =>
                          t === s ? { ...t, is_done: !t.is_done } : t,
                        ),
                      })
                    }
                  />
                  <span className="grow">{s.title}</span>
                  <button
                    type="button"
                    aria-label="Xóa việc nhỏ"
                    onClick={() =>
                      patch({ subtasks: a.subtasks.filter((t) => s !== t) })
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  placeholder="Thêm việc nhỏ"
                  value={step}
                  onChange={(e) => change(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      add();
                    }
                  }}
                />
                <button type="button" onClick={add} aria-label="Thêm việc nhỏ">
                  <Plus />
                </button>
              </div>
            </>
          )}
          {!move && (
            <>
              {a.status === done && (
                <label>
                  Ngày hoàn thành
                  <input
                    type="date"
                    required
                    max={today()}
                    value={a.completed_at?.slice(0, 10) ?? today()}
                    onChange={(e) =>
                      patch({
                        completed_at: e.target.value
                          ? e.target.value + "T12:00:00Z"
                          : null,
                      })
                    }
                  />
                </label>
              )}
              <label>
                Cảm nhận
                <textarea
                  value={a.reflection || ""}
                  onChange={(e) => patch({ reflection: e.target.value })}
                />
              </label>
              <label>
                Link ảnh hoặc bài viết
                <input
                  type="url"
                  pattern="https?://.+"
                  placeholder="https://"
                  value={a.proof_url || ""}
                  onChange={(e) => patch({ proof_url: e.target.value || null })}
                />
              </label>
              <p>
                Nội dung và việc nhỏ sẽ hiển thị cùng mục tiêu khi công khai.
              </p>
            </>
          )}
          <div className="flex gap-2 justify-end">
            {complete && (
              <button
                type="button"
                onClick={() => finish({ ...g, status: done })}
              >
                Bỏ qua và lưu
              </button>
            )}
            <button className="primary">{move ? "Chuyển năm" : "Lưu"}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
