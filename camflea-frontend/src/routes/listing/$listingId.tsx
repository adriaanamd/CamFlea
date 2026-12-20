import { ListingPage } from "@/pages/listing";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/listing/$listingId")({ component: ListingRoute });

function ListingRoute() {
  const { listingId } = Route.useParams();
  return <ListingPage listingId={listingId} />;
}
