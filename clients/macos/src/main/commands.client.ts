import {
  configureHotkeySettings,
  type HotkeySettingsProvider,
} from "@mementra/electron-desktop/commands";

import {
  onSettingChange,
  readSetting,
  writeSetting,
} from "@mementra/electron-desktop/settings";

const provider: HotkeySettingsProvider = {
  read: () => ({ ...(readSetting("hotkeys") ?? {}) }),
  write: (hotkeys) => {
    writeSetting("hotkeys", hotkeys);
  },
  subscribe: (listener) => onSettingChange("hotkeys", listener),
};

configureHotkeySettings(provider);

export * from "@mementra/electron-desktop/commands";
