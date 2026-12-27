"use client";

import { Globe2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { WebsiteDocument } from "@/types/website";

export function WebsiteAnalysisPanel({ website = { websiteUrl: "" }, onAnalyze, loading }: { website?: Partial<WebsiteDocument> & { websiteUrl: string }; onAnalyze: () => void; loading: boolean }) {
  return <Card><CardHeader className="border-b border-zinc-100"><div className="flex items-center justify-between"><div><CardTitle className="flex items-center gap-2 text-lg"><Globe2 className="h-5 w-5" /> Website analysis</CardTitle><p className="mt-1 text-sm text-zinc-500">{website.websiteUrl}</p></div><Button variant="outline" size="sm" onClick={onAnalyze} disabled={loading}><RefreshCw /> {website.analysisStatus === "completed" ? "Reanalyze" : "Analyze website"}</Button></div></CardHeader><CardContent className="pt-5"><div className="mb-4 flex items-center gap-2"><Badge variant={website.analysisStatus === "completed" ? "success" : website.analysisStatus === "failed" ? "destructive" : "secondary"}>{website.analysisStatus || "not-started"}</Badge>{website.websiteTitle && <span className="text-sm font-medium">{website.websiteTitle}</span>}</div>{website.discoveredPages?.length ? <div className="space-y-2">{website.discoveredPages.slice(0, 12).map((page) => <div key={page.url} className="rounded-lg border border-zinc-100 p-3"><div className="text-sm font-medium">{page.title || page.url}</div><div className="mt-1 break-all text-xs text-zinc-400">{page.url}</div></div>)}</div> : <p className="text-sm text-zinc-500">Analyze the website to discover metadata, business context, and eligible internal blog URLs.</p>}{website.crawlErrors?.length ? <div className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">{website.crawlErrors.length} page(s) could not be crawled. See the analysis status for details.</div> : null}</CardContent></Card>;
}
