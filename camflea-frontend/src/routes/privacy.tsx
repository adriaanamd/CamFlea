import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/pages/legal";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy · CamFlea" }] }),
  component: () => <LegalPage document="privacypolicy" />,
});
