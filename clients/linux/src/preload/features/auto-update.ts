import { ipcRenderer } from "electron";

import type {
  BridgeCapabilityRegistry,
  CapabilityModule,
} from "@mementra/electron-desktop/capability-registry";
import { createUpdateBridge } from "@mementra/electron-desktop/preload";
import type { MementraBridge } from "@mementra/ipc-contract";

const autoUpdateFeature: CapabilityModule<
  BridgeCapabilityRegistry<MementraBridge>
> = {
  id: "auto-update",
  install: (registry) => {
    registry.contribute("update", createUpdateBridge(ipcRenderer));
  },
};

export default autoUpdateFeature;
