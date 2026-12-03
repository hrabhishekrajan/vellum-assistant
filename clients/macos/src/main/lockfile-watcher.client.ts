import { configureLockfileWatcher } from "@mementra/electron-desktop/lockfile-watcher";
import { resolveLockfilePaths } from "@mementra/local-mode";

configureLockfileWatcher(() => resolveLockfilePaths(process.env));

export * from "@mementra/electron-desktop/lockfile-watcher";
