export type TaskStatus = "Todo" | "In Progress" | "Done";

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  deadline: string; // YYYY-MM-DD
  assignee_id: number | null;
  assignee_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreateInput {
  title: string;
  description: string;
  status: TaskStatus;
  deadline: string; // YYYY-MM-DD
  assignee_id: number | null;
}

export type TaskUpdateInput = Partial<TaskCreateInput>;

export interface ChatResponse {
  reply: string;
  referenced_date: string;
  total_tasks: number;
}

export interface ApiErrorPayload {
  detail?: string;
}

export interface ToastMessage {
  id: number;
  type: "success" | "error";
  message: string;
}
