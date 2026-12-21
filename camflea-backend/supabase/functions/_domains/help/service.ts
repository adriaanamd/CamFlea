import { type AuthContext, requireUser } from "../../_shared/security.ts";
import { type Body, str } from "../../_shared/validation.ts";
import { HELP_FALLBACK_ANSWER, HELP_GUIDE, matchHelpTopicIndex } from "./guide.ts";

export type HelpAnswerOptions = {
  apiKey?: string;
  fetchFn?: typeof fetch;
};

export async function answerHelpQuestion(
  ctx: AuthContext,
  body: Body,
  options: HelpAnswerOptions = {},
): Promise<{ answer: string }> {
  requireUser(ctx);
  const question = str(body, "question", 400);
  let index = matchHelpTopicIndex(question);

  const key = options.apiKey;
  if (key && body["useAI"] === true) {
    try {
      const response = await (options.fetchFn ?? fetch)(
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
                  HELP_GUIDE.map(([tags], i) => i + ". " + tags).join("\n"),
              },
              { role: "user", content: question },
            ],
          }),
        },
      );
      if (response.ok) {
        const result = (await response.json()).choices?.[0]?.message?.content?.trim();
        if (
          typeof result === "string" &&
          /^-?\d+$/.test(result) &&
          Number(result) >= -1 &&
          Number(result) < HELP_GUIDE.length
        ) {
          index = Number(result);
        }
      }
    } catch {
      // Local help guide remains available when optional AI lookup fails.
    }
  }

  return { answer: HELP_GUIDE[index]?.[1] ?? HELP_FALLBACK_ANSWER };
}
