import { TransactionsPage } from "@/features/transactions/transactions-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/transactions")({
  head: () => ({
    meta: [
      { title: "My transactions · CamFlea" },
      {
        name: "description",
        content: "Track your CamFlea cart, purchases, and completed campus hand-offs.",
      },
      { property: "og:title", content: "My transactions · CamFlea" },
      {
        property: "og:description",
        content: "Follow every CamFlea purchase from request to hand-off.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TransactionsPage,
});
