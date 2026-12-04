export const AI_ASSISTANT_OPEN_EVENT = "ecom:ai-assistant:open";

export function openAiAssistant(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AI_ASSISTANT_OPEN_EVENT));
}
