import { model, models, Schema, type Model, type Types } from "mongoose";

export interface IGenerationJob {
  userId: Types.ObjectId;
  blogId: Types.ObjectId;
  generationStage: string;
  idempotencyKey: string;
  status: "queued" | "processing" | "completed" | "failed";
  payload?: Record<string, unknown>;
  result?: Record<string, unknown>;
  errorMessage?: string;
  attempts: number;
  availableAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const GenerationJobSchema = new Schema<IGenerationJob>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    blogId: { type: Schema.Types.ObjectId, ref: "Blog", required: true, index: true },
    generationStage: { type: String, required: true },
    idempotencyKey: { type: String, required: true },
    status: { type: String, enum: ["queued", "processing", "completed", "failed"], default: "queued", index: true },
    payload: Schema.Types.Mixed,
    result: Schema.Types.Mixed,
    errorMessage: String,
    attempts: { type: Number, default: 0 },
    availableAt: { type: Date, default: Date.now, index: true },
    startedAt: Date,
    completedAt: Date,
  },
  { timestamps: true },
);

GenerationJobSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });
GenerationJobSchema.index({ status: 1, availableAt: 1 });
GenerationJobSchema.index({ blogId: 1, createdAt: -1 });

export const GenerationJob = (models.GenerationJob as Model<IGenerationJob>) || model<IGenerationJob>("GenerationJob", GenerationJobSchema);
