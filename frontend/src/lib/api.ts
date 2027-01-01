import { clearSession, getStoredToken } from "@/lib/auth";
import type {
  ApiErrorPayload,
  ChatResponse,
  LoginRequest,
  LoginResponse,
  Task,
  TaskCreateInput,
  TaskStatus,
  TaskUpdateInput,
  User,
} from "@/types";

const CONFIGURED_API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return CONFIGURED_API_URL;
  }

  try {
    const parsed = new URL(CONFIGURED_API_URL);
    const isConfiguredLocal =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    const browserHost = window.location.hostname;
    const isBrowserLocal =
      browserHost === "localhost" || browserHost === "127.0.0.1";

    // When opened via LAN/network IP (e.g. http://172.30.160.1:3000),
    // automatically point the API request to the same host IP instead of localhost.
    if (isConfiguredLocal && !isBrowserLocal && browserHost) {
      parsed.hostname = browserHost;
      return parsed.origin;
    }
  } catch {
    return CONFIGURED_API_URL;
  }

  return CONFIGURED_API_URL;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RequestOptions extends RequestInit {
  auth?: boolean;
  onUnauthorized?: () => void;
}

async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { auth = true, onUnauthorized, headers, ...fetchOptions } = options;

  const finalHeaders = new Headers(headers);
  if (fetchOptions.body && !finalHeaders.has("Content-Type")) {
    finalHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      finalHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...fetchOptions,
      headers: finalHeaders,
    });
  } catch {
    throw new ApiError(
      "Tidak dapat terhubung ke server backend. Pastikan API FastAPI sedang berjalan.",
      0
    );
  }

  if (!response.ok) {
    let message = `Permintaan gagal dengan status ${response.status}.`;
    try {
      const data = (await response.json()) as ApiErrorPayload;
      if (data?.detail) {
        message = data.detail;
      }
    } catch {
      // Keep fallback message when response body is not JSON
    }

    if (response.status === 401 && auth) {
      clearSession();
      if (onUnauthorized) {
        onUnauthorized();
      } else if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }

    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export const api = {
  login(payload: LoginRequest): Promise<LoginResponse> {
    return apiRequest<LoginResponse>("/api/auth/login", {
      method: "POST",
      auth: false,
      body: JSON.stringify(payload),
    });
  },

  getMe(onUnauthorized?: () => void): Promise<User> {
    return apiRequest<User>("/api/auth/me", {
      method: "GET",
      onUnauthorized,
    });
  },

  getUsers(onUnauthorized?: () => void): Promise<User[]> {
    return apiRequest<User[]>("/api/users", {
      method: "GET",
      onUnauthorized,
    });
  },

  getTasks(
    params?: {
      status?: TaskStatus | "All";
      assignee_id?: number;
      search?: string;
    },
    onUnauthorized?: () => void
  ): Promise<Task[]> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== "All") {
      query.set("status", params.status);
    }
    if (params?.assignee_id) {
      query.set("assignee_id", String(params.assignee_id));
    }
    if (params?.search?.trim()) {
      query.set("search", params.search.trim());
    }

    const qs = query.toString();
    return apiRequest<Task[]>(`/api/tasks${qs ? `?${qs}` : ""}`, {
      method: "GET",
      onUnauthorized,
    });
  },

  createTask(
    payload: TaskCreateInput,
    onUnauthorized?: () => void
  ): Promise<Task> {
    return apiRequest<Task>("/api/tasks", {
      method: "POST",
      body: JSON.stringify(payload),
      onUnauthorized,
    });
  },

  updateTask(
    id: number,
    payload: TaskUpdateInput,
    onUnauthorized?: () => void
  ): Promise<Task> {
    return apiRequest<Task>(`/api/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
      onUnauthorized,
    });
  },

  deleteTask(
    id: number,
    onUnauthorized?: () => void
  ): Promise<{ detail: string }> {
    return apiRequest<{ detail: string }>(`/api/tasks/${id}`, {
      method: "DELETE",
      onUnauthorized,
    });
  },

  sendChatMessage(
    message: string,
    onUnauthorized?: () => void
  ): Promise<ChatResponse> {
    return apiRequest<ChatResponse>("/api/chat", {
      method: "POST",
      body: JSON.stringify({ message }),
      onUnauthorized,
    });
  },
};
