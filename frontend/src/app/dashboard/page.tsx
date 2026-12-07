"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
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
import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ROW_OPTIONS = ["5", "10", "25", "50", "100"];

export default function DashboardPage() {
  const session = useRequireAuth();
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [result, setResult] = useState("all");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState("5");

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

  const filtered = useMemo(
    () =>
      assessments.filter((item) => {
        if (result === "passed" && !item.isPassed) {
          return false;
        }
        if (result === "failed" && item.isPassed) {
          return false;
        }
        return true;
      }),
    [assessments, result],
  );
  const pageSize = Number(rowsPerPage);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, filtered.length);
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
    <main className="mx-auto w-full max-w-7xl px-4 py-8">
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

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="flex w-full min-w-0 flex-col gap-2">
              <Label htmlFor="history-result">ผล</Label>
              <Select
                value={result}
                onValueChange={(value) => {
                  setResult(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="history-result" className="w-full">
                  <SelectValue placeholder="ทุกผล" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="all">ทุกผล</SelectItem>
                  <SelectItem value="passed">ผ่าน</SelectItem>
                  <SelectItem value="failed">ไม่ผ่าน</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Field orientation="vertical" className="min-w-0 gap-2">
              <FieldLabel htmlFor="history-rows-per-page">
                แถวต่อหน้า
              </FieldLabel>
              <Select
                value={rowsPerPage}
                onValueChange={(value) => {
                  setRowsPerPage(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full" id="history-rows-per-page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="start">
                  <SelectGroup>
                    {ROW_OPTIONS.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-4 flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-12 text-center">
              <div>
                <p className="font-medium">ไม่พบผลตามเงื่อนไข</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  ลองเปลี่ยนตัวกรองผล
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setResult("all");
                  setPage(1);
                }}
              >
                ล้างตัวกรอง
              </Button>
            </div>
          ) : (
            <>
              <ol className="mt-4 flex flex-col gap-3">
                {paged.map((assessment) => (
                  <li
                    key={assessment.id}
                    className="rounded-lg border bg-card transition-colors hover:border-primary/30"
                  >
                    <Link
                      href={`/dashboard/assessments/${assessment.id}`}
                      className="flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-5 sm:py-5"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {formatDateTime(assessment.submittedAt)}
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          คะแนน {assessment.score} / {assessment.total}
                        </span>
                      </span>
                      <span
                        className={`w-24 shrink-0 text-right text-xl font-semibold tabular-nums ${
                          assessment.isPassed
                            ? "text-primary"
                            : "text-destructive"
                        }`}
                      >
                        {formatPercentage(assessment.percentage)}
                      </span>
                      {assessment.isPassed ? (
                        <Badge>ผ่าน</Badge>
                      ) : (
                        <Badge variant="destructive">ไม่ผ่าน</Badge>
                      )}
                      <ChevronRight
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ol>

              <div className="mt-4 flex items-center justify-between gap-4">
                <p className="text-xs text-muted-foreground" role="status">
                  {`แสดง ${rangeStart}–${rangeEnd} จาก ${filtered.length} ครั้ง`}
                </p>
                {totalPages > 1 ? (
                  <Pagination className="mx-0 w-auto">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        aria-disabled={safePage === 1}
                        onClick={(event) => {
                          event.preventDefault();
                          if (safePage > 1) {
                            setPage(safePage - 1);
                          }
                        }}
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        aria-disabled={safePage === totalPages}
                        onClick={(event) => {
                          event.preventDefault();
                          if (safePage < totalPages) {
                            setPage(safePage + 1);
                          }
                        }}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
                ) : null}
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}
