"use client";

import type { Task } from "@/types";

interface SummaryCardsProps {
  tasks: Task[];
}

export default function SummaryCards({ tasks }: SummaryCardsProps) {
  const total = tasks.length;
  const todo = tasks.filter((t) => t.status === "Todo").length;
  const inProgress = tasks.filter((t) => t.status === "In Progress").length;
  const done = tasks.filter((t) => t.status === "Done").length;
  const completionPct = total > 0 ? Math.round((done / total) * 100) : 0;

  const cards = [
    {
      label: "Total Task",
      value: total,
      subtext: total > 0 ? `${completionPct}% selesai` : "Belum ada task",
      accent:
        "bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-sm shadow-indigo-500/20",
      valueColor: "text-slate-900",
      barColor: "bg-gradient-to-r from-violet-500 to-indigo-500",
      barPct: completionPct,
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 0 1 0 3.75H5.625a1.875 1.875 0 0 1 0-3.75Z"
        />
      ),
    },
    {
      label: "To Do",
      value: todo,
      subtext: "Menunggu dikerjakan",
      accent: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
      valueColor: "text-slate-800",
      barColor: "bg-slate-400",
      barPct: total > 0 ? Math.round((todo / total) * 100) : 0,
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
        />
      ),
    },
    {
      label: "In Progress",
      value: inProgress,
      subtext: "Sedang berjalan",
      accent:
        "bg-gradient-to-br from-blue-500 to-indigo-500 text-white shadow-sm shadow-blue-500/20",
      valueColor: "text-blue-700",
      barColor: "bg-gradient-to-r from-blue-500 to-indigo-500",
      barPct: total > 0 ? Math.round((inProgress / total) * 100) : 0,
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
        />
      ),
    },
    {
      label: "Done",
      value: done,
      subtext: "Sudah selesai",
      accent:
        "bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/20",
      valueColor: "text-emerald-700",
      barColor: "bg-gradient-to-r from-emerald-500 to-teal-500",
      barPct: completionPct,
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
        />
      ),
    },
  ];

  return (
    <section
      aria-label="Ringkasan Task"
      className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className="group rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {card.label}
            </p>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl transition group-hover:scale-105 ${card.accent}`}
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                aria-hidden="true"
              >
                {card.icon}
              </svg>
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <p
              className={`text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl ${card.valueColor}`}
            >
              {card.value}
            </p>
            <span className="truncate text-[11px] font-medium text-slate-400">
              {card.subtext}
            </span>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${card.barColor}`}
              style={{ width: `${card.barPct}%` }}
            />
          </div>
        </div>
      ))}
    </section>
  );
}
