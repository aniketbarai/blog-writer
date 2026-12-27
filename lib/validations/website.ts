import { z } from "zod";
import { httpUrlSchema } from "./common";

export const websiteAnalyzeSchema = z.object({ websiteUrl: httpUrlSchema });
export const websitePatchSchema = z.object({ websiteUrl: httpUrlSchema.optional() }).strict();
