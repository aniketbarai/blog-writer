import { requireUser } from "@/lib/auth";
import { patchCTA } from "@/lib/blogs/article-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { ctaPatchSchema } from "@/lib/validations/blog";
import { apiErrorResponse, ok, readJson } from "@/lib/api";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const input = await readJson(request, ctaPatchSchema);
    const blog = await patchCTA(id, user, input.text);
    return ok(serializeBlog(blog));
  } catch (error) { return apiErrorResponse(error); }
}
