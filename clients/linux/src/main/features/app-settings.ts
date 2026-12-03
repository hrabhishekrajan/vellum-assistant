import type {
  CapabilityModule,
  DesktopCapabilityRegistry,
} from "@mementra/electron-desktop/capability-registry";
import {
  HOTKEY_SETTINGS,
  type HotkeySettingsProvider,
} from "@mementra/electron-desktop/commands";
import {
  onSettingChange,
  readSetting,
  writeSetting,
} from "@mementra/electron-desktop/settings";

const hotkeySettings: HotkeySettingsProvider = {
  read: () => ({ ...(readSetting("hotkeys") ?? {}) }),
  write: (hotkeys) => {
    writeSetting("hotkeys", hotkeys);
  },
  subscribe: (listener) => onSettingChange("hotkeys", listener),
};

const appSettingsFeature: CapabilityModule<DesktopCapabilityRegistry> = {
  id: "app-settings",
  install: (capabilities) => {
    capabilities.provide(HOTKEY_SETTINGS, hotkeySettings);
  },
};

export default appSettingsFeature;
