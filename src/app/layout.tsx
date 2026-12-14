import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { getSessionContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { ClinicAssistWidget } from "@/components/ClinicAssistWidget";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ClinicCare — Digital Clinic Management",
  description:
    "Digitising Clinic Operations & Communication: A Design Thinking Approach for Efficient Record Management & Patient Experience.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const ctx = await getSessionContext();
  let unreadCount = 0;

  if (ctx.configured && ctx.userId) {
    const supabase = await createClient();
    if (supabase) {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("is_read", false);
      unreadCount = count ?? 0;
    }
  }

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F4F7FB] text-[#0B1F3A]">
        <Navbar
          userEmail={ctx.email}
          userRole={ctx.profile?.role ?? null}
          userName={ctx.profile?.full_name ?? null}
          unreadCount={unreadCount}
          supabaseConfigured={ctx.configured}
        />
        <main className="flex-1">{children}</main>
        <ClinicAssistWidget />
      </body>
    </html>
  );
}
