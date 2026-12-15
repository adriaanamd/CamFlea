import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/features/legal/legal-page";

export const Route = createFileRoute("/rules")({
  head: () => ({ meta: [{ title: "Rules and Regulations · CamFlea" }] }),
  component: () => <LegalPage document="rules" />,
});
