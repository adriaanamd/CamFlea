import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { answerHelpQuestion } from "../_domains/help/service.ts";

export type HelpAnswerDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
  getApiKey?(): string | undefined;
};

const defaultDeps: HelpAnswerDeps = {
  getAuthContext,
  getApiKey: () => Deno.env.get("GROQ_API_KEY"),
};

export function createHelpAnswerHandler(deps: HelpAnswerDeps = defaultDeps) {
  return createEndpoint(["POST"], "help-answer", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return await answerHelpQuestion(ctx, body, { apiKey: deps.getApiKey?.() });
  });
}
