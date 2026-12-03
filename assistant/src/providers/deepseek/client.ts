import { OpenAIChatCompletionsProvider } from "../openai/chat-completions-provider.js";

export interface DeepSeekProviderOptions {
  apiKey?: string;
  baseURL?: string;
  streamTimeoutMs?: number;
}

const DEFAULT_DEEPSEEK_BASE_URL = "https://api.deepseek.com/v1";

/**
 * DeepSeek exposes an OpenAI-compatible endpoint. The Reasoner model emits
 * chain-of-thought via `reasoning_content`, which the base provider parses
 * into thinking blocks and replays on multi-turn requests.
 */
export class DeepSeekProvider extends OpenAIChatCompletionsProvider {
  constructor(
    apiKey: string,
    model: string,
    options: DeepSeekProviderOptions = {},
  ) {
    super(apiKey, model, {
      baseURL: options.baseURL?.trim() || DEFAULT_DEEPSEEK_BASE_URL,
      providerName: "deepseek",
      providerLabel: "DeepSeek",
      streamTimeoutMs: options.streamTimeoutMs,
      assistantReasoningField: "reasoning_content",
      // DeepSeek thinking-mode endpoints 400 on any explicit tool_choice.
      omitToolChoiceWhenReasoning: true,
    });
  }
}
