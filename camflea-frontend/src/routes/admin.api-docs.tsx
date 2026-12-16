import { createFileRoute } from "@tanstack/react-router";
import { AdminApiDocs } from "@/features/admin/api-docs/admin-api-docs";

export const Route = createFileRoute("/admin/api-docs")({
  component: () => <AdminApiDocs />,
});
