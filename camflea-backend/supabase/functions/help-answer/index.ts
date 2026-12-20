import { getAuthContext, requireUser } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, str } from "../_shared/validation.ts";

const guide = [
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

Deno.serve(createEndpoint(["POST"], "help-answer", async (req) => {
  const ctx = await getAuthContext(req);
  requireUser(ctx);
  const body = await parseJsonBody(req);
  const question = str(body, "question", 400);
  const words = new Set(question.toLowerCase().match(/[a-z]{3,}/g) ?? []);
  let index = -1, best = 0;
  guide.forEach(([tags], i) => {
    const score = tags.split(" ").filter((word) => words.has(word)).length;
    if (score > best) {
      index = i;
      best = score;
    }
  });
  const key = Deno.env.get("GROQ_API_KEY");
  if (key && body["useAI"] === true) {
    try {
      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + key,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(2500),
          body: JSON.stringify({
            model: "openai/gpt-oss-120b",
            max_completion_tokens: 512,
            messages: [
              {
                role: "system",
                content:
                  "Return only the integer index of the best matching help topic, or -1 if unrelated. " +
                  guide.map(([tags], i) => i + ". " + tags).join("\n"),
              },
              { role: "user", content: question },
            ],
          }),
        },
      );
      if (response.ok) {
        const result = (await response.json()).choices?.[0]?.message?.content
          ?.trim();
        if (
          /^-?\d+$/.test(result) && Number(result) >= -1 &&
          Number(result) < guide.length
        ) index = Number(result);
      }
    } catch { /* Local help remains available. */ }
  }
  return {
    answer: guide[index]?.[1] ??
      "I couldn't match that question. Try asking about listings, buying, messages or reports.",
  };
}));
