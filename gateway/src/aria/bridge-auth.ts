import { Buffer } from "node:buffer";
import { randomBytes, timingSafeEqual } from "node:crypto";
import type { OutgoingHttpHeaders } from "node:http";

/**
 * Process-local proof that a loopback request was opened by this gateway's
 * Aria tunnel bridge. Direct callers can know the header name, but not the
 * per-process value.
 */
export const ARIA_BRIDGE_AUTH_HEADER = "x-mementra-aria-bridge-auth" as const;

const bridgeAuthValue = randomBytes(32).toString("base64url");

export function addAriaBridgeAuthHeader(
  headers: OutgoingHttpHeaders,
): OutgoingHttpHeaders {
  headers[ARIA_BRIDGE_AUTH_HEADER] = bridgeAuthValue;
  return headers;
}

export function setAriaBridgeAuthHeader(headers: Headers): void {
  headers.set(ARIA_BRIDGE_AUTH_HEADER, bridgeAuthValue);
}

export function requestHasAriaBridgeAuth(req: Request): boolean {
  const value = req.headers.get(ARIA_BRIDGE_AUTH_HEADER);
  if (!value) return false;

  const actual = Buffer.from(value);
  const expected = Buffer.from(bridgeAuthValue);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
