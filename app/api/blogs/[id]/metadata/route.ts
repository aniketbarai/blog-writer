import { requireUser } from "@/lib/auth";
import { patchMetadata } from "@/lib/blogs/metadata-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { metadataPatchSchema } from "@/lib/validations/blog";
import { apiErrorResponse, ok, readJson } from "@/lib/api";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const input = await readJson(request, metadataPatchSchema);
    return ok(serializeBlog(await patchMetadata(id, user, input)));
  } catch (error) { return apiErrorResponse(error); }
}
