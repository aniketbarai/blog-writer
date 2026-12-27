import { requireUser } from "@/lib/auth";
import { validateLinks } from "@/lib/blogs/link-service";
import { apiErrorResponse, ok } from "@/lib/api";

export const maxDuration = 60;

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    return ok(await validateLinks(id, user));
  } catch (error) { return apiErrorResponse(error); }
}
