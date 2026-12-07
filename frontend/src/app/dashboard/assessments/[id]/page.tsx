"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  Loader2,
  MessageSquareText,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime, formatPercentage } from "@/lib/format";
import type { AssessmentDetail } from "@/lib/types";
import { useRequireAuth } from "@/lib/use-require-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function optionText(
  options: Array<{ key: string; text: string }>,
  key: string,
): string {
  const option = options.find((item) => item.key === key);
  return option ? `${option.key}. ${option.text}` : "ไม่ได้ตอบ";
}

export default function AssessmentDetailPage() {
  const session = useRequireAuth();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [assessment, setAssessment] = useState<AssessmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session || !id) {
      return;
    }
    let active = true;
    void apiFetch<AssessmentDetail>(`/assessments/${id}`)
      .then((data) => {
        if (active) {
          setAssessment(data);
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(
            caught instanceof ApiError ? caught.message : "โหลดผลแบบทดสอบไม่สำเร็จ",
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
  }, [session, id]);

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-8">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          กำลังโหลดผลแบบทดสอบ...
        </div>
      </main>
    );
  }

  if (error || !assessment) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-8">
        <div
          className="flex items-start gap-2 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error || "ไม่พบผลแบบทดสอบ"}
        </div>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/dashboard">กลับไปที่ผลของฉัน</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link href="/dashboard">
          <ArrowLeft className="size-4" aria-hidden="true" />
          กลับไปที่ผลของฉัน
        </Link>
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] text-primary">
            ผลการประเมิน
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            ผลแบบทดสอบ
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ส่งเมื่อ {formatDateTime(assessment.submittedAt)}
          </p>
        </div>
        {assessment.isPassed ? (
          <Badge className="gap-1">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            ผ่าน
          </Badge>
        ) : (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="size-3.5" aria-hidden="true" />
            ไม่ผ่าน
          </Badge>
        )}
      </div>

      <Card className="mt-4">
        <CardContent className="grid gap-4 sm:grid-cols-3 sm:divide-x">
          <div>
            <p className="text-sm text-muted-foreground">คะแนนรวม</p>
            <p className="mt-1 text-2xl font-semibold">
              {assessment.score} / {assessment.total}
            </p>
          </div>
          <div className="sm:pl-6">
            <p className="text-sm text-muted-foreground">ร้อยละ</p>
            <p
              className={`mt-1 text-4xl font-semibold tracking-tight ${
                assessment.isPassed ? "text-primary" : "text-destructive"
              }`}
            >
              {formatPercentage(assessment.percentage)}
            </p>
          </div>
          <div className="sm:pl-6">
            <p className="text-sm text-muted-foreground">เกณฑ์ที่ใช้ตรวจ</p>
            <p className="mt-1 text-sm leading-relaxed">
              รวม ≥ {formatPercentage(assessment.appliedMinOverall)}
              <br />
              แต่ละหมวด ≥ {formatPercentage(assessment.appliedMinCategory)}
            </p>
          </div>
        </CardContent>
      </Card>

      <section className="mt-8">
        <h2 className="text-lg font-medium">คะแนนแยกตามหมวด</h2>
        <div className="mt-3 overflow-hidden rounded-lg border bg-card">
          <Table className="min-w-96">
            <TableHeader>
              <TableRow>
                <TableHead>หมวด</TableHead>
                <TableHead className="text-right">คะแนน</TableHead>
                <TableHead className="text-right">ร้อยละ</TableHead>
                <TableHead className="text-right">ผล</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assessment.categories.map((category) => (
                <TableRow key={category.category}>
                  <TableCell>{category.category}</TableCell>
                  <TableCell className="text-right">
                    {category.score} / {category.total}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatPercentage(category.percentage)}
                  </TableCell>
                  <TableCell className="text-right">
                    {category.passed ? (
                      <Badge>ผ่าน</Badge>
                    ) : (
                      <Badge variant="outline">ไม่ผ่าน</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-medium">คำตอบรายข้อ</h2>
        <ol className="mt-3 flex flex-col gap-3">
          {assessment.answers.map((answer, index) => (
            <li
              key={answer.id || answer.questionId}
              className="rounded-lg border bg-card px-4 py-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">ข้อ {index + 1}</span>
                <Badge variant="secondary">{answer.question.category}</Badge>
                <span className="font-mono text-xs text-muted-foreground">
                  {answer.question.controlCode}
                </span>
                {answer.isCorrect ? (
                  <Badge className="gap-1">
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                    ตอบถูก
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="gap-1">
                    <XCircle className="size-3" aria-hidden="true" />
                    ตอบผิด
                  </Badge>
                )}
              </div>

              <p className="mt-2 leading-relaxed">{answer.question.questionText}</p>

              {answer.isCorrect ? (
                <div className="mt-3 rounded-md border border-primary/25 bg-primary/5 px-3 py-2 text-sm">
                  <p className="text-xs text-muted-foreground">
                    คำตอบที่ถูก (คุณตอบถูก)
                  </p>
                  <p className="mt-0.5 font-medium">
                    {optionText(answer.question.options, answer.selectedOption)}
                  </p>
                </div>
              ) : (
                <div className="mt-3 grid gap-2 text-sm">
                  <div className="rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2">
                    <p className="text-xs text-muted-foreground">
                      คำตอบของคุณ (ผิด)
                    </p>
                    <p className="mt-0.5">
                      {optionText(answer.question.options, answer.selectedOption)}
                    </p>
                  </div>
                  <div className="rounded-md border border-primary/25 bg-primary/5 px-3 py-2">
                    <p className="text-xs text-muted-foreground">คำตอบที่ถูก</p>
                    <p className="mt-0.5 font-medium">
                      {optionText(
                        answer.question.options,
                        answer.question.correctOption,
                      )}
                    </p>
                  </div>
                </div>
              )}

              {answer.question.explanation ? (
                <div className="mt-3 rounded-md border border-primary/20 bg-primary/5 px-3 py-2.5 text-sm">
                  <p className="flex items-center gap-1.5 font-medium">
                    <Lightbulb className="size-3.5 text-primary" aria-hidden="true" />
                    คำอธิบาย
                  </p>
                  <p className="mt-1 leading-relaxed">
                    {answer.question.explanation}
                  </p>
                </div>
              ) : null}

              {answer.adminComment ? (
                <div className="mt-3 rounded-md border border-primary/20 bg-primary/5 px-3 py-2.5 text-sm">
                  <p className="flex items-center gap-1.5 font-medium">
                    <MessageSquareText
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    ความเห็นจากผู้ดูแล
                  </p>
                  <p className="mt-1 leading-relaxed">{answer.adminComment}</p>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
