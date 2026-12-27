import { WorkflowWorkspace } from "@/components/blog/workflow-workspace";

export default async function BlogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WorkflowWorkspace id={id} />;
}
