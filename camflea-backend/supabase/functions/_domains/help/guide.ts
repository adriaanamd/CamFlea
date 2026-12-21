export const HELP_GUIDE: readonly [string, string][] = [
  [
    "register signup sign up email",
    "Choose Create account, enter your name and campus email, and review the three agreements. Check your school inbox for a confirmation link.",
  ],
  [
    "forgot password login reset",
    "Choose Forgot password on the sign-in page. Open the email link and enter your new password twice.",
  ],
  [
    "search find category filters price sort",
    "Search by item, category or meeting place on Browse. Use the filters for condition and category, or sort by price.",
  ],
  [
    "purchase buy reserve cart",
    "Open the item, choose Purchase and add it to your cart. Open My transactions and choose Request to buy. The seller must accept.",
  ],
  [
    "pay payments pickup meet campus",
    "Arrange a public campus meet-up in Messages. Inspect the item before paying. CamFlea does not process payments.",
  ],
  [
    "message contact chat seller photo",
    "Choose Message seller on the listing. In Messages, open the conversation and use Attach photo for a JPEG, PNG or WebP up to 5 MB.",
  ],
  [
    "post sell new listing",
    "Choose Post an item, enter the details, price and meet-up place, then add up to five photos and submit.",
  ],
  [
    "edit change delete remove listing",
    "Open Profile and find My listings. Available items have Edit and Remove controls.",
  ],
  [
    "sold complete received sale",
    "Once the buyer marks the item received, the seller can complete the sale in My transactions.",
  ],
  [
    "rating stars feedback review",
    "After a sale is complete, the buyer can leave a rating and public comment in My transactions.",
  ],
  [
    "cancel transaction",
    "Open My transactions and choose Cancel on an active transaction. You can include a reason before confirming.",
  ],
  [
    "report scam suspicious fraud",
    "Choose Report listing on the item, describe the issue and submit it for staff review.",
  ],
  [
    "food prohibited rules violations",
    "Selling food is against the campus rules. Review Rules and Regulations in the sign-up form for the full list of violations.",
  ],
];

export const HELP_FALLBACK_ANSWER =
  "I couldn't match that question. Try asking about listings, buying, messages or reports.";

export function matchHelpTopicIndex(question: string): number {
  const words = new Set(question.toLowerCase().match(/[a-z]{3,}/g) ?? []);
  let index = -1;
  let best = 0;
  HELP_GUIDE.forEach(([tags], i) => {
    const score = tags.split(" ").filter((word) => words.has(word)).length;
    if (score > best) {
      index = i;
      best = score;
    }
  });
  return index;
}
