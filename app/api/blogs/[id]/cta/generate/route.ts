import { requireUser } from "@/lib/auth";
import { generateCTA } from "@/lib/blogs/article-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { apiErrorResponse, ok } from "@/lib/api";

export const maxDuration = 60;

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const blog = await generateCTA(id, user);
    return ok(serializeBlog(blog));
  } catch (error) { return apiErrorResponse(error); }
}
