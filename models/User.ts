import { model, models, Schema, type Model } from "mongoose";

export interface IUser {
  name: string;
  email: string;
  passwordHash?: string;
  providerId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, select: false },
    providerId: { type: String, select: false },
  },
  { timestamps: true },
);

UserSchema.index({ email: 1 }, { unique: true });

export const User = (models.User as Model<IUser>) || model<IUser>("User", UserSchema);
