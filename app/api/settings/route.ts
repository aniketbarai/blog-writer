import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db/mongodb";
import { User } from "@/models/User";
import { apiErrorResponse, ok, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireUser();
    await connectDB();
    const user = await User.findById(auth.id).lean();
    if (!user) return ok(null);
    return ok({ user: { id: user._id.toString(), name: user.name, email: user.email }, configuration: { mongodb: !!process.env.MONGODB_URI, openRouter: !!process.env.OPENROUTER_API_KEY, nextAuth: !!process.env.NEXTAUTH_SECRET } });
  } catch (error) { return apiErrorResponse(error); }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireUser();
    const input = await readJson(request, z.object({ name: z.string().trim().min(2).max(100) }));
    await connectDB();
    const user = await User.findByIdAndUpdate(auth.id, { name: input.name }, { new: true }).lean();
    if (!user) return ok(null);
    return ok({ id: user._id.toString(), name: user.name, email: user.email });
  } catch (error) { return apiErrorResponse(error); }
}
