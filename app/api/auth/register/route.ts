import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db/mongodb";
import { User } from "@/models/User";
import { registerSchema } from "@/lib/validations/auth";
import { apiErrorResponse, ok, readJson } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

export async function POST(request: Request) {
  try {
    const input = await readJson(request, registerSchema);
    await connectDB();
    const existing = await User.findOne({ email: input.email }).lean();
    if (existing) throw new ApiError(409, "An account with this email already exists", "EMAIL_EXISTS");
    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await User.create({ name: input.name, email: input.email, passwordHash });
    return ok({ id: user._id.toString(), name: user.name, email: user.email }, 201);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
