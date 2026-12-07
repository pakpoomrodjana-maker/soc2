import { badRequest } from './validation.js';

export type QuestionOption = {
  key: string;
  text: string;
};

export function parseQuestionOptions(value: unknown): QuestionOption[] {
  if (!Array.isArray(value) || value.length < 2 || value.length > 6) {
    badRequest('ตัวเลือกต้องมี 2 ถึง 6 ข้อ');
  }

  const options: QuestionOption[] = value.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      badRequest(`ตัวเลือกข้อ ${index + 1} ไม่ถูกต้อง`);
    }
    const option = item as Record<string, unknown>;
    const key = typeof option.key === 'string' ? option.key.trim() : '';
    const text = typeof option.text === 'string' ? option.text.trim() : '';
    if (!key || !text) {
      badRequest(`ตัวเลือกข้อ ${index + 1} ต้องมี key และข้อความ`);
    }
    return { key, text };
  });

  const keys = new Set(options.map((option) => option.key));
  if (keys.size !== options.length) {
    badRequest('key ของตัวเลือกต้องไม่ซ้ำกัน');
  }
  return options;
}

export function requireCorrectOption(
  correctOption: unknown,
  options: QuestionOption[],
): string {
  if (typeof correctOption !== 'string' || !correctOption.trim()) {
    badRequest('ต้องระบุคำตอบที่ถูก');
  }
  const key = correctOption.trim();
  if (!options.some((option) => option.key === key)) {
    badRequest('คำตอบที่ถูกต้องต้องตรงกับ key ของตัวเลือก');
  }
  return key;
}
