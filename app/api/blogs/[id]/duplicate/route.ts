import { requireUser } from "@/lib/auth";
import { duplicateOwnedBlog } from "@/lib/blogs/blog-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { apiErrorResponse, ok } from "@/lib/api";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const blog = await duplicateOwnedBlog(id, user);
    return ok(serializeBlog(blog), 201);
  } catch (error) { return apiErrorResponse(error); }
}
