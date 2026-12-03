import { verifyMementraSignature } from "../http/mementra-signature.js";

/**
 * Verify the Mementra-Signature header sent by the Mementra platform.
 *
 * The scheme itself lives in `http/mementra-signature.ts`, shared with the
 * plugin webhook routes so one comparison serves both.
 */
export function verifyEmailWebhookSignature(
  headers: Headers,
  rawBody: string,
  webhookSecret: string,
): boolean {
  return verifyMementraSignature(headers, rawBody, webhookSecret);
}
