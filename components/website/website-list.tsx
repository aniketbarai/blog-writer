"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Globe2, Plus, RefreshCw } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

type WebsiteItem = { id: string; websiteUrl: string; domain: string; websiteTitle?: string; analysisStatus: string; discoveredBlogUrls: string[]; lastAnalyzedAt?: string; updatedAt: string };

export function WebsiteList() {
  const [websites, setWebsites] = useState<WebsiteItem[]>([]);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setWebsites(await apiRequest<WebsiteItem[]>("/api/websites")); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load websites"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);
  async function analyze(event: React.FormEvent) {
    event.preventDefault(); setError(""); setAnalyzing(true);
    try { await apiRequest("/api/websites/analyze", { method: "POST", body: JSON.stringify({ websiteUrl: url }) }); setUrl(""); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Website analysis failed"); }
    finally { setAnalyzing(false); }
  }
  return <div><PageHeader title="Projects / Websites" description="Manage the public websites used for business context and internal linking." />
    <Card className="mb-6"><CardContent className="p-5"><form onSubmit={analyze} className="flex flex-col gap-3 sm:flex-row"><Input type="url" required placeholder="https://yourwebsite.com" value={url} onChange={(event) => setUrl(event.target.value)} /><Button type="submit" disabled={analyzing}><RefreshCw className={analyzing ? "animate-spin" : ""} /> {analyzing ? "Analyzing…" : "Analyze website"}</Button></form><p className="mt-2 text-xs text-zinc-400">Only public pages are crawled, with robots.txt and bounded crawl limits.</p></CardContent></Card>
    {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="grid gap-4 md:grid-cols-2">{loading ? <Card><CardContent className="p-6 text-sm text-zinc-500">Loading websites…</CardContent></Card> : websites.length ? websites.map((website) => <Card key={website.id}><CardContent className="p-5"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-2"><Globe2 className="h-5 w-5 text-zinc-400" /><div><h2 className="font-medium">{website.websiteTitle || website.domain}</h2><p className="mt-1 break-all text-xs text-zinc-400">{website.websiteUrl}</p></div></div><Badge variant={website.analysisStatus === "completed" ? "success" : website.analysisStatus === "failed" ? "destructive" : "secondary"}>{website.analysisStatus}</Badge></div><div className="mt-5 flex items-center justify-between text-xs text-zinc-500"><span>{website.discoveredBlogUrls.length} blog URLs discovered</span><span>Updated {formatDate(website.updatedAt)}</span></div></CardContent></Card>) : <Card className="md:col-span-2"><CardContent className="p-10 text-center"><Globe2 className="mx-auto h-7 w-7 text-zinc-300" /><h2 className="mt-3 font-medium">No websites yet</h2><p className="mt-2 text-sm text-zinc-500">Analyze a website when creating your first blog.</p><Button className="mt-5" size="sm" asChild><Link href="/blogs/new"><Plus /> Create a blog</Link></Button></CardContent></Card>}</div>
  </div>;
}
