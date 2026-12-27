import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db/mongodb";
import { GenerationJob } from "@/models/GenerationJob";
import { apiErrorResponse, ok } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    await connectDB();
    const job = await GenerationJob.findOne({ _id: id, userId: user.id }).lean();
    if (!job) throw new ApiError(404, "Generation job not found", "NOT_FOUND");
    return ok({ ...job, id: job._id.toString(), _id: undefined, __v: undefined, userId: undefined });
  } catch (error) { return apiErrorResponse(error); }
}
