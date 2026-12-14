"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  LogOut,
  Menu,
  Stethoscope,
  UserCheck,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/clinic";

interface NavbarProps {
  userEmail: string | null;
  userRole: UserRole | null;
  userName: string | null;
  unreadCount: number;
  supabaseConfigured: boolean;
}

export function Navbar({
  userEmail,
  userRole,
  userName,
  unreadCount,
  supabaseConfigured,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (!supabaseConfigured) return;
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const portalHref =
    userRole === "receptionist"
      ? "/receptionist"
      : userRole === "patient"
      ? "/patient"
      : "/login";

  const navItems = [
    { href: "/", label: "Overview" },
    { href: "/doctors", label: "Doctor Directory" },
    ...(userEmail
      ? [
          {
            href: portalHref,
            label:
              userRole === "receptionist"
                ? "Receptionist Desk"
                : "Patient Portal",
          },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1F3A] text-white shadow-sm">
            <Activity className="h-5 w-5 text-[#2DD4BF]" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-[#0B1F3A]">
              ClinicCare
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-slate-500 -mt-0.5">
              Digital Clinic Management
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#0E5FD8]/10 text-[#0E5FD8]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {userEmail ? (
            <>
              <Link
                href={portalHref}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                <UserCheck className="h-4 w-4 text-[#0D9488]" />
                <div className="text-left leading-tight">
                  <p className="text-xs font-semibold text-[#0B1F3A]">
                    {userName || userEmail}
                  </p>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                    {userRole}
                  </p>
                </div>
              </div>
              <button
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3.5 text-sm font-medium text-[#0B1F3A] hover:bg-slate-50"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0E5FD8] px-4 text-sm font-medium text-white hover:bg-[#0B4EB5] shadow-sm"
              >
                <Stethoscope className="h-4 w-4" />
                Patient Register
              </Link>
            </div>
          )}
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              {item.label}
            </Link>
          ))}
          {userEmail ? (
            <button
              onClick={() => {
                setOpen(false);
                handleSignOut();
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              Sign Out ({userRole})
            </button>
          ) : (
            <div className="flex gap-2 pt-1">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-lg border border-slate-200 py-2 text-center text-sm font-medium text-[#0B1F3A]"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-lg bg-[#0E5FD8] py-2 text-center text-sm font-medium text-white"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
