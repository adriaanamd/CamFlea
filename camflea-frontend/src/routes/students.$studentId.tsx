import { createFileRoute } from "@tanstack/react-router";
import { CamFleaPageShell } from "@/components/camflea-page-shell";
import { PublicStudentProfile } from "@/features/profiles/public-student-profile";

export const Route = createFileRoute("/students/$studentId")({
  component: StudentProfileRoute,
});

function StudentProfileRoute() {
  const { studentId } = Route.useParams();
  return (
    <CamFleaPageShell allowSignedOut>
      <PublicStudentProfile studentId={studentId} />
    </CamFleaPageShell>
  );
}
