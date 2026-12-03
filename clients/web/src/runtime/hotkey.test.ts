import { afterEach, expect, test } from "bun:test";

import type { HotkeySelectionResult } from "@mementra/ipc-contract";

import { readFrontSelection } from "./hotkey";

const originalBridge = window.mementra;

afterEach(() => {
  window.mementra = originalBridge;
});

function installReader(read: () => Promise<HotkeySelectionResult>): void {
  window.mementra = {
    platform: "electron",
    helper: { hotkey: { readFrontSelection: read } },
  } as unknown as Window["mementra"];
}

test("preserves a confirmed empty selection", async () => {
  installReader(async () => null);
  expect(await readFrontSelection()).toBeNull();
});

test("preserves an editable selection", async () => {
  const selection = { text: "Example passage", truncated: false, editable: true };
  installReader(async () => selection);
  expect(await readFrontSelection()).toEqual(selection);
});

test("preserves a native capture failure", async () => {
  installReader(async () => ({ unavailable: true }));
  expect(await readFrontSelection()).toEqual({ unavailable: true });
});

test("does not turn an IPC failure into an empty selection", async () => {
  installReader(async () => { throw new Error("bridge unavailable"); });
  expect(await readFrontSelection()).toEqual({ unavailable: true });
});

test("keeps dictation available on hosts without selection capture", async () => {
  window.mementra = undefined;
  expect(await readFrontSelection()).toBeNull();
});
