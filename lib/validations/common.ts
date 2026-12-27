import { z } from "zod";

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid resource id");

export const httpUrlSchema = z.string().url().refine((value) => {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Only public HTTP and HTTPS URLs are supported");

export const keywordSchema = z.string().trim().min(1, "Keyword cannot be empty").max(160, "Keyword is too long");
