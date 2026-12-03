import { OpenAIChatCompletionsProvider } from "../openai/chat-completions-provider.js";

export interface MistralProviderOptions {
  apiKey?: string;
  baseURL?: string;
  streamTimeoutMs?: number;
}

const DEFAULT_MISTRAL_BASE_URL = "https://api.mistral.ai/v1";

/**
 * Mistral's La Plateforme exposes an OpenAI-compatible endpoint serving the
 * open-weight Mistral model family.
 */
export class MistralProvider extends OpenAIChatCompletionsProvider {
  constructor(
    apiKey: string,
    model: string,
    options: MistralProviderOptions = {},
  ) {
    super(apiKey, model, {
      baseURL: options.baseURL?.trim() || DEFAULT_MISTRAL_BASE_URL,
      providerName: "mistral",
      providerLabel: "Mistral AI",
      streamTimeoutMs: options.streamTimeoutMs,
    });
  }
}
