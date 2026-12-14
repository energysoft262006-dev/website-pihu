"use client";

import React, { useState } from "react";
import {
  Bot,
  Loader2,
  MessageSquareHeart,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
}

const QUICK_PROMPTS = [
  "Clinic timings & location",
  "Available doctors today",
  "Consultation fees",
  "My appointment status",
  "My prescription schedule",
];

export function ClinicAssistWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I am **ClinicAssist AI**. Ask me about clinic timings, doctor availability, consultation fees, registration steps, or your own recorded appointments & prescriptions.",
    },
  ]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to reach ClinicAssist AI.");
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply || "No response received.",
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error occurred.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 flex h-[500px] w-[350px] sm:w-[390px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-[#0B1F3A] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D9488]">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold">ClinicAssist AI</p>
                <p className="text-[11px] text-slate-300">
                  Clinic Operations & Patient Guide
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Close ClinicAssist AI"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 border-b border-amber-100 bg-amber-50/80 px-3 py-1.5 text-[11px] text-amber-800">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              Info assistant only — does not diagnose or prescribe medicine.
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-3.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex",
                  m.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs",
                    m.role === "user"
                      ? "bg-[#0E5FD8] text-white rounded-br-sm"
                      : "border border-slate-200 bg-white text-[#0B1F3A] rounded-bl-sm"
                  )}
                >
                  {m.content.replace(/\*\*/g, "")}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0E5FD8]" />
                <span>ClinicAssist AI is checking clinic records...</span>
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 bg-white px-3 py-2">
            <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
              {QUICK_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendMessage(chip)}
                  className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#0E5FD8]/40 hover:bg-[#0E5FD8]/5 hover:text-[#0E5FD8] cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about timings, doctors, or visits..."
                className="h-9 flex-1 rounded-lg border border-slate-200 px-3 text-xs text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0E5FD8] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0E5FD8] text-white hover:bg-[#0B4EB5] disabled:opacity-50 cursor-pointer"
                aria-label="Send message"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full bg-[#0B1F3A] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#132E52] cursor-pointer"
      >
        <MessageSquareHeart className="h-4 w-4 text-[#2DD4BF]" />
        <span>ClinicAssist AI</span>
      </button>
    </div>
  );
}
