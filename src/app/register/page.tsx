"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Button, Card, Input, Label, Select } from "@/components/ui/primitives";
import { SetupNotice } from "@/components/SetupNotice";

export default function RegisterPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("Prefer not to say");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!configured) {
      setError("Supabase is not configured yet. Follow the setup box above.");
      return;
    }
    if (!fullName.trim() || !email.trim() || !phone.trim() || password.length < 6) {
      setError("Please fill all required fields (password minimum 6 characters).");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            role: "patient",
          },
        },
      });

      if (signUpErr) {
        throw new Error(signUpErr.message);
      }

      if (data.session) {
        const res = await fetch("/api/auth/register-patient", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            full_name: fullName.trim(),
            contact_number: phone.trim(),
            date_of_birth: dob || null,
            gender,
            address: address.trim(),
          }),
        });
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(j.error || "Could not create patient profile.");
        }
        router.push("/patient");
        router.refresh();
        return;
      }

      setSuccessMsg(
        "Registration submitted! Please check your email to confirm your account, then sign in."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10 space-y-6">
      {!configured && <SetupNotice context="Patient Registration" />}

      <Card className="p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D9488] text-white">
            <UserPlus className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">
            Patient Registration
          </h1>
          <p className="text-sm text-slate-600">
            Create your ClinicCare account to view appointments, doctor info,
            and digital prescriptions.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="reg-name">Full Name *</Label>
              <Input
                id="reg-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Riya Deshmukh"
                required
              />
            </div>

            <div>
              <Label htmlFor="reg-email">Email Address *</Label>
              <Input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="riya@example.com"
                required
              />
            </div>

            <div>
              <Label htmlFor="reg-phone">Contact Number *</Label>
              <Input
                id="reg-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXX XXXXX"
                required
              />
            </div>

            <div>
              <Label htmlFor="reg-dob">Date of Birth</Label>
              <Input
                id="reg-dob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="reg-gender">Gender</Label>
              <Select
                id="reg-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="Prefer not to say">Prefer not to say</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </Select>
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="reg-address">Address</Label>
              <Input
                id="reg-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, City"
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="reg-password">Password (min 6 chars) *</Label>
              <Input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a secure password"
                required
              />
            </div>
          </div>

          <Button type="submit" disabled={loading} className="w-full" size="lg">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? "Creating Account..." : "Register Patient Account"}</span>
          </Button>
        </form>

        <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-[#0E5FD8] hover:underline">
            Sign in here
          </Link>
        </div>
      </Card>
    </div>
  );
}
