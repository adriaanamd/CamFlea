import {
  MapPin,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";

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
