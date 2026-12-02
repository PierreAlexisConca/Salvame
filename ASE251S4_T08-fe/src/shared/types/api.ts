export interface ValidationErrorDetailItem {
  msg?: string;
  loc?: unknown[];
}

export interface ApiErrorResponse {
  message?: string;
  error?: string;
  detail?: string | ValidationErrorDetailItem[];
}

export interface MutationResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}
