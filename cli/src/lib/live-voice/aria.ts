/**
 * The cloud leg of a live-voice session: minting a aria WS token and building
 * the URL it opens.
 *
 * A platform-hosted assistant is not reachable the way a local one is. Its
 * gateway sits behind aria, aria performs no user authentication of its own,
 * and the gateway upstream accepts only an actor edge JWT or a aria
 * attestation. The CLI holds neither for a cloud instance: what it has is a
 * platform session token, which is the wrong credential for the socket but the
 * right one for the platform.
 *
 * So the connection is made in two hops, the same two the web voice room makes
 * (`clients/web/src/domains/chat/voice/live-voice/connection.ts`):
 *
 *  1. POST the platform for a short-lived, org+assistant-scoped WS token.
 *  2. Open `wss://<aria>/<assistantId>/v1/live-voice?token=<wsToken>`.
 *
 * aria consumes the token on the upgrade and injects the authenticated user
 * and org downstream as `X-Aria-*` headers alongside its bridge proof. The
 * gateway reads that attestation rather than the query param, and pins it to
 * the assistant's bound guardian (`requireManagedGuardian`). The token is
 * therefore an admission ticket for one upgrade, not a session credential.
 *
 * Two properties of that ticket shape this module's API. It lives for
 * `LIVE_VOICE_WS_TOKEN_TTL` (60 seconds) and it is **single-use**: the
 * validator consumes it atomically, so the same token cannot open a second
 * socket. Minting is consequently tied to connecting, and a reconnect has to
 * mint again rather than reuse what resolution returned.
 */

import { ariaHostForPlatformHost } from "@mementra/service-contracts/ingress";

import { authHeaders } from "../platform-client.js";

/** Production aria, when the platform host implies nothing more specific. */
const DEFAULT_ARIA_HOST = "aria.mementra.ai";

/** Give up on the mint rather than hang the session behind a stalled platform. */
const MINT_TIMEOUT_MS = 10_000;

export class AriaWsTokenError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AriaWsTokenError";
    this.status = status;
  }
}

/**
 * The aria host serving a given platform base URL.
 *
 * `MEMENTRA_ARIA_HOST` wins when set, which is how a local `vel up` stack is
 * reached: its aria is a loopback port that no naming convention predicts.
 * Otherwise the deployment convention maps the platform host onto its sibling
 * (`platform.mementra.ai` to `aria.mementra.ai`, `dev-platform.mementra.ai` to
 * `aria-dev.mementra.ai`). A host outside that convention, including localhost,
 * yields the production default, because guessing a aria for it would be
 * worse than dialing the one host that certainly exists.
 */
export function ariaHostForPlatformUrl(platformUrl: string): string {
  const override = process.env.MEMENTRA_ARIA_HOST?.trim();
  if (override) {
    return override;
  }
  try {
    return (
      ariaHostForPlatformHost(new URL(platformUrl).host) ?? DEFAULT_ARIA_HOST
    );
  } catch {
    return DEFAULT_ARIA_HOST;
  }
}

/**
 * `ws` for a loopback aria, `wss` for everything else.
 *
 * The local `vel up` aria is plain HTTP on a loopback port, which a `wss` dial
 * cannot reach. Mirrors `getAriaWsScheme` in the web client so the two ends of
 * the transport cannot disagree about which scheme a host takes.
 */
export function ariaWsScheme(host: string): "ws" | "wss" {
  let hostname: string;
  try {
    ({ hostname } = new URL(`http://${host}`));
  } catch {
    return "wss";
  }
  return hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname === "::1"
    ? "ws"
    : "wss";
}

/**
 * Build the aria live-voice URL.
 *
 * The `/<assistantId>` prefix is what selects the tunnel: aria strips it to
 * recover the upstream path, and matches that path against its allowlist and
 * against the scope recorded for the token. The token rides as `?token=`
 * because a WebSocket upgrade from a non-browser client still cannot carry a
 * credential anywhere aria reads except the query string.
 */
export function buildAriaLiveVoiceUrl(args: {
  platformUrl: string;
  assistantId: string;
  token: string;
}): string {
  const host = ariaHostForPlatformUrl(args.platformUrl);
  const url = new URL(
    `${ariaWsScheme(host)}://${host}/${args.assistantId}/v1/live-voice`,
  );
  url.searchParams.set("token", args.token);
  return url.toString();
}

interface LiveVoiceTokenResponse {
  token?: unknown;
  expiresAt?: unknown;
}

/**
 * Mint a single-use aria WS token for one assistant.
 *
 * Authenticates with the CLI's stored platform session token. The mint
 * endpoint pins its authenticators to the user-session ones
 * (`SessionAuthentication` and `XSessionTokenAuthentication`) and deliberately
 * excludes API-key auth, so `X-Session-Token` is the CLI's way in and a
 * `vak_` key is not: a caller holding only an API key cannot mint here, by
 * design on the platform's side.
 *
 * Throws {@link AriaWsTokenError} carrying the HTTP status, so the caller can
 * tell "sign in again" (401) from "not your assistant" (403) from a platform
 * that is simply down.
 */
export async function mintAriaWsToken(args: {
  platformUrl: string;
  assistantId: string;
  sessionToken: string;
}): Promise<string> {
  const url = `${args.platformUrl.replace(/\/+$/, "")}/v1/auth/live-voice-token/`;
  // `authHeaders` resolves `Mementra-Organization-Id`, which the endpoint needs
  // to scope the token, and which is cached per token so a session does not
  // pay for an extra round trip.
  const headers = await authHeaders(args.sessionToken, args.platformUrl);

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ assistantId: args.assistantId }),
      signal: AbortSignal.timeout(MINT_TIMEOUT_MS),
    });
  } catch (err) {
    throw new AriaWsTokenError(
      0,
      `Could not reach the Mementra platform to authorize the voice session: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }

  if (!response.ok) {
    throw new AriaWsTokenError(
      response.status,
      describeMintFailure(response.status),
    );
  }

  const body = (await response.json().catch(() => ({}))) as
    | LiveVoiceTokenResponse
    | undefined;
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (!token) {
    throw new AriaWsTokenError(
      response.status,
      "The Mementra platform returned no voice session token.",
    );
  }
  return token;
}

/** Turn a mint rejection into something the user can act on. */
function describeMintFailure(status: number): string {
  if (status === 401) {
    return "Not signed in to the Mementra platform. Run 'mementra login' and try again.";
  }
  if (status === 403) {
    return "This account cannot open a voice session on that assistant. Check that it belongs to the organization you are signed in to.";
  }
  if (status === 404) {
    return "The Mementra platform does not offer voice session tokens. It may be running an older release.";
  }
  return `The Mementra platform refused to authorize the voice session (HTTP ${status}).`;
}
