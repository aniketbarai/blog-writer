import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db/mongodb";
import { GenerationLog } from "@/models/GenerationLog";
import { apiErrorResponse, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    await connectDB();
    const logs = await GenerationLog.find({ userId: user.id }).sort({ createdAt: -1 }).limit(200).lean();
    return ok(logs.map((log) => ({ ...log, id: log._id.toString(), userId: undefined, blogId: log.blogId.toString(), _id: undefined, __v: undefined })));
  } catch (error) { return apiErrorResponse(error); }
}
