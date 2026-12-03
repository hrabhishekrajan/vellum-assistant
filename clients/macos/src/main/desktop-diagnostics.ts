import { app, powerMonitor } from "electron";
import fs from "node:fs/promises";
import os from "node:os";

import { installDiagnosticsIpc as installSharedDiagnosticsIpc } from "@mementra/electron-desktop/diagnostics";
import { installFeatureFlagsIpc as installSharedFeatureFlagsIpc } from "@mementra/electron-desktop/feature-flags";
import {
  configureFeedback,
  installFeedbackIpc,
} from "@mementra/electron-desktop/feedback";
import {
  configureSentryMain,
  initSentryMain,
  setShareDiagnostics,
} from "@mementra/electron-desktop/sentry";
import {
  readSetting,
  writeSetting,
} from "@mementra/electron-desktop/settings";

import { getVersionInfo } from "./about.client";
import { getInstallLocation } from "./install-location";
import { handle, on } from "./ipc";
import { getLogFilePaths } from "./logger";
import { getSessionToken } from "./session-token-store.client";

declare const __MEMENTRA_BUILD_SHA__: string;
declare const __MEMENTRA_ENVIRONMENT__: string;
declare const __SENTRY_DSN_MACOS__: string;

const releaseChannel =
  typeof __MEMENTRA_ENVIRONMENT__ === "string"
    ? __MEMENTRA_ENVIRONMENT__
    : "production";

configureFeedback({
  ipc: { handle },
  app,
  powerMonitor,
  os,
  readFile: (filePath, encoding) => fs.readFile(filePath, encoding),
  getVersionInfo: () => ({ ...getVersionInfo(), releaseChannel }),
  getLogFilePaths,
  getFeatureFlags: () => readSetting("featureFlags"),
  hasSession: () => getSessionToken() !== null,
});

configureSentryMain({
  dsn:
    typeof __SENTRY_DSN_MACOS__ === "string" ? __SENTRY_DSN_MACOS__ : "",
  environment: releaseChannel,
  release:
    typeof __MEMENTRA_BUILD_SHA__ === "string"
      ? __MEMENTRA_BUILD_SHA__
      : undefined,
  tags: () => ({
    install_location: getInstallLocation(),
    app_version: app.getVersion(),
  }),
});

export const installFeatureFlagsIpc = (): void => {
  installSharedFeatureFlagsIpc(
    { on },
    { write: (flags) => writeSetting("featureFlags", flags) },
  );
};

export const installDiagnosticsIpc = (): void => {
  installSharedDiagnosticsIpc({ on }, setShareDiagnostics);
};

export { initSentryMain, installFeedbackIpc };
