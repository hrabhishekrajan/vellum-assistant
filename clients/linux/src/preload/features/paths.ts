import { ipcRenderer, webUtils } from "electron";

import type {
  BridgeCapabilityRegistry,
  CapabilityModule,
} from "@mementra/electron-desktop/capability-registry";
import { createFileOpenPreloadBridge } from "@mementra/electron-desktop/file-open-preload";
import type { MementraBridge } from "@mementra/ipc-contract";

const module: CapabilityModule<BridgeCapabilityRegistry<MementraBridge>> = {
  id: "paths",
  install: (registry) => {
    const bridge = createFileOpenPreloadBridge({ ipcRenderer, webUtils });
    registry.contribute("fileOpen", bridge.fileOpen);
    registry.contribute("paths", bridge.paths);
  },
};

export default module;
