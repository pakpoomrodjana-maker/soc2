"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  FileQuestion,
  Loader2,
  Plus,
  Search,
  TriangleAlert,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { AdminQuestion, QuestionOption } from "@/lib/types";
import { useRequireAuth } from "@/lib/use-require-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const OPTION_KEYS = ["A", "B", "C", "D"];

const ROW_OPTIONS = ["5", "10", "25", "50", "100"];

type QuestionForm = {
  id?: string;
  controlCode: string;
  category: string;
  questionText: string;
  options: QuestionOption[];
  correctOption: string;
  explanation: string;
  isActive: boolean;
};

function emptyForm(): QuestionForm {
  return {
    controlCode: "",
    category: "",
    questionText: "",
    options: OPTION_KEYS.map((key) => ({ key, text: "" })),
    correctOption: "A",
    explanation: "",
    isActive: true,
  };
}

function formFromQuestion(question: AdminQuestion): QuestionForm {
  const options = OPTION_KEYS.map((key) => ({
    key,
    text: question.options.find((option) => option.key === key)?.text ?? "",
  }));
  return {
    id: question.id,
    controlCode: question.controlCode,
    category: question.category,
    questionText: question.questionText,
    options,
    correctOption: question.correctOption,
    explanation: question.explanation,
    isActive: question.isActive,
  };
}

export default function AdminQuestionsPage() {
  const session = useRequireAuth();
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<QuestionForm>(emptyForm);
  const [customCategory, setCustomCategory] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState("5");

  const categories = useMemo(
    () =>
      Array.from(new Set(questions.map((item) => item.category))).sort(
        (a, b) => a.localeCompare(b, "th"),
      ),
    [questions],
  );

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return questions.filter((item) => {
      if (category !== "all" && item.category !== category) {
        return false;
      }
      if (status === "active" && !item.isActive) {
        return false;
      }
      if (status === "inactive" && item.isActive) {
        return false;
      }
      if (keyword) {
        const haystack =
          `${item.questionText} ${item.controlCode} ${item.category}`.toLowerCase();
        if (!haystack.includes(keyword)) {
          return false;
        }
      }
      return true;
    });
  }, [questions, query, category, status]);

  const pageSize = Number(rowsPerPage);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, filtered.length);

  function resetFilters() {
    setQuery("");
    setCategory("all");
    setStatus("all");
    setPage(1);
  }

  async function loadQuestions() {
    const data = await apiFetch<AdminQuestion[]>("/admin/questions");
    setQuestions(data);
  }

  useEffect(() => {
    if (!session) {
      return;
    }
    let active = true;
    void apiFetch<AdminQuestion[]>("/admin/questions")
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

  function openCreate() {
    setForm(emptyForm());
    setFormError("");
    setCustomCategory(false);
    setOpen(true);
  }

  function openEdit(question: AdminQuestion) {
    setForm(formFromQuestion(question));
    setFormError("");
    setCustomCategory(false);
    setOpen(true);
  }

  function updateOption(index: number, text: string) {
    setForm((current) => ({
      ...current,
      options: current.options.map((option, optionIndex) =>
        optionIndex === index ? { ...option, text } : option,
      ),
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.category.trim()) {
      setFormError(
        customCategory ? "กรุณากรอกชื่อหมวดใหม่" : "กรุณาเลือกหมวดหมู่",
      );
      return;
    }
    setSaving(true);
    setFormError("");
    const payload = {
      controlCode: form.controlCode,
      category: form.category,
      questionText: form.questionText,
      options: form.options,
      correctOption: form.correctOption,
      explanation: form.explanation,
      isActive: form.isActive,
    };

    try {
      if (form.id) {
        await apiFetch<AdminQuestion>(`/admin/questions/${form.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch<AdminQuestion>("/admin/questions", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      await loadQuestions();
      setOpen(false);
      setNotice(form.id ? "บันทึกการแก้ไขแล้ว" : "เพิ่มโจทย์แล้ว");
    } catch (caught: unknown) {
      setFormError(
        caught instanceof ApiError ? caught.message : "บันทึกโจทย์ไม่สำเร็จ",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] text-primary">
            สำหรับผู้ดูแลระบบ
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            จัดการโจทย์
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            โจทย์ที่เปิดใช้งานจะปรากฏในหน้าแบบทดสอบทันที
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" aria-hidden="true" />
          เพิ่มโจทย์
        </Button>
      </div>

      {notice ? (
        <p className="mt-4 rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-sm">
          {notice}
        </p>
      ) : null}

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
            <p className="font-medium">ยังไม่มีโจทย์</p>
            <p className="mt-1 text-sm text-muted-foreground">
              เพิ่มโจทย์ข้อแรกเพื่อให้ผู้ใช้เริ่มทำแบบทดสอบได้
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="question-search">ค้นหาโจทย์</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="question-search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="ค้นหาคำถามหรือรหัสควบคุม"
                  className="pl-8"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="question-category">หมวด</Label>
              <Select
                value={category}
                onValueChange={(value) => {
                  setCategory(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="question-category" className="w-full">
                  <SelectValue placeholder="ทุกหมวด" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="all">ทุกหมวด</SelectItem>
                  {categories.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="question-status">สถานะ</Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="question-status" className="w-full">
                  <SelectValue placeholder="ทุกสถานะ" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="all">ทุกสถานะ</SelectItem>
                  <SelectItem value="active">ใช้งาน</SelectItem>
                  <SelectItem value="inactive">ปิดใช้งาน</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Field orientation="vertical" className="gap-2">
              <FieldLabel htmlFor="question-rows-per-page">
                แถวต่อหน้า
              </FieldLabel>
              <Select
                value={rowsPerPage}
                onValueChange={(value) => {
                  setRowsPerPage(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full" id="question-rows-per-page">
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
                <p className="font-medium">ไม่พบโจทย์ตามเงื่อนไข</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  ลองเปลี่ยนคำค้น หมวด หรือสถานะ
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
                      <TableHead className="min-w-56">คำถาม</TableHead>
                      <TableHead>หมวด</TableHead>
                      <TableHead>รหัสควบคุม</TableHead>
                      <TableHead>สถานะ</TableHead>
                      <TableHead className="text-right">การจัดการ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paged.map((question) => (
                      <TableRow key={question.id}>
                        <TableCell className="max-w-md whitespace-normal">
                          {question.questionText}
                        </TableCell>
                        <TableCell>{question.category}</TableCell>
                        <TableCell>{question.controlCode}</TableCell>
                        <TableCell>
                          {question.isActive ? (
                            <Badge>ใช้งาน</Badge>
                          ) : (
                            <Badge variant="outline">ปิดใช้งาน</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(question)}
                          >
                            แก้ไข
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="mt-4 flex items-center justify-between gap-4">
                <p className="text-xs text-muted-foreground" role="status">
                  {`แสดง ${rangeStart}–${rangeEnd} จาก ${filtered.length} ข้อ`}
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{form.id ? "แก้ไขโจทย์" : "เพิ่มโจทย์"}</DialogTitle>
            <DialogDescription>
              ตัวเลือกต้องมี 4 ข้อ และคำตอบที่ถูกต้องต้องตรงกับตัวเลือก
            </DialogDescription>
          </DialogHeader>

          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="controlCode">รหัสควบคุม</Label>
                <Input
                  id="controlCode"
                  value={form.controlCode}
                  onChange={(event) =>
                    setForm({ ...form, controlCode: event.target.value })
                  }
                  placeholder="เช่น CC6.1"
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="category">หมวดหมู่</Label>
                <Select
                  value={customCategory ? "__new" : form.category}
                  onValueChange={(value) => {
                    if (value === "__new") {
                      setCustomCategory(true);
                      setForm({ ...form, category: "" });
                    } else {
                      setCustomCategory(false);
                      setForm({ ...form, category: value });
                    }
                  }}
                >
                  <SelectTrigger id="category" className="w-full">
                    <SelectValue placeholder="เลือกหมวด" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {categories.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                    <SelectItem value="__new">+ หมวดใหม่…</SelectItem>
                  </SelectContent>
                </Select>
                {customCategory ? (
                  <Input
                    id="category-new"
                    value={form.category}
                    onChange={(event) =>
                      setForm({ ...form, category: event.target.value })
                    }
                    placeholder="เช่น Security"
                    aria-label="ชื่อหมวดใหม่"
                  />
                ) : null}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="questionText">คำถาม</Label>
              <Textarea
                id="questionText"
                value={form.questionText}
                onChange={(event) =>
                  setForm({ ...form, questionText: event.target.value })
                }
                rows={3}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>ตัวเลือก</Label>
              {form.options.map((option, index) => (
                <div key={option.key} className="flex items-center gap-2">
                  <span className="w-5 text-sm font-medium">{option.key}.</span>
                  <Input
                    aria-label={`ตัวเลือก ${option.key}`}
                    value={option.text}
                    onChange={(event) => updateOption(index, event.target.value)}
                    required
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <Label>คำตอบที่ถูก</Label>
              <RadioGroup
                className="flex flex-wrap gap-4"
                value={form.correctOption}
                onValueChange={(value) =>
                  setForm({ ...form, correctOption: value })
                }
              >
                {form.options.map((option) => (
                  <div key={option.key} className="flex items-center gap-2">
                    <RadioGroupItem
                      id={`correct-${option.key}`}
                      value={option.key}
                    />
                    <Label htmlFor={`correct-${option.key}`}>{option.key}</Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="explanation">คำอธิบายเฉลย</Label>
              <Textarea
                id="explanation"
                value={form.explanation}
                onChange={(event) =>
                  setForm({ ...form, explanation: event.target.value })
                }
                rows={4}
                required
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">เปิดใช้งาน</p>
                <p className="text-xs text-muted-foreground">
                  ปิดใช้งานเพื่อซ่อนจากหน้าแบบทดสอบโดยไม่ลบข้อมูล
                </p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(checked) =>
                  setForm({ ...form, isActive: checked })
                }
              />
            </div>

            {formError ? (
              <p className="text-sm text-destructive" role="alert">
                {formError}
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={saving}
              >
                ยกเลิก
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "กำลังบันทึก..." : "บันทึก"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
