import { requireUser } from "@/lib/auth";
import { approveOutline } from "@/lib/blogs/outline-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { outlineApproveSchema } from "@/lib/validations/blog";
import { apiErrorResponse, ok, readJson } from "@/lib/api";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const input = await readJson(request, outlineApproveSchema);
    const blog = await approveOutline(id, user, input.headings);
    return ok(serializeBlog(blog));
  } catch (error) { return apiErrorResponse(error); }
}
