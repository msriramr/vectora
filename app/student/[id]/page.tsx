import { StudentWorkspace } from "@/components/modules/student-workspace";

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StudentWorkspace studentId={id} />;
}
