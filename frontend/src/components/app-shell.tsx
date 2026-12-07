"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, ShieldCheck } from "lucide-react";
import { useProfile } from "@/lib/use-profile";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";

function navLinkClass(active: boolean) {
  return active
    ? "-mb-px border-b-2 border-primary py-3 text-sm font-medium text-foreground"
    : "-mb-px border-b-2 border-transparent py-3 text-sm text-muted-foreground transition-colors hover:border-border hover:text-foreground";
}

function displayName(profile: { fullName: string; email: string }) {
  return profile.fullName || profile.email;
}

function initial(name: string, email: string) {
  return (name.trim().charAt(0) || email.charAt(0) || "?").toUpperCase();
}

function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useProfile();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  const homeHref = profile?.role === "admin" ? "/admin" : "/quiz";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85 print:hidden">
      <div className="h-0.5 bg-primary" />
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href={homeHref} className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-semibold tracking-tight">
              แบบทดสอบ SOC 2
            </span>
            <span className="truncate text-[11px] text-muted-foreground">
              ประเมินความรู้และติดตามผล
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {profile ? (
            <>
              <div className="hidden items-center gap-2 sm:flex">
                <span
                  className="flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
                  aria-hidden="true"
                >
                  {initial(profile.fullName, profile.email)}
                </span>
                <span className="flex max-w-44 flex-col leading-tight">
                  <span className="truncate text-xs font-medium">
                    {displayName(profile)}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {profile.role === "admin" ? "ผู้ดูแลระบบ" : "ผู้ใช้งาน"}
                  </span>
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-muted-foreground hover:text-foreground"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">ออกจากระบบ</span>
              </Button>
            </>
          ) : null}
        </div>
      </div>

      <div className="border-t">
        <nav className="no-scrollbar mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-4">
          <Link href="/quiz" className={navLinkClass(pathname === "/quiz")}>
            ทำแบบทดสอบ
          </Link>
          <Link
            href="/dashboard"
            className={navLinkClass(pathname.startsWith("/dashboard"))}
          >
            ผลของฉัน
          </Link>
          {profile?.role === "admin" ? (
            <>
              <Link href="/admin" className={navLinkClass(pathname === "/admin")}>
                ภาพรวม
              </Link>
              <Link
                href="/admin/questions"
                className={navLinkClass(pathname.startsWith("/admin/questions"))}
              >
                จัดการโจทย์
              </Link>
              <Link
                href="/admin/assessments"
                className={navLinkClass(pathname.startsWith("/admin/assessments"))}
              >
                คำตอบผู้ใช้
              </Link>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/login") {
    return <>{children}</>;
  }

  return (
    <>
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <footer className="border-t bg-background print:hidden">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>แบบทดสอบความรู้ SOC 2</span>
          <span>
            ผลและความเห็นแสดงเฉพาะเจ้าของบัญชีและผู้ดูแลระบบ
          </span>
        </div>
      </footer>
    </>
  );
}
