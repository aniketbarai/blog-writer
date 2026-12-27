import { requireUser } from "@/lib/auth";
import { patchArticle } from "@/lib/blogs/article-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { articlePatchSchema } from "@/lib/validations/blog";
import { apiErrorResponse, ok, readJson } from "@/lib/api";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const input = await readJson(request, articlePatchSchema);
    const blog = await patchArticle(id, user, input.articleHtml);
    return ok(serializeBlog(blog));
  } catch (error) { return apiErrorResponse(error); }
}
