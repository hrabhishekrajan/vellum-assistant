/**
 * Shared mementra-card conversation pin for guardian-request producers.
 *
 * Guardian cards (access requests, tool grants, tool approvals, questions)
 * that know their originating conversation pass this affinity fragment to
 * `emitNotificationSignal` so the in-app (mementra) card lands inside that
 * conversation instead of one the decision engine picks. The metadata mirrors
 * the target's `source` because `pairDeliveryWithConversation` reuses a
 * conversation only when its source matches the signal's (inbound
 * conversations default to "user"); a stale/missing target falls back to a
 * fresh conversation via the same pairing path.
 */

import { getConversation } from "../persistence/conversation-crud.js";

export interface MementraCardAffinity {
  conversationAffinityHint: { mementra: string };
  conversationMetadata: { source: string };
}

/**
 * Build the emit-signal affinity fragment pinning the mementra card to
 * `destinationConversationId`, or `undefined` when the producer has no
 * originating conversation (callers spread the result:
 * `...(buildMementraCardAffinity(id) ?? {})`).
 */
export function buildMementraCardAffinity(
  destinationConversationId: string | undefined,
): MementraCardAffinity | undefined {
  if (!destinationConversationId) {
    return undefined;
  }
  return {
    conversationAffinityHint: { mementra: destinationConversationId },
    conversationMetadata: {
      source: getConversation(destinationConversationId)?.source ?? "user",
    },
  };
}
