import { app } from "electron";

import { installAvatarIpc } from "@mementra/electron-desktop/avatar";
import type {
  CapabilityModule,
  DesktopCapabilityRegistry,
} from "@mementra/electron-desktop/capability-registry";
import { installConnectivityProbe } from "@mementra/electron-desktop/connectivity-probe";
import { installIdentityIpc } from "@mementra/electron-desktop/identity";
import {
  configureLockfileWatcher,
  installLockfileWatcher,
} from "@mementra/electron-desktop/lockfile-watcher";
import { installPowerEvents } from "@mementra/electron-desktop/power-events";
import { configurePresenceRuntime } from "@mementra/electron-desktop/presence-runtime";
import {
  installConnectivityIpc,
  installStatusIpc,
} from "@mementra/electron-desktop/status";
import { resolveLockfilePaths } from "@mementra/local-mode";

import { handle, on } from "../ipc.client";
import { installFeatureFlagsIpc, isFeatureEnabled } from "../feature-flags";
import log from "../logger";
import { current } from "../main-window";
import { installTaskbar } from "../taskbar";
import { installWindowsTray } from "../tray";

const presence: CapabilityModule<DesktopCapabilityRegistry> = {
  id: "presence",
  install: () => {
    configurePresenceRuntime({ ipc: { handle, on }, logger: log });
    installAvatarIpc();
    installIdentityIpc();
    installFeatureFlagsIpc();
    installPowerEvents();
    installStatusIpc();
    const retryProbe = installConnectivityProbe(
      resolveLockfilePaths(process.env),
    );
    installConnectivityIpc(retryProbe);
    configureLockfileWatcher(() => resolveLockfilePaths(process.env));
    const stopLockfileWatcher = installLockfileWatcher();
    app.once("before-quit", stopLockfileWatcher);
    installWindowsTray(isFeatureEnabled);
    installTaskbar({ getWindow: current });
  },
};

export default presence;
