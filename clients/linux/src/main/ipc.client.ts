import { createIpcRegistrar } from "@mementra/electron-desktop/ipc";

import { isAllowedOrigin, resolveAllowedOrigin } from "./app-origin.client";

export const { handle, handleSync, on } = createIpcRegistrar(
  resolveAllowedOrigin,
  isAllowedOrigin,
);
