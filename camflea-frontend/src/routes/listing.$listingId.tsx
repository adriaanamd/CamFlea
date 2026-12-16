import { ListingPage } from "@/features/listings/listing-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/listing/$listingId")({ component: ListingRoute });

function ListingRoute() {
  const { listingId } = Route.useParams();
  return <ListingPage listingId={listingId} />;
}
