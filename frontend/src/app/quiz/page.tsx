"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileQuestion, Loader2, Send, TriangleAlert } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { PublicQuestion } from "@/lib/types";
import { useRequireAuth } from "@/lib/use-require-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default function QuizPage() {
  const session = useRequireAuth();
  const router = useRouter();
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!session) {
      return;
    }
    let active = true;
    void apiFetch<PublicQuestion[]>("/questions")
      .then((data) => {
        if (active) {
          setQuestions(data);
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(
            caught instanceof ApiError ? caught.message : "โหลดโจทย์ไม่สำเร็จ",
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

  const answeredCount = questions.filter((question) =>
    Boolean(selected[question.id]),
  ).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  async function handleSubmit() {
    if (!allAnswered) {
      setSubmitError("กรุณาตอบให้ครบทุกข้อก่อนส่งคำตอบ");
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await apiFetch<{ id: string }>("/assessments", {
        method: "POST",
        body: JSON.stringify({
          answers: questions.map((question) => ({
            questionId: question.id,
            selectedOption: selected[question.id],
          })),
        }),
      });
      router.push(`/dashboard/assessments/${result.id}?submitted=1`);
    } catch (caught: unknown) {
      setSubmitError(
        caught instanceof ApiError ? caught.message : "ส่งคำตอบไม่สำเร็จ",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <div className="flex flex-col gap-3">
        <p className="text-xs font-medium tracking-[0.14em] text-primary">
          แบบทดสอบ
        </p>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            ทำแบบทดสอบ SOC 2
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ตอบครบทุกข้อ ข้อละ 1 คะแนน ระบบจะคำนวณผลหลังส่งคำตอบ
          </p>
        </div>
        {questions.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            ทั้งหมด {questions.length} ข้อ · เลือกได้ข้อละ 1 คำตอบ
          </p>
        ) : null}
      </div>

      {loading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          กำลังโหลดโจทย์...
        </div>
      ) : error ? (
        <div
          className="mt-8 flex items-start gap-2 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      ) : questions.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-14 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <FileQuestion className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-medium">ยังไม่มีโจทย์ที่เปิดใช้งาน</p>
            <p className="mt-1 text-sm text-muted-foreground">
              กรุณาติดต่อผู้ดูแลระบบเพื่อเพิ่มโจทย์
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="sticky top-[108px] z-10 mt-6 rounded-lg border bg-card/95 px-4 py-3 backdrop-blur">
            <div className="flex items-center justify-between text-sm">
              <span>
                ตอบแล้ว {answeredCount} จาก {questions.length} ข้อ
              </span>
              <span className="font-medium text-primary">
                {Math.round((answeredCount / questions.length) * 100)}%
              </span>
            </div>
            <Progress
              value={(answeredCount / questions.length) * 100}
              className="mt-2"
            />
          </div>

          <ol className="mt-6">
            {questions.map((question, index) => (
              <li key={question.id} className="border-b py-7 first:pt-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                  <Badge variant="secondary">{question.category}</Badge>
                  <span className="font-mono text-xs text-muted-foreground">
                    {question.controlCode}
                  </span>
                </div>
                <p className="mt-3 text-base leading-relaxed">
                  {question.questionText}
                </p>

                <RadioGroup
                  className="mt-4 gap-2.5"
                  value={selected[question.id] ?? ""}
                  onValueChange={(value) =>
                    setSelected((current) => ({
                      ...current,
                      [question.id]: value,
                    }))
                  }
                >
                  {question.options.map((option) => {
                    const optionId = `${question.id}-${option.key}`;
                    return (
                      <div
                        key={option.key}
                        className="flex items-start gap-3 rounded-lg border bg-card px-3 py-3 transition-colors hover:border-primary/40 hover:bg-muted/40 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
                      >
                        <RadioGroupItem
                          id={optionId}
                          value={option.key}
                          className="mt-0.5"
                        />
                        <Label
                          htmlFor={optionId}
                          className="cursor-pointer font-normal leading-relaxed"
                        >
                          <span className="mr-1 font-medium text-muted-foreground">
                            {option.key}.
                          </span>
                          {option.text}
                        </Label>
                      </div>
                    );
                  })}
                </RadioGroup>
              </li>
            ))}
          </ol>

          <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t bg-background/95 px-4 py-4 backdrop-blur">
            {submitError ? (
              <div
                className="mb-3 flex items-start gap-2 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                <TriangleAlert
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                {submitError}
              </div>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {allAnswered
                  ? "ตอบครบทุกข้อแล้ว พร้อมส่งคำตอบ"
                  : `ยังตอบไม่ครบ (เหลือ ${questions.length - answeredCount} ข้อ)`}
              </p>
              <Button
                onClick={handleSubmit}
                disabled={!allAnswered || submitting}
              >
                {submitting ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    กำลังส่งคำตอบ...
                  </>
                ) : (
                  <>
                    <Send className="size-4" aria-hidden="true" />
                    ส่งคำตอบ
                  </>
                )}
              </Button>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
