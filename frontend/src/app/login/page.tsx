"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Gauge,
  ListChecks,
  MessageSquareText,
  ShieldCheck,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function loginErrorMessage(message: string): string {
  if (message.toLowerCase().includes("invalid login credentials")) {
    return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
  }
  if (message.toLowerCase().includes("email not confirmed")) {
    return "ยังไม่ได้ยืนยันอีเมล กรุณาตรวจกล่องจดหมาย";
  }
  return "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่";
}

async function landingPathForRole(): Promise<string> {
  try {
    const profile = await apiFetch<Profile>("/me");
    return profile.role === "admin" ? "/admin" : "/quiz";
  } catch {
    return "/quiz";
  }
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    let active = true;

    function goToLandingPage() {
      void landingPathForRole().then((path) => {
        if (active) {
          router.replace(path);
        }
      });
    }

    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) {
        goToLandingPage();
      }
    });

    // The OAuth redirect returns to this page, so wait for the session
    // exchange before deciding whether the user is an admin.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        goToLandingPage();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);

    if (signInError) {
      setError(loginErrorMessage(signInError.message));
      return;
    }
    router.replace(await landingPathForRole());
  }

  async function handleGoogle() {
    setError("");
    setGoogleLoading(true);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/login` },
    });
    if (oauthError) {
      setGoogleLoading(false);
      setError("เข้าสู่ระบบด้วย Google ไม่สำเร็จ");
    }
  }

  return (
    <main className="grid min-h-svh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-zinc-900 px-10 py-12 text-zinc-50 lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <span className="text-sm font-medium tracking-tight">
            แบบทดสอบ SOC 2
          </span>
        </div>

        <div className="max-w-md">
          <p className="text-xs font-medium tracking-[0.18em] text-zinc-400">
            การประเมินภายในองค์กร
          </p>
          <h1 className="mt-4 text-3xl font-semibold leading-snug">
            ตรวจสอบความเข้าใจ
            <br />
            ด้านความปลอดภัยของข้อมูล
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-zinc-300">
            ทำแบบทดสอบเพื่อวัดความรู้ตามกรอบ SOC 2
            และใช้ผลลัพธ์ในการวางแผนพัฒนาต่อไป
          </p>

          <ul className="mt-8 flex flex-col gap-3 text-sm text-zinc-300">
            <li className="flex items-start gap-3">
              <ListChecks
                className="mt-0.5 size-4 shrink-0 text-zinc-400"
                aria-hidden="true"
              />
              เลือกตอบข้อเดียว ข้อละ 1 คะแนน
            </li>
            <li className="flex items-start gap-3">
              <Gauge
                className="mt-0.5 size-4 shrink-0 text-zinc-400"
                aria-hidden="true"
              />
              คำนวณคะแนนและผลผ่านทันทีหลังส่งคำตอบ
            </li>
            <li className="flex items-start gap-3">
              <MessageSquareText
                className="mt-0.5 size-4 shrink-0 text-zinc-400"
                aria-hidden="true"
              />
              ดูเฉลยและความเห็นจากผู้ดูแลในข้อที่ตอบผิด
            </li>
          </ul>
        </div>

        <p className="text-xs text-zinc-500">
          สำหรับบุคลากรภายในองค์กรเท่านั้น
        </p>
      </aside>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold">แบบทดสอบ SOC 2</span>
          </div>

          <Card className="border-border/80 shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl">เข้าสู่ระบบ</CardTitle>
              <CardDescription>
                ใช้บัญชีขององค์กรเพื่อทำแบบทดสอบ SOC 2
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email">อีเมล</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={loading}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="password">รหัสผ่าน</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={loading}
                  />
                </div>

                {error ? (
                  <div
                    className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                    role="alert"
                  >
                    {error}
                  </div>
                ) : null}

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
                </Button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">หรือ</span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={googleLoading}
                onClick={handleGoogle}
              >
                {googleLoading ? "กำลังเปิด Google..." : "เข้าสู่ระบบด้วย Google"}
              </Button>
            </CardContent>
          </Card>

          <p className="mt-5 text-center text-xs text-muted-foreground">
            หากไม่สามารถเข้าสู่ระบบได้ กรุณาติดต่อผู้ดูแลระบบ
          </p>
        </div>
      </div>
    </main>
  );
}
