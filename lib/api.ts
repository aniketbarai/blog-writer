import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ApiError } from "@/lib/api-error";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function apiErrorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message, code: error.code, details: error.details }, { status: error.status });
  }
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Validation failed", code: "VALIDATION_ERROR", details: error.flatten() }, { status: 400 });
  }
  if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
    return NextResponse.json({ error: "That resource already exists", code: "CONFLICT" }, { status: 409 });
  }
  const message = error instanceof Error ? error.message : "Unexpected server error";
  const isConfigurationError = message.includes("environment variable") || message.includes("Missing required");
  if (isConfigurationError) {
    return NextResponse.json({ error: message, code: "CONFIGURATION_ERROR" }, { status: 503 });
  }
  console.error("API route error", error);
  return NextResponse.json({ error: "Unexpected server error", code: "INTERNAL_ERROR" }, { status: 500 });
}

export async function readJson<T>(request: Request, schema: { safeParse: (value: unknown) => { success: boolean; data?: T; error?: ZodError } }): Promise<T> {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 1_000_000) throw new ApiError(413, "Request body is too large", "PAYLOAD_TOO_LARGE");
  let body: unknown;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > 1_000_000) throw new ApiError(413, "Request body is too large", "PAYLOAD_TOO_LARGE");
    body = JSON.parse(text);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "Invalid JSON body", "INVALID_JSON");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, "Validation failed", "VALIDATION_ERROR", parsed.error?.flatten());
  return parsed.data as T;
}
