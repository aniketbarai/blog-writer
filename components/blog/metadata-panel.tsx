"use client";

import { useState } from "react";
import { RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function MetadataPanel({ slug, metaTitle, metaDescription, onGenerate, onSave, loading }: { slug?: string; metaTitle?: string; metaDescription?: string; onGenerate: () => void; onSave: (input: { slug: string; metaTitle: string; metaDescription: string }) => void; loading: boolean }) {
  const [slugValue, setSlugValue] = useState(slug || "");
  const [titleValue, setTitleValue] = useState(metaTitle || "");
  const [descriptionValue, setDescriptionValue] = useState(metaDescription || "");
  return <Card><CardHeader className="border-b border-zinc-100"><div className="flex items-center justify-between"><CardTitle className="text-lg">SEO metadata</CardTitle><Button variant="outline" size="sm" onClick={onGenerate} disabled={loading}><RefreshCw /> Generate</Button></div></CardHeader><CardContent className="space-y-4 pt-5"><div className="space-y-2"><Label htmlFor="slug">URL slug</Label><Input id="slug" value={slugValue} onChange={(event) => setSlugValue(event.target.value)} placeholder="primary-keyword-slug" /><p className="text-xs text-zinc-400">{slugValue.length} characters · lowercase and hyphen-separated</p></div><div className="space-y-2"><Label htmlFor="metaTitle">Meta title</Label><Input id="metaTitle" value={titleValue} onChange={(event) => setTitleValue(event.target.value)} /><p className="text-right text-xs text-zinc-400">{titleValue.length} / 60 preferred</p></div><div className="space-y-2"><Label htmlFor="metaDescription">Meta description</Label><Textarea id="metaDescription" value={descriptionValue} onChange={(event) => setDescriptionValue(event.target.value)} /><p className="text-right text-xs text-zinc-400">{descriptionValue.length} / 160 preferred</p></div><Button onClick={() => onSave({ slug: slugValue, metaTitle: titleValue, metaDescription: descriptionValue })} disabled={loading}><Save /> Save metadata</Button></CardContent></Card>;
}
