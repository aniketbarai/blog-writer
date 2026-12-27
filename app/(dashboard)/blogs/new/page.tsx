import { PageHeader } from "@/components/layout/page-header";
import { BlogForm } from "@/components/blog/blog-form";

export default function NewBlogPage() {
  return <div><PageHeader title="Create a new blog" description="Start with your goals. BlogWriter will guide you through each approval-based stage." /><BlogForm /></div>;
}
