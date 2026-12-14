import React from "react";
import { Database, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/primitives";

export function SetupNotice({ context }: { context?: string }) {
  return (
    <Card className="border-amber-200 bg-amber-50/70 p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <Database className="h-5 w-5" />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-bold text-[#0B1F3A]">
            Connect Supabase Cloud Database {context ? `(${context})` : ""}
          </h3>
          <p className="text-sm text-slate-700">
            ClinicCare requires your hosted Supabase PostgreSQL project for live
            authentication, persistent patient records, and private prescription
            storage. No local fake database is used.
          </p>
          <ol className="list-decimal pl-5 text-xs text-slate-700 space-y-1">
            <li>
              Create a free project at <strong>supabase.com</strong> and run{" "}
              <code className="rounded bg-white px-1.5 py-0.5 border border-amber-200">
                supabase/migrations/001_initial_schema.sql
              </code>
              ,{" "}
              <code className="rounded bg-white px-1.5 py-0.5 border border-amber-200">
                002_rls_policies.sql
              </code>
              , and{" "}
              <code className="rounded bg-white px-1.5 py-0.5 border border-amber-200">
                supabase/seed.sql
              </code>
              .
            </li>
            <li>
              Copy{" "}
              <code className="rounded bg-white px-1.5 py-0.5 border border-amber-200">
                .env.example
              </code>{" "}
              to{" "}
              <code className="rounded bg-white px-1.5 py-0.5 border border-amber-200">
                .env.local
              </code>{" "}
              and paste your Project URL, Anon Key, and Service Role Key.
            </li>
            <li>Restart the dev server or redeploy on Vercel.</li>
          </ol>
          <div className="flex items-center gap-1.5 pt-1 text-xs font-medium text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            <span>
              Row Level Security (RLS) isolates every patient&apos;s data automatically.
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
