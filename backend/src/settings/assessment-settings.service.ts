import { BadGatewayException, Injectable } from '@nestjs/common';
import { asObject, requirePercentage } from '../common/validation.js';
import { SupabaseService } from '../supabase/supabase.service.js';

export type AssessmentSettings = {
  id: number | null;
  minOverallPercentage: number;
  minCategoryPercentage: number;
  updatedAt: string | null;
  updatedBy: string | null;
};

type SettingsRow = {
  id: number;
  min_overall_percentage: number | string;
  min_category_percentage: number | string;
  updated_at: string | null;
  updated_by: string | null;
};

const DEFAULT_SETTINGS: AssessmentSettings = {
  id: null,
  minOverallPercentage: 50,
  minCategoryPercentage: 50,
  updatedAt: null,
  updatedBy: null,
};

const SETTINGS_COLUMNS =
  'id,min_overall_percentage,min_category_percentage,updated_at,updated_by';

function toSettings(row: SettingsRow): AssessmentSettings {
  return {
    id: row.id,
    minOverallPercentage: Number(row.min_overall_percentage),
    minCategoryPercentage: Number(row.min_category_percentage),
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

@Injectable()
export class AssessmentSettingsService {
  constructor(private readonly supabase: SupabaseService) {}

  async get(): Promise<AssessmentSettings> {
    const rows = await this.supabase.rest<SettingsRow[]>(
      `assessment_settings?select=${SETTINGS_COLUMNS}&order=updated_at.desc&limit=1`,
    );
    return rows[0] ? toSettings(rows[0]) : DEFAULT_SETTINGS;
  }

  async update(body: unknown, adminId: string): Promise<AssessmentSettings> {
    const input = asObject(body);
    const current = await this.get();
    const minOverallPercentage =
      input.minOverallPercentage === undefined
        ? current.minOverallPercentage
        : requirePercentage(input.minOverallPercentage, 'เกณฑ์คะแนนรวม');
    const minCategoryPercentage =
      input.minCategoryPercentage === undefined
        ? current.minCategoryPercentage
        : requirePercentage(input.minCategoryPercentage, 'เกณฑ์คะแนนแต่ละหมวด');
    const now = new Date().toISOString();

    if (!current.id) {
      const rows = await this.supabase.rest<SettingsRow[]>(
        `assessment_settings?select=${SETTINGS_COLUMNS}`,
        {
          method: 'POST',
          prefer: 'return=representation',
          body: {
            min_overall_percentage: minOverallPercentage,
            min_category_percentage: minCategoryPercentage,
            updated_at: now,
            updated_by: adminId,
          },
        },
      );
      if (!rows[0]) {
        throw new BadGatewayException('บันทึกเกณฑ์ไม่สำเร็จ');
      }
      return toSettings(rows[0]);
    }

    const rows = await this.supabase.rest<SettingsRow[]>(
      `assessment_settings?id=eq.${encodeURIComponent(current.id)}&select=${SETTINGS_COLUMNS}`,
      {
        method: 'PATCH',
        prefer: 'return=representation',
        body: {
          min_overall_percentage: minOverallPercentage,
          min_category_percentage: minCategoryPercentage,
          updated_at: now,
          updated_by: adminId,
        },
      },
    );
    if (!rows[0]) {
      throw new BadGatewayException('บันทึกเกณฑ์ไม่สำเร็จ');
    }
    return toSettings(rows[0]);
  }
}
