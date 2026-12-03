/**
 * Aria tunnel status endpoint (GET /v1/aria/status).
 *
 * Exposes the in-process AriaTunnelClient state over HTTP so web clients
 * and the CLI can query tunnel connectivity without a custom IPC call.
 * Returns { connected: false, publicUrl: null } when Aria is not configured
 * (ARIA_BASE_URL not set).
 */

import type { AriaTunnelClient } from "../../aria/client.js";

export interface AriaStatusResponse {
  connected: boolean;
  publicUrl: string | null;
}

export function createAriaStatusHandler(
  ariaTunnelClient: AriaTunnelClient | undefined,
) {
  function handleAriaStatus(): Response {
    const status: AriaStatusResponse = ariaTunnelClient?.getStatus() ?? {
      connected: false,
      publicUrl: null,
    };
    return Response.json(status);
  }

  return { handleAriaStatus };
}
