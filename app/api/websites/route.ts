import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db/mongodb";
import { Website } from "@/models/Website";
import { apiErrorResponse, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    await connectDB();
    const websites = await Website.find({ userId: user.id }).sort({ updatedAt: -1 }).lean();
    return ok(websites.map((website) => ({ ...website, id: website._id.toString(), userId: undefined, _id: undefined, __v: undefined })));
  } catch (error) { return apiErrorResponse(error); }
}
