import { expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  executableName,
  isProcessAlive,
  isMementraCommandLine,
  isMementraWindowsProcess,
  pathListDelimiter,
  parseTasklistCsv,
  stopProcess,
  stopProcessByPidFile,
  windowsCommandLineLookupArgs,
} from "../lib/process";
import {
  isInteractiveCliSession,
  parseRemotePs,
  processTableCommand,
} from "../lib/orphan-detection";

test("uses Windows executable suffixes without changing Unix names", () => {
  expect(executableName("mementra-daemon", "win32")).toBe("mementra-daemon.exe");
  expect(executableName("mementra.exe", "win32")).toBe("mementra.exe");
  expect(executableName("mementra-daemon", "darwin")).toBe("mementra-daemon");
  expect(pathListDelimiter("win32")).toBe(";");
  expect(pathListDelimiter("linux")).toBe(":");
});

test("parses tasklist rows and ignores informational output", () => {
  const output =
    '"mementra-daemon.exe","4812","Console","1","20,000 K"\r\nINFO: No tasks match.';
  expect(parseTasklistCsv(output)).toEqual([
    { imageName: "mementra-daemon.exe", pid: 4812 },
  ]);
});

test("passes the PID inside the PowerShell command", () => {
  const args = windowsCommandLineLookupArgs(4812);
  expect(args).toHaveLength(4);
  expect(args[3]).toContain("ProcessId = 4812");
  expect(args[3]).not.toContain("$args");
});

test("selects a direct process-table command with fixed arguments", () => {
  const windows = processTableCommand("win32");
  expect(windows.command).toBe("powershell.exe");
  expect(windows.args.join(" ")).toContain("Win32_Process");
  expect(processTableCommand("linux")).toEqual({
    command: "ps",
    args: ["ax", "-o", "pid=,ppid=,args="],
  });
});

test("preserves command lines containing spaces and Unicode usernames", () => {
  const [parsed] = parseRemotePs(
    "42 1 C:\\Users\\Example User 用户\\Mementra\\mementra-daemon.exe --port 3030",
  );
  expect(parsed.command).toContain(
    "Example User 用户\\Mementra\\mementra-daemon.exe",
  );
  expect(
    isInteractiveCliSession(
      '"C:\\Users\\Example User 用户\\Mementra\\mementra.exe" exec -it --service mementra-gateway',
    ),
  ).toBeTrue();
});

test("rejects a stale PID file", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "mementra stale pid "));
  const pidFile = path.join(dir, "assistant.pid");
  writeFileSync(pidFile, "2147483647\n", "utf8");
  expect(isProcessAlive(pidFile)).toEqual({ alive: false, pid: null });
  rmSync(dir, { recursive: true, force: true });
});

test("recognizes only Mementra Bun-hosted process command lines", () => {
  expect(
    isMementraCommandLine(
      "bun.exe C:\\Users\\Example User 用户\\.mementra\\runtime\\assistant\\src\\daemon\\main.ts",
    ),
  ).toBeTrue();
  expect(
    isMementraCommandLine("bun.exe C:\\work\\unrelated\\server.ts"),
  ).toBeFalse();
});

test("verifies Windows Qdrant ownership from its command line", () => {
  expect(
    isMementraWindowsProcess(
      "qdrant.exe",
      "C:\\Users\\Example User\\.mementra\\workspace\\data\\qdrant\\bin\\qdrant.exe",
    ),
  ).toBeTrue();
  expect(
    isMementraWindowsProcess("qdrant.exe", "C:\\Databases\\qdrant.exe"),
  ).toBeFalse();
});

test("reports a failed forced Windows process-tree termination", async () => {
  const calls: string[][] = [];
  const stopped = await stopProcess(
    process.pid,
    "test process",
    0,
    "win32",
    (args) => {
      calls.push(args);
      throw new Error("access denied");
    },
  );

  expect(stopped).toBeFalse();
  expect(calls).toEqual([
    ["/PID", String(process.pid), "/T"],
    ["/PID", String(process.pid), "/T", "/F"],
  ]);
});

test("treats a Unix exit before SIGKILL as a successful stop", async () => {
  const calls: Array<[number, NodeJS.Signals | number | undefined]> = [];
  const originalKill = process.kill.bind(process);
  process.kill = ((pid: number, signal?: NodeJS.Signals | number) => {
    calls.push([pid, signal]);
    if (signal === "SIGKILL") {
      throw Object.assign(new Error("no such process"), { code: "ESRCH" });
    }
    return true;
  }) as typeof process.kill;

  try {
    expect(
      await stopProcess(
        4812,
        "test process",
        0,
        "darwin",
        undefined,
        () => "bun run /app/daemon/main.ts",
      ),
    ).toBeTrue();
    // Escalation targets the process group first (the negative PID), so a
    // daemon's workers die with it, then falls back to the single PID for
    // processes that lead no group. ESRCH on both means it exited on its
    // own, which is a successful stop.
    expect(calls).toEqual([
      [4812, 0],
      [4812, "SIGTERM"],
      [4812, 0],
      [-4812, "SIGKILL"],
      [4812, "SIGKILL"],
    ]);
  } finally {
    process.kill = originalKill;
  }
});

// Widening a signal to a process group requires proving the PID still names
// the same process after the grace wait. A PID recycled mid-wait must never
// receive a group-wide SIGKILL, only the single-PID kill this has always sent.
test("a PID recycled during the wait never gets a group kill", async () => {
  const calls: Array<[number, NodeJS.Signals | number | undefined]> = [];
  const originalKill = process.kill.bind(process);
  process.kill = ((pid: number, signal?: NodeJS.Signals | number) => {
    calls.push([pid, signal]);
    return true;
  }) as typeof process.kill;

  let read = 0;
  const identities = [
    "bun run /app/daemon/main.ts",
    "/usr/bin/postgres -D /data",
  ];

  try {
    await stopProcess(
      4812,
      "test process",
      0,
      "darwin",
      undefined,
      () => identities[Math.min(read++, identities.length - 1)] ?? null,
    );
    expect(calls).not.toContainEqual([-4812, "SIGKILL"]);
    expect(calls).toContainEqual([4812, "SIGKILL"]);
  } finally {
    process.kill = originalKill;
  }
});

test("an unreadable identity after the wait never gets a group kill", async () => {
  const calls: Array<[number, NodeJS.Signals | number | undefined]> = [];
  const originalKill = process.kill.bind(process);
  process.kill = ((pid: number, signal?: NodeJS.Signals | number) => {
    calls.push([pid, signal]);
    return true;
  }) as typeof process.kill;

  let read = 0;
  try {
    await stopProcess(4812, "test process", 0, "darwin", undefined, () =>
      read++ === 0 ? "bun run /app/daemon/main.ts" : null,
    );
    expect(calls).not.toContainEqual([-4812, "SIGKILL"]);
    expect(calls).toContainEqual([4812, "SIGKILL"]);
  } finally {
    process.kill = originalKill;
  }
});

test("preserves PID tracking when process termination fails", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "mementra live pid "));
  const pidFile = path.join(dir, "assistant.pid");
  writeFileSync(pidFile, `${process.pid}\n`, "utf8");

  expect(
    await stopProcessByPidFile(
      pidFile,
      "test process",
      undefined,
      0,
      async () => false,
      () => true,
    ),
  ).toBeFalse();
  expect(isProcessAlive(pidFile)).toEqual({ alive: true, pid: process.pid });
  rmSync(dir, { recursive: true, force: true });
});
