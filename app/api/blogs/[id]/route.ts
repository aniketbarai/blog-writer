import { requireUser } from "@/lib/auth";
import { deleteOwnedBlog, getOwnedBlog, updateBlogInfo } from "@/lib/blogs/blog-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { blogPatchSchema } from "@/lib/validations/blog";
import { objectIdSchema } from "@/lib/validations/common";
import { Website } from "@/models/Website";
import { apiErrorResponse, ok, readJson } from "@/lib/api";

 type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    objectIdSchema.parse(id);
    const blog = await getOwnedBlog(id, user.id);
    const website = await Website.findOne({ _id: blog.websiteId, userId: user.id }).lean();
    return ok({ ...serializeBlog(blog), website: website ? { ...website, id: website._id.toString(), _id: undefined, __v: undefined, userId: undefined } : null });
  } catch (error) { return apiErrorResponse(error); }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const input = await readJson(request, blogPatchSchema);
    const blog = await updateBlogInfo(id, user, input);
    return ok(serializeBlog(blog));
  } catch (error) { return apiErrorResponse(error); }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    await deleteOwnedBlog(id, user);
    return ok({ deleted: true });
  } catch (error) { return apiErrorResponse(error); }
}
