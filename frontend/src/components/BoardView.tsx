"use client";

import { useState } from "react";
import { getStatusDotClass, getStatusSelectClass } from "@/components/StatusBadge";
import type { Task, TaskStatus } from "@/types";

interface BoardViewProps {
  tasks: Task[];
  loading: boolean;
  updatingTaskId: number | null;
  statusFilter: TaskStatus | "All";
  onStatusChange: (taskId: number, newStatus: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onAddInColumn: (status: TaskStatus) => void;
}

const COLUMNS: {
  status: TaskStatus;
  title: string;
  headerBg: string;
  topBar: string;
  countBg: string;
  dropRing: string;
  emptyText: string;
}[] = [
  {
    status: "Todo",
    title: "To Do",
    headerBg: "bg-slate-100/90",
    topBar: "bg-slate-400",
    countBg: "bg-slate-200/80 text-slate-700",
    dropRing: "ring-2 ring-slate-400 bg-slate-200/50",
    emptyText: "Tarik kartu ke sini atau tambah baru",
  },
  {
    status: "In Progress",
    title: "In Progress",
    headerBg: "bg-blue-50/90",
    topBar: "bg-gradient-to-r from-blue-500 to-indigo-500",
    countBg: "bg-blue-100 text-blue-700",
    dropRing: "ring-2 ring-blue-400 bg-blue-50/80",
    emptyText: "Tarik task yang sedang dikerjakan",
  },
  {
    status: "Done",
    title: "Done",
    headerBg: "bg-emerald-50/90",
    topBar: "bg-gradient-to-r from-emerald-500 to-teal-500",
    countBg: "bg-emerald-100 text-emerald-700",
    dropRing: "ring-2 ring-emerald-400 bg-emerald-50/80",
    emptyText: "Tarik task yang sudah selesai",
  },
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

function formatDeadlineShort(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts.map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(dateObj);
}

export default function BoardView({
  tasks,
  loading,
  updatingTaskId,
  statusFilter,
  onStatusChange,
  onEdit,
  onDelete,
  onAddInColumn,
}: BoardViewProps) {
  const todayISO = getTodayJakartaISO();
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const visibleColumns =
    statusFilter === "All"
      ? COLUMNS
      : COLUMNS.filter((col) => col.status === statusFilter);

  const handleDragStart = (e: React.DragEvent, taskId: number) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData("text/plain", String(taskId));
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setDragOverCol(null);
  };

  const handleDrop = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const rawId = e.dataTransfer.getData("text/plain");
    const taskId = Number(rawId || draggedTaskId);
    setDraggedTaskId(null);
    setDragOverCol(null);

    if (!taskId) return;
    const found = tasks.find((t) => t.id === taskId);
    if (!found || found.status === targetStatus) return;
    onStatusChange(taskId, targetStatus);
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[1, 2, 3].map((col) => (
          <div
            key={col}
            className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-100/70 p-3.5"
          >
            <div className="h-6 w-28 animate-pulse rounded-lg bg-slate-200" />
            {[1, 2].map((card) => (
              <div
                key={card}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-1 gap-4 ${
        visibleColumns.length === 1
          ? "md:max-w-lg md:grid-cols-1"
          : "md:grid-cols-3"
      }`}
    >
      {visibleColumns.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.status);
        const isOver = dragOverCol === col.status;

        return (
          <section
            key={col.status}
            aria-label={`Kolom ${col.title}`}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (dragOverCol !== col.status) setDragOverCol(col.status);
            }}
            onDragLeave={() => {
              if (dragOverCol === col.status) setDragOverCol(null);
            }}
            onDrop={(e) => handleDrop(e, col.status)}
            className={`flex min-h-[280px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100/80 shadow-sm transition ${
              isOver ? col.dropRing : ""
            }`}
          >
            {/* Trello colored top bar */}
            <div className={`h-1.5 w-full ${col.topBar}`} />

            {/* Column header */}
            <div
              className={`flex items-center justify-between border-b border-slate-200/70 px-3.5 py-2.5 ${col.headerBg}`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${getStatusDotClass(
                    col.status
                  )}`}
                />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  {col.title}
                </h2>
                <span
                  className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${col.countBg}`}
                >
                  {columnTasks.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onAddInColumn(col.status)}
                className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition hover:bg-white/90 hover:text-indigo-600"
                title={`Tambah task di ${col.title}`}
                aria-label={`Tambah task di ${col.title}`}
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2.2}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4.5v15m7.5-7.5h-15"
                  />
                </svg>
              </button>
            </div>

            {/* Cards Stack */}
            <div className="flex flex-1 flex-col gap-2.5 p-3">
              {columnTasks.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 bg-white/50 px-4 py-8 text-center">
                  <p className="text-xs font-medium text-slate-400">
                    {col.emptyText}
                  </p>
                </div>
              ) : (
                columnTasks.map((task) => {
                  const isOverdue =
                    task.deadline < todayISO && task.status !== "Done";
                  const isDueToday = task.deadline === todayISO;
                  const isUpdating = updatingTaskId === task.id;
                  const isDragging = draggedTaskId === task.id;

                  return (
                    <article
                      key={task.id}
                      draggable={!isUpdating}
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={handleDragEnd}
                      className={`group relative flex cursor-grab flex-col gap-2.5 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition duration-150 active:cursor-grabbing ${
                        isDragging
                          ? "scale-[0.98] opacity-50 ring-2 ring-indigo-400"
                          : "hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                      }`}
                    >
                      {/* Top Label Pill & Actions */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isOverdue && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-600 ring-1 ring-inset ring-rose-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              Terlewat
                            </span>
                          )}
                          {!isOverdue && isDueToday && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 ring-1 ring-inset ring-amber-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                              Hari ini
                            </span>
                          )}
                          {task.status === "Done" && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-200">
                              Selesai
                            </span>
                          )}
                          {!isOverdue && !isDueToday && task.status !== "Done" && (
                            <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                              TASK-{task.id}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-0.5 opacity-75 transition group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => onEdit(task)}
                            className="rounded-md p-1 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                            title="Edit task"
                            aria-label={`Edit ${task.title}`}
                          >
                            <svg
                              className="h-3.5 w-3.5"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth={1.9}
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125"
                              />
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(task)}
                            className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Hapus task"
                            aria-label={`Hapus ${task.title}`}
                          >
                            <svg
                              className="h-3.5 w-3.5"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth={1.9}
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                              />
                            </svg>
                          </button>
                        </div>
                      </div>

                      {/* Title & Description */}
                      <div>
                        <h3
                          className={`text-sm font-semibold leading-snug ${
                            task.status === "Done"
                              ? "text-slate-500 line-through decoration-slate-300"
                              : "text-slate-900"
                          }`}
                        >
                          {task.title}
                        </h3>
                        {task.description && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                            {task.description}
                          </p>
                        )}
                      </div>

                      {/* Quick move status inline selector (accessible + mobile) */}
                      <div>
                        <div className="relative inline-flex items-center">
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute left-2 h-1.5 w-1.5 rounded-full ${getStatusDotClass(
                              task.status
                            )}`}
                          />
                          <select
                            aria-label={`Pindahkan status untuk ${task.title}`}
                            value={task.status}
                            disabled={isUpdating}
                            onChange={(e) =>
                              onStatusChange(
                                task.id,
                                e.target.value as TaskStatus
                              )
                            }
                            className={`cursor-pointer appearance-none rounded-md border-0 py-0.5 pl-5 pr-5 text-[11px] font-semibold ring-1 ring-inset transition focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60 ${getStatusSelectClass(
                              task.status
                            )}`}
                          >
                            <option value="Todo">Todo</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Done">Done</option>
                          </select>
                          <svg
                            aria-hidden="true"
                            className="pointer-events-none absolute right-1.5 h-2.5 w-2.5 opacity-60"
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
                        </div>
                      </div>

                      {/* Footer: Deadline & Assignee */}
                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                            isOverdue
                              ? "bg-rose-50 text-rose-700"
                              : isDueToday
                                ? "bg-amber-50 text-amber-700"
                                : "bg-slate-50 text-slate-500"
                          }`}
                        >
                          <svg
                            className="h-3 w-3 shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.9}
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
                            />
                          </svg>
                          {formatDeadlineShort(task.deadline)}
                        </span>

                        {task.assignee_name ? (
                          <span
                            title={task.assignee_name}
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ring-1 ring-inset ${getAvatarClass(
                              task.assignee_name
                            )}`}
                          >
                            {getInitials(task.assignee_name)}
                          </span>
                        ) : (
                          <span className="text-[10px] italic text-slate-400">
                            Unassigned
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })
              )}

              {/* Trello-style Add Card footer */}
              <button
                type="button"
                onClick={() => onAddInColumn(col.status)}
                className="mt-1 flex w-full items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-white hover:text-indigo-600 hover:shadow-sm"
              >
                <svg
                  className="h-3.5 w-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2.2}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4.5v15m7.5-7.5h-15"
                  />
                </svg>
                <span>Tambah kartu di {col.title}</span>
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
