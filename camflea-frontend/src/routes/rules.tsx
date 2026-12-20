import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/pages/legal";

export const Route = createFileRoute("/rules")({
  head: () => ({ meta: [{ title: "Rules and Regulations · CamFlea" }] }),
  component: () => <LegalPage document="rules" />,
});
