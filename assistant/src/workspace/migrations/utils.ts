import { homedir } from "node:os";
import { dirname, join } from "node:path";

/**
 * Resolve the legacy Mementra root directory (~/.mementra).
 *
 * Resolution order:
 * 1. Parent of MEMENTRA_WORKSPACE_DIR — e.g. /data/.mementra/workspace → /data/.mementra
 * 2. If that parent is "/" (workspace at top level, e.g. /workspace), fall back
 *    to homedir()/.mementra
 *
 * This replaces the old inlined `getRootDir()` pattern used by individual migrations.
 */
export function getMementraRoot(): string {
  const workspaceDir = process.env.MEMENTRA_WORKSPACE_DIR?.trim();
  if (workspaceDir) {
    const parent = dirname(workspaceDir);
    if (parent !== "/") {
      return parent;
    }
  }
  return join(homedir(), ".mementra");
}
