import { createFileRoute } from "@tanstack/react-router";

import { BrowsePage } from "@/features/browse/browse-page";
import { CamFleaPageShell } from "@/components/camflea-page-shell";
import { camfleaApi } from "@/lib/camflea-api";

async function loadBrowseListings() {
  return camfleaApi.browseListings();
}

export const Route = createFileRoute("/browse")({
  head: () => ({
    meta: [
      { title: "CamFlea — Campus Marketplace" },
      {
        name: "description",
        content: "Browse, buy, and sell campus finds with the CamFlea student community.",
      },
      { property: "og:title", content: "CamFlea — Campus Marketplace" },
      {
        property: "og:description",
        content: "Browse, buy, and sell campus finds with the CamFlea student community.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <CamFleaPageShell>
      <BrowsePage loadListings={loadBrowseListings} />
    </CamFleaPageShell>
  ),
});
