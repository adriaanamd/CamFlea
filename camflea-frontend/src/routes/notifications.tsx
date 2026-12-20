import { createFileRoute } from "@tanstack/react-router";
import { useMarketplaceScreen } from "@/app/session/use-marketplace-screen";
import { NotificationsPage } from "@/pages/notifications";

function NotificationsRoute() {
  const screen = useMarketplaceScreen();
  return <NotificationsPage screen={screen} />;
}

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications · CamFlea" },
      {
        name: "description",
        content: "See the latest updates about CamFlea listings and transactions.",
      },
      { property: "og:title", content: "Notifications · CamFlea" },
      { property: "og:description", content: "The latest updates from your CamFlea marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotificationsRoute,
});
