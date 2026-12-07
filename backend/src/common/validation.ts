import { BadRequestException } from '@nestjs/common';

export function badRequest(message: string): never {
  throw new BadRequestException(message);
}

export function asObject(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    badRequest('ข้อมูลที่ส่งมาไม่ถูกต้อง');
  }
  return value as Record<string, unknown>;
}

export function requireString(
  value: unknown,
  field: string,
  maxLength = 10_000,
): string {
  if (typeof value !== 'string' || !value.trim()) {
    badRequest(`${field} ต้องไม่ว่าง`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    badRequest(`${field} ยาวเกิน ${maxLength} ตัวอักษร`);
  }
  return trimmed;
}

export function optionalString(
  value: unknown,
  field: string,
  maxLength = 10_000,
): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return requireString(value, field, maxLength);
}

export function requireUuid(value: unknown, field: string): string {
  const text = requireString(value, field, 64);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(text)) {
    badRequest(`${field} ไม่ถูกต้อง`);
  }
  return text;
}

export function requirePercentage(value: unknown, field: string): number {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 100) {
    badRequest(`${field} ต้องอยู่ระหว่าง 0 ถึง 100`);
  }
  return Math.round(number * 100) / 100;
}

export function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    badRequest(`${field} ต้องเป็น true หรือ false`);
  }
  return value;
}
