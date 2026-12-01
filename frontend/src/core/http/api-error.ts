export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'parse';

export type FieldErrors = Readonly<Record<string, readonly string[]>>;

export type ProblemExtensions = Readonly<Record<string, unknown>>;

export interface ApiErrorOptions {
  readonly kind: ApiErrorKind;
  readonly status: number;
  readonly title: string;
  readonly detail: string;
  readonly fieldErrors?: FieldErrors;
  readonly extensions?: ProblemExtensions;
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number;
  readonly title: string;
  readonly detail: string;
  readonly fieldErrors: FieldErrors;
  readonly extensions: ProblemExtensions;

  constructor({ kind, status, title, detail, fieldErrors = {}, extensions = {} }: ApiErrorOptions) {
    super(detail || title || `API error (${kind})`);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.title = title;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
    this.extensions = extensions;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
