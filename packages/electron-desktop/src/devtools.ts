import { app } from "electron";

declare const __MEMENTRA_ENABLE_CHROME_DEVTOOLS__: boolean | undefined;

const isChromeDevToolsBuild = (): boolean =>
  typeof __MEMENTRA_ENABLE_CHROME_DEVTOOLS__ === "boolean" &&
  __MEMENTRA_ENABLE_CHROME_DEVTOOLS__;

export const areChromeDevToolsEnabled = (): boolean =>
  !app.isPackaged || isChromeDevToolsBuild();
