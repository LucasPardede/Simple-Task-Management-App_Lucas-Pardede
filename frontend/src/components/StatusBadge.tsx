"use client";

import type { TaskStatus } from "@/types";

interface StatusBadgeProps {
  status: TaskStatus;
}

const STATUS_STYLES: Record<TaskStatus, string> = {
  Todo: "bg-slate-100 text-slate-700 ring-slate-200/90",
  "In Progress": "bg-blue-50 text-blue-700 ring-blue-200/90",
  Done: "bg-emerald-50 text-emerald-700 ring-emerald-200/90",
};

const DOT_STYLES: Record<TaskStatus, string> = {
  Todo: "bg-slate-400",
  "In Progress": "bg-blue-500",
  Done: "bg-emerald-500",
};

export function getStatusSelectClass(status: TaskStatus): string {
  return STATUS_STYLES[status];
}

export function getStatusDotClass(status: TaskStatus): string {
  return DOT_STYLES[status];
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_STYLES[status]}`} />
      {status}
    </span>
  );
}
