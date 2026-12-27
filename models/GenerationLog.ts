import { model, models, Schema, type Model, type Types } from "mongoose";

export interface IGenerationLog {
  userId: Types.ObjectId;
  blogId: Types.ObjectId;
  generationStage: string;
  model?: string;
  inputSummary?: string;
  outputSummary?: string;
  tokenUsage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number };
  estimatedCost?: number;
  status: "success" | "failed" | "pending";
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const GenerationLogSchema = new Schema<IGenerationLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    blogId: { type: Schema.Types.ObjectId, ref: "Blog", required: true, index: true },
    generationStage: { type: String, required: true, index: true },
    model: String,
    inputSummary: String,
    outputSummary: String,
    tokenUsage: { type: Schema.Types.Mixed },
    estimatedCost: Number,
    status: { type: String, enum: ["success", "failed", "pending"], default: "pending", index: true },
    errorMessage: String,
  },
  { timestamps: true },
);

GenerationLogSchema.index({ userId: 1, blogId: 1, createdAt: -1 });
GenerationLogSchema.index({ blogId: 1, createdAt: -1 });

export const GenerationLog = (models.GenerationLog as Model<IGenerationLog>) || model<IGenerationLog>("GenerationLog", GenerationLogSchema);
