import type { StageStatus, WorkflowStage } from "@/types/blog";

export const stageOrder: WorkflowStage[] = ["blog-info", "website-analysis", "outline", "article", "cta", "links", "metadata", "humanization", "validation"];

export function initialStageStatuses(): Record<WorkflowStage, StageStatus> {
  return {
    "blog-info": "completed",
    "website-analysis": "not-started",
    outline: "not-started",
    article: "not-started",
    cta: "not-started",
    links: "not-started",
    metadata: "not-started",
    humanization: "not-started",
    validation: "not-started",
  };
}

export function invalidateFrom(stages: Record<WorkflowStage, StageStatus>, stage: WorkflowStage): Record<WorkflowStage, StageStatus> {
  const index = stageOrder.indexOf(stage);
  const next = { ...stages };
  stageOrder.slice(index + 1).forEach((item) => { next[item] = "not-started"; });
  next.validation = "not-started";
  return next;
}

export function markValidationStale(stages: Record<WorkflowStage, StageStatus>): Record<WorkflowStage, StageStatus> {
  return { ...stages, validation: "not-started" };
}
