"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Copy, FileText, Plus, Search, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

type BlogItem = { id: string; title: string; primaryKeywords: string[]; wordCount: number; workflowStage: string; status: string; updatedAt: string };

export function BlogList() {
  const router = useRouter();
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      setBlogs(await apiRequest<BlogItem[]>(`/api/blogs?${params.toString()}`));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load blogs"); }
    finally { setLoading(false); }
  }, [search, status]);
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);

  async function duplicate(id: string) {
    setError("");
    try { const blog = await apiRequest<BlogItem>(`/api/blogs/${id}/duplicate`, { method: "POST" }); router.push(`/blogs/${blog.id}`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to duplicate blog"); }
  }
  async function remove(id: string) {
    if (!window.confirm("Delete this blog and its generation history? This cannot be undone.")) return;
    setError("");
    try { await apiRequest(`/api/blogs/${id}`, { method: "DELETE" }); setBlogs((current) => current.filter((blog) => blog.id !== id)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to delete blog"); }
  }

  return <div><PageHeader title="My blogs" description="Search, resume, duplicate, and manage your content projects." actions={<Button asChild><Link href="/blogs/new"><Plus /> New blog</Link></Button>} />
    <div className="mb-5 flex flex-col gap-3 sm:flex-row"><div className="relative max-w-md flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-zinc-400" /><Input className="pl-9" placeholder="Search by title…" value={search} onChange={(event) => setSearch(event.target.value)} /></div><select className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-600" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status"><option value="">All statuses</option><option value="draft">Draft</option><option value="in-progress">In progress</option><option value="awaiting-approval">Awaiting approval</option><option value="completed">Completed</option><option value="failed">Failed</option></select></div>
    {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="space-y-3">{loading ? <Card><CardContent className="p-8 text-sm text-zinc-500">Loading your blogs…</CardContent></Card> : blogs.length ? blogs.map((blog) => <Card key={blog.id}><CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center"><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><FileText className="h-4 w-4 text-zinc-400" /><Link href={`/blogs/${blog.id}`} className="truncate font-medium hover:underline">{blog.title}</Link></div><div className="mt-2 flex flex-wrap gap-2 text-xs text-zinc-400"><span>{blog.primaryKeywords[0] || "No keyword"}</span><span>·</span><span>{blog.wordCount.toLocaleString()} words</span><span>·</span><span>Updated {formatDate(blog.updatedAt)}</span></div></div><Badge variant={blog.status === "completed" ? "success" : "secondary"}>{blog.status}</Badge><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" asChild><Link href={`/blogs/${blog.id}`}>Open</Link></Button><Button variant="ghost" size="sm" onClick={() => duplicate(blog.id)}><Copy /> Duplicate</Button><Button variant="ghost" size="sm" className="text-red-600" onClick={() => remove(blog.id)}><Trash2 /> Delete</Button></div></CardContent></Card>) : <Card><CardContent className="p-10 text-center"><FileText className="mx-auto h-7 w-7 text-zinc-300" /><h2 className="mt-3 font-medium">No blogs found</h2><p className="mt-2 text-sm text-zinc-500">Create a blog or change your search and filters.</p></CardContent></Card>}</div>
  </div>;
}
