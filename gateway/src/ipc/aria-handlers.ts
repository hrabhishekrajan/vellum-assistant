/**
 * IPC route definitions for Aria tunnel status.
 *
 * Exports a factory that takes the optional AriaTunnelClient and returns
 * a single `get_aria_status` IPC route. Returns disconnected/null when no
 * client is configured (e.g. ARIA_BASE_URL not set).
 */

import type { AriaStatusIpcResponse } from "@mementra/gateway-client/gateway-ipc-contracts";

import type { AriaTunnelClient } from "../aria/client.js";
import type { IpcRoute } from "./server.js";

export function createAriaRoutes(
  ariaTunnelClient: AriaTunnelClient | undefined,
): IpcRoute[] {
  return [
    {
      method: "get_aria_status",
      handler: (): AriaStatusIpcResponse => {
        if (!ariaTunnelClient) {
          return { connected: false, publicUrl: null };
        }
        return ariaTunnelClient.getStatus();
      },
    },
  ];
}
