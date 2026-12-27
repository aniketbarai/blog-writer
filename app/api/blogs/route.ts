import { requireUser } from "@/lib/auth";
import { createBlog, listBlogs } from "@/lib/blogs/blog-service";
import { serializeBlog } from "@/lib/blogs/serializer";
import { blogInputSchema } from "@/lib/validations/blog";
import { apiErrorResponse, ok, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const url = new URL(request.url);
    const blogs = await listBlogs(user.id, { search: url.searchParams.get("search") || undefined, status: url.searchParams.get("status") || undefined });
    return ok(blogs.map(serializeBlog));
  } catch (error) { return apiErrorResponse(error); }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await readJson(request, blogInputSchema);
    const blog = await createBlog(user, input);
    return ok(serializeBlog(blog), 201);
  } catch (error) { return apiErrorResponse(error); }
}
