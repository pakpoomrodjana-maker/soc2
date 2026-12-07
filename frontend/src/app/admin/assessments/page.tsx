"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Loader2,
  TriangleAlert,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime, formatPercentage } from "@/lib/format";
import type { AdminAssessment } from "@/lib/types";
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

export default function AdminAssessmentsPage() {
  const session = useRequireAuth();
  const [assessments, setAssessments] = useState<AdminAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) {
      return;
    }
    let active = true;
    void apiFetch<AdminAssessment[]>("/admin/assessments")
      .then((data) => {
        if (active) {
          setAssessments(data);
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "โหลดรายการคำตอบไม่สำเร็จ",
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

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div>
        <p className="text-xs font-medium tracking-[0.14em] text-primary">
          สำหรับผู้ดูแลระบบ
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          คำตอบผู้ใช้
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          รายการผลแบบทดสอบทั้งหมด เรียงจากล่าสุด
        </p>
      </div>

      {loading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          กำลังโหลดรายการ...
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
        <div className="mt-8 flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-14 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ClipboardList className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-medium">ยังไม่มีผู้ส่งคำตอบ</p>
            <p className="mt-1 text-sm text-muted-foreground">
              รายการจะแสดงเมื่อผู้ใช้ส่งแบบทดสอบครั้งแรก
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ผู้ใช้</TableHead>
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
                  <TableCell className="min-w-48">
                    <p className="font-medium">{assessment.userName}</p>
                    <p className="text-xs text-muted-foreground">
                      {assessment.userEmail}
                    </p>
                  </TableCell>
                  <TableCell>{formatDateTime(assessment.submittedAt)}</TableCell>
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
                      <Link href={`/admin/assessments/${assessment.id}`}>
                        ดูคำตอบ
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </main>
  );
}
