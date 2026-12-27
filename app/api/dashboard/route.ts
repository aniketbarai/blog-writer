import { Types } from "mongoose";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db/mongodb";
import { Blog } from "@/models/Blog";
import { apiErrorResponse, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    await connectDB();
    const userObjectId = new Types.ObjectId(user.id);
    const [totalBlogs, completedBlogs, draftBlogs, words, recentBlogs] = await Promise.all([
      Blog.countDocuments({ userId: userObjectId }),
      Blog.countDocuments({ userId: userObjectId, status: "completed" }),
      Blog.countDocuments({ userId: userObjectId, status: { $in: ["draft", "in-progress", "awaiting-approval", "failed"] } }),
      Blog.aggregate<{ total: number }>([
        { $match: { userId: userObjectId } },
        { $group: { _id: null, total: { $sum: "$wordCount" } } },
      ]),
      Blog.find({ userId: userObjectId }).sort({ updatedAt: -1 }).limit(5).lean(),
    ]);
    return ok({
      stats: {
        totalBlogs,
        completedBlogs,
        draftBlogs,
        wordsGenerated: words[0]?.total || 0,
      },
      recentBlogs: recentBlogs.map((blog) => ({
        id: blog._id.toString(),
        title: blog.title,
        primaryKeyword: blog.primaryKeywords[0],
        wordCount: blog.wordCount,
        workflowStage: blog.workflowStage,
        status: blog.status,
        updatedAt: blog.updatedAt,
      })),
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
