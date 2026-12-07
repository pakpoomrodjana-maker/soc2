"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Loader2,
  Plus,
  TriangleAlert,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime, formatPercentage } from "@/lib/format";
import type { AssessmentSummary } from "@/lib/types";
import { useRequireAuth } from "@/lib/use-require-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function DashboardPage() {
  const session = useRequireAuth();
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) {
      return;
    }
    let active = true;
    void apiFetch<AssessmentSummary[]>("/assessments")
      .then((data) => {
        if (active) {
          setAssessments(data);
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(
            caught instanceof ApiError ? caught.message : "โหลดประวัติไม่สำเร็จ",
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

  const passedCount = assessments.filter((item) => item.isPassed).length;
  const bestPercentage =
    assessments.length === 0
      ? null
      : Math.max(...assessments.map((item) => item.percentage));
  const latest = assessments[0];
  const summary = [
    {
      label: "จำนวนครั้งที่ทำ",
      value: `${assessments.length} ครั้ง`,
      note: "นับทุกครั้งที่ส่งคำตอบ",
    },
    {
      label: "ผลล่าสุด",
      value: latest ? formatPercentage(latest.percentage) : "—",
      note: latest ? formatDateTime(latest.submittedAt) : "ยังไม่มีข้อมูล",
    },
    {
      label: "คะแนนสูงสุด",
      value: formatPercentage(bestPercentage),
      note: `ผ่านแล้ว ${passedCount} ครั้ง`,
    },
  ];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] text-primary">
            พื้นที่ของฉัน
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            ผลของฉัน
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ประวัติการทำแบบทดสอบทั้งหมดของคุณ เรียงจากล่าสุด
          </p>
        </div>
        <Button asChild>
          <Link href="/quiz">
            <Plus className="size-4" aria-hidden="true" />
            ทำแบบทดสอบใหม่
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          กำลังโหลดประวัติ...
        </div>
      ) : error ? (
        <div
          className="mt-8 flex items-start gap-2 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      ) : assessments.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-lg border border-dashed px-6 py-14 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ClipboardList className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-medium">ยังไม่เคยทำแบบทดสอบ</p>
            <p className="mt-1 text-sm text-muted-foreground">
              เริ่มทำแบบทดสอบเพื่อดูผลและคำแนะนำจากผู้ดูแล
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/quiz">เริ่มทำแบบทดสอบ</Link>
          </Button>
        </div>
      ) : (
        <>
          <dl className="mt-6 grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3">
            {summary.map((item) => (
              <div key={item.label} className="bg-card px-4 py-4">
                <dt className="text-xs text-muted-foreground">{item.label}</dt>
                <dd className="mt-1 text-xl font-semibold">{item.value}</dd>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {item.note}
                </p>
              </div>
            ))}
          </dl>

          <div className="mt-6 overflow-hidden rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>วันที่ส่ง</TableHead>
                  <TableHead className="text-right">คะแนน</TableHead>
                  <TableHead className="text-right">ร้อยละ</TableHead>
                  <TableHead>ผล</TableHead>
                  <TableHead className="text-right">รายละเอียด</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assessments.map((assessment) => (
                  <TableRow key={assessment.id}>
                    <TableCell>
                      {formatDateTime(assessment.submittedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      {assessment.score} / {assessment.total}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatPercentage(assessment.percentage)}
                    </TableCell>
                    <TableCell>
                      {assessment.isPassed ? (
                        <Badge>ผ่าน</Badge>
                      ) : (
                        <Badge variant="outline">ไม่ผ่าน</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dashboard/assessments/${assessment.id}`}>
                          ดูคำตอบ
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </main>
  );
}
