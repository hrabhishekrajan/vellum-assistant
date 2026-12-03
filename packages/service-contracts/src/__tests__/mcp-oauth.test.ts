import { describe, expect, test } from "bun:test";

import {
  buildMcpOAuthCallbackUrl,
  buildMcpOAuthClientMetadata,
  buildMcpOAuthClientMetadataUrl,
} from "../mcp-oauth.js";

describe("MCP OAuth client metadata", () => {
  test("builds the public client document", () => {
    expect(
      buildMcpOAuthClientMetadata({
        clientId:
          "https://aria.example/assistant-123/oauth/client-metadata.json",
        redirectUris: [
          "https://aria.example/assistant-123/webhooks/oauth/callback",
        ],
      }),
    ).toEqual({
      client_id:
        "https://aria.example/assistant-123/oauth/client-metadata.json",
      redirect_uris: [
        "https://aria.example/assistant-123/webhooks/oauth/callback",
      ],
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      client_name: "Mementra Assistant",
      logo_uri: "https://www.mementra.ai/favicon.svg",
    });
  });

  test("builds callback and metadata URLs from one normalized base", () => {
    const baseUrl = "https://aria.example/assistant-123///";
    expect(buildMcpOAuthCallbackUrl(baseUrl)).toBe(
      "https://aria.example/assistant-123/webhooks/oauth/callback",
    );
    expect(buildMcpOAuthClientMetadataUrl(baseUrl)).toBe(
      "https://aria.example/assistant-123/oauth/client-metadata.json",
    );
  });

  test("canonicalizes equivalent public base URL spellings", () => {
    const baseUrl = " https://ARIA.EXAMPLE:443/a/../assistant-123/// ";

    expect(buildMcpOAuthCallbackUrl(baseUrl)).toBe(
      "https://aria.example/assistant-123/webhooks/oauth/callback",
    );
    expect(buildMcpOAuthClientMetadataUrl(baseUrl)).toBe(
      "https://aria.example/assistant-123/oauth/client-metadata.json",
    );
  });
});
