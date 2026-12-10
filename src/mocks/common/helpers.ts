import type { ApiFailure, ApiSuccess, ErrorCode, FieldIssue, IssueKind, PageMeta } from './types';

// ---------- Cấu hình mock ----------
const config = { latencyMs: 150, autoReply: true };

/** Test nên gọi `configureMocks({ latencyMs: 0, autoReply: false })`. */
export function configureMocks(next: Partial<typeof config>): void {
  Object.assign(config, next);
}
export function mockConfig(): Readonly<typeof config> {
  return config;
}

export function delay(): Promise<void> {
  return config.latencyMs <= 0 ? Promise.resolve() : new Promise((r) => setTimeout(r, config.latencyMs));
}

// ---------- Kết quả ----------
export function ok<T>(data: T): ApiSuccess<T> {
  return { ok: true, data };
}

export function fail(code: ErrorCode, message: string, details?: FieldIssue[]): ApiFailure {
  return { ok: false, error: details && details.length > 0 ? { code, message, details } : { code, message } };
}

export function invalid(details: FieldIssue[]): ApiFailure {
  return fail('VALIDATION_ERROR', 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại.', details);
}

export function paginate<T>(items: T[], page = 1, pageSize = 20): { ok: true; data: T[]; meta: PageMeta } | ApiFailure {
  const issues: FieldIssue[] = [];
  if (!Number.isInteger(page) || page < 1) issues.push({ field: 'page', issue: 'out_of_range' });
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50) issues.push({ field: 'pageSize', issue: 'out_of_range' });
  if (issues.length) return invalid(issues);
  const start = (page - 1) * pageSize;
  return { ok: true, data: items.slice(start, start + pageSize), meta: { page, pageSize, total: items.length } };
}

// ---------- Tiện ích ----------
export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Thời điểm cách hiện tại `days` ngày, lúc `hour:minute` giờ Việt Nam (UTC+7). */
export function vnTime(days: number, hour: number, minute = 0): string {
  const d = new Date(Date.now() + days * 86_400_000);
  d.setUTCHours(hour - 7, minute, 0, 0);
  return d.toISOString();
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}

/** So khớp không phân biệt hoa thường và dấu tiếng Việt: "quan" khớp "Quân". */
export function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
}

// ---------- Kiểm tra dữ liệu (thay Zod, không thêm dependency) ----------
export class Validator {
  readonly issues: FieldIssue[] = [];

  constructor(private readonly prefix = '') {}

  add(field: string, issue: IssueKind): void {
    this.issues.push({ field: this.prefix + field, issue });
  }

  /** `optional`: cho phép undefined. `nullable`: cho phép null. */
  string(field: string, v: unknown, opts: { min?: number; max: number; optional?: boolean; nullable?: boolean; pattern?: RegExp }): void {
    if (v === undefined) { if (!opts.optional) this.add(field, 'required'); return; }
    if (v === null) { if (!opts.nullable) this.add(field, 'required'); return; }
    if (typeof v !== 'string') return this.add(field, 'invalid_format');
    const t = v.trim();
    if (t.length < (opts.min ?? 1)) return this.add(field, t.length === 0 ? 'required' : 'too_short');
    if (t.length > opts.max) return this.add(field, 'too_long');
    if (opts.pattern && !opts.pattern.test(t)) this.add(field, 'invalid_format');
  }

  int(field: string, v: unknown, min: number, max: number, optional = false): void {
    if (v === undefined) { if (!optional) this.add(field, 'required'); return; }
    if (typeof v !== 'number' || !Number.isInteger(v)) return this.add(field, 'invalid_format');
    if (v < min || v > max) this.add(field, 'out_of_range');
  }

  bool(field: string, v: unknown, optional = false): void {
    if (v === undefined) { if (!optional) this.add(field, 'required'); return; }
    if (typeof v !== 'boolean') this.add(field, 'invalid_format');
  }

  oneOf<T>(field: string, v: unknown, allowed: readonly T[], optional = false): void {
    if (v === undefined) { if (!optional) this.add(field, 'required'); return; }
    if (!allowed.includes(v as T)) this.add(field, 'invalid_value');
  }

  stringList(field: string, v: unknown, opts: { maxItems: number; maxLen: number; optional?: boolean; allowed?: readonly string[] }): void {
    if (v === undefined) { if (!opts.optional) this.add(field, 'required'); return; }
    if (!Array.isArray(v)) return this.add(field, 'invalid_format');
    if (v.length > opts.maxItems) return this.add(field, 'too_many');
    v.forEach((item, i) => {
      if (typeof item !== 'string' || item.trim().length === 0) this.add(`${field}[${i}]`, 'invalid_format');
      else if (item.length > opts.maxLen) this.add(`${field}[${i}]`, 'too_long');
      else if (opts.allowed && !opts.allowed.includes(item)) this.add(`${field}[${i}]`, 'invalid_value');
    });
  }

  isoDate(field: string, v: unknown, optional = false): Date | null {
    if (v === undefined) { if (!optional) this.add(field, 'required'); return null; }
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(v)) {
      this.add(field, 'invalid_format');
      return null;
    }
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) { this.add(field, 'invalid_format'); return null; }
    return d;
  }

  get valid(): boolean {
    return this.issues.length === 0;
  }
}

export const ID_PATTERN = /^[a-z]+_[a-z0-9]{3,24}$/;

// ---------- Đầu vào thô (qua IPC có thể nhận bất cứ thứ gì) ----------
/** true khi `v` là object thường (không phải null, không phải mảng). Chỉ kiểm tra lúc chạy, không thu hẹp kiểu. */
export function isPlainObject(v: unknown): boolean {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Body / query không phải object → trả lỗi thay vì throw (handler không bao giờ reject). */
export function badInput(): ApiFailure {
  return fail('BAD_REQUEST', 'Dữ liệu gửi lên không hợp lệ.');
}
