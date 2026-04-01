import type { ZodError } from "zod";

import type { ApiErrorPayload, ApiResponse } from "@/lib/contracts";

export function ok<T>(data: T, meta?: Record<string, unknown>): ApiResponse<T> {
  if (meta) {
    return {
      success: true,
      data,
      meta,
    };
  }

  return {
    success: true,
    data,
  };
}

export function fail(
  code: string,
  message: string,
  details?: unknown
): ApiResponse<never> {
  const error: ApiErrorPayload = {
    code,
    message,
  };

  if (details !== undefined) {
    error.details = details;
  }

  return {
    success: false,
    error,
  };
}

export function validationDetails(error: ZodError) {
  return error.flatten();
}
