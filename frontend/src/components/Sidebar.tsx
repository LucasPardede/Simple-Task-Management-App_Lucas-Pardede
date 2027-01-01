"use client";

import type { Task, User } from "@/types";

export type WorkspaceView = "board" | "list" | "calendar";
export type QuickFilter = "none" | "today" | "overdue";

interface SidebarProps {
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  viewMode: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  quickFilter: QuickFilter;
  onSelectQuickFilter: (filter: QuickFilter) => void;
  users: User[];
  selectedAssigneeId: number | null;
  onSelectAssignee: (assigneeId: number | null) => void;
  allTasks: Task[];
  todayISO: string;
  onCreateTask: () => void;
}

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

export default function Sidebar({
  isOpenMobile,
  onCloseMobile,
  viewMode,
  onSelectView,
  quickFilter,
  onSelectQuickFilter,
  users,
  selectedAssigneeId,
  onSelectAssignee,
  allTasks,
  todayISO,
  onCreateTask,
}: SidebarProps) {
  const dueTodayCount = allTasks.filter((t) => t.deadline === todayISO).length;
  const overdueCount = allTasks.filter(
    (t) => t.deadline < todayISO && t.status !== "Done"
  ).length;

  const navItems: {
    id: WorkspaceView;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "board",
      label: "Board (Kanban)",
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 4.5v15m6-15v15m-10.875 0h15.75c.621 0 1.125-.504 1.125-1.125V5.625c0-.621-.504-1.125-1.125-1.125H4.125C3.504 4.5 3 5.004 3 5.625v12.75c0 .621.504 1.125 1.125 1.125Z"
        />
      ),
    },
    {
      id: "list",
      label: "List View",
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
        />
      ),
    },
    {
      id: "calendar",
      label: "Timeline / Jadwal",
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
        />
      ),
    },
  ];

  const content = (
    <div className="flex h-full flex-col bg-white">
      {/* Workspace Brand (ClickUp style) */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-500 text-white shadow-sm shadow-indigo-500/30">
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
                d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight text-slate-900">
              Moonlay Team
            </p>
            <p className="text-[10px] font-medium text-slate-400">
              Task Workspace
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
          aria-label="Tutup menu"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18 18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      {/* Scrollable Nav */}
      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <button
          type="button"
          onClick={() => {
            onCreateTask();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:from-violet-700 hover:to-indigo-700"
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 4.5v15m7.5-7.5h-15"
            />
          </svg>
          <span>Buat Task Baru</span>
        </button>

        {/* Views */}
        <div>
          <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Views
          </p>
          <nav className="space-y-0.5">
            {navItems.map((item) => {
              const active = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectView(item.id);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <svg
                    className={`h-4 w-4 ${
                      active ? "text-indigo-600" : "text-slate-400"
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.9}
                    stroke="currentColor"
                  >
                    {item.icon}
                  </svg>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick Focus Filters */}
        <div>
          <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Fokus Cepat
          </p>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectQuickFilter(quickFilter === "today" ? "none" : "today");
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                quickFilter === "today"
                  ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Deadline Hari Ini
              </span>
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-amber-700">
                {dueTodayCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectQuickFilter(
                  quickFilter === "overdue" ? "none" : "overdue"
                );
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                quickFilter === "overdue"
                  ? "bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Terlewat (Overdue)
              </span>
              <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-rose-700">
                {overdueCount}
              </span>
            </button>
          </div>
        </div>

        {/* Team / Assignees filter (dynamic from GET /api/users) */}
        <div>
          <div className="mb-1.5 flex items-center justify-between px-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Tim / Assignee
            </p>
            {selectedAssigneeId !== null && (
              <button
                type="button"
                onClick={() => onSelectAssignee(null)}
                className="text-[10px] font-semibold text-indigo-600 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
          <div className="space-y-0.5">
            {users.map((member) => {
              const count = allTasks.filter(
                (t) => t.assignee_id === member.id
              ).length;
              const active = selectedAssigneeId === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    onSelectAssignee(active ? null : member.id);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition ${
                    active
                      ? "bg-indigo-50 font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ring-1 ring-inset ${getAvatarClass(
                        member.name
                      )}`}
                    >
                      {getInitials(member.name)}
                    </span>
                    <span className="truncate">{member.name}</span>
                  </span>
                  <span className="ml-2 shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-slate-500">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer note */}
      <div className="border-t border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>Data sinkron PostgreSQL</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-200/80 lg:block">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {/* Mobile Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
