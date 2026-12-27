"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, FileText, RefreshCw, Save, Sparkles } from "lucide-react";
import { apiRequest, ClientApiError } from "@/lib/client-api";
import type { BlogDocument, WorkflowStage } from "@/types/blog";
import type { WebsiteDocument } from "@/types/website";
import { PageHeader } from "@/components/layout/page-header";
import { WorkflowStepper } from "./workflow-stepper";
import { SeoPanel } from "./seo-panel";
import { OutlineEditor } from "./outline-editor";
import { ArticleEditor } from "@/components/editor/article-editor";
import { WebsiteAnalysisPanel } from "./website-analysis-panel";
import { LinkApprovalPanel } from "./link-approval-panel";
import { MetadataPanel } from "./metadata-panel";
import { ValidationReport } from "./validation-report";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type BlogData = BlogDocument & { id: string; website?: (Partial<WebsiteDocument> & { websiteUrl: string }) | null };
type BlogResponse = { blog: BlogData; headings?: string[]; warnings?: unknown[]; report?: BlogDocument["validationReport"] };
type ExportFormat = "html" | "markdown" | "docx" | "txt";

const stageLabels: Record<WorkflowStage, string> = { "blog-info": "Blog information", "website-analysis": "Website analysis", outline: "H2 outline", article: "Full article", cta: "Call to action", links: "Internal & external links", metadata: "SEO metadata", humanization: "Humanization & proofreading", validation: "Final validation" };

export function WorkflowWorkspace({ id }: { id: string }) {
  const [blog, setBlog] = useState<BlogData | null>(null);
  const [draftHtml, setDraftHtml] = useState("");
  const [outlineDraft, setOutlineDraft] = useState<string[]>([]);
  const [activeStage, setActiveStage] = useState<WorkflowStage>("website-analysis");
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "unsaved" | "saving" | "error">("saved");
  const articleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const outlineTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idempotencyKeys = useRef(new Map<string, string>());

  const applyBlog = useCallback((next: BlogData, preserveDraft = false) => {
    setBlog(next);
    if (!preserveDraft) setDraftHtml(next.articleHtml || "");
    if (next.generatedOutline?.length || next.approvedOutline?.headings.length) setOutlineDraft(next.approvedOutline?.headings || next.generatedOutline || []);
    setActiveStage(next.workflowStage);
  }, []);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const next = await apiRequest<BlogData>(`/api/blogs/${id}`); applyBlog(next); }
    catch (cause) { setError(cause instanceof ClientApiError && cause.status === 401 ? "Sign in to view this blog." : cause instanceof Error ? cause.message : "Unable to load this blog"); }
    finally { setLoading(false); }
  }, [id, applyBlog]);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);
  useEffect(() => () => { if (articleTimer.current) clearTimeout(articleTimer.current); if (outlineTimer.current) clearTimeout(outlineTimer.current); }, []);

  async function perform<T extends BlogResponse>(key: string, operation: () => Promise<T>, after?: (result: T) => void) {
    setAction(key); setError(""); setNotice("");
    try { const result = await operation(); applyBlog(result.blog); after?.(result); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "The action could not be completed"); }
    finally { setAction(null); idempotencyKeys.current.delete(key); }
  }

  function getIdempotencyKey(key: string) {
    const existing = idempotencyKeys.current.get(key);
    if (existing) return existing;
    const value = crypto.randomUUID();
    idempotencyKeys.current.set(key, value);
    return value;
  }

  function direct(key: string, path: string, method = "POST", body?: unknown) {
    const url = path.startsWith("/api/") ? path : `/api/blogs/${id}${path}`;
    return () => perform(key, async () => ({ blog: await apiRequest<BlogData>(url, { method, headers: path === "/article/generate" ? { "Idempotency-Key": getIdempotencyKey(key) } : undefined, ...(body ? { body: JSON.stringify(body) } : {}) }) }));
  }

  async function analyzeWebsite() {
    if (!blog?.website?.websiteUrl) { setError("Website URL is not available"); return; }
    setAction("analyze"); setError(""); setNotice("");
    try {
      const website = await apiRequest<NonNullable<BlogData["website"]>>("/api/websites/analyze", { method: "POST", body: JSON.stringify({ websiteUrl: blog.website.websiteUrl }) });
      setBlog((current) => current ? { ...current, website, stageStatuses: { ...current.stageStatuses, "website-analysis": website.analysisStatus === "completed" ? "completed" : website.analysisStatus === "failed" ? "failed" : "in-progress" }, workflowStage: website.analysisStatus === "completed" ? "outline" : "website-analysis", status: website.analysisStatus === "completed" ? "in-progress" : website.analysisStatus === "failed" ? "failed" : "in-progress" } : current);
      setNotice(website.analysisStatus === "completed" ? "Website analysis saved." : "Website analysis finished with errors.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Website analysis failed"); }
    finally { setAction(null); }
  }

  function changeOutline(headings: string[]) {
    setOutlineDraft(headings);
    if (!blog || blog.approvedOutline?.approvedAt) return;
    if (outlineTimer.current) clearTimeout(outlineTimer.current);
    outlineTimer.current = setTimeout(() => {
      void apiRequest<BlogData>(`/api/blogs/${id}/outline`, { method: "PATCH", body: JSON.stringify({ headings }) }).then((next) => setBlog(next)).catch((cause) => setError(cause instanceof Error ? cause.message : "Outline could not be saved"));
    }, 700);
  }

  function changeArticle(html: string) {
    setDraftHtml(html); setSaveState("unsaved"); setNotice("");
    if (articleTimer.current) clearTimeout(articleTimer.current);
    articleTimer.current = setTimeout(() => {
      setSaveState("saving");
      void apiRequest<BlogData>(`/api/blogs/${id}/article`, { method: "PATCH", body: JSON.stringify({ articleHtml: html }) }).then((next) => { setBlog(next); setSaveState("saved"); }).catch((cause) => { setSaveState("error"); setError(cause instanceof Error ? cause.message : "Autosave failed"); });
    }, 900);
  }

  async function download(format: ExportFormat) {
    setAction(`export-${format}`); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/blogs/${id}/export`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ format }) });
      if (!response.ok) { const body = await response.json(); throw new Error(body.error || "Export failed"); }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${blog?.slug || `blog-${id}`}.${format === "markdown" ? "md" : format}`; document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
      setNotice(`${format.toUpperCase()} export downloaded.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Export failed"); }
    finally { setAction(null); }
  }

  async function copyHtml() {
    if (!draftHtml) return;
    try { await navigator.clipboard.writeText(draftHtml); setNotice("Article HTML copied to clipboard."); } catch { setError("Clipboard access is unavailable in this browser."); }
  }

  async function copyRichText() {
    if (!draftHtml) return;
    const container = document.createElement("div");
    container.innerHTML = draftHtml;
    container.style.position = "fixed";
    container.style.left = "-10000px";
    document.body.appendChild(container);
    const range = document.createRange();
    range.selectNodeContents(container);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    const copied = document.execCommand("copy");
    selection?.removeAllRanges();
    container.remove();
    if (copied) setNotice("Rich article copied to clipboard.");
    else setError("Rich-text clipboard copying is unavailable in this browser.");
  }

  if (loading && !blog) return <div className="space-y-5"><div className="h-8 w-64 animate-pulse rounded bg-zinc-200" /><div className="h-20 animate-pulse rounded-xl bg-white" /><div className="h-[500px] animate-pulse rounded-xl bg-white" /></div>;
  if (!blog) return <Card><CardContent className="p-10 text-center"><FileText className="mx-auto h-8 w-8 text-zinc-300" /><h1 className="mt-4 text-lg font-semibold">Unable to open this blog</h1><p className="mt-2 text-sm text-zinc-500">{error || "The blog could not be found."}</p><Button className="mt-5" onClick={load}><RefreshCw /> Try again</Button></CardContent></Card>;

  const busy = action !== null;
  const showEditor = !!draftHtml && ["article", "cta", "links", "metadata", "humanization", "validation"].includes(activeStage);
  const approvedOutline = blog.approvedOutline?.headings || [];
  const currentOutline = blog.approvedOutline?.approvedAt ? approvedOutline : outlineDraft;

  return <div className="space-y-6">
    <PageHeader title={blog.title} description={`${stageLabels[blog.workflowStage]} · Last saved ${new Date(blog.updatedAt).toLocaleString()}`} actions={<div className="flex items-center gap-2"><Badge variant={blog.status === "completed" ? "success" : blog.status === "failed" ? "destructive" : "secondary"}>{blog.status}</Badge><Button variant="outline" size="sm" onClick={copyRichText} disabled={!draftHtml}><FileText /> Copy rich text</Button><Button variant="outline" size="sm" onClick={copyHtml} disabled={!draftHtml}>Copy HTML</Button></div>} />
    <WorkflowStepper statuses={blog.stageStatuses} current={activeStage} onSelect={setActiveStage} />
    {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-6">
        {activeStage === "blog-info" && <Card><CardContent className="space-y-5 p-6"><div><h2 className="text-lg font-semibold">Blog brief</h2><p className="mt-1 text-sm text-zinc-500">Your saved Stage 1 requirements.</p></div><dl className="grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-xs text-zinc-400">Website</dt><dd className="mt-1 break-all">{blog.website?.websiteUrl || "Not available"}</dd></div><div><dt className="text-xs text-zinc-400">Primary keywords</dt><dd className="mt-1">{blog.primaryKeywords.join(", ")}</dd></div><div><dt className="text-xs text-zinc-400">Commercial keywords</dt><dd className="mt-1">{blog.commercialKeywords.join(", ") || "None"}</dd></div><div><dt className="text-xs text-zinc-400">Additional instructions</dt><dd className="mt-1">{blog.additionalInstructions || "None"}</dd></div></dl><div className="flex flex-wrap gap-2"><Button variant="outline" asChild><Link href={`/blogs/${id}/edit`}>Edit brief</Link></Button><Button onClick={() => setActiveStage("website-analysis")}>Continue to website analysis</Button></div></CardContent></Card>}
        {activeStage === "website-analysis" && <><WebsiteAnalysisPanel website={blog.website || { websiteUrl: "" }} loading={busy} onAnalyze={analyzeWebsite} /><Card><CardContent className="flex flex-wrap items-center justify-between gap-3 p-5"><div><h3 className="font-medium">Next: generate the H2 outline</h3><p className="mt-1 text-sm text-zinc-500">The outline will use your approved business context and keywords.</p></div><Button onClick={direct("outline-generate", `/outline/generate`)} disabled={busy || blog.website?.analysisStatus !== "completed"}>{busy && action === "outline-generate" ? <RefreshCw className="animate-spin" /> : <Sparkles />} Generate outline</Button></CardContent></Card></>}
        {activeStage === "outline" && <Card><CardContent className="p-6">{currentOutline.length ? <OutlineEditor headings={currentOutline} onChange={changeOutline} approved={!!blog.approvedOutline?.approvedAt} loading={busy} onAdd={() => changeOutline([...currentOutline, "New section"])} onApprove={() => perform("outline-approve", async () => ({ blog: await apiRequest<BlogData>(`/api/blogs/${id}/outline/approve`, { method: "POST", body: JSON.stringify({ headings: currentOutline }) }) }))} onRegenerate={direct("outline-generate", `/outline/generate`)} /> : <div className="py-8 text-center"><h2 className="text-lg font-semibold">Generate your article outline</h2><p className="mt-2 text-sm text-zinc-500">BlogWriter will suggest 7–8 relevant H2 headings for your review.</p><Button className="mt-5" onClick={direct("outline-generate", `/outline/generate`)} disabled={busy}><Sparkles /> Generate outline</Button></div>}</CardContent></Card>}
        {activeStage === "outline" && blog.approvedOutline?.approvedAt && <Button onClick={direct("article-generate", `/article/generate`)} disabled={busy}><Sparkles /> Generate full article</Button>}
        {activeStage === "article" && <Card><CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-semibold">Full article</h2><p className="mt-1 text-sm text-zinc-500">Generate, revise, and autosave the actual article.</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={direct("article-generate", `/article/generate`)} disabled={busy}><RefreshCw /> {draftHtml ? "Revise article" : "Generate article"}</Button>{draftHtml && !blog.cta && <Button onClick={direct("cta-generate", `/cta/generate`)} disabled={busy}><Sparkles /> Generate CTA</Button>}</div></CardContent></Card>}
        {activeStage === "cta" && <Card><CardContent className="space-y-4 p-5"><div><h2 className="text-lg font-semibold">Call to action</h2><p className="mt-1 text-sm text-zinc-500">The CTA stays immediately after the introduction and before the first H2.</p></div>{blog.cta ? <div className="space-y-2"><Label htmlFor="cta-text">CTA text</Label><Input id="cta-text" defaultValue={blog.cta.text} onBlur={(event) => { if (event.target.value.trim() && event.target.value !== blog.cta?.text) void perform("cta-save", async () => ({ blog: await apiRequest<BlogData>(`/api/blogs/${id}/cta`, { method: "PATCH", body: JSON.stringify({ text: event.target.value }) }) })); }} /></div> : <Button onClick={direct("cta-generate", `/cta/generate`)} disabled={busy}><Sparkles /> Generate CTA</Button>}</CardContent></Card>}
        {activeStage === "links" && <><LinkApprovalPanel internalLinks={blog.internalLinks} externalLinks={blog.externalLinks} loading={busy} onSuggest={direct("links-suggest", `/links/suggest`)} onApprove={(input) => { void perform("link-approve", async () => ({ blog: await apiRequest<BlogData>(`/api/blogs/${id}/links/approve`, { method: "POST", body: JSON.stringify(input) }) })); }} />{blog.stageStatuses.links === "completed" && <Button onClick={direct("metadata-generate", `/metadata/generate`)} disabled={busy}><Sparkles /> Generate SEO metadata</Button>}</>}
        {activeStage === "metadata" && <><MetadataPanel key={`${blog.slug}-${blog.metaTitle}-${blog.metaDescription}`} slug={blog.slug} metaTitle={blog.metaTitle} metaDescription={blog.metaDescription} loading={busy} onGenerate={direct("metadata-generate", `/metadata/generate`)} onSave={(input) => { void perform("metadata-save", async () => ({ blog: await apiRequest<BlogData>(`/api/blogs/${id}/metadata`, { method: "PATCH", body: JSON.stringify(input) }) })); }} />{blog.stageStatuses.metadata === "completed" && <Button onClick={direct("humanize", `/humanize`)} disabled={busy}><Sparkles /> Start humanization</Button>}</>}
        {activeStage === "humanization" && <Card><CardContent className="space-y-4 p-5"><div><h2 className="text-lg font-semibold">Humanization & proofreading</h2><p className="mt-1 text-sm text-zinc-500">Both steps are mandatory and operate on the saved article.</p></div><div className="flex flex-wrap gap-2"><Button onClick={direct("humanize", `/humanize`)} disabled={busy}><Sparkles /> {blog.humanizationStatus === "completed" ? "Run humanization again" : "Humanize article"}</Button><Button variant="outline" onClick={direct("proofread", `/proofread`)} disabled={busy || blog.humanizationStatus !== "completed"}><CheckCircle2 /> {blog.proofreadingStatus === "completed" ? "Proofread again" : "Proofread article"}</Button></div><div className="flex gap-2 text-xs"><Badge variant={blog.humanizationStatus === "completed" ? "success" : "secondary"}>Humanization: {blog.humanizationStatus}</Badge><Badge variant={blog.proofreadingStatus === "completed" ? "success" : "secondary"}>Proofreading: {blog.proofreadingStatus}</Badge></div></CardContent></Card>}
        {activeStage === "validation" && <><ValidationReport report={blog.validationReport} loading={busy} onRerun={direct("validate", `/validate`)} />{blog.status === "completed" && <Card className="border-emerald-200 bg-emerald-50"><CardContent className="flex items-center gap-3 p-5 text-emerald-800"><CheckCircle2 /><div><div className="font-medium">This blog is publication-ready.</div><div className="mt-1 text-sm">All required validation checks passed.</div></div></CardContent></Card>}</>}
        {showEditor && <section><div className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-semibold">Article editor</h2><p className="mt-1 text-sm text-zinc-500">Changes autosave after a short pause.</p></div><span className="flex items-center gap-1 text-xs text-zinc-400">{saveState === "saving" ? <><Save className="h-3 w-3 animate-pulse" /> Saving…</> : saveState === "saved" ? <><CheckCircle2 className="h-3 w-3 text-emerald-600" /> Saved</> : saveState === "error" ? "Save failed" : "Unsaved changes"}</span></div><ArticleEditor initialHtml={draftHtml} onChange={changeArticle} disabled={busy} /></section>}
      </div>
      <SeoPanel blog={blog} html={draftHtml} />
    </div>
    <Card><CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-semibold">Export article</h2><p className="mt-1 text-xs text-zinc-500">Downloads use the latest saved article and preserve supported formatting.</p></div><div className="flex flex-wrap gap-2">{(["html", "markdown", "docx", "txt"] as ExportFormat[]).map((format) => <Button key={format} variant="outline" size="sm" onClick={() => download(format)} disabled={busy || !draftHtml}><Download /> {format === "markdown" ? "Markdown" : format.toUpperCase()}</Button>)}</div></CardContent></Card>
  </div>;
}
