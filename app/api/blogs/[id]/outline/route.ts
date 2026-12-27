import { requireUser } from "@/lib/auth";
import { updateOutline } from "@/lib/blogs/outline-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { outlineUpdateSchema } from "@/lib/validations/blog";
import { apiErrorResponse, ok, readJson } from "@/lib/api";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const input = await readJson(request, outlineUpdateSchema);
    const blog = await updateOutline(id, user, input.headings);
    return ok(serializeBlog(blog));
  } catch (error) { return apiErrorResponse(error); }
}
