import { invokeFunction } from "@/shared/api/transport";

export function askHelp(question: string, useAI: boolean): Promise<{ answer: string }> {
  return invokeFunction<{ answer: string }>("help-answer", {
    method: "POST",
    body: { question, useAI },
  });
}
