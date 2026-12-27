"use client";

import { useMemo } from "react";
import { Link2, Type } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { countKeywordOccurrences, countWords } from "@/lib/seo/word-count";
import { htmlToTextClient } from "@/lib/seo/client-text";
import type { BlogDocument } from "@/types/blog";

export function SeoPanel({ blog, html }: { blog: BlogDocument; html: string }) {
  const text = useMemo(() => htmlToTextClient(html), [html]);
  const words = useMemo(() => countWords(text), [text]);
  return <Card className="lg:sticky lg:top-28">
    <CardHeader className="border-b border-zinc-100 p-4"><CardTitle className="flex items-center gap-2 text-sm"><Type className="h-4 w-4" /> SEO panel</CardTitle></CardHeader>
    <CardContent className="space-y-5 p-4">
      <div><div className="mb-2 flex items-center justify-between text-xs"><span className="font-medium text-zinc-600">Word count</span><Badge variant={words >= 1100 && words <= 1200 ? "success" : "warning"}>{words.toLocaleString()} / 1,100–1,200</Badge></div><div className="h-1.5 overflow-hidden rounded-full bg-zinc-100"><div className="h-full rounded-full bg-zinc-900 transition-all" style={{ width: `${Math.min(100, (words / 1200) * 100)}%` }} /></div></div>
      <div><div className="mb-2 text-xs font-medium text-zinc-600">Primary keywords</div><div className="space-y-2">{blog.keywordRequirements.filter((item) => item.category === "primary").map((item) => { const actual = countKeywordOccurrences(text, item.keyword); return <div key={item.keyword} className="flex items-center justify-between gap-2 text-xs"><span className="truncate text-zinc-500" title={item.keyword}>{item.keyword}</span><Badge variant={actual === item.requiredCount ? "success" : "warning"}>{actual} / {item.requiredCount}</Badge></div>; })}</div></div>
      <div><div className="mb-2 text-xs font-medium text-zinc-600">Commercial keywords</div><div className="space-y-2">{blog.keywordRequirements.filter((item) => item.category === "commercial").length ? blog.keywordRequirements.filter((item) => item.category === "commercial").map((item) => { const actual = countKeywordOccurrences(text, item.keyword); return <div key={item.keyword} className="flex items-center justify-between gap-2 text-xs"><span className="truncate text-zinc-500" title={item.keyword}>{item.keyword}</span><Badge variant={actual === item.requiredCount ? "success" : "warning"}>{actual} / {item.requiredCount}</Badge></div>; }) : <p className="text-xs text-zinc-400">None configured</p>}</div></div>
      <div className="border-t border-zinc-100 pt-4"><div className="mb-2 text-xs font-medium text-zinc-600">Metadata</div><dl className="space-y-2 text-xs"><div><dt className="text-zinc-400">Slug</dt><dd className="mt-0.5 truncate text-zinc-700">{blog.slug || "Not generated"}</dd></div><div><dt className="text-zinc-400">Meta title</dt><dd className="mt-0.5 text-zinc-700">{blog.metaTitle ? `${blog.metaTitle.length} characters` : "Not generated"}</dd></div><div><dt className="text-zinc-400">Meta description</dt><dd className="mt-0.5 text-zinc-700">{blog.metaDescription ? `${blog.metaDescription.length} characters` : "Not generated"}</dd></div></dl></div>
      <div className="flex items-center gap-2 border-t border-zinc-100 pt-4 text-xs text-zinc-500"><Link2 className="h-4 w-4" /><span>{blog.internalLinks.filter((link) => link.status === "approved").length} internal · {blog.externalLinks.filter((link) => link.status === "approved").length} Wikipedia approved</span></div>
    </CardContent>
  </Card>;
}
