import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { AppointmentStatus } from "@/types/clinic";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function statusBadgeTone(status: AppointmentStatus): string {
  switch (status) {
    case "Scheduled":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Waiting":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "In Consultation":
      return "bg-teal-50 text-teal-700 border-teal-200";
    case "Completed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Cancelled":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function formatDisplayDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
