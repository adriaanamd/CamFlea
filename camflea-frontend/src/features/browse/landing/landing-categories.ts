import { LISTING_CATEGORIES } from "@/lib/domain/listings";
import { BookOpen, Laptop, Music, Package, Shirt, Sparkles, Trophy } from "lucide-react";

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
