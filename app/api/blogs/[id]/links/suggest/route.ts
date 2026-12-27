import { requireUser } from "@/lib/auth";
import { suggestLinks } from "@/lib/blogs/link-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { apiErrorResponse, ok } from "@/lib/api";

export const maxDuration = 120;

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    return ok(serializeBlog(await suggestLinks(id, user)));
  } catch (error) { return apiErrorResponse(error); }
}
