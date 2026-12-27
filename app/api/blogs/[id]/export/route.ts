import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getOwnedBlog } from "@/lib/blogs/blog-service";
import { exportArticle } from "@/lib/exports/export-article";
import { exportSchema } from "@/lib/validations/blog";
import { apiErrorResponse, readJson } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const input = await readJson(request, exportSchema);
    const blog = await getOwnedBlog(id, user.id);
    if (!blog.articleHtml) throw new ApiError(409, "Generate an article before exporting", "PREREQUISITE_NOT_MET");
    const result = await exportArticle({ title: blog.title, articleHtml: blog.articleHtml, slug: blog.slug }, input.format);
    const filename = `${blog.slug || `blog-${id}`}.${result.extension}`;
    const body = typeof result.body === "string" ? result.body : new Uint8Array(result.body);
    return new NextResponse(body, { headers: { "Content-Type": result.contentType, "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" } });
  } catch (error) { return apiErrorResponse(error); }
}
