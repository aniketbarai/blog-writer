import { getOpenRouterConfig } from "@/lib/env";

export const AI_STAGES = ["outline", "article", "cta", "links", "metadata", "humanization", "proofreading"] as const;
export type AIStage = (typeof AI_STAGES)[number];

export function getModelForStage(stage: AIStage) {
  const base = getOpenRouterConfig().model;
  const key = `OPENROUTER_MODEL_${stage.toUpperCase()}`;
  return process.env[key]?.trim() || base;
}

export function getAIModelConfig() {
  const base = getOpenRouterConfig();
  return {
    baseUrl: base.baseUrl,
    defaultModel: base.model,
    models: Object.fromEntries(AI_STAGES.map((stage) => [stage, getModelForStage(stage)])) as Record<AIStage, string>,
  };
}
