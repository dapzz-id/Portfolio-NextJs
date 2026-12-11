import { NextResponse } from "next/server";
import type { z } from "zod";
import { describeProjectValidation, type ProjectFieldErrors } from "@/src/lib/project-validation";

export function projectErrorResponse(
  { error, fieldErrors }: { error: string; fieldErrors: ProjectFieldErrors },
  requestId: string,
) {
  return NextResponse.json({ ok: false, error, fieldErrors, requestId }, {
    status: 422,
    headers: { "X-Request-Id": requestId, "Cache-Control": "no-store" },
  });
}

export function projectValidationResponse(error: z.ZodError, input: unknown, requestId: string) {
  return projectErrorResponse(describeProjectValidation(error, input), requestId);
}
