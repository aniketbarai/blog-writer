"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { History } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

type LogItem = { id: string; blogId: string; generationStage: string; model?: string; status: string; tokenUsage?: { totalTokens?: number }; estimatedCost?: number; errorMessage?: string; createdAt: string };

export function GenerationHistory() {
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => { setLoading(true); setError(""); try { setLogs(await apiRequest<LogItem[]>("/api/history")); } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load history"); } finally { setLoading(false); } }, []);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);
  return <div><PageHeader title="Generation history" description="A real audit trail of AI stages, models, token usage, and errors." />{error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div className="space-y-3">{loading ? <Card><CardContent className="p-6 text-sm text-zinc-500">Loading generation history…</CardContent></Card> : logs.length ? logs.map((log) => <Card key={log.id}><CardContent className="p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><Link href={`/blogs/${log.blogId}`} className="text-sm font-medium capitalize hover:underline">{log.generationStage.replaceAll("-", " ")}</Link><Badge variant={log.status === "success" ? "success" : log.status === "failed" ? "destructive" : "secondary"}>{log.status}</Badge></div><div className="mt-2 text-xs text-zinc-400">{formatDate(log.createdAt)}{log.model ? ` · ${log.model}` : ""}{log.tokenUsage?.totalTokens ? ` · ${log.tokenUsage.totalTokens.toLocaleString()} tokens` : ""}</div>{log.errorMessage && <p className="mt-2 text-xs text-red-600">{log.errorMessage}</p>}</div></div></CardContent></Card>) : <Card><CardContent className="p-10 text-center"><History className="mx-auto h-7 w-7 text-zinc-300" /><h2 className="mt-3 font-medium">No generation activity yet</h2><p className="mt-2 text-sm text-zinc-500">AI stage activity will appear here after you generate content.</p></CardContent></Card>}</div></div>;
}
