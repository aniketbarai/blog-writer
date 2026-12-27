"use client";

import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ValidationReport as Report } from "@/types/blog";

export function ValidationReport({ report, onRerun, loading }: { report?: Report; onRerun: () => void; loading: boolean }) {
  return <Card><CardHeader className="border-b border-zinc-100"><div className="flex items-center justify-between"><div><CardTitle className="text-lg">Final SEO validation</CardTitle><p className="mt-1 text-sm text-zinc-500">Every check is calculated from the saved article.</p></div><Button variant="outline" size="sm" onClick={onRerun} disabled={loading}><RefreshCw /> Run validation</Button></div></CardHeader><CardContent className="pt-5">{report ? <><div className="mb-5 flex items-center gap-2"><Badge variant={report.status === "passed" ? "success" : "destructive"}>{report.status === "passed" ? "Passed" : "Needs attention"}</Badge><span className="text-sm text-zinc-500">{report.summary}</span></div><div className="space-y-2">{report.checks.map((check) => <div key={check.id} className="rounded-lg border border-zinc-100 p-3"><div className="flex items-start gap-2">{check.passed ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />}<div><div className="text-sm font-medium">{check.label}</div><div className="mt-1 text-xs text-zinc-400">Actual: {String(check.actual ?? "—")} · Expected: {String(check.expected ?? "—")}</div>{!check.passed && check.repairAction && <p className="mt-2 text-xs text-amber-700">{check.repairAction}</p>}</div></div></div>)}</div></> : <div className="py-8 text-center text-sm text-zinc-500">Run validation to see the complete report.</div>}</CardContent></Card>;
}
