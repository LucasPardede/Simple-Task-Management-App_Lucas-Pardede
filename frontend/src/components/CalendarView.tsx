"use client";

import StatusBadge from "@/components/StatusBadge";
import type { Task } from "@/types";

interface CalendarViewProps {
  tasks: Task[];
  todayISO: string;
  onEdit: (task: Task) => void;
}

function formatDeadlineFull(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts.map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dateObj);
}

export default function CalendarView({
  tasks,
  todayISO,
  onEdit,
}: CalendarViewProps) {
  const overdue = tasks.filter(
    (t) => t.deadline < todayISO && t.status !== "Done"
  );
  const dueToday = tasks.filter((t) => t.deadline === todayISO);
  const upcoming = tasks.filter((t) => t.deadline > todayISO);
  const pastDone = tasks.filter(
    (t) => t.deadline < todayISO && t.status === "Done"
  );

  const sections = [
    {
      title: "Terlewat (Overdue)",
      badge: "bg-rose-100 text-rose-700",
      border: "border-l-rose-500",
      items: overdue,
    },
    {
      title: "Hari Ini (WIB)",
      badge: "bg-amber-100 text-amber-800",
      border: "border-l-amber-500",
      items: dueToday,
    },
    {
      title: "Mendatang",
      badge: "bg-indigo-100 text-indigo-700",
      border: "border-l-indigo-500",
      items: upcoming,
    },
    {
      title: "Selesai Sebelumnya",
      badge: "bg-emerald-100 text-emerald-700",
      border: "border-l-emerald-500",
      items: pastDone,
    },
  ].filter((sec) => sec.items.length > 0);

  if (sections.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-slate-500">
        Tidak ada jadwal task yang cocok dengan filter saat ini.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {sections.map((section) => (
        <section
          key={section.title}
          className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              {section.title}
            </h2>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${section.badge}`}
            >
              {section.items.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {section.items.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onEdit(task)}
                className={`flex w-full flex-col gap-2 border-l-4 px-5 py-3.5 text-left transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between ${section.border}`}
              >
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm font-semibold ${
                      task.status === "Done"
                        ? "text-slate-500 line-through decoration-slate-300"
                        : "text-slate-900"
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatDeadlineFull(task.deadline)} ·{" "}
                    {task.assignee_name || "Belum ditugaskan"}
                  </p>
                </div>
                <div className="shrink-0">
                  <StatusBadge status={task.status} />
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
