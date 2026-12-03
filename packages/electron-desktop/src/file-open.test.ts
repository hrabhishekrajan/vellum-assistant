import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import path from "node:path";

type Listener = (...args: unknown[]) => void;

const makeSender = (): {
  sender: { once: (event: string, handler: () => void) => void };
  fireDestroyed: () => void;
} => {
  let destroyedHandler: (() => void) | null = null;
  return {
    sender: {
      once: (event, handler) => {
        if (event === "destroyed") {
          destroyedHandler = handler;
        }
      },
    },
    fireDestroyed: () => destroyedHandler?.(),
  };
};

const subscribeWith = (s: ReturnType<typeof makeSender>) =>
  ipcOnListeners.get("mementra:fileOpen:subscribe")?.({
    sender: s.sender,
    senderFrame: allowedSenderFrame,
  });
const unsubscribeWith = (s: ReturnType<typeof makeSender>) =>
  ipcOnListeners.get("mementra:fileOpen:unsubscribe")?.({
    sender: s.sender,
    senderFrame: allowedSenderFrame,
  });

const appListeners = new Map<string, Listener>();
const appOnMock = mock((event: string, listener: Listener) => {
  appListeners.set(event, listener);
});
const ipcHandleMock = mock(
  (_channel: string, _handler: (...args: unknown[]) => unknown) => undefined,
);
const ipcOnListeners = new Map<string, Listener>();
const ipcOnMock = mock((event: string, listener: Listener) => {
  ipcOnListeners.set(event, listener);
});
let windows: Array<{
  isDestroyed: () => boolean;
  webContents: { send: ReturnType<typeof mock> };
}> = [];

let appIsReady = true;
mock.module("electron", () => ({
  app: {
    on: appOnMock,
    isReady: () => appIsReady,
  },
  ipcMain: { handle: ipcHandleMock, on: ipcOnMock },
  BrowserWindow: { getAllWindows: () => windows },
}));

const ensureMainWindowVisibleMock = mock(async () => undefined);

const { createIpcRegistrar } = await import("./ipc");
const { isAllowedOrigin } = await import("./app-origin");
const {
  __resetForTesting,
  configureFileOpen,
  extractMementraFilePathsFromArgv,
  handleFileOpen,
  installFileOpen,
  onFileOpen,
} = await import("./file-open");

const resolveAllowedOrigin = () => ({ protocol: "app:", host: "mementra.ai" });
const { handle, on } = createIpcRegistrar(
  resolveAllowedOrigin,
  isAllowedOrigin,
);
configureFileOpen({
  ensureMainWindowVisible: ensureMainWindowVisibleMock,
  handle,
  on,
});

const { protocol: allowedProtocol, host: allowedHost } = resolveAllowedOrigin();
const allowedSenderFrame = { origin: `${allowedProtocol}//${allowedHost}` };
const makeAllowedEvent = () => {
  const { sender, fireDestroyed } = makeSender();
  return {
    event: { senderFrame: allowedSenderFrame, sender },
    fireDestroyed,
  };
};
const allowedEvent = makeAllowedEvent().event;

const makeWindow = (destroyed = false) => ({
  isDestroyed: () => destroyed,
  webContents: { send: mock(() => undefined) },
});

beforeEach(() => {
  __resetForTesting();
  appListeners.clear();
  ipcOnListeners.clear();
  appOnMock.mockClear();
  ipcHandleMock.mockClear();
  ipcOnMock.mockClear();
  ensureMainWindowVisibleMock.mockClear();
  windows = [];
  appIsReady = true;
});

afterEach(() => {
  windows = [];
});

describe("extractMementraFilePathsFromArgv", () => {
  test("canonicalizes Unicode paths and removes duplicate argv entries", () => {
    const relativePath = "exports/例.mementra";

    expect(
      extractMementraFilePathsFromArgv([
        "Mementra.exe",
        relativePath,
        path.resolve(relativePath),
      ]),
    ).toEqual([path.resolve(relativePath)]);
  });

  test("ignores missing paths and invalid extensions", () => {
    expect(
      extractMementraFilePathsFromArgv([
        "",
        "--open",
        "notes.txt",
        "archive.mementra.bak",
      ]),
    ).toEqual([]);
  });

  test("resolves relative paths from the launching working directory", () => {
    expect(
      extractMementraFilePathsFromArgv(
        ["Mementra.exe", "exports/example.mementra"],
        "/launching-directory",
      ),
    ).toEqual(["/launching-directory/exports/example.mementra"]);
  });
});

describe("handleFileOpen", () => {
  test(".mementra files are buffered when no subscribers exist", () => {
    installFileOpen();

    handleFileOpen("/tmp/example.mementra");

    const drainHandler = ipcHandleMock.mock.calls.find(
      (c) => c[0] === "mementra:fileOpen:drain",
    )![1] as (event: unknown) => unknown[];
    expect(drainHandler(allowedEvent)).toEqual(["/tmp/example.mementra"]);
  });

  test("non-.mementra files are silently ignored", () => {
    installFileOpen();

    handleFileOpen("/tmp/example.txt");
    handleFileOpen("/tmp/example.mementra.bak");
    handleFileOpen("/tmp/readme.md");

    const drainHandler = ipcHandleMock.mock.calls.find(
      (c) => c[0] === "mementra:fileOpen:drain",
    )![1] as (event: unknown) => unknown[];
    expect(drainHandler(allowedEvent)).toEqual([]);
  });

  test(".MEMENTRA extension is accepted (case-insensitive)", () => {
    installFileOpen();

    handleFileOpen("/tmp/example.MEMENTRA");

    const drainHandler = ipcHandleMock.mock.calls.find(
      (c) => c[0] === "mementra:fileOpen:drain",
    )![1] as (event: unknown) => unknown[];
    expect(drainHandler(allowedEvent)).toEqual(["/tmp/example.MEMENTRA"]);
  });

  test("calls ensureMainWindowVisible when app is ready", () => {
    handleFileOpen("/tmp/example.mementra");
    expect(ensureMainWindowVisibleMock).toHaveBeenCalledTimes(1);
  });

  test("defers activation when app is not yet ready", () => {
    appIsReady = false;
    handleFileOpen("/tmp/example.mementra");
    expect(ensureMainWindowVisibleMock).not.toHaveBeenCalled();
  });
});

describe("drain", () => {
  test("returns buffered paths and clears buffer", () => {
    installFileOpen();

    handleFileOpen("/tmp/a.mementra");
    handleFileOpen("/tmp/b.mementra");

    const drainHandler = ipcHandleMock.mock.calls.find(
      (c) => c[0] === "mementra:fileOpen:drain",
    )![1] as (event: unknown) => unknown[];

    expect(drainHandler(allowedEvent)).toEqual([
      "/tmp/a.mementra",
      "/tmp/b.mementra",
    ]);
    // Second drain returns empty.
    expect(drainHandler(allowedEvent)).toEqual([]);
  });

  test("drain adds the sender to subscribers", () => {
    installFileOpen();

    handleFileOpen("/tmp/backlog.mementra");

    const drainHandler = ipcHandleMock.mock.calls.find(
      (c) => c[0] === "mementra:fileOpen:drain",
    )![1] as (event: unknown) => unknown[];
    drainHandler(allowedEvent);

    // With a subscriber, the next file should NOT enter the buffer.
    handleFileOpen("/tmp/live.mementra");
    expect(drainHandler(allowedEvent)).toEqual([]);
  });
});

describe("broadcast", () => {
  test("fires event to all non-destroyed windows", () => {
    const w1 = makeWindow();
    const w2 = makeWindow();
    windows = [w1, w2];

    handleFileOpen("/tmp/example.mementra");

    expect(w1.webContents.send).toHaveBeenCalledWith(
      "mementra:fileOpen:event",
      "/tmp/example.mementra",
    );
    expect(w2.webContents.send).toHaveBeenCalledWith(
      "mementra:fileOpen:event",
      "/tmp/example.mementra",
    );
  });

  test("skips destroyed windows", () => {
    const alive = makeWindow();
    const dead = makeWindow(true);
    windows = [alive, dead];

    handleFileOpen("/tmp/example.mementra");

    expect(alive.webContents.send).toHaveBeenCalled();
    expect(dead.webContents.send).not.toHaveBeenCalled();
  });
});

describe("subscriber lifecycle", () => {
  test("with a subscriber present, live files broadcast but do NOT enter the buffer", () => {
    installFileOpen();
    const drainHandler = ipcHandleMock.mock.calls.find(
      (c) => c[0] === "mementra:fileOpen:drain",
    )![1] as (event: unknown) => unknown[];

    handleFileOpen("/tmp/backlog.mementra");

    const s1 = makeSender();
    subscribeWith(s1);
    expect(drainHandler(allowedEvent)).toEqual(["/tmp/backlog.mementra"]);

    handleFileOpen("/tmp/live.mementra");

    unsubscribeWith(s1);
    const s2 = makeSender();
    subscribeWith(s2);
    expect(drainHandler(allowedEvent)).toEqual([]);
  });

  test("file arriving while unsubscribed lands in the buffer for the next subscriber", () => {
    installFileOpen();
    const drainHandler = ipcHandleMock.mock.calls.find(
      (c) => c[0] === "mementra:fileOpen:drain",
    )![1] as (event: unknown) => unknown[];

    // Drain with a fresh event (also subscribes the drain sender).
    const d1 = makeAllowedEvent();
    expect(drainHandler(d1.event)).toEqual([]);

    // Simulate the drain sender going away so subscribers empties.
    d1.fireDestroyed();
    handleFileOpen("/tmp/post-logout.mementra");

    // New drain picks up the buffered path.
    expect(drainHandler(makeAllowedEvent().event)).toEqual([
      "/tmp/post-logout.mementra",
    ]);
  });

  test("destroyed webContents auto-clears its subscription", () => {
    installFileOpen();
    const drainHandler = ipcHandleMock.mock.calls.find(
      (c) => c[0] === "mementra:fileOpen:drain",
    )![1] as (event: unknown) => unknown[];

    // Drain subscribes its sender; verify the buffer is empty.
    const d = makeAllowedEvent();
    expect(drainHandler(d.event)).toEqual([]);

    // Simulate the drain sender being destroyed (auto-clears).
    d.fireDestroyed();

    handleFileOpen("/tmp/after-crash.mementra");
    expect(drainHandler(makeAllowedEvent().event)).toEqual([
      "/tmp/after-crash.mementra",
    ]);
  });
});

describe("installFileOpen", () => {
  test("is idempotent", () => {
    installFileOpen();
    installFileOpen();
    installFileOpen();

    // will-finish-launching registered only once.
    const wflCalls = appOnMock.mock.calls.filter(
      (c) => c[0] === "will-finish-launching",
    );
    expect(wflCalls.length).toBe(1);
  });

  test("subscribes to will-finish-launching and registers an open-file listener under it", () => {
    installFileOpen();
    const wfl = appListeners.get("will-finish-launching");
    expect(wfl).toBeDefined();

    wfl?.();
    expect(appListeners.has("open-file")).toBe(true);
  });

  test("open-file calls preventDefault on the event and routes through handleFileOpen", () => {
    installFileOpen();
    appListeners.get("will-finish-launching")?.();
    const openFile = appListeners.get("open-file");
    expect(openFile).toBeDefined();

    const preventDefault = mock(() => undefined);
    openFile?.({ preventDefault } as unknown, "/tmp/example.mementra");

    expect(preventDefault).toHaveBeenCalled();
  });
});

describe("onFileOpen", () => {
  test("replays buffered paths to a newly registered callback", () => {
    handleFileOpen("/tmp/cold-launch.mementra");
    handleFileOpen("/tmp/cold-launch-2.mementra");

    const received: string[] = [];
    onFileOpen((p) => received.push(p));

    expect(received).toEqual([
      "/tmp/cold-launch.mementra",
      "/tmp/cold-launch-2.mementra",
    ]);
  });

  test("does not replay paths that were already drained", () => {
    installFileOpen();

    handleFileOpen("/tmp/early.mementra");

    const drainHandler = ipcHandleMock.mock.calls.find(
      (c) => c[0] === "mementra:fileOpen:drain",
    )![1] as (event: unknown) => unknown[];
    drainHandler(allowedEvent);

    const received: string[] = [];
    onFileOpen((p) => received.push(p));

    expect(received).toEqual([]);
  });

  test("receives live file-open events after registration", () => {
    const received: string[] = [];
    onFileOpen((p) => received.push(p));

    handleFileOpen("/tmp/live.mementra");

    expect(received).toEqual(["/tmp/live.mementra"]);
  });

  test("unsubscribe stops receiving events", () => {
    const received: string[] = [];
    const unsub = onFileOpen((p) => received.push(p));

    unsub();
    handleFileOpen("/tmp/after-unsub.mementra");

    expect(received).toEqual([]);
  });
});
