import { BadGatewayException, Injectable, NotFoundException } from '@nestjs/common';
import {
  parseQuestionOptions,
  requireCorrectOption,
  type QuestionOption,
} from '../common/question-options.js';
import {
  asObject,
  requireBoolean,
  requireString,
  requireUuid,
} from '../common/validation.js';
import { SupabaseService } from '../supabase/supabase.service.js';

export type QuestionRow = {
  id: string;
  control_code: string;
  category: string;
  question_text: string;
  options: QuestionOption[];
  correct_option: string;
  explanation: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

const QUESTION_COLUMNS =
  'id,control_code,category,question_text,options,correct_option,explanation,is_active,created_by,created_at,updated_at';

export type PublicQuestion = {
  id: string;
  controlCode: string;
  category: string;
  questionText: string;
  options: QuestionOption[];
};

export type AdminQuestion = PublicQuestion & {
  correctOption: string;
  explanation: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

function toPublicQuestion(row: QuestionRow): PublicQuestion {
  return {
    id: row.id,
    controlCode: row.control_code,
    category: row.category,
    questionText: row.question_text,
    options: row.options,
  };
}

function toAdminQuestion(row: QuestionRow): AdminQuestion {
  return {
    ...toPublicQuestion(row),
    correctOption: row.correct_option,
    explanation: row.explanation,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

@Injectable()
export class QuestionsService {
  constructor(private readonly supabase: SupabaseService) {}

  async listActive(): Promise<PublicQuestion[]> {
    const rows = await this.supabase.rest<QuestionRow[]>(
      `questions?select=${QUESTION_COLUMNS}&is_active=eq.true&order=created_at.asc,id.asc`,
    );
    return rows.map(toPublicQuestion);
  }

  async listAll(): Promise<AdminQuestion[]> {
    const rows = await this.supabase.rest<QuestionRow[]>(
      `questions?select=${QUESTION_COLUMNS}&order=created_at.desc,id.desc`,
    );
    return rows.map(toAdminQuestion);
  }

  async getRow(id: string): Promise<QuestionRow> {
    const rows = await this.supabase.rest<QuestionRow[]>(
      `questions?select=${QUESTION_COLUMNS}&id=eq.${encodeURIComponent(id)}&limit=1`,
    );
    const row = rows[0];
    if (!row) {
      throw new NotFoundException('ไม่พบโจทย์');
    }
    return row;
  }

  async create(body: unknown, adminId: string): Promise<AdminQuestion> {
    const input = asObject(body);
    const options = parseQuestionOptions(input.options);
    const correctOption = requireCorrectOption(input.correctOption, options);
    const now = new Date().toISOString();

    const rows = await this.supabase.rest<QuestionRow[]>(
      `questions?select=${QUESTION_COLUMNS}`,
      {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          control_code: requireString(input.controlCode, 'รหัสควบคุม', 64),
          category: requireString(input.category, 'หมวดหมู่', 120),
          question_text: requireString(input.questionText, 'คำถาม'),
          options,
          correct_option: correctOption,
          explanation: requireString(input.explanation, 'คำอธิบายเฉลย'),
          is_active:
            input.isActive === undefined
              ? true
              : requireBoolean(input.isActive, 'สถานะ'),
          created_by: adminId,
          updated_at: now,
        },
      },
    );

    const created = rows[0];
    if (!created) {
      throw new BadGatewayException('สร้างโจทย์ไม่สำเร็จ');
    }
    return toAdminQuestion(created);
  }

  async update(id: string, body: unknown): Promise<AdminQuestion> {
    const questionId = requireUuid(id, 'รหัสโจทย์');
    const current = await this.getRow(questionId);
    const input = asObject(body);

    const options =
      input.options === undefined ? current.options : parseQuestionOptions(input.options);
    const correctOption =
      input.correctOption === undefined
        ? requireCorrectOption(current.correct_option, options)
        : requireCorrectOption(input.correctOption, options);

    const payload: Record<string, unknown> = {
      options,
      correct_option: correctOption,
      updated_at: new Date().toISOString(),
    };

    if (input.controlCode !== undefined) {
      payload.control_code = requireString(input.controlCode, 'รหัสควบคุม', 64);
    }
    if (input.category !== undefined) {
      payload.category = requireString(input.category, 'หมวดหมู่', 120);
    }
    if (input.questionText !== undefined) {
      payload.question_text = requireString(input.questionText, 'คำถาม');
    }
    if (input.explanation !== undefined) {
      payload.explanation = requireString(input.explanation, 'คำอธิบายเฉลย');
    }
    if (input.isActive !== undefined) {
      payload.is_active = requireBoolean(input.isActive, 'สถานะ');
    }

    const rows = await this.supabase.rest<QuestionRow[]>(
      `questions?id=eq.${encodeURIComponent(questionId)}&select=${QUESTION_COLUMNS}`,
      {
        method: 'PATCH',
        prefer: 'return=representation',
        body: payload,
      },
    );
    const updated = rows[0];
    if (!updated) {
      throw new NotFoundException('ไม่พบโจทย์');
    }
    return toAdminQuestion(updated);
  }

  async deactivate(id: string): Promise<AdminQuestion> {
    return this.update(id, { isActive: false });
  }
}
