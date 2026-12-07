import { ForbiddenException } from '@nestjs/common';
import type { RequestUser } from '../auth/auth.types.js';
import type { AssessmentSettingsService } from '../settings/assessment-settings.service.js';
import type { SupabaseService } from '../supabase/supabase.service.js';
import { AssessmentsService } from './assessments.service.js';

describe('AssessmentsService.getStats', () => {
  it('builds pass rate, score buckets and category averages', async () => {
    const rest = vi.fn(async (path: string) => {
      if (path.startsWith('profiles')) {
        return [
          { id: 'u1', role: 'user' },
          { id: 'a1', role: 'admin' },
        ];
      }
      if (path.startsWith('assessments')) {
        return [
          {
            id: 'as1',
            user_id: 'u1',
            total_score: 8,
            max_score: 10,
            score_percentage: 80,
            submitted_at: '2026-11-23T00:00:00.000Z',
            is_passed: true,
            applied_min_overall: 50,
            applied_min_category: 50,
          },
          {
            id: 'as2',
            user_id: 'u1',
            total_score: 4.5,
            max_score: 10,
            score_percentage: 45,
            submitted_at: '2026-11-24T00:00:00.000Z',
            is_passed: false,
            applied_min_overall: 50,
            applied_min_category: 50,
          },
        ];
      }
      if (path.startsWith('assessment_answers')) {
        return [
          { question_id: 'q1', is_correct: true },
          { question_id: 'q1', is_correct: false },
          { question_id: 'q2', is_correct: true },
        ];
      }
      if (path.startsWith('questions')) {
        return [
          { id: 'q1', category: 'Security' },
          { id: 'q2', category: 'Privacy' },
        ];
      }
      throw new Error(`unexpected path ${path}`);
    });
    const settings = {
      get: vi.fn().mockResolvedValue({
        minOverallPercentage: 50,
        minCategoryPercentage: 50,
        updatedAt: null,
      }),
    };
    const service = new AssessmentsService(
      { rest } as unknown as SupabaseService,
      settings as unknown as AssessmentSettingsService,
    );

    const stats = await service.getStats();

    expect(stats.totalUsers).toBe(1);
    expect(stats.totalAdmins).toBe(1);
    expect(stats.totalAssessments).toBe(2);
    expect(stats.totalParticipants).toBe(1);
    expect(stats.averageScorePercentage).toBe(62.5);
    expect(stats.passRate).toBe(50);
    expect(stats.scoreBuckets).toEqual([
      { label: '0–20%', count: 0 },
      { label: '21–40%', count: 0 },
      { label: '41–60%', count: 1 },
      { label: '61–80%', count: 1 },
      { label: '81–100%', count: 0 },
    ]);
    expect(stats.categoryPerformance).toEqual([
      {
        category: 'Privacy',
        correct: 1,
        total: 1,
        averagePercentage: 100,
      },
      {
        category: 'Security',
        correct: 1,
        total: 2,
        averagePercentage: 50,
      },
    ]);
  });
});

describe('AssessmentsService.getDetail', () => {
  it('rejects a user who tries to open another user assessment', async () => {
    const rest = vi.fn().mockResolvedValue([
      {
        id: '0f1d6f0b-9df4-4f34-9d34-1c4f2f0f4b6a',
        user_id: '11111111-1111-4111-8111-111111111111',
        total_score: 3,
        submitted_at: '2026-11-23T00:00:00.000Z',
        is_passed: true,
        applied_min_overall: 50,
        applied_min_category: 50,
      },
    ]);
    const service = new AssessmentsService(
      { rest } as unknown as SupabaseService,
      {} as AssessmentSettingsService,
    );
    const user: RequestUser = {
      id: '22222222-2222-4222-8222-222222222222',
      email: 'user@example.com',
      fullName: 'ผู้ใช้ทั่วไป',
      role: 'user',
    };

    await expect(
      service.getDetail('0f1d6f0b-9df4-4f34-9d34-1c4f2f0f4b6a', user),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(rest).toHaveBeenCalledTimes(1);
  });
});
