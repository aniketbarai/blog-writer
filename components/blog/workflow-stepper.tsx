"use client";

import { Check, Circle, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StageStatus, WorkflowStage } from "@/types/blog";

const stages: Array<{ id: WorkflowStage; label: string; short: string }> = [
  { id: "blog-info", label: "Blog information", short: "Brief" },
  { id: "website-analysis", label: "Website analysis", short: "Website" },
  { id: "outline", label: "H2 outline", short: "Outline" },
  { id: "article", label: "Full article", short: "Article" },
  { id: "cta", label: "CTA", short: "CTA" },
  { id: "links", label: "Links", short: "Links" },
  { id: "metadata", label: "SEO metadata", short: "Metadata" },
  { id: "humanization", label: "Humanize & proofread", short: "Polish" },
  { id: "validation", label: "Final validation", short: "Validate" },
];

export function WorkflowStepper({ statuses, current, onSelect }: { statuses: Record<WorkflowStage, StageStatus>; current: WorkflowStage; onSelect: (stage: WorkflowStage) => void }) {
  return <div className="flex gap-2 overflow-x-auto pb-2" aria-label="Blog workflow">{stages.map((stage, index) => {
    const status = statuses[stage.id] || "not-started";
    const active = current === stage.id;
    return <button key={stage.id} type="button" onClick={() => onSelect(stage.id)} className={cn("flex min-w-[112px] items-center gap-2 rounded-lg border px-3 py-2 text-left transition", active ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300")}>
      <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", status === "completed" || status === "approved" ? "bg-emerald-100 text-emerald-700" : status === "failed" ? "bg-red-100 text-red-600" : status === "in-progress" ? "bg-blue-100 text-blue-600" : active ? "bg-white/20 text-white" : "bg-zinc-100 text-zinc-400")}>
        {status === "completed" || status === "approved" ? <Check className="h-3 w-3" /> : status === "failed" ? <X className="h-3 w-3" /> : status === "in-progress" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Circle className="h-2.5 w-2.5" />}
      </span>
      <span className="min-w-0"><span className="block text-[10px] opacity-60">{index + 1}</span><span className="block truncate text-xs font-medium">{stage.short}</span></span>
    </button>;
  })}</div>;
}
