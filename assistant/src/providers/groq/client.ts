import { OpenAIChatCompletionsProvider } from "../openai/chat-completions-provider.js";

export interface GroqProviderOptions {
  apiKey?: string;
  baseURL?: string;
  streamTimeoutMs?: number;
}

const DEFAULT_GROQ_BASE_URL = "https://api.groq.com/openai/v1";

/**
 * Groq exposes an OpenAI-compatible endpoint serving open-weight models on
 * its LPU fleet. Thinking models (GPT-OSS, Qwen 3) emit chain-of-thought via
 * the `reasoning` field, which the base provider parses into thinking blocks
 * and replays on multi-turn requests.
 */
export class GroqProvider extends OpenAIChatCompletionsProvider {
  constructor(
    apiKey: string,
    model: string,
    options: GroqProviderOptions = {},
  ) {
    super(apiKey, model, {
      baseURL: options.baseURL?.trim() || DEFAULT_GROQ_BASE_URL,
      providerName: "groq",
      providerLabel: "Groq",
      streamTimeoutMs: options.streamTimeoutMs,
      assistantReasoningField: "reasoning",
    });
  }
}
