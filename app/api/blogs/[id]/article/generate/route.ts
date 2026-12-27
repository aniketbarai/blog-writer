import { Types } from "mongoose";
import { requireUser } from "@/lib/auth";
import { generateArticle } from "@/lib/blogs/article-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { withIdempotency } from "@/lib/blogs/idempotency";
import { getOwnedBlog } from "@/lib/blogs/blog-service";
import { apiErrorResponse, ok } from "@/lib/api";

export const maxDuration = 300;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const operation = async () => {
      const result = await generateArticle(id, user);
      return { blog: serializeBlog(result.blog), wordCount: result.wordCount, keywordCounts: result.keywordCounts, warnings: result.warnings } as unknown as Record<string, unknown>;
    };
    const blog = await getOwnedBlog(id, user.id);
    const data = await withIdempotency({ userId: new Types.ObjectId(user.id), blogId: blog._id, stage: "article", key: request.headers.get("idempotency-key"), operation });
    return ok(data);
  } catch (error) { return apiErrorResponse(error); }
}
