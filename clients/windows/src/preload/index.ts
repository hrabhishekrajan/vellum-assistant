import { contextBridge, ipcRenderer } from "electron";

import type {
  AppVersionInfo,
  MementraBridge,
  MementraCommand,
} from "@mementra/ipc-contract";

import { createWindowsCoreBridge } from "./core-capabilities";
import { composePreloadFeatures } from "./features";

export type { AppVersionInfo, MementraBridge, MementraCommand };

// The always-present core plus every `./features/` module;
// `bridge-parity.test.ts` holds the composed bridge to the full contract.
const bridge = composePreloadFeatures(createWindowsCoreBridge(ipcRenderer));
contextBridge.exposeInMainWorld("mementra", bridge);

const mementraConfig = ipcRenderer.sendSync("mementra:config:get") as {
  webUrl: string;
  platformUrl: string;
  disablePlatform?: boolean;
  deviceId: string | null;
} | null;
if (mementraConfig) {
  contextBridge.exposeInMainWorld("__MEMENTRA_CONFIG__", mementraConfig);
}

const flagOverrides: Record<string, boolean | string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (!key.startsWith("MEMENTRA_FLAG_") || value === undefined) {
    continue;
  }
  const flagKey = key
    .slice("MEMENTRA_FLAG_".length)
    .toLowerCase()
    .replace(/_/g, "-");
  const lower = value.trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(lower)) {
    flagOverrides[flagKey] = true;
  } else if (["false", "0", "no", "off"].includes(lower)) {
    flagOverrides[flagKey] = false;
  } else {
    flagOverrides[flagKey] = value.trim();
  }
}
if (Object.keys(flagOverrides).length > 0) {
  contextBridge.exposeInMainWorld("__MEMENTRA_FLAG_OVERRIDES__", flagOverrides);
}
