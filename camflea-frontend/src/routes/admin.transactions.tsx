import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboard } from "@/features/admin/workspace/admin-dashboard";

export const Route = createFileRoute("/admin/transactions")({
  component: () => <AdminDashboard tab="transactions" />,
});

