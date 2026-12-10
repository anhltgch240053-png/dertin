// Hợp đồng chung cho mọi lệnh IPC / REST của PawMatch. Đặc tả: design/api/README.md

/** Chuỗi thời gian ISO 8601, UTC, ví dụ "2026-12-10T02:30:00.000Z". */
export type IsoDateTime = string;

/** Id dạng `<tiền tố>_<chữ thường/số>`, ví dụ "own_lan01", "pet_mochi1", "msg_3f9a1c2b7d10". */
export type Id = string;

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'PROFILE_REQUIRED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'ALREADY_SWIPED'
  | 'NOTHING_TO_UNDO'
  | 'UNDO_NOT_ALLOWED'
  | 'LAST_PET'
  | 'PLAYDATE_CONFLICT'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'STORAGE_ERROR'
  | 'INTERNAL_ERROR';

/** HTTP status tương ứng khi hợp đồng được triển khai thành REST backend. */
export const HTTP_STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  PROFILE_REQUIRED: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  ALREADY_SWIPED: 409,
  NOTHING_TO_UNDO: 409,
  UNDO_NOT_ALLOWED: 409,
  LAST_PET: 409,
  PLAYDATE_CONFLICT: 409,
  VALIDATION_ERROR: 422,
  RATE_LIMITED: 429,
  STORAGE_ERROR: 500,
  INTERNAL_ERROR: 500,
};

export type IssueKind =
  | 'required'
  | 'too_short'
  | 'too_long'
  | 'too_many'
  | 'invalid_format'
  | 'invalid_value'
  | 'out_of_range'
  | 'in_past';

export interface FieldIssue {
  /** Đường dẫn field, ví dụ "displayName", "firstPet.ageMonths", "place.name". */
  field: string;
  issue: IssueKind;
}

export interface ApiError {
  code: ErrorCode;
  /** Câu tiếng Việt, hiển thị được trực tiếp cho người dùng. */
  message: string;
  details?: FieldIssue[];
}

export interface ApiFailure {
  ok: false;
  error: ApiError;
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
}

/** Mọi lệnh trả về đúng 1 trong 2 dạng – handler không bao giờ throw sang renderer. */
export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface CursorMeta {
  /** null = hết dữ liệu. Giá trị là chuỗi opaque, gửi lại nguyên văn. */
  nextCursor: string | null;
  total: number;
}

export type ApiPage<T> = { ok: true; data: T[]; meta: PageMeta } | ApiFailure;
export type ApiCursorPage<T> = { ok: true; data: T[]; meta: CursorMeta } | ApiFailure;

export interface PageQuery {
  /** Mặc định 1, tối thiểu 1. */
  page?: number;
  /** Mặc định 20, từ 1 đến 50. */
  pageSize?: number;
}
