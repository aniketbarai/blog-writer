import { requireUser } from "@/lib/auth";
import { processArticle } from "@/lib/blogs/processing-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { apiErrorResponse, ok } from "@/lib/api";

export const maxDuration = 300;

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const result = await processArticle(id, user, "proofread");
    return ok({ blog: serializeBlog(result.blog), warnings: result.warnings });
  } catch (error) { return apiErrorResponse(error); }
}
