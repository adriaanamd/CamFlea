import { createFileRoute } from "@tanstack/react-router";
import { AdminApiDocs } from "@/pages/admin";

export const Route = createFileRoute("/admin/api-docs")({
  component: () => <AdminApiDocs />,
});
