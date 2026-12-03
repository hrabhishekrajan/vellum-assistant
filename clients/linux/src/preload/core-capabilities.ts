import type { IpcRenderer, IpcRendererEvent } from "electron";

import type {
  AppVersionInfo,
  MementraBridge,
  MementraCommand,
} from "@mementra/ipc-contract";

export const LINUX_CORE_CAPABILITIES = [
  "platform",
  "hostOS",
  "app",
  "commands",
  "mainWindow",
] as const satisfies readonly (keyof MementraBridge)[];

export type LinuxCoreBridge = Pick<
  MementraBridge,
  (typeof LINUX_CORE_CAPABILITIES)[number]
>;

/**
 * macOS-only companion surfaces with no Linux counterpart. The renderer
 * feature-detects them and falls back to web behavior.
 */
export const LINUX_NOT_APPLICABLE_CAPABILITIES = [
  "companion",
  "voiceActivity",
] as const satisfies readonly (keyof MementraBridge)[];

/** The always-present core every `./features/` module builds on. */
export const createLinuxCoreBridge = (
  ipcRenderer: Pick<IpcRenderer, "invoke" | "on" | "off">,
): LinuxCoreBridge => ({
  platform: "electron",
  hostOS: "linux",
  app: {
    versionInfo: (): Promise<AppVersionInfo> =>
      ipcRenderer.invoke("mementra:app:versionInfo") as Promise<AppVersionInfo>,
    openWebsite: (): Promise<void> =>
      ipcRenderer.invoke("mementra:app:openWebsite") as Promise<void>,
  },
  commands: {
    on: (callback) => {
      const handler = (_event: IpcRendererEvent, command: MementraCommand) => {
        callback(command);
      };
      ipcRenderer.on("mementra:command", handler);
      return () => {
        ipcRenderer.off("mementra:command", handler);
      };
    },
  },
  mainWindow: {
    ensureVisible: (): Promise<void> =>
      ipcRenderer.invoke("mementra:mainWindow:ensureVisible") as Promise<void>,
    setOnboarding: (active: boolean): Promise<void> =>
      ipcRenderer.invoke(
        "mementra:mainWindow:setOnboarding",
        active,
      ) as Promise<void>,
  },
});
