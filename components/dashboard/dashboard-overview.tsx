"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, BookOpen, Copy, FileText, Files, PenLine, Plus, RefreshCw, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { apiRequest } from "@/lib/client-api";

type BlogSummary = { id: string; title: string; primaryKeyword?: string; wordCount: number; workflowStage: string; status: string; updatedAt: string };
type DashboardData = { stats: { totalBlogs: number; completedBlogs: number; draftBlogs: number; wordsGenerated: number }; recentBlogs: BlogSummary[] };

export function DashboardOverview() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      if (response.status === 401) { setNeedsAuth(true); return; }
      const body = await response.json();
      if (!response.ok) { setError(body.error || "Unable to load your dashboard."); return; }
      setData(body.data); setNeedsAuth(false);
    } catch { setError("Unable to load your dashboard right now."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);

  async function duplicate(id: string) {
    setError("");
    try { const blog = await apiRequest<BlogSummary>(`/api/blogs/${id}/duplicate`, { method: "POST" }); router.push(`/blogs/${blog.id}`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to duplicate blog"); }
  }
  async function remove(id: string) {
    if (!window.confirm("Delete this blog and its generation history?")) return;
    setError("");
    try { await apiRequest(`/api/blogs/${id}`, { method: "DELETE" }); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to delete blog"); }
  }

  if (needsAuth) return <Card><CardContent className="flex flex-col items-center px-6 py-16 text-center"><BookOpen className="h-8 w-8 text-zinc-400" /><h2 className="mt-4 text-lg font-semibold">Sign in to open your workspace</h2><p className="mt-2 text-sm text-zinc-500">Your blogs and generation history are private.</p><Button className="mt-6" asChild><Link href="/login">Sign in <ArrowRight /></Link></Button></CardContent></Card>;

  const stats = data?.stats;
  return <div>
    <PageHeader title="Good to see you." description="Here’s what’s happening across your content workspace." actions={<Button asChild><Link href="/blogs/new"><Plus /> Create new blog</Link></Button>} />
    {error && <div className="mb-6 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span><Button variant="ghost" size="sm" onClick={load}><RefreshCw /> Retry</Button></div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[{ label: "Total blogs", value: stats?.totalBlogs, icon: Files }, { label: "Completed", value: stats?.completedBlogs, icon: BookOpen }, { label: "Drafts", value: stats?.draftBlogs, icon: PenLine }, { label: "Words generated", value: stats?.wordsGenerated, icon: FileText }].map((stat) => <Card key={stat.label}><CardContent className="p-5"><div className="flex items-center justify-between"><span className="text-sm text-zinc-500">{stat.label}</span><stat.icon className="h-4 w-4 text-zinc-400" /></div><div className="mt-4 text-3xl font-semibold tracking-tight">{loading && !stats ? "—" : (stat.value ?? 0).toLocaleString()}</div></CardContent></Card>)}</div>
    <div className="mt-8 flex items-center justify-between"><div><h2 className="text-lg font-semibold">Recent blogs</h2><p className="mt-1 text-sm text-zinc-500">Pick up where you left off.</p></div>{data && data.recentBlogs.length > 0 && <Button variant="ghost" size="sm" asChild><Link href="/blogs">View all <ArrowRight /></Link></Button>}</div>
    <div className="mt-4 space-y-3">{loading && !data ? [1, 2, 3].map((item) => <div key={item} className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-white" />) : data?.recentBlogs.length ? data.recentBlogs.map((blog) => <Card key={blog.id}><CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Link href={`/blogs/${blog.id}`} className="truncate font-medium text-zinc-900 hover:underline">{blog.title}</Link><Badge variant={blog.status === "completed" ? "success" : "secondary"}>{blog.status}</Badge></div><div className="mt-2 text-xs text-zinc-400">{blog.primaryKeyword || "No primary keyword"} · {blog.wordCount.toLocaleString()} words · Updated {formatDate(blog.updatedAt)}</div></div><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" asChild><Link href={`/blogs/${blog.id}`}>Continue editing <ArrowRight /></Link></Button><Button variant="ghost" size="sm" onClick={() => duplicate(blog.id)}><Copy /> Duplicate</Button><Button variant="ghost" size="sm" className="text-red-600" onClick={() => remove(blog.id)}><Trash2 /> Delete</Button></div></CardContent></Card>) : <Card><CardContent className="flex flex-col items-center px-6 py-12 text-center"><Files className="h-7 w-7 text-zinc-300" /><h3 className="mt-4 font-medium">No blogs yet</h3><p className="mt-2 text-sm text-zinc-500">Create your first blog to start the approval-based workflow.</p><Button className="mt-5" size="sm" asChild><Link href="/blogs/new">Create a blog</Link></Button></CardContent></Card>}</div>
  </div>;
}
