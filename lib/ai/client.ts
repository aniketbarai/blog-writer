import { createHash } from "node:crypto";
import { getOpenRouterConfig } from "@/lib/env";
import { assertRateLimit } from "@/lib/rate-limit";
import { ApiError } from "@/lib/api-error";
import { getModelForStage, type AIStage } from "@/lib/ai/model-config";
import type { AIGenerationResult, TokenUsage } from "@/types/ai";
import type { z } from "zod";

export type AIStructuredRequest<T> = ({
  systemPrompt: string;
  userPrompt: string;
} | {
  system: string;
  user: string;
}) & {
  stage: string;
  model?: string;
  rateLimitKey?: string;
  schema: z.ZodType<T>;
  temperature?: number;
  maxRetries?: number;
  timeoutMs?: number;
};

function parseContent(content: unknown): unknown {
  if (typeof content !== "string") throw new Error("The AI response did not contain text content");
  const trimmed = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(trimmed); } catch { throw new Error("The AI response was not valid JSON"); }
}

function getUsage(message: unknown): TokenUsage | undefined {
  if (typeof message !== "object" || message === null || !("usage" in message)) return undefined;
  const usage = (message as { usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } }).usage;
  if (!usage) return undefined;
  return {
    promptTokens: usage.prompt_tokens,
    completionTokens: usage.completion_tokens,
    totalTokens: usage.total_tokens,
  };
}

export async function generateStructuredAI<T>(request: AIStructuredRequest<T>): Promise<AIGenerationResult<T>> {
  const { stage, model: modelOverride, schema, temperature = 0.4, maxRetries = 2, timeoutMs = 90_000 } = request;
  const systemPrompt = "systemPrompt" in request ? request.systemPrompt : request.system;
  const userPrompt = "userPrompt" in request ? request.userPrompt : request.user;
  const { apiKey, baseUrl } = getOpenRouterConfig();
  const keyHash = createHash("sha256").update(apiKey).digest("hex").slice(0, 12);
  assertRateLimit(`ai:${stage}:${request.rateLimitKey || "shared"}:${keyHash}`, 30, 60_000);
  const model = modelOverride || getModelForStage(stage as AIStage);
  const responseSchema = schema;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          ...(process.env.NEXT_PUBLIC_APP_URL ? { "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL, "X-Title": "BlogWriter" } : {}),
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
            ],
          response_format: { type: "json_object" },
          temperature,
        }),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
      if (!response.ok) {
        const body = await response.text();
        let message = `OpenRouter request failed with status ${response.status}`;
        try {
          const parsed = JSON.parse(body) as { error?: { message?: string } };
          if (parsed.error?.message) message = parsed.error.message;
        } catch { /* keep the status-based message */ }
        throw new ApiError(response.status === 429 ? 429 : 502, message, response.status === 429 ? "AI_RATE_LIMIT" : "AI_REQUEST_FAILED");
      }
      const payload = await response.json() as {
        choices?: Array<{ message?: { content?: unknown } }>;
        model?: string;
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
      };
      const content = payload.choices?.[0]?.message?.content;
      const parsedJson = parseContent(content);
      const parsed = responseSchema.safeParse(parsedJson);
      if (!parsed.success) throw new Error(`Invalid structured AI response: ${parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")}`);
      return {
        data: parsed.data,
        model: payload.model || model,
        usage: getUsage(payload) || (payload.usage ? { promptTokens: payload.usage.prompt_tokens, completionTokens: payload.usage.completion_tokens, totalTokens: payload.usage.total_tokens } : undefined),
      };
    } catch (error) {
      lastError = error;
      if (error instanceof ApiError && (error.status === 429 || error.status === 400 || error.status === 401)) throw error;
      if (attempt < maxRetries) continue;
    }
  }
  throw new ApiError(502, lastError instanceof Error ? lastError.message : "AI generation failed", "AI_GENERATION_FAILED");
}
