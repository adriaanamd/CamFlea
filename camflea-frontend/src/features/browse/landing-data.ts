import type { Tables } from "@/integrations/supabase/types";
import { camfleaApi } from "@/lib/camflea-api";
import { LISTING_CATEGORIES } from "@/lib/domain/listings";
import {
  BookOpen,
  Laptop,
  MapPin,
  MessageCircle,
  Music,
  Package,
  PackageCheck,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trophy,
} from "lucide-react";

export type LandingListing = Tables<"marketplace_listings">;

type CategoryTone = "books" | "clothes" | "gadgets" | "sports" | "crafted" | "other";

export const CATEGORY_META: Record<
  (typeof LISTING_CATEGORIES)[number],
  {
    icon: typeof BookOpen;
    shortName: string;
    blurb: string;
    tone: CategoryTone;
  }
> = {
  "Books & School Supplies": {
    icon: BookOpen,
    shortName: "Books & Supplies",
    blurb: "Textbooks, scientific calculators, lab coats & drafting kits",
    tone: "books",
  },
  "Clothes & Accessories": {
    icon: Shirt,
    shortName: "Clothes & Apparel",
    blurb: "Campus jackets, everyday totes, sneakers & accessories",
    tone: "clothes",
  },
  "Gadgets & Electronics": {
    icon: Laptop,
    shortName: "Gadgets & Tech",
    blurb: "Keyboards, headphones, study lamps, hubs & power banks",
    tone: "gadgets",
  },
  "Sports & Outdoors": {
    icon: Trophy,
    shortName: "Sports & Outdoors",
    blurb: "Badminton rackets, yoga mats, basketballs & tumblers",
    tone: "sports",
  },
  "Crafted & Collectibles": {
    icon: Sparkles,
    shortName: "Crafted & Collectibles",
    blurb: "Student-made crochet, art prints, enamel pins & ceramics",
    tone: "crafted",
  },
  "Instruments & Recreation": {
    icon: Music,
    shortName: "Instruments & Recreation",
    blurb: "Guitars, keyboards, board games & hobby supplies",
    tone: "crafted",
  },
  Other: {
    icon: Package,
    shortName: "Dorm & Essentials",
    blurb: "Desk mirrors, storage crates, electric kettles & fans",
    tone: "other",
  },
};

export function getCategoryMeta(category: string) {
  const match = LISTING_CATEGORIES.find(
    (item) => item.toLowerCase() === category.trim().toLowerCase(),
  );
  return match ? CATEGORY_META[match] : CATEGORY_META.Other;
}

export function splitDemoTitle(title: string): { isDemo: boolean; cleanTitle: string } {
  const match = title.match(/^\[DEMO DATA\]\s*(.+)$/i);
  if (!match) return { isDemo: false, cleanTitle: title };
  return { isDemo: true, cleanTitle: match[1] ?? "" };
}

export function cleanDemoDescription(description: string): string {
  return description.replace(/^\[DEMO DATA\]\s*/i, "");
}

export const TRENDING_SEARCHES = [
  "Calculator",
  "Textbook",
  "Keyboard",
  "Jacket",
  "Main Library",
  "Lab coat",
] as const;

export const features = [
  {
    icon: ShoppingBag,
    title: "Buy and sell nearby",
    copy: "Find textbooks, gadgets, clothes and more from students on your campus.",
  },
  {
    icon: MessageCircle,
    title: "Chat before you meet",
    copy: "Message sellers, agree on a price, and pick a public meet-up spot.",
  },
  {
    icon: ShieldCheck,
    title: "Students only",
    copy: "Every member signs in, so you always know you're trading within the community.",
  },
] as const;

export const transactionSteps = [
  {
    step: "01",
    icon: ShoppingCart,
    title: "Add to cart & request",
    copy: "Spot a deal in the catalog and send a purchase request to reserve the listing.",
  },
  {
    step: "02",
    icon: MessageCircle,
    title: "Chat & confirm meet-up",
    copy: "Message the student seller directly on the listing thread to pick a campus time and spot.",
  },
  {
    step: "03",
    icon: MapPin,
    title: "Inspect on campus",
    copy: "Meet at a busy campus landmark like the Main Library lobby or Student Union entrance.",
  },
  {
    step: "04",
    icon: PackageCheck,
    title: "Complete the hand-off",
    copy: "Mark the item as received and complete the transaction with a preserved price snapshot.",
  },
] as const;

export async function loadLandingListings(): Promise<LandingListing[]> {
  return camfleaApi.landingListings();
}
