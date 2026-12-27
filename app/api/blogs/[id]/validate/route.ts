import { requireUser } from "@/lib/auth";
import { validateBlog } from "@/lib/blogs/validation-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { apiErrorResponse, ok } from "@/lib/api";

export const maxDuration = 60;

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const result = await validateBlog(id, user);
    return ok({ blog: serializeBlog(result.blog), report: result.report, urlVerification: result.urlVerification });
  } catch (error) { return apiErrorResponse(error); }
}
