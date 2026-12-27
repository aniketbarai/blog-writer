"use client";

import { useCallback, useEffect, useState } from "react";
import type { z } from "zod";
import { apiRequest } from "@/lib/client-api";
import type { blogInputSchema } from "@/lib/validations/blog";
import type { BlogDocument } from "@/types/blog";
import { BlogForm } from "./blog-form";
import { Card, CardContent } from "@/components/ui/card";

type FormValues = z.infer<typeof blogInputSchema>;
type BlogData = BlogDocument & { id: string; website?: { websiteUrl: string } | null };

export function EditBlogForm({ id }: { id: string }) {
  const [initialValues, setInitialValues] = useState<FormValues | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      const blog = await apiRequest<BlogData>(`/api/blogs/${id}`);
      setInitialValues({
        title: blog.title,
        websiteUrl: blog.website?.websiteUrl || "",
        primaryKeywords: blog.primaryKeywords.map((keyword) => ({ keyword, requiredCount: blog.keywordRequirements.find((item) => item.keyword === keyword && item.category === "primary")?.requiredCount ?? 1 })),
        commercialKeywords: blog.commercialKeywords.map((keyword) => ({ keyword, requiredCount: blog.keywordRequirements.find((item) => item.keyword === keyword && item.category === "commercial")?.requiredCount ?? 1 })),
        additionalInstructions: blog.additionalInstructions || "",
      });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load the brief"); }
  }, [id]);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);
  if (error) return <Card><CardContent className="p-6 text-sm text-red-600">{error}</CardContent></Card>;
  if (!initialValues) return <Card><CardContent className="p-6 text-sm text-zinc-500">Loading blog brief…</CardContent></Card>;
  return <BlogForm blogId={id} initialValues={initialValues} />;
}
