import { createFileRoute } from "@tanstack/react-router";
import { PublicStudentProfile } from "@/pages/student-profile";

export const Route = createFileRoute("/students/$studentId")({
  component: StudentProfileRoute,
});

function StudentProfileRoute() {
  const { studentId } = Route.useParams();
  return <PublicStudentProfile studentId={studentId} />;
}
