import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/pages/legal";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms and Conditions · CamFlea" }] }),
  component: () => <LegalPage document="terms" />,
});
