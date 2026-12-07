"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function optionText(
  options: Array<{ key: string; text: string }>,
  key: string,
): string {
  const option = options.find((item) => item.key === key);
  return option ? `${option.key}. ${option.text}` : "ไม่ได้ตอบ";
}

export default function AdminAssessmentDetailPage() {
  const session = useRequireAuth();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [assessment, setAssessment] = useState<AssessmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [comments, setComments] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState("");
  const [savedId, setSavedId] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!session || !id) {
      return;
    }
    let active = true;
    void apiFetch<AssessmentDetail>(`/admin/assessments/${id}`)
      .then((data) => {
        if (active) {
          setAssessment(data);
          setComments(
            Object.fromEntries(
              data.answers.map((answer) => [
                answer.id,
                answer.adminComment ?? "",
              ]),
            ),
          );
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "โหลดรายละเอียดไม่สำเร็จ",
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

  async function saveComment(answerId: string) {
    setSavingId(answerId);
    setSaveError("");
    setSavedId("");
    try {
      const result = await apiFetch<{ id: string; adminComment: string | null }>(
        `/admin/answers/${answerId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ adminComment: comments[answerId] ?? "" }),
        },
      );
      setAssessment((current) =>
        current
          ? {
              ...current,
              answers: current.answers.map((answer) =>
                answer.id === result.id
                  ? { ...answer, adminComment: result.adminComment }
                  : answer,
              ),
            }
          : current,
      );
      setSavedId(answerId);
    } catch (caught: unknown) {
      setSaveError(
        caught instanceof ApiError ? caught.message : "บันทึกความเห็นไม่สำเร็จ",
      );
    } finally {
      setSavingId("");
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-8">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          กำลังโหลดรายละเอียด...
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
          {error || "ไม่พบข้อมูล"}
        </div>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/admin/assessments">กลับไปที่รายการ</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link href="/admin/assessments">
          <ArrowLeft className="size-4" aria-hidden="true" />
          กลับไปที่รายการ
        </Link>
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] text-primary">
            ตรวจคำตอบ
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            คำตอบของ {assessment.userName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {assessment.userEmail} · ส่งเมื่อ{" "}
            {formatDateTime(assessment.submittedAt)}
          </p>
        </div>
        {assessment.isPassed ? (
          <Badge className="gap-1">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            ผ่าน
          </Badge>
        ) : (
          <Badge variant="outline" className="gap-1">
            <XCircle className="size-3.5" aria-hidden="true" />
            ไม่ผ่าน
          </Badge>
        )}
      </div>

      <Card
        className={`mt-4 overflow-hidden border-t-4 ${
          assessment.isPassed ? "border-t-primary" : "border-t-destructive"
        }`}
      >
        <CardContent className="grid gap-4 sm:grid-cols-3 sm:divide-x">
          <div>
            <p className="text-sm text-muted-foreground">คะแนนรวม</p>
            <p className="mt-1 text-2xl font-semibold">
              {assessment.score} / {assessment.total}
            </p>
          </div>
          <div className="sm:pl-6">
            <p className="text-sm text-muted-foreground">ร้อยละ</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight">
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

      {saveError ? (
        <div
          className="mt-4 flex items-start gap-2 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {saveError}
        </div>
      ) : null}

      <section className="mt-8">
        <h2 className="text-lg font-medium">คำตอบรายข้อ</h2>
        <ol className="mt-3 flex flex-col gap-3">
          {assessment.answers.map((answer, index) => (
            <li
              key={answer.id || answer.questionId}
              className={`rounded-lg border border-l-2 bg-card px-4 py-4 ${
                answer.isCorrect ? "border-l-primary" : "border-l-destructive"
              }`}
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
              <div className="mt-3 grid gap-1 text-sm">
                <p>
                  <span className="text-muted-foreground">คำตอบของผู้ใช้: </span>
                  {optionText(answer.question.options, answer.selectedOption)}
                </p>
                <p>
                  <span className="text-muted-foreground">คำตอบที่ถูก: </span>
                  <span className="font-medium">
                    {optionText(
                      answer.question.options,
                      answer.question.correctOption,
                    )}
                  </span>
                </p>
              </div>

              {!answer.isCorrect && answer.id ? (
                <div className="mt-4 flex flex-col gap-2 rounded-md border bg-muted/30 p-3">
                  <Label
                    htmlFor={`comment-${answer.id}`}
                    className="flex items-center gap-1.5"
                  >
                    <MessageSquareText
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    ความเห็นต่อข้อที่ตอบผิด
                  </Label>
                  <Textarea
                    id={`comment-${answer.id}`}
                    rows={3}
                    value={comments[answer.id] ?? ""}
                    onChange={(event) =>
                      setComments((current) => ({
                        ...current,
                        [answer.id]: event.target.value,
                      }))
                    }
                    placeholder="อธิบายจุดที่ควรแก้ไขให้ผู้ทำแบบทดสอบ"
                  />
                  <div className="flex items-center gap-3">
                    <Button
                      size="sm"
                      onClick={() => saveComment(answer.id)}
                      disabled={savingId === answer.id}
                    >
                      {savingId === answer.id
                        ? "กำลังบันทึก..."
                        : "บันทึกความเห็น"}
                    </Button>
                    {savedId === answer.id ? (
                      <span className="text-sm text-muted-foreground">
                        บันทึกแล้ว
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : answer.adminComment ? (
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
