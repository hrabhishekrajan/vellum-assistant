import { autoUpdater } from "electron-updater";

import {
  configureAutoUpdate,
  resolveUpdateFeedUrl,
} from "@mementra/electron-desktop/auto-update";

import { handle } from "./ipc";
import log from "./logger";

declare const __MEMENTRA_ENVIRONMENT__: string;

const ENVIRONMENT: string =
  typeof __MEMENTRA_ENVIRONMENT__ === "string"
    ? __MEMENTRA_ENVIRONMENT__
    : "production";

configureAutoUpdate({
  updater: autoUpdater,
  ipc: { handle },
  logger: log,
  environment: ENVIRONMENT,
  feedUrl: resolveUpdateFeedUrl(ENVIRONMENT, "mac-electron", process.arch),
});

export {
  checkForUpdates,
  installAutoUpdate,
  type UpdateState,
  type UpdateStatus,
} from "@mementra/electron-desktop/auto-update";
