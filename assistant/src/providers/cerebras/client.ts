import { OpenAIChatCompletionsProvider } from "../openai/chat-completions-provider.js";

export interface CerebrasProviderOptions {
  apiKey?: string;
  baseURL?: string;
  streamTimeoutMs?: number;
}

const DEFAULT_CEREBRAS_BASE_URL = "https://api.cerebras.ai/v1";

/**
 * Cerebras exposes an OpenAI-compatible endpoint serving open-weight models
 * on wafer-scale hardware. Thinking models (GPT-OSS, Qwen 3) emit
 * chain-of-thought via the `reasoning` field, which the base provider parses
 * into thinking blocks and replays on multi-turn requests.
 */
export class CerebrasProvider extends OpenAIChatCompletionsProvider {
  constructor(
    apiKey: string,
    model: string,
    options: CerebrasProviderOptions = {},
  ) {
    super(apiKey, model, {
      baseURL: options.baseURL?.trim() || DEFAULT_CEREBRAS_BASE_URL,
      providerName: "cerebras",
      providerLabel: "Cerebras",
      streamTimeoutMs: options.streamTimeoutMs,
      assistantReasoningField: "reasoning",
    });
  }
}
