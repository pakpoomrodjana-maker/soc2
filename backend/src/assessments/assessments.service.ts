import {
  BadGatewayException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { parseQuestionOptions, type QuestionOption } from '../common/question-options.js';
import {
  asObject,
  badRequest,
  requireString,
  requireUuid,
} from '../common/validation.js';
import type { RequestUser } from '../auth/auth.types.js';
import { AssessmentSettingsService } from '../settings/assessment-settings.service.js';
import { SupabaseService } from '../supabase/supabase.service.js';
import {
  calculateAssessment,
  roundPercentage,
  type CategoryResult,
  type ScoringAnswer,
  type ScoringSettings,
} from './scoring.js';

type AssessmentRow = {
  id: string;
  user_id: string;
  total_score: number | string;
  max_score: number | string;
  score_percentage: number | string;
  submitted_at: string | null;
  is_passed: boolean;
  applied_min_overall: number | string;
  applied_min_category: number | string;
};

type AnswerRow = {
  id: string;
  assessment_id: string;
  question_id: string;
  selected_option: string;
  is_correct: boolean;
  admin_comment: string | null;
  commented_by: string | null;
  commented_at: string | null;
};

type QuestionRow = {
  id: string;
  control_code: string;
  category: string;
  question_text: string;
  options: QuestionOption[];
  correct_option: string;
  explanation: string;
  created_at: string;
};

type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
};

const ASSESSMENT_COLUMNS =
  'id,user_id,total_score,max_score,score_percentage,submitted_at,is_passed,applied_min_overall,applied_min_category';
const ANSWER_COLUMNS =
  'id,assessment_id,question_id,selected_option,is_correct,admin_comment,commented_by,commented_at';
const QUESTION_COLUMNS =
  'id,control_code,category,question_text,options,correct_option,explanation,created_at';

type AssessmentSummary = {
  id: string;
  userId: string;
  score: number;
  total: number;
  percentage: number;
  isPassed: boolean;
  submittedAt: string | null;
};

export type AssessmentDetail = AssessmentSummary & {
  appliedMinOverall: number;
  appliedMinCategory: number;
  userName: string;
  userEmail: string;
  categories: CategoryResult[];
  answers: Array<{
    id: string;
    questionId: string;
    selectedOption: string;
    isCorrect: boolean;
    adminComment: string | null;
    question: {
      id: string;
      controlCode: string;
      category: string;
      questionText: string;
      options: QuestionOption[];
      correctOption: string;
      explanation: string;
    };
  }>;
};

function toSummary(row: AssessmentRow): AssessmentSummary {
  const score = Number(row.total_score);
  const total = Number(row.max_score);
  return {
    id: row.id,
    userId: row.user_id,
    score,
    total,
    percentage: Number(row.score_percentage),
    isPassed: row.is_passed,
    submittedAt: row.submitted_at,
  };
}

function toSettings(row: AssessmentRow): ScoringSettings {
  return {
    minOverallPercentage: Number(row.applied_min_overall),
    minCategoryPercentage: Number(row.applied_min_category),
  };
}

const SCORE_BUCKET_LABELS = [
  '0–20%',
  '21–40%',
  '41–60%',
  '61–80%',
  '81–100%',
];

function buildScoreBuckets(percentages: number[]) {
  const counts = SCORE_BUCKET_LABELS.map(() => 0);
  for (const percentage of percentages) {
    const index = Math.min(
      counts.length - 1,
      Math.max(0, Math.ceil(percentage / 20) - 1),
    );
    counts[index] += 1;
  }
  return SCORE_BUCKET_LABELS.map((label, index) => ({
    label,
    count: counts[index],
  }));
}

function buildCategoryPerformance(
  answers: Array<{ question_id: string; is_correct: boolean }>,
  questions: Array<{ id: string; category: string }>,
) {
  const categoryByQuestion = new Map(
    questions.map((question) => [question.id, question.category]),
  );
  const totals = new Map<string, { correct: number; total: number }>();

  for (const answer of answers) {
    const category = categoryByQuestion.get(answer.question_id);
    if (!category) {
      continue;
    }
    const current = totals.get(category) ?? { correct: 0, total: 0 };
    current.total += 1;
    if (answer.is_correct) {
      current.correct += 1;
    }
    totals.set(category, current);
  }

  return [...totals.entries()]
    .map(([category, value]) => ({
      category,
      correct: value.correct,
      total: value.total,
      averagePercentage: roundPercentage(value.correct, value.total),
    }))
    .sort((a, b) => a.category.localeCompare(b.category, 'th'));
}

@Injectable()
export class AssessmentsService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly settings: AssessmentSettingsService,
  ) {}

  async create(body: unknown, user: RequestUser) {
    const input = asObject(body);
    if (!Array.isArray(input.answers) || input.answers.length === 0) {
      badRequest('ต้องส่งคำตอบอย่างน้อย 1 ข้อ');
    }

    const submitted: ScoringAnswer[] = input.answers.map((raw, index) => {
      const answer = asObject(raw);
      return {
        questionId: requireUuid(answer.questionId, `รหัสคำถามข้อ ${index + 1}`),
        selectedOption: requireString(answer.selectedOption, `คำตอบข้อ ${index + 1}`, 32),
      };
    });

    const questionIds = new Set(submitted.map((answer) => answer.questionId));
    if (questionIds.size !== submitted.length) {
      badRequest('มีคำตอบของคำถามซ้ำกัน');
    }

    const questions = await this.supabase.rest<QuestionRow[]>(
      `questions?select=${QUESTION_COLUMNS}&is_active=eq.true&order=created_at.asc,id.asc`,
    );
    if (questions.length === 0) {
      badRequest('ยังไม่มีโจทย์ที่เปิดใช้งาน');
    }
    if (submitted.length !== questions.length) {
      badRequest('ต้องตอบทุกข้อก่อนส่งคำตอบ');
    }

    const answerByQuestion = new Map(
      submitted.map((answer) => [answer.questionId, answer.selectedOption]),
    );
    for (const question of questions) {
      const selectedOption = answerByQuestion.get(question.id);
      if (selectedOption === undefined) {
        badRequest('ต้องตอบทุกข้อก่อนส่งคำตอบ');
      }
      const options = parseQuestionOptions(question.options);
      if (!options.some((option) => option.key === selectedOption)) {
        badRequest('มีตัวเลือกที่ไม่ถูกต้อง');
      }
    }

    const settings = await this.settings.get();
    const scoringSettings: ScoringSettings = {
      minOverallPercentage: settings.minOverallPercentage,
      minCategoryPercentage: settings.minCategoryPercentage,
    };
    const result = calculateAssessment(
      questions.map((question) => ({
        id: question.id,
        category: question.category,
        correctOption: question.correct_option,
      })),
      submitted,
      scoringSettings,
    );

    const now = new Date().toISOString();
    const assessmentRows = await this.supabase.rest<AssessmentRow[]>(
      `assessments?select=${ASSESSMENT_COLUMNS}`,
      {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          user_id: user.id,
          total_score: result.score,
          max_score: result.total,
          score_percentage: result.percentage,
          submitted_at: now,
          is_passed: result.isPassed,
          applied_min_overall: settings.minOverallPercentage,
          applied_min_category: settings.minCategoryPercentage,
        },
      },
    );
    const assessment = assessmentRows[0];
    if (!assessment) {
      throw new BadGatewayException('บันทึกผลแบบทดสอบไม่สำเร็จ');
    }

    try {
      await this.supabase.rest<AnswerRow[]>(
        `assessment_answers?select=${ANSWER_COLUMNS}`,
        {
          method: 'POST',
          prefer: 'return=representation',
          body: questions.map((question) => ({
            assessment_id: assessment.id,
            question_id: question.id,
            selected_option: answerByQuestion.get(question.id),
            is_correct: answerByQuestion.get(question.id) === question.correct_option,
          })),
        },
      );
    } catch (error) {
      await this.supabase
        .rest(`assessments?id=eq.${encodeURIComponent(assessment.id)}`, {
          method: 'DELETE',
        })
        .catch(() => undefined);
      throw error;
    }

    return {
      id: assessment.id,
      score: result.score,
      total: result.total,
      percentage: result.percentage,
      isPassed: result.isPassed,
    };
  }

  async listOwn(user: RequestUser): Promise<AssessmentSummary[]> {
    const rows = await this.supabase.rest<AssessmentRow[]>(
      `assessments?select=${ASSESSMENT_COLUMNS}&user_id=eq.${encodeURIComponent(user.id)}&order=submitted_at.desc`,
    );
    return rows.map(toSummary);
  }

  async listAll(): Promise<
    Array<AssessmentSummary & { userName: string; userEmail: string }>
  > {
    const rows = await this.supabase.rest<AssessmentRow[]>(
      `assessments?select=${ASSESSMENT_COLUMNS}&order=submitted_at.desc`,
    );
    const profiles = await this.profilesByIds(rows.map((row) => row.user_id));
    return rows.map((row) => {
      const profile = profiles.get(row.user_id);
      return {
        ...toSummary(row),
        userName: profile?.full_name ?? 'ไม่ระบุชื่อ',
        userEmail: profile?.email ?? '',
      };
    });
  }

  async getDetail(id: string, user: RequestUser): Promise<AssessmentDetail> {
    const assessmentId = requireUuid(id, 'รหัสผลแบบทดสอบ');
    const rows = await this.supabase.rest<AssessmentRow[]>(
      `assessments?select=${ASSESSMENT_COLUMNS}&id=eq.${encodeURIComponent(assessmentId)}&limit=1`,
    );
    const assessment = rows[0];
    if (!assessment) {
      throw new NotFoundException('ไม่พบผลแบบทดสอบ');
    }
    if (user.role !== 'admin' && assessment.user_id !== user.id) {
      throw new ForbiddenException('ไม่มีสิทธิ์ดูผลแบบทดสอบนี้');
    }

    const answers = await this.supabase.rest<AnswerRow[]>(
      `assessment_answers?select=${ANSWER_COLUMNS}&assessment_id=eq.${encodeURIComponent(assessment.id)}`,
    );
    const questionIds = [...new Set(answers.map((answer) => answer.question_id))];
    const questions =
      questionIds.length === 0
        ? []
        : await this.supabase.rest<QuestionRow[]>(
            `questions?select=${QUESTION_COLUMNS}&id=in.(${questionIds.join(',')})&order=created_at.asc,id.asc`,
          );
    const questionById = new Map(questions.map((question) => [question.id, question]));
    const answerByQuestion = new Map(
      answers.map((answer) => [answer.question_id, answer]),
    );
    const orderedQuestions = [
      ...questions,
      ...answers
        .filter((answer) => !questionById.has(answer.question_id))
        .map((answer) => ({
          id: answer.question_id,
          control_code: '',
          category: '',
          question_text: 'ไม่พบข้อมูลโจทย์',
          options: [] as QuestionOption[],
          correct_option: '',
          explanation: '',
          created_at: '',
        })),
    ];

    const profile = (await this.profilesByIds([assessment.user_id])).get(
      assessment.user_id,
    );
    const scoring = calculateAssessment(
      questions.map((question) => ({
        id: question.id,
        category: question.category,
        correctOption: question.correct_option,
      })),
      answers.map((answer) => ({
        questionId: answer.question_id,
        selectedOption: answer.selected_option,
      })),
      toSettings(assessment),
    );

    return {
      ...toSummary(assessment),
      appliedMinOverall: Number(assessment.applied_min_overall),
      appliedMinCategory: Number(assessment.applied_min_category),
      userName: profile?.full_name ?? 'ไม่ระบุชื่อ',
      userEmail: profile?.email ?? '',
      categories: scoring.categories,
      answers: orderedQuestions.map((question) => {
        const answer = answerByQuestion.get(question.id);
        return {
          id: answer?.id ?? '',
          questionId: question.id,
          selectedOption: answer?.selected_option ?? '',
          isCorrect: answer?.is_correct ?? false,
          adminComment: answer?.admin_comment ?? null,
          question: {
            id: question.id,
            controlCode: question.control_code,
            category: question.category,
            questionText: question.question_text,
            options: question.options,
            correctOption: question.correct_option,
            explanation: question.explanation,
          },
        };
      }),
    };
  }

  async updateComment(answerId: string, body: unknown, adminId: string) {
    const id = requireUuid(answerId, 'รหัสคำตอบ');
    const input = asObject(body);
    if (typeof input.adminComment !== 'string') {
      badRequest('ความเห็นต้องเป็นข้อความ');
    }
    const comment = input.adminComment.trim();
    if (comment.length > 2000) {
      badRequest('ความเห็นยาวเกิน 2000 ตัวอักษร');
    }

    const rows = await this.supabase.rest<AnswerRow[]>(
      `assessment_answers?id=eq.${encodeURIComponent(id)}&select=${ANSWER_COLUMNS}`,
      {
        method: 'PATCH',
        prefer: 'return=representation',
        body: {
          admin_comment: comment || null,
          commented_by: comment ? adminId : null,
          commented_at: comment ? new Date().toISOString() : null,
        },
      },
    );
    if (!rows[0]) {
      throw new NotFoundException('ไม่พบคำตอบ');
    }
    return {
      id: rows[0].id,
      adminComment: rows[0].admin_comment,
    };
  }

  async getStats() {
    const [profiles, assessments, settings, answers, questions] =
      await Promise.all([
        this.supabase.rest<Array<{ id: string; role: string }>>(
          'profiles?select=id,role',
        ),
        this.supabase.rest<AssessmentRow[]>(
          `assessments?select=${ASSESSMENT_COLUMNS}&order=submitted_at.desc`,
        ),
        this.settings.get(),
        this.supabase.rest<Array<{ question_id: string; is_correct: boolean }>>(
          'assessment_answers?select=question_id,is_correct',
        ),
        this.supabase.rest<Array<{ id: string; category: string }>>(
          'questions?select=id,category',
        ),
      ]);
    const percentages = assessments
      .map((row) => Number(row.score_percentage))
      .filter((value) => Number.isFinite(value));

    const passed = assessments.filter((row) => row.is_passed).length;
    return {
      totalUsers: profiles.filter((profile) => profile.role === 'user').length,
      totalAdmins: profiles.filter((profile) => profile.role === 'admin').length,
      totalAssessments: assessments.length,
      totalParticipants: new Set(assessments.map((row) => row.user_id)).size,
      averageScorePercentage:
        percentages.length === 0
          ? null
          : Math.round(
              (percentages.reduce((sum, value) => sum + value, 0) /
                percentages.length) *
                100,
            ) / 100,
      passedAssessments: passed,
      passRate:
        assessments.length === 0
          ? null
          : Math.round((passed / assessments.length) * 10_000) / 100,
      scoreBuckets: buildScoreBuckets(percentages),
      categoryPerformance: buildCategoryPerformance(answers, questions),
      settings: {
        minOverallPercentage: settings.minOverallPercentage,
        minCategoryPercentage: settings.minCategoryPercentage,
        updatedAt: settings.updatedAt,
      },
    };
  }

  private async profilesByIds(userIds: string[]): Promise<Map<string, ProfileRow>> {
    const ids = [...new Set(userIds)];
    if (ids.length === 0) {
      return new Map();
    }
    const rows = await this.supabase.rest<ProfileRow[]>(
      `profiles?select=id,email,full_name&id=in.(${ids.join(',')})`,
    );
    return new Map(rows.map((row) => [row.id, row]));
  }
}
