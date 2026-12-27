import { PageHeader } from "@/components/layout/page-header";
import { EditBlogForm } from "@/components/blog/edit-blog-form";

export default async function EditBlogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <div><PageHeader title="Edit blog brief" description="Update the saved inputs. Approved downstream content will be invalidated when the brief changes." /><EditBlogForm id={id} /></div>;
}
