"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, AlertCircle, Loader2, Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Button, Card, Input, Label } from "@/components/ui/primitives";
import { SetupNotice } from "@/components/SetupNotice";

export default function LoginPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Supabase is not configured yet. Follow the setup box above.");
      return;
    }
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) {
        throw new Error(signInErr.message);
      }
      const userId = data.user?.id;
      if (!userId) {
        throw new Error("Login succeeded, but user session was not returned.");
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      const role = profile?.role ?? "patient";
      router.push(role === "receptionist" ? "/receptionist" : "/patient");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 space-y-6">
      {!configured && <SetupNotice context="Authentication" />}

      <Card className="p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3A] text-white">
            <Activity className="h-6 w-6 text-[#2DD4BF]" />
          </div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">
            Sign in to ClinicCare
          </h1>
          <p className="text-sm text-slate-600">
            Access your Receptionist Desk or Patient Portal securely.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="login-email">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@cliniccare.example"
                className="pl-9"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="login-password">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="pl-9"
                required
              />
            </div>
          </div>

          <Button type="submit" disabled={loading} className="w-full" size="lg">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? "Signing in..." : "Sign In"}</span>
          </Button>
        </form>

        <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
          New patient?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#0E5FD8] hover:underline"
          >
            Create your Patient Account
          </Link>
        </div>
      </Card>
    </div>
  );
}
