import { requireUser } from "@/lib/auth";
import { generateOutline } from "@/lib/blogs/outline-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { apiErrorResponse, ok } from "@/lib/api";

export const maxDuration = 60;

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const result = await generateOutline(id, user);
    return ok({ blog: serializeBlog(result.blog), headings: result.headings });
  } catch (error) { return apiErrorResponse(error); }
}
