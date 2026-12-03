import { ipcRenderer } from "electron";

import type {
  BridgeCapabilityRegistry,
  CapabilityModule,
} from "@mementra/electron-desktop/capability-registry";
import { createLocalModeBridge } from "@mementra/electron-desktop/local-mode-bridge";
import type { MementraBridge } from "@mementra/ipc-contract";

const localModeFeature: CapabilityModule<
  BridgeCapabilityRegistry<MementraBridge>
> = {
  id: "local-mode",
  install: (registry) => {
    registry.contribute("localMode", createLocalModeBridge(ipcRenderer));
  },
};

export default localModeFeature;
