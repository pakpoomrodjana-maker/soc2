"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  ClipboardList,
  Download,
  Loader2,
  Percent,
  Printer,
  Shield,
  TriangleAlert,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime, formatPercentage } from "@/lib/format";
import type {
  AdminAssessment,
  AdminStats,
  AssessmentSettings,
} from "@/lib/types";
import { useRequireAuth } from "@/lib/use-require-auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

type StatItem = {
  label: string;
  value: string;
  note: string;
  icon: LucideIcon;
};

const resultChartConfig = {
  passed: { label: "ผ่าน", color: "var(--chart-1)" },
  failed: { label: "ไม่ผ่าน", color: "var(--chart-4)" },
} satisfies ChartConfig;

const distributionChartConfig = {
  count: { label: "จำนวนครั้ง", color: "var(--chart-2)" },
} satisfies ChartConfig;

function toCsvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function fileStamp(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
}

function ReportPrint({
  stats,
  history,
}: {
  stats: AdminStats;
  history: AdminAssessment[];
}) {
  const failedCount = stats.totalAssessments - stats.passedAssessments;
  const overview: Array<[string, string]> = [
    ["ผู้ใช้งานทั่วไป", `${stats.totalUsers} คน`],
    ["ผู้ที่เคยทำแบบทดสอบ", `${stats.totalParticipants} คน`],
    ["จำนวนครั้งที่ส่งคำตอบ", `${stats.totalAssessments} ครั้ง`],
    ["คะแนนเฉลี่ย", formatPercentage(stats.averageScorePercentage)],
    [
      "อัตราผ่าน",
      `${formatPercentage(stats.passRate)} (ผ่าน ${stats.passedAssessments} จาก ${stats.totalAssessments} ครั้ง)`,
    ],
    ["ไม่ผ่าน", `${failedCount} ครั้ง`],
    ["ผู้ดูแลระบบ", `${stats.totalAdmins} คน`],
  ];
  return (
    <div className="hidden print:block">
      <h1 className="text-xl font-semibold">
        รายงานสรุปภาพรวมแบบทดสอบ SOC 2
      </h1>
      <p className="mt-1 text-sm">
        วันที่ออกรายงาน {formatDateTime(new Date().toISOString())} ·
        ช่วงข้อมูลตั้งแต่เริ่มใช้งานถึงปัจจุบัน
      </p>
      <p className="mt-1 text-sm">
        เกณฑ์ผ่านปัจจุบัน: รวม ≥{" "}
        {formatPercentage(stats.settings.minOverallPercentage)} · แต่ละหมวด ≥{" "}
        {formatPercentage(stats.settings.minCategoryPercentage)}
      </p>

      <h2 className="mt-6 text-base font-semibold">ตัวเลขภาพรวม</h2>
      <table className="mt-2 w-full border-collapse border text-sm">
        <tbody>
          {overview.map(([label, value]) => (
            <tr key={label}>
              <td className="border px-3 py-1.5">{label}</td>
              <td className="border px-3 py-1.5">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mt-6 text-base font-semibold">คะแนนเฉลี่ยตามหมวด</h2>
      {stats.categoryPerformance.length === 0 ? (
        <p className="mt-2 text-sm">ยังไม่มีคำตอบที่จับคู่กับหมวดได้</p>
      ) : (
        <table className="mt-2 w-full border-collapse border text-sm">
          <thead>
            <tr>
              <th className="border px-3 py-1.5 text-left">หมวด</th>
              <th className="border px-3 py-1.5 text-right">ตอบถูก (ข้อ)</th>
              <th className="border px-3 py-1.5 text-right">ทั้งหมด (ข้อ)</th>
              <th className="border px-3 py-1.5 text-right">ร้อยละเฉลี่ย</th>
            </tr>
          </thead>
          <tbody>
            {stats.categoryPerformance.map((category) => (
              <tr key={category.category}>
                <td className="border px-3 py-1.5">{category.category}</td>
                <td className="border px-3 py-1.5 text-right">
                  {category.correct}
                </td>
                <td className="border px-3 py-1.5 text-right">
                  {category.total}
                </td>
                <td className="border px-3 py-1.5 text-right">
                  {formatPercentage(category.averagePercentage)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2 className="mt-6 text-base font-semibold">ผลรายครั้ง</h2>
      {history.length === 0 ? (
        <p className="mt-2 text-sm">ยังไม่มีผู้ส่งคำตอบ</p>
      ) : (
        <table className="mt-2 w-full border-collapse border text-sm">
          <thead>
            <tr>
              <th className="border px-3 py-1.5 text-left">วันที่ส่ง</th>
              <th className="border px-3 py-1.5 text-left">ชื่อผู้ใช้</th>
              <th className="border px-3 py-1.5 text-left">อีเมล</th>
              <th className="border px-3 py-1.5 text-right">คะแนน</th>
              <th className="border px-3 py-1.5 text-right">ร้อยละ</th>
              <th className="border px-3 py-1.5 text-left">ผล</th>
            </tr>
          </thead>
          <tbody>
            {history.map((item) => (
              <tr key={item.id}>
                <td className="border px-3 py-1.5">
                  {formatDateTime(item.submittedAt)}
                </td>
                <td className="border px-3 py-1.5">{item.userName}</td>
                <td className="border px-3 py-1.5">{item.userEmail}</td>
                <td className="border px-3 py-1.5 text-right">
                  {item.score} / {item.total}
                </td>
                <td className="border px-3 py-1.5 text-right">
                  {formatPercentage(item.percentage)}
                </td>
                <td className="border px-3 py-1.5">
                  {item.isPassed ? "ผ่าน" : "ไม่ผ่าน"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p className="mt-6 text-xs">
        หมายเหตุ: คะแนนคำนวณที่ server จากคำตอบที่บันทึกไว้
        และเกณฑ์ที่ใช้ตรวจถูกบันทึกไว้กับผลแต่ละครั้ง
      </p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const session = useRequireAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overall, setOverall] = useState("50");
  const [category, setCategory] = useState("50");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState("");
  const [history, setHistory] = useState<AdminAssessment[]>([]);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    if (!session) {
      return;
    }
    let active = true;
    void Promise.all([
      apiFetch<AdminStats>("/admin/stats"),
      apiFetch<AdminAssessment[]>("/admin/assessments"),
    ])
      .then(([statsData, historyData]) => {
        if (active) {
          setStats(statsData);
          setHistory(historyData);
          setOverall(String(statsData.settings.minOverallPercentage));
          setCategory(String(statsData.settings.minCategoryPercentage));
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(
            caught instanceof ApiError ? caught.message : "โหลดภาพรวมไม่สำเร็จ",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [session]);

  async function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    setSaved("");
    try {
      const settings = await apiFetch<AssessmentSettings>("/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({
          minOverallPercentage: Number(overall),
          minCategoryPercentage: Number(category),
        }),
      });
      setStats((current) =>
        current
          ? {
              ...current,
              settings: {
                minOverallPercentage: settings.minOverallPercentage,
                minCategoryPercentage: settings.minCategoryPercentage,
                updatedAt: settings.updatedAt,
              },
            }
          : current,
      );
      setOverall(String(settings.minOverallPercentage));
      setCategory(String(settings.minCategoryPercentage));
      setSaved("บันทึกเกณฑ์แล้ว");
    } catch (caught: unknown) {
      setSaveError(
        caught instanceof ApiError ? caught.message : "บันทึกเกณฑ์ไม่สำเร็จ",
      );
    } finally {
      setSaving(false);
    }
  }

  function downloadCsv() {
    if (!stats) {
      return;
    }
    setExportError("");
    try {
      const header = [
        "วันที่ส่ง",
        "ชื่อผู้ใช้",
        "อีเมล",
        "คะแนนที่ได้",
        "คะแนนเต็ม",
        "ร้อยละ",
        "ผล",
      ];
      const lines = history.map((item) =>
        [
          formatDateTime(item.submittedAt),
          item.userName,
          item.userEmail,
          item.score,
          item.total,
          item.percentage.toFixed(2),
          item.isPassed ? "ผ่าน" : "ไม่ผ่าน",
        ]
          .map(toCsvCell)
          .join(","),
      );
      const csv =
        String.fromCharCode(65279) +
        [header.join(","), ...lines].join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `soc2-assessments-${fileStamp(new Date())}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setExportError("ดาวน์โหลด CSV ไม่สำเร็จ กรุณาลองใหม่");
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-8">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          กำลังโหลดภาพรวม...
        </div>
      </main>
    );
  }

  if (error || !stats) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-8">
        <div
          className="flex items-start gap-2 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error || "ไม่พบข้อมูลภาพรวม"}
        </div>
      </main>
    );
  }

  const failedCount = stats.totalAssessments - stats.passedAssessments;
  const resultData = [
    { name: "passed", label: "ผ่าน", value: stats.passedAssessments },
    { name: "failed", label: "ไม่ผ่าน", value: failedCount },
  ];
  const items: StatItem[] = [
    {
      label: "ผู้ใช้งานทั่วไป",
      value: `${stats.totalUsers} คน`,
      note: "นับจากบัญชีที่มีบทบาท user",
      icon: Users,
    },
    {
      label: "ผู้ที่เคยทำแบบทดสอบ",
      value: `${stats.totalParticipants} คน`,
      note: "ผู้ใช้ที่มีผลแบบทดสอบอย่างน้อย 1 ครั้ง",
      icon: UserCheck,
    },
    {
      label: "จำนวนครั้งที่ส่งคำตอบ",
      value: `${stats.totalAssessments} ครั้ง`,
      note: "นับทุกครั้งที่ส่งคำตอบสำเร็จ",
      icon: ClipboardList,
    },
    {
      label: "คะแนนเฉลี่ย",
      value: formatPercentage(stats.averageScorePercentage),
      note: "เฉลี่ยร้อยละของแต่ละครั้ง",
      icon: Percent,
    },
    {
      label: "อัตราผ่าน",
      value: formatPercentage(stats.passRate),
      note: `ผ่าน ${stats.passedAssessments} จาก ${stats.totalAssessments} ครั้ง`,
      icon: BadgeCheck,
    },
    {
      label: "ผู้ดูแลระบบ",
      value: `${stats.totalAdmins} คน`,
      note: "นับจากบัญชีที่มีบทบาท admin",
      icon: Shield,
    },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8">
      <div className="print:hidden">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] text-primary">
            สำหรับผู้ดูแลระบบ
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            ภาพรวมระบบ
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ข้อมูลทั้งหมดตั้งแต่เริ่มใช้งานถึงปัจจุบัน
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={downloadCsv}>
            <Download className="size-4" aria-hidden="true" />
            ดาวน์โหลด CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="size-4" aria-hidden="true" />
            พิมพ์รายงาน
          </Button>
        </div>
      </div>

      {exportError ? (
        <div
          className="mt-4 flex items-start gap-2 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {exportError}
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} size="sm">
              <CardHeader>
                <CardDescription>{item.label}</CardDescription>
                <CardTitle className="text-2xl">{item.value}</CardTitle>
                <CardAction>
                  <span className="flex size-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                </CardAction>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">{item.note}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-10 flex flex-wrap items-end justify-between gap-2 border-t pt-6">
        <h2 className="text-lg font-medium">ภาพรวมผลการทดสอบ</h2>
        <span className="text-xs text-muted-foreground">
          ตั้งแต่เริ่มใช้งานถึงปัจจุบัน
        </span>
      </div>

      {stats.totalAssessments === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed px-6 py-12 text-center">
          <p className="font-medium">ยังไม่มีข้อมูลการทำแบบทดสอบ</p>
          <p className="mt-1 text-sm text-muted-foreground">
            กราฟและตัวเลขจะเริ่มแสดงเมื่อมีผู้ใช้ส่งคำตอบครั้งแรก
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>สัดส่วนผลการทดสอบ</CardTitle>
              <CardDescription>
                นับจากทุกครั้งที่ส่งคำตอบ ตั้งแต่เริ่มใช้งานถึงปัจจุบัน
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={resultChartConfig}
                className="mx-auto h-60 w-full max-w-sm"
              >
                <PieChart>
                  <ChartTooltip
                    content={<ChartTooltipContent nameKey="name" />}
                  />
                  <Pie
                    data={resultData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    <Cell fill="var(--chart-1)" />
                    <Cell fill="var(--chart-4)" />
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="mt-2 flex justify-center gap-6 text-sm">
                <span className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: "var(--chart-1)" }}
                  />
                  ผ่าน {stats.passedAssessments} ครั้ง
                </span>
                <span className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: "var(--chart-4)" }}
                  />
                  ไม่ผ่าน {failedCount} ครั้ง
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>การกระจายของคะแนน</CardTitle>
              <CardDescription>
                จำนวนครั้งที่ส่งคำตอบ แบ่งตามช่วงร้อยละของคะแนนรวม
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={distributionChartConfig}
                className="h-60 w-full"
              >
                <BarChart
                  data={stats.scoreBuckets}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={28}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="count"
                    fill="var(--color-count)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>คะแนนเฉลี่ยตามหมวด</CardTitle>
              <CardDescription>
                คิดจากคำตอบทุกครั้งที่ส่ง แยกตามหมวดของโจทย์
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stats.categoryPerformance.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  ยังไม่มีคำตอบที่จับคู่กับหมวดได้
                </p>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">
                  {stats.categoryPerformance.map((category) => (
                    <div key={category.category}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium">{category.category}</span>
                        <span>
                          {formatPercentage(category.averagePercentage)}
                        </span>
                      </div>
                      <Progress
                        value={category.averagePercentage}
                        className="mt-2"
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        ตอบถูก {category.correct} จาก {category.total} ข้อ
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-end justify-between gap-2 border-t pt-6">
        <h2 className="text-lg font-medium">เกณฑ์และการจัดการ</h2>
        <span className="text-xs text-muted-foreground">
          มีผลกับแบบทดสอบที่ส่งหลังบันทึก
        </span>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>เกณฑ์การผ่าน</CardTitle>
            <CardDescription>
              ใช้กับแบบทดสอบที่ส่งหลังจากบันทึก ระบบเก็บค่าเกณฑ์ที่ใช้ไว้กับผลแต่ละครั้ง
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="overall">คะแนนรวมขั้นต่ำ (%)</Label>
                  <Input
                    id="overall"
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={overall}
                    onChange={(event) => setOverall(event.target.value)}
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="category">คะแนนแต่ละหมวดขั้นต่ำ (%)</Label>
                  <Input
                    id="category"
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    required
                  />
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                ต้องผ่านทั้งคะแนนรวมและทุกหมวดที่มีข้อสอบ ·
                แก้ไขล่าสุด {formatDateTime(stats.settings.updatedAt)}
              </p>

              {saveError ? (
                <p className="text-sm text-destructive" role="alert">
                  {saveError}
                </p>
              ) : null}
              {saved ? <p className="text-sm">{saved}</p> : null}

              <div>
                <Button type="submit" disabled={saving}>
                  {saving ? "กำลังบันทึก..." : "บันทึกเกณฑ์"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle>ทางลัด</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button asChild variant="outline" className="justify-start">
              <Link href="/admin/questions">จัดการโจทย์และเฉลย</Link>
            </Button>
            <Button asChild variant="outline" className="justify-start">
              <Link href="/admin/assessments">ดูคำตอบของผู้ใช้</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
      </div>
      {stats ? <ReportPrint stats={stats} history={history} /> : null}
    </main>
  );
}
