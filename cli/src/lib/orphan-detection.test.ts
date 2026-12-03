import { afterAll, describe, expect, mock, test } from "bun:test";

import {
  classifyProcess,
  detectOrphanedProcesses,
  isInteractiveCliSession,
} from "./orphan-detection.js";

// `mock.restore()` does not undo `mock.module()`; keep the real module so it
// can be restored in afterAll for later test files in the same run.
const realStepRunner = { ...(await import("./step-runner")) };

describe("isInteractiveCliSession", () => {
  test("matches a live tunnel session launched via a script path", () => {
    expect(
      isInteractiveCliSession(
        "bun /Users/x/.nvm/versions/node/v22.14.0/bin/mementra tunnel --provider ngrok",
      ),
    ).toBe(true);
  });

  test("matches interactive subcommands like logs and terminal", () => {
    expect(isInteractiveCliSession("mementra logs foo")).toBe(true);
    expect(isInteractiveCliSession("mementra terminal")).toBe(true);
  });

  test("matches the other long-running interactive subcommands", () => {
    expect(isInteractiveCliSession("mementra events")).toBe(true);
    expect(isInteractiveCliSession("mementra client")).toBe(true);
    expect(isInteractiveCliSession("mementra ssh quiet-finch")).toBe(true);
    expect(isInteractiveCliSession("mementra message quiet-finch hi")).toBe(true);
    expect(isInteractiveCliSession("mementra workflows")).toBe(true);
    expect(isInteractiveCliSession("mementra-cli tunnel --provider ngrok")).toBe(
      true,
    );
  });

  test("allows the known global flags before the subcommand", () => {
    expect(isInteractiveCliSession("mementra --plain tunnel")).toBe(true);
    expect(isInteractiveCliSession("mementra --no-color logs foo")).toBe(true);
    expect(isInteractiveCliSession("mementra --no-color --plain events")).toBe(
      true,
    );
  });

  test("matches exec sessions even when argv mentions a service name", () => {
    expect(
      isInteractiveCliSession(
        "mementra exec -it --service mementra-gateway -- /bin/sh",
      ),
    ).toBe(true);
  });

  test("does not match non-interactive CLI wrappers", () => {
    expect(isInteractiveCliSession("mementra hatch")).toBe(false);
    expect(isInteractiveCliSession("/usr/bin/mementra sleep")).toBe(false);
    expect(isInteractiveCliSession("mementra wake")).toBe(false);
    expect(isInteractiveCliSession("mementra wake --watch")).toBe(false);
  });

  test("matches the implicit TUI client (bare mementra)", () => {
    expect(isInteractiveCliSession("mementra")).toBe(true);
    expect(isInteractiveCliSession("bun /Users/x/.nvm/bin/mementra")).toBe(true);
    expect(isInteractiveCliSession("mementra --plain")).toBe(true);
  });

  test("matches a foreground wake session", () => {
    expect(isInteractiveCliSession("mementra wake --foreground")).toBe(true);
    expect(isInteractiveCliSession("mementra wake --watch --foreground")).toBe(
      true,
    );
    expect(
      isInteractiveCliSession("bun /Users/x/bin/mementra wake --foreground"),
    ).toBe(true);
  });

  test("interactive names in later argv tokens do not match", () => {
    expect(isInteractiveCliSession("mementra hatch --name logs")).toBe(false);
    expect(isInteractiveCliSession("mementra sleep logs")).toBe(false);
  });

  test("unknown flags before the subcommand do not match", () => {
    expect(isInteractiveCliSession("mementra --verbose tunnel")).toBe(false);
  });

  test("repo paths containing mementra do not match", () => {
    expect(
      isInteractiveCliSession(
        "node /Users/runner/work/mementra-assistant/mementra-assistant/scripts/build.js",
      ),
    ).toBe(false);
  });
});

describe("classifyProcess", () => {
  test("labels interactive CLI sessions as mementra like any other wrapper", () => {
    expect(classifyProcess("mementra tunnel --provider ngrok")).toBe("mementra");
    expect(classifyProcess("mementra logs foo")).toBe("mementra");
    expect(classifyProcess("mementra-cli tunnel --provider ngrok")).toBe(
      "mementra",
    );
  });

  test("classifies non-interactive CLI wrappers as mementra", () => {
    expect(classifyProcess("mementra hatch")).toBe("mementra");
    expect(classifyProcess("mementra")).toBe("mementra");
    expect(classifyProcess("/usr/bin/mementra sleep")).toBe("mementra");
    expect(classifyProcess("mementra hatch --name logs")).toBe("mementra");
    expect(classifyProcess("mementra sleep logs")).toBe("mementra");
  });

  test("service process classifications are unchanged", () => {
    expect(classifyProcess("/opt/homebrew/bin/qdrant --config foo")).toBe(
      "qdrant",
    );
    expect(classifyProcess("bun /x/bin/mementra-gateway --port 7830")).toBe(
      "gateway",
    );
    expect(classifyProcess("bun /x/bin/mementra-daemon start")).toBe("assistant");
    expect(classifyProcess("node daemon start")).toBe("assistant");
    expect(
      classifyProcess("bun /x/bin/mementra-openclaw-adapter --port 9000"),
    ).toBe("openclaw-adapter");
  });

  test("macOS desktop app processes stay excluded", () => {
    expect(
      classifyProcess("/Applications/Mementra.app/Contents/MacOS/Mementra"),
    ).toBe("unknown");
  });

  test("repo paths containing mementra do not match", () => {
    expect(
      classifyProcess(
        "node /Users/runner/work/mementra-assistant/mementra-assistant/scripts/build.js",
      ),
    ).toBe("unknown");
  });
});

describe("detectOrphanedProcesses", () => {
  afterAll(() => {
    mock.module("./step-runner", () => realStepRunner);
  });

  test("skips live interactive sessions but still reports orphaned services", async () => {
    const psOutput = [
      "101 1 bun /Users/x/bin/mementra tunnel --provider ngrok",
      "102 1 mementra exec -it --service mementra-gateway -- /bin/sh",
      "103 1 mementra --plain logs foo",
      "104 1 bun /x/bin/mementra-gateway --port 7830",
      "105 1 mementra hatch",
      "106 1 node /opt/unrelated-service/daemon/main.ts",
      "107 1 node ./tools daemon start",
      "108 1 node /opt/MEMENTRA/daemon/main.ts",
    ].join("\n");
    mock.module("./step-runner", () => ({
      ...realStepRunner,
      execOutput: async () => psOutput,
    }));

    const orphans = await detectOrphanedProcesses({
      excludePids: new Set<string>(),
    });

    expect(orphans.map((o) => o.pid).sort()).toEqual(["104", "105"]);
    expect(orphans.find((o) => o.pid === "104")?.name).toBe("gateway");
    expect(orphans.find((o) => o.pid === "105")?.name).toBe("mementra");
  });
});
