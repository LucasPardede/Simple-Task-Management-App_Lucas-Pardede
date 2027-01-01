"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import BoardView from "@/components/BoardView";
import CalendarView from "@/components/CalendarView";
import ChatbotWidget from "@/components/ChatbotWidget";
import DeleteConfirmModal from "@/components/DeleteConfirmModal";
import Sidebar, {
  type QuickFilter,
  type WorkspaceView,
} from "@/components/Sidebar";
import SummaryCards from "@/components/SummaryCards";
import TaskList from "@/components/TaskList";
import TaskModal from "@/components/TaskModal";
import Toast from "@/components/Toast";
import { api, ApiError } from "@/lib/api";
import { clearSession, getStoredUser, hasStoredToken, saveUser } from "@/lib/auth";
import type { Task, TaskCreateInput, TaskStatus, ToastMessage, User } from "@/types";

const STATUS_FILTERS: Array<TaskStatus | "All"> = [
  "All",
  "Todo",
  "In Progress",
  "Done",
];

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

export default function DashboardPage() {
  const router = useRouter();
  const todayISO = useMemo(() => getTodayJakartaISO(), []);

  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);

  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [apiTasks, setApiTasks] = useState<Task[]>([]);

  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const [viewMode, setViewMode] = useState<WorkspaceView>("board");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("none");
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<number | null>(
    null
  );

  const [statusFilter, setStatusFilter] = useState<TaskStatus | "All">("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [loadingTasks, setLoadingTasks] = useState(true);
  const [errorAlert, setErrorAlert] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [defaultModalStatus, setDefaultModalStatus] = useState<TaskStatus>("Todo");
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [submittingModal, setSubmittingModal] = useState(false);

  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const redirectToLogin = useCallback(() => {
    clearSession();
    router.replace("/login");
  }, [router]);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Bootstrap authentication, users, and tasks
  useEffect(() => {
    let active = true;
    if (!hasStoredToken()) {
      router.replace("/login");
      return;
    }

    const cachedUser = getStoredUser();
    if (cachedUser) setCurrentUser(cachedUser);

    Promise.all([
      api.getMe(redirectToLogin),
      api.getUsers(redirectToLogin),
      api.getTasks(undefined, redirectToLogin),
    ])
      .then(([me, userList, taskList]) => {
        if (!active) return;
        setCurrentUser(me);
        saveUser(me);
        setUsers(userList);
        setAllTasks(taskList);
        setApiTasks(taskList);
        setAuthReady(true);
        setLoadingTasks(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) return;
        setErrorAlert(
          err instanceof ApiError
            ? err.message
            : "Gagal memuat data awal dari server."
        );
        setAuthReady(true);
        setLoadingTasks(false);
      });

    return () => {
      active = false;
    };
  }, [router, redirectToLogin]);

  const refreshTasks = useCallback(async () => {
    try {
      const hasServerFilter =
        statusFilter !== "All" ||
        Boolean(debouncedSearch) ||
        selectedAssigneeId !== null;
      const [summaryData, filteredData] = await Promise.all([
        api.getTasks(undefined, redirectToLogin),
        !hasServerFilter
          ? Promise.resolve<Task[] | null>(null)
          : api.getTasks(
              {
                status: statusFilter,
                search: debouncedSearch,
                assignee_id: selectedAssigneeId ?? undefined,
              },
              redirectToLogin
            ),
      ]);
      setAllTasks(summaryData);
      setApiTasks(filteredData ?? summaryData);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setErrorAlert(
        err instanceof ApiError ? err.message : "Gagal memperbarui daftar task."
      );
    }
  }, [statusFilter, debouncedSearch, selectedAssigneeId, redirectToLogin]);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    setLoadingTasks(true);

    api
      .getTasks(
        {
          status: statusFilter,
          search: debouncedSearch,
          assignee_id: selectedAssigneeId ?? undefined,
        },
        redirectToLogin
      )
      .then((tasks) => {
        if (!active) return;
        setApiTasks(tasks);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) return;
        setErrorAlert(
          err instanceof ApiError ? err.message : "Gagal memuat daftar task."
        );
      })
      .finally(() => {
        if (active) setLoadingTasks(false);
      });

    return () => {
      active = false;
    };
  }, [
    authReady,
    statusFilter,
    debouncedSearch,
    selectedAssigneeId,
    redirectToLogin,
  ]);

  // Apply quick focus filter (Due Today / Overdue) on top of API-filtered tasks
  const displayedTasks = useMemo(() => {
    if (quickFilter === "today") {
      return apiTasks.filter((t) => t.deadline === todayISO);
    }
    if (quickFilter === "overdue") {
      return apiTasks.filter((t) => t.deadline < todayISO && t.status !== "Done");
    }
    return apiTasks;
  }, [apiTasks, quickFilter, todayISO]);

  const handleLogout = () => {
    clearSession();
    router.replace("/login");
  };

  const openCreateModal = (initialStatus: TaskStatus = "Todo") => {
    setModalMode("create");
    setDefaultModalStatus(initialStatus);
    setEditingTask(null);
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setModalMode("edit");
    setDefaultModalStatus(task.status);
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleModalSubmit = async (payload: TaskCreateInput) => {
    setSubmittingModal(true);
    setErrorAlert(null);
    try {
      if (modalMode === "create") {
        await api.createTask(payload, redirectToLogin);
        showToast("success", "Task baru berhasil ditambahkan.");
      } else if (editingTask) {
        await api.updateTask(editingTask.id, payload, redirectToLogin);
        showToast("success", "Perubahan task berhasil disimpan.");
      }
      setModalOpen(false);
      setEditingTask(null);
      await refreshTasks();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      const msg =
        err instanceof ApiError ? err.message : "Gagal menyimpan data task.";
      setErrorAlert(msg);
      showToast("error", msg);
    } finally {
      setSubmittingModal(false);
    }
  };

  const handleStatusChange = async (taskId: number, newStatus: TaskStatus) => {
    setUpdatingTaskId(taskId);
    setErrorAlert(null);
    try {
      await api.updateTask(taskId, { status: newStatus }, redirectToLogin);
      showToast("success", `Task dipindahkan ke "${newStatus}".`);
      await refreshTasks();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      const msg =
        err instanceof ApiError ? err.message : "Gagal mengubah status task.";
      setErrorAlert(msg);
      showToast("error", msg);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setIsDeleting(true);
    setErrorAlert(null);
    try {
      await api.deleteTask(deletingTask.id, redirectToLogin);
      showToast("success", "Task berhasil dihapus.");
      setDeletingTask(null);
      await refreshTasks();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      const msg =
        err instanceof ApiError ? err.message : "Gagal menghapus task.";
      setErrorAlert(msg);
      showToast("error", msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const selectedAssigneeName =
    selectedAssigneeId !== null
      ? users.find((u) => u.id === selectedAssigneeId)?.name ?? null
      : null;

  const userInitials = currentUser?.name
    ? currentUser.name
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  const hasActiveFilter =
    statusFilter !== "All" ||
    Boolean(debouncedSearch) ||
    selectedAssigneeId !== null ||
    quickFilter !== "none";

  if (!authReady) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="flex items-center gap-2.5 text-sm text-slate-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <span>Memuat workspace...</span>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-indigo-50/40">
      {/* ClickUp-style Left Sidebar */}
      <Sidebar
        isOpenMobile={sidebarMobileOpen}
        onCloseMobile={() => setSidebarMobileOpen(false)}
        viewMode={viewMode}
        onSelectView={setViewMode}
        quickFilter={quickFilter}
        onSelectQuickFilter={setQuickFilter}
        users={users}
        selectedAssigneeId={selectedAssigneeId}
        onSelectAssignee={setSelectedAssigneeId}
        allTasks={allTasks}
        todayISO={todayISO}
        onCreateTask={() => openCreateModal("Todo")}
      />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Buka navigasi"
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
                  d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                />
              </svg>
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                {viewMode === "board"
                  ? "Kanban Board"
                  : viewMode === "list"
                    ? "Task List"
                    : "Timeline & Jadwal"}
              </h1>
              <p className="hidden text-[11px] font-medium text-slate-400 sm:block">
                {viewMode === "board"
                  ? "Tarik kartu antar kolom untuk mengubah status"
                  : viewMode === "list"
                    ? "Tampilan grup berdasarkan status pekerjaan"
                    : "Kelompok jadwal berdasarkan urgensi deadline (WIB)"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {currentUser && (
              <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 py-1 pl-1 pr-3 sm:flex">
                <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-[11px] font-bold text-white">
                  {userInitials}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border-2 border-white bg-emerald-400"
                  />
                </div>
                <div className="text-left">
                  <p className="text-xs font-semibold leading-tight text-slate-800">
                    {currentUser.name}
                  </p>
                  <p className="text-[10px] leading-tight text-slate-500">
                    {currentUser.email}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 pb-28 sm:px-6">
          {errorAlert && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              <span>{errorAlert}</span>
              <button
                type="button"
                onClick={() => setErrorAlert(null)}
                className="rounded px-1.5 py-0.5 text-rose-500 hover:bg-rose-100"
              >
                ×
              </button>
            </div>
          )}

          <SummaryCards tasks={allTasks} />

          {/* Toolbar */}
          <section className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Filter status task"
                className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100/90 p-1"
              >
                {STATUS_FILTERS.map((status) => {
                  const active = statusFilter === status;
                  const count =
                    status === "All"
                      ? allTasks.length
                      : allTasks.filter((t) => t.status === status).length;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? "bg-white text-indigo-700 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span>{status}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums leading-none ${
                          active
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-slate-200/80 text-slate-600"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active filter chips */}
              {selectedAssigneeName && (
                <button
                  type="button"
                  onClick={() => setSelectedAssigneeId(null)}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-100"
                >
                  <span>Assignee: {selectedAssigneeName}</span>
                  <span>×</span>
                </button>
              )}
              {quickFilter !== "none" && (
                <button
                  type="button"
                  onClick={() => setQuickFilter("none")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
                    quickFilter === "overdue"
                      ? "bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100"
                      : "bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100"
                  }`}
                >
                  <span>
                    {quickFilter === "overdue"
                      ? "Hanya Overdue"
                      : "Deadline Hari Ini"}
                  </span>
                  <span>×</span>
                </button>
              )}
            </div>

            <div className="relative w-full lg:w-64">
              <svg
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.9}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul task..."
                aria-label="Cari judul task"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm text-slate-900 transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>
          </section>

          {/* Active Workspace View */}
          {viewMode === "board" && (
            <BoardView
              tasks={displayedTasks}
              loading={loadingTasks}
              updatingTaskId={updatingTaskId}
              statusFilter={statusFilter}
              onStatusChange={handleStatusChange}
              onEdit={openEditModal}
              onDelete={(task) => setDeletingTask(task)}
              onAddInColumn={(colStatus) => openCreateModal(colStatus)}
            />
          )}
          {viewMode === "list" && (
            <TaskList
              tasks={displayedTasks}
              loading={loadingTasks}
              updatingTaskId={updatingTaskId}
              hasActiveFilter={hasActiveFilter}
              onStatusChange={handleStatusChange}
              onEdit={openEditModal}
              onDelete={(task) => setDeletingTask(task)}
              onCreateFirst={() => openCreateModal("Todo")}
            />
          )}
          {viewMode === "calendar" && (
            <CalendarView
              tasks={displayedTasks}
              todayISO={todayISO}
              onEdit={openEditModal}
            />
          )}
        </main>
      </div>

      <TaskModal
        isOpen={modalOpen}
        mode={modalMode}
        initialTask={editingTask}
        defaultStatus={defaultModalStatus}
        users={users}
        submitting={submittingModal}
        onClose={() => {
          if (!submittingModal) {
            setModalOpen(false);
            setEditingTask(null);
          }
        }}
        onSubmit={handleModalSubmit}
      />

      <DeleteConfirmModal
        task={deletingTask}
        deleting={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeletingTask(null);
        }}
        onConfirm={handleConfirmDelete}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <ChatbotWidget onUnauthorized={redirectToLogin} />
    </div>
  );
}
