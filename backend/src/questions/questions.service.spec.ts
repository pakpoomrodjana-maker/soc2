import type { SupabaseService } from '../supabase/supabase.service.js';
import { QuestionsService } from './questions.service.js';

describe('QuestionsService', () => {
  it('does not expose correct_option or explanation in the active question list', async () => {
    const rest = vi.fn().mockResolvedValue([
      {
        id: '6e4b92c1-ef1d-4ca6-a396-7f1e1fde751a',
        control_code: 'CC6.1',
        category: 'Security',
        question_text: 'คำถามทดสอบ',
        options: [
          { key: 'A', text: 'ตัวเลือก A' },
          { key: 'B', text: 'ตัวเลือก B' },
        ],
        correct_option: 'B',
        explanation: 'คำอธิบายเฉลย',
        is_active: true,
        created_by: null,
        created_at: '2026-11-23T00:00:00.000Z',
        updated_at: '2026-11-23T00:00:00.000Z',
      },
    ]);
    const service = new QuestionsService({ rest } as unknown as SupabaseService);

    const questions = await service.listActive();

    expect(rest).toHaveBeenCalledWith(expect.stringContaining('is_active=eq.true'));
    expect(questions).toHaveLength(1);
    expect(questions[0]).not.toHaveProperty('correctOption');
    expect(questions[0]).not.toHaveProperty('explanation');
    expect(JSON.stringify(questions)).not.toContain('คำอธิบายเฉลย');
  });
});
