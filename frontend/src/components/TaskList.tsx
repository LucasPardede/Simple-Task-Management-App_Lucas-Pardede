"use client";

import { useState } from "react";
import {
  getStatusDotClass,
  getStatusSelectClass,
} from "@/components/StatusBadge";
import type { Task, TaskStatus } from "@/types";

interface TaskListProps {
  tasks: Task[];
  loading: boolean;
  updatingTaskId: number | null;
  hasActiveFilter: boolean;
  onStatusChange: (taskId: number, newStatus: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onCreateFirst: () => void;
}

const GROUPS: {
  status: TaskStatus;
  label: string;
  pillBg: string;
}[] = [
  { status: "In Progress", label: "IN PROGRESS", pillBg: "bg-blue-600 text-white" },
  { status: "Todo", label: "TO DO", pillBg: "bg-slate-600 text-white" },
  { status: "Done", label: "DONE", pillBg: "bg-emerald-600 text-white" },
];

const AVATAR_COLORS = [
  "bg-violet-100 text-violet-700 ring-violet-200",
  "bg-sky-100 text-sky-700 ring-sky-200",
  "bg-indigo-100 text-indigo-700 ring-indigo-200",
  "bg-teal-100 text-teal-700 ring-teal-200",
  "bg-amber-100 text-amber-700 ring-amber-200",
  "bg-rose-100 text-rose-700 ring-rose-200",
];

function getAvatarClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function getTodayJakartaISO(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function formatDeadline(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts.map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dateObj);
}

function StatusSelect({
  task,
  disabled,
  onChange,
}: {
  task: Task;
  disabled: boolean;
  onChange: (newStatus: TaskStatus) => void;
}) {
  return (
    <div className="relative inline-flex items-center">
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full ${getStatusDotClass(
          task.status
        )}`}
      />
      <select
        aria-label={`Ubah status untuk ${task.title}`}
        value={task.status}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as TaskStatus)}
        className={`cursor-pointer appearance-none rounded-full border-0 py-1 pl-6 pr-6 text-xs font-semibold ring-1 ring-inset transition focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-wait disabled:opacity-60 ${getStatusSelectClass(
          task.status
        )}`}
      >
        <option value="Todo">Todo</option>
        <option value="In Progress">In Progress</option>
        <option value="Done">Done</option>
      </select>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute right-2 h-3 w-3 opacity-60"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={2.2}
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m19.5 8.25-7.5 7.5-7.5-7.5"
        />
      </svg>
    </div>
  );
}

export default function TaskList({
  tasks,
  loading,
  updatingTaskId,
  hasActiveFilter,
  onStatusChange,
  onEdit,
  onDelete,
  onCreateFirst,
}: TaskListProps) {
  const todayISO = getTodayJakartaISO();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggleGroup = (status: TaskStatus) => {
    setCollapsed((prev) => ({ ...prev, [status]: !prev[status] }));
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="space-y-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="flex animate-pulse items-center justify-between gap-4 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0"
            >
              <div className="w-2/5 space-y-2">
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-full rounded bg-slate-100" />
              </div>
              <div className="h-7 w-24 rounded-full bg-slate-200" />
              <div className="h-4 w-24 rounded bg-slate-200" />
              <div className="h-7 w-20 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
        <h3 className="text-base font-semibold text-slate-900">
          {hasActiveFilter ? "Task tidak ditemukan" : "Belum ada task"}
        </h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          {hasActiveFilter
            ? "Tidak ada task yang cocok dengan filter atau kata kunci pencarian saat ini."
            : "Mulai kelola pekerjaan tim Anda dengan menambahkan task pertama."}
        </p>
        {!hasActiveFilter && (
          <button
            type="button"
            onClick={onCreateFirst}
            className="mt-5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-violet-700 hover:to-indigo-700"
          >
            + Tambah Task
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {GROUPS.map((group) => {
        const groupTasks = tasks.filter((t) => t.status === group.status);
        if (groupTasks.length === 0) return null;
        const isCollapsed = Boolean(collapsed[group.status]);

        return (
          <section
            key={group.status}
            className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm"
          >
            {/* ClickUp-style collapsible group header */}
            <button
              type="button"
              onClick={() => toggleGroup(group.status)}
              className="flex w-full items-center justify-between bg-slate-50/90 px-4 py-2.5 text-left transition hover:bg-slate-100/80"
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                    isCollapsed ? "-rotate-90" : "rotate-0"
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m19.5 8.25-7.5 7.5-7.5-7.5"
                  />
                </svg>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider ${group.pillBg}`}
                >
                  {group.label}
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-500">
                  {groupTasks.length}
                </span>
              </div>
              <span className="hidden text-[10px] font-semibold uppercase tracking-wider text-slate-400 md:inline">
                Status · Deadline · Assignee · Aksi
              </span>
            </button>

            {!isCollapsed && (
              <div className="divide-y divide-slate-100 border-t border-slate-200/70">
                {groupTasks.map((task) => {
                  const isOverdue =
                    task.deadline < todayISO && task.status !== "Done";
                  const isDueToday = task.deadline === todayISO;
                  const isUpdating = updatingTaskId === task.id;

                  return (
                    <div
                      key={task.id}
                      className="flex flex-col gap-3 px-4 py-3 transition hover:bg-indigo-50/30 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 sm:inline">
                            #{task.id}
                          </span>
                          <p
                            className={`truncate text-sm font-semibold ${
                              task.status === "Done"
                                ? "text-slate-500 line-through decoration-slate-300"
                                : "text-slate-900"
                            }`}
                          >
                            {task.title}
                          </p>
                        </div>
                        {task.description && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                            {task.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 md:shrink-0 md:gap-5">
                        <StatusSelect
                          task={task}
                          disabled={isUpdating}
                          onChange={(newStatus) =>
                            onStatusChange(task.id, newStatus)
                          }
                        />

                        <span
                          className={`inline-flex min-w-[105px] items-center gap-1.5 text-xs font-medium ${
                            isOverdue
                              ? "text-rose-600"
                              : isDueToday
                                ? "text-amber-700"
                                : "text-slate-500"
                          }`}
                        >
                          <svg
                            className="h-3.5 w-3.5 shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.8}
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
                            />
                          </svg>
                          {formatDeadline(task.deadline)}
                        </span>

                        <div className="flex min-w-[130px] items-center gap-2">
                          {task.assignee_name ? (
                            <>
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ring-1 ring-inset ${getAvatarClass(
                                  task.assignee_name
                                )}`}
                              >
                                {getInitials(task.assignee_name)}
                              </span>
                              <span className="truncate text-xs font-medium text-slate-700">
                                {task.assignee_name}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs italic text-slate-400">
                              Unassigned
                            </span>
                          )}
                        </div>

                        <div className="ml-auto flex items-center gap-1 md:ml-0">
                          <button
                            type="button"
                            onClick={() => onEdit(task)}
                            className="rounded-lg border border-transparent px-2 py-1 text-xs font-medium text-slate-600 transition hover:border-slate-200 hover:bg-white hover:text-indigo-700"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(task)}
                            className="rounded-lg border border-transparent px-2 py-1 text-xs font-medium text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
