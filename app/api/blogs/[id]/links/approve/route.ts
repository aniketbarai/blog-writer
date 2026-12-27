import { requireUser } from "@/lib/auth";
import { approveLink } from "@/lib/blogs/link-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { linkApproveSchema } from "@/lib/validations/blog";
import { apiErrorResponse, ok, readJson } from "@/lib/api";

export const maxDuration = 60;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const input = await readJson(request, linkApproveSchema);
    return ok(serializeBlog(await approveLink(id, user, input)));
  } catch (error) { return apiErrorResponse(error); }
}
