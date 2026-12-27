"use client";

import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { useState } from "react";
import { Plus, Trash2, ArrowRight, Globe2, Sparkles } from "lucide-react";
import { blogInputSchema } from "@/lib/validations/blog";
import { apiRequest } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type FormValues = z.infer<typeof blogInputSchema>;
type BlogResponse = { id: string };

export function BlogForm({ blogId, initialValues }: { blogId?: string; initialValues?: FormValues }) {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(blogInputSchema),
    defaultValues: initialValues || { title: "", websiteUrl: "", primaryKeywords: [{ keyword: "", requiredCount: 1 }], commercialKeywords: [], additionalInstructions: "" },
  });
  const primary = useFieldArray({ control, name: "primaryKeywords" });
  const commercial = useFieldArray({ control, name: "commercialKeywords" });

  async function onSubmit(values: FormValues) {
    setServerError("");
    const all = [...values.primaryKeywords, ...values.commercialKeywords].map((item) => item.keyword.trim().toLocaleLowerCase());
    if (new Set(all).size !== all.length) { setServerError("Each keyword can only be added once."); return; }
    try {
      const result = await apiRequest<BlogResponse>(blogId ? `/api/blogs/${blogId}` : "/api/blogs", { method: blogId ? "PATCH" : "POST", body: JSON.stringify(values) });
      router.push(`/blogs/${result.id}`);
    } catch (error) { setServerError(error instanceof Error ? error.message : "Unable to create the blog"); }
  }

  const renderKeywordRows = (kind: "primaryKeywords" | "commercialKeywords") => {
    const fieldArray = kind === "primaryKeywords" ? primary : commercial;
    return <div className="space-y-3">
      {fieldArray.fields.map((field, index) => <div key={field.id} className="grid gap-2 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3 sm:grid-cols-[1fr_110px_36px] sm:items-end">
        <div className="space-y-1.5"><Label htmlFor={`${kind}-${index}-keyword`}>Keyword</Label><Input id={`${kind}-${index}-keyword`} placeholder={kind === "primaryKeywords" ? "e.g. AI in web development" : "e.g. AI development company"} {...register(`${kind}.${index}.keyword`)} /></div>
        <div className="space-y-1.5"><Label htmlFor={`${kind}-${index}-count`}>Frequency</Label><Input id={`${kind}-${index}-count`} type="number" min={0} max={100} {...register(`${kind}.${index}.requiredCount`, { valueAsNumber: true })} /></div>
        <Button type="button" variant="ghost" size="icon" className="text-zinc-400 hover:text-red-600" onClick={() => fieldArray.remove(index)} aria-label="Remove keyword" disabled={kind === "primaryKeywords" && fieldArray.fields.length === 1}><Trash2 /></Button>
      </div>)}
      <Button type="button" variant="outline" size="sm" onClick={() => fieldArray.append({ keyword: "", requiredCount: 1 })}><Plus /> Add {kind === "primaryKeywords" ? "primary" : "commercial"} keyword</Button>
    </div>;
  };

  return <Card className="max-w-4xl">
    <CardHeader className="border-b border-zinc-100"><div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-zinc-400" /><CardTitle>Blog information</CardTitle></div><CardDescription>Set the brief and exact SEO requirements. You can review every generated stage before it moves forward.</CardDescription></CardHeader>
    <CardContent className="pt-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-7">
        <div className="space-y-2"><Label htmlFor="title">Blog title *</Label><Input id="title" placeholder="A clear, specific topic for your article" {...register("title")} />{errors.title && <p className="text-xs text-red-600">{errors.title.message}</p>}</div>
        <div className="space-y-2"><Label htmlFor="websiteUrl">Website URL *</Label><div className="relative"><Globe2 className="absolute left-3 top-3 h-4 w-4 text-zinc-400" /><Input id="websiteUrl" type="url" className="pl-9" placeholder="https://yourwebsite.com" {...register("websiteUrl")} /></div><p className="text-xs text-zinc-400">We’ll use public pages to discover relevant internal links and business context.</p>{errors.websiteUrl && <p className="text-xs text-red-600">{errors.websiteUrl.message}</p>}</div>
        <div className="space-y-3"><div><Label>Primary keywords *</Label><p className="mt-1 text-xs text-zinc-400">The main topics this article should rank for. Set an exact frequency for each.</p></div>{renderKeywordRows("primaryKeywords")}{errors.primaryKeywords && <p className="text-xs text-red-600">{errors.primaryKeywords.message}</p>}</div>
        <div className="space-y-3"><div><Label>Commercial keywords</Label><p className="mt-1 text-xs text-zinc-400">Optional service or product phrases with commercial intent.</p></div>{renderKeywordRows("commercialKeywords")}</div>
        <div className="space-y-2"><Label htmlFor="additionalInstructions">Additional instructions</Label><Textarea id="additionalInstructions" placeholder="Tone, audience, examples, or anything else the writer should know" {...register("additionalInstructions")} /></div>
        {serverError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{serverError}</p>}
        <div className="flex justify-end border-t border-zinc-100 pt-5"><Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? "Creating workspace…" : <>Create blog workspace <ArrowRight /></>}</Button></div>
      </form>
    </CardContent>
  </Card>;
}
