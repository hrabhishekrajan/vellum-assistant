import { ipcRenderer } from "electron";

import type {
  BridgeCapabilityRegistry,
  CapabilityModule,
} from "@mementra/electron-desktop/capability-registry";
import { createBundleConfirmBridge } from "@mementra/electron-desktop/preload";
import type { MementraBridge } from "@mementra/ipc-contract";

const bundlesFeature: CapabilityModule<BridgeCapabilityRegistry<MementraBridge>> =
  {
    id: "bundles",
    install: (registry) => {
      registry.contribute(
        "bundleConfirm",
        createBundleConfirmBridge(ipcRenderer),
      );
    },
  };

export default bundlesFeature;
