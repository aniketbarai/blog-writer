import type { HydratedDocument, Types } from "mongoose";
import type { IBlog } from "@/models/Blog";

export function serializeBlog(blog: HydratedDocument<IBlog>) {
  const value = blog.toObject();
  return {
    ...value,
    id: value._id.toString(),
    userId: (value.userId as Types.ObjectId).toString(),
    websiteId: (value.websiteId as Types.ObjectId).toString(),
    _id: undefined,
    __v: undefined,
  };
}
