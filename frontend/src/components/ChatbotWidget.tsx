"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { api, ApiError } from "@/lib/api";

interface ChatEntry {
  id: number;
  role: "user" | "assistant" | "error";
  content: string;
  meta?: string;
}

interface ChatbotWidgetProps {
  onUnauthorized?: () => void;
}

const INITIAL_MESSAGE: ChatEntry = {
  id: 1,
  role: "assistant",
  content:
    "Halo! Saya **Asisten AI Task Manager**. Tanya apa saja — mulai dari task yang belum selesai, jumlah tugas selesai, deadline hari ini, assignee, sampai panduan cara pakai aplikasi ini.",
};

const QUICK_PROMPTS: { label: string; prompt: string; prefillOnly?: boolean }[] = [
  {
    label: "Belum selesai",
    prompt: "Tampilkan semua task yang statusnya belum selesai.",
  },
  {
    label: "Jumlah selesai",
    prompt: "Berapa jumlah task yang sudah selesai?",
  },
  {
    label: "Deadline hari ini",
    prompt: "Tugas apa saja yang deadlinenya hari ini?",
  },
  {
    label: "Task overdue",
    prompt: "Task apa saja yang sudah melewati deadline (overdue)?",
  },
  {
    label: "Workload tim",
    prompt: "Buatkan ringkasan jumlah task per assignee.",
  },
  {
    label: "Siapa assignee dari...",
    prompt: "Siapa assignee dari task ",
    prefillOnly: true,
  },
];

/** Safe inline Markdown formatter for **bold**, *italic*, and `code`. */
function renderInlineMarkdown(text: string): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-200/75 px-1.5 py-0.5 font-mono text-[11px] font-medium text-indigo-700"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic text-slate-700">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

/** Lightweight, XSS-safe Markdown renderer for structured AI replies. */
function FormattedMessage({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Bullet list block (- item or * item)
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul
          key={`ul-${i}`}
          className="my-1.5 space-y-1.5 pl-4 text-[13px] leading-relaxed marker:text-indigo-400 list-disc"
        >
          {items.map((item, idx) => (
            <li key={idx} className="pl-0.5">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list block (1. item)
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          className="my-1.5 space-y-1.5 pl-4 text-[13px] leading-relaxed marker:font-semibold marker:text-indigo-600 list-decimal"
        >
          {items.map((item, idx) => (
            <li key={idx} className="pl-0.5">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Simple heading (### Title)
    if (/^#{1,3}\s+/.test(line)) {
      const headingText = line.replace(/^#{1,3}\s+/, "");
      blocks.push(
        <p
          key={`h-${i}`}
          className="pt-1 text-[13px] font-semibold text-slate-900"
        >
          {renderInlineMarkdown(headingText)}
        </p>
      );
      i += 1;
      continue;
    }

    // Regular paragraph
    blocks.push(
      <p key={`p-${i}`} className="text-[13px] leading-relaxed text-slate-700">
        {renderInlineMarkdown(line)}
      </p>
    );
    i += 1;
  }

  return <div className="space-y-1.5">{blocks}</div>;
}

export default function ChatbotWidget({ onUnauthorized }: ChatbotWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([INITIAL_MESSAGE]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, sending, isOpen]);

  const resetChat = () => {
    if (sending) return;
    setMessages([{ ...INITIAL_MESSAGE, id: Date.now() }]);
    setInput("");
    inputRef.current?.focus();
  };

  const sendMessage = async (rawText: string) => {
    const message = rawText.trim();
    if (!message || sending) return;

    const userMsgId = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: message },
    ]);
    setInput("");
    setSending(true);

    try {
      const res = await api.sendChatMessage(message, onUnauthorized);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: res.reply,
          meta: `Data WIB ${res.referenced_date} · ${res.total_tasks} task`,
        },
      ]);
    } catch (err) {
      const errMsg =
        err instanceof ApiError
          ? err.message
          : "Gagal menghubungi AI Chatbot. Silakan coba lagi.";
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "error",
          content: errMsg,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await sendMessage(input);
  };

  const handleQuickPrompt = (item: (typeof QUICK_PROMPTS)[number]) => {
    if (item.prefillOnly) {
      setInput(item.prompt);
      inputRef.current?.focus();
      return;
    }
    void sendMessage(item.prompt);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      {isOpen && (
        <div
          className="mb-3 flex h-[540px] max-h-[calc(100dvh-104px)] w-[calc(100vw-2.5rem)] max-w-[410px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/15"
          role="dialog"
          aria-label="Asisten AI Task Manager"
        >
          {/* Header (Notion AI inspired) */}
          <div className="flex items-center justify-between border-b border-indigo-500/20 bg-gradient-to-r from-indigo-600 to-indigo-500 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                <svg
                  className="h-5 w-5 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.9}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z"
                  />
                </svg>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-indigo-600 bg-emerald-400"
                />
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight">
                  Asisten AI Task
                </p>
                <p className="text-[11px] text-indigo-100/90">
                  Stateless · Data real-time
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                disabled={sending}
                className="rounded-lg p-1.5 text-indigo-100 transition hover:bg-white/15 hover:text-white disabled:opacity-50"
                title="Mulai percakapan baru"
                aria-label="Mulai percakapan baru"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1.5 text-indigo-100 transition hover:bg-white/15 hover:text-white"
                aria-label="Tutup panel chat"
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
          </div>

          {/* Quick prompts */}
          <div className="border-b border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={sending}
                  onClick={() => handleQuickPrompt(item)}
                  className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div className="chat-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
            {messages.map((msg) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-indigo-600 px-3.5 py-2 text-[13px] leading-relaxed text-white shadow-sm">
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    </div>
                  </div>
                );
              }

              if (msg.role === "error") {
                return (
                  <div key={msg.id} className="flex justify-start">
                    <div className="max-w-[90%] rounded-2xl rounded-bl-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700">
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-slate-800 shadow-sm">
                    <FormattedMessage content={msg.content} />
                    {msg.meta && (
                      <p className="mt-2 border-t border-slate-200/70 pt-1.5 text-[10px] font-medium text-slate-400">
                        {msg.meta}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400" />
                  <span className="ml-1">Sedang berpikir...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white px-3.5 py-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanya tentang task atau cara pakai..."
              disabled={sending}
              maxLength={1000}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-[13px] text-slate-900 transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Kirim pesan"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"
                />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* ClickUp Brain / Notion AI-style Floating Pill Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-500 text-white shadow-lg shadow-indigo-600/35 ring-4 ring-white transition hover:scale-105 hover:brightness-105 focus:outline-none focus:ring-4 focus:ring-indigo-500/30 ${
          isOpen ? "h-12 w-12 justify-center" : "px-4 py-3 text-sm font-semibold"
        }`}
        aria-label={isOpen ? "Tutup Asisten AI" : "Buka Asisten AI"}
      >
        {isOpen ? (
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.2}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18 18 6M6 6l12 12"
            />
          </svg>
        ) : (
          <>
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.9}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z"
              />
            </svg>
            <span>Ask AI</span>
          </>
        )}
      </button>
    </div>
  );
}
