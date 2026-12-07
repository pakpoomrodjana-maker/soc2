"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Loader2,
  Search,
  TriangleAlert,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime, formatPercentage } from "@/lib/format";
import type { AdminAssessment } from "@/lib/types";
import { useRequireAuth } from "@/lib/use-require-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const ROW_OPTIONS = ["5", "10", "25", "50", "100"];

export default function AdminAssessmentsPage() {
  const session = useRequireAuth();
  const [assessments, setAssessments] = useState<AdminAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [result, setResult] = useState("all");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState("5");

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return assessments.filter((item) => {
      if (result === "passed" && !item.isPassed) {
        return false;
      }
      if (result === "failed" && item.isPassed) {
        return false;
      }
      if (keyword) {
        const haystack = `${item.userName} ${item.userEmail}`.toLowerCase();
        if (!haystack.includes(keyword)) {
          return false;
        }
      }
      return true;
    });
  }, [assessments, query, result]);

  const pageSize = Number(rowsPerPage);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, filtered.length);

  function resetFilters() {
    setQuery("");
    setResult("all");
    setPage(1);
  }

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
    <main className="mx-auto w-full max-w-7xl px-4 py-8">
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
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="assessment-search">ค้นหาผู้ใช้</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="assessment-search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="ค้นหาชื่อหรืออีเมล"
                  className="pl-8"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="assessment-result">ผล</Label>
              <Select
                value={result}
                onValueChange={(value) => {
                  setResult(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="assessment-result" className="w-full">
                  <SelectValue placeholder="ทุกผล" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="all">ทุกผล</SelectItem>
                  <SelectItem value="passed">ผ่าน</SelectItem>
                  <SelectItem value="failed">ไม่ผ่าน</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Field orientation="vertical" className="gap-2">
              <FieldLabel htmlFor="assessment-rows-per-page">
                แถวต่อหน้า
              </FieldLabel>
              <Select
                value={rowsPerPage}
                onValueChange={(value) => {
                  setRowsPerPage(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full" id="assessment-rows-per-page">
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
                  ลองเปลี่ยนคำค้นหรือตัวกรองผล
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={resetFilters}>
                ล้างตัวกรอง
              </Button>
            </div>
          ) : (
            <>
              <div className="mt-4 overflow-hidden rounded-lg border bg-card">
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
                    {paged.map((assessment) => (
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

              <div className="mt-4 flex items-center justify-between gap-4">
                <p className="text-xs text-muted-foreground" role="status">
                  {`แสดง ${rangeStart}–${rangeEnd} จาก ${filtered.length} รายการ`}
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
