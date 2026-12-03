/**
 * Tests for getExternalAssistantId.
 */
import { afterEach, describe, expect, test } from "bun:test";

import {
  getExternalAssistantId,
  resetExternalAssistantIdCache,
} from "../external-assistant-id.js";

afterEach(() => {
  resetExternalAssistantIdCache();
  delete process.env.MEMENTRA_ASSISTANT_NAME;
});

describe("getExternalAssistantId", () => {
  test("resolves from MEMENTRA_ASSISTANT_NAME env var", () => {
    process.env.MEMENTRA_ASSISTANT_NAME = "mementra-cool-eel";
    expect(getExternalAssistantId()).toBe("mementra-cool-eel");
  });

  test("caches the resolved value", () => {
    process.env.MEMENTRA_ASSISTANT_NAME = "mementra-cool-eel";
    expect(getExternalAssistantId()).toBe("mementra-cool-eel");
    // Change env var — cached value should still be returned
    process.env.MEMENTRA_ASSISTANT_NAME = "mementra-other-fox";
    expect(getExternalAssistantId()).toBe("mementra-cool-eel");
  });

  test("returns undefined when env var is not set", () => {
    expect(getExternalAssistantId()).toBe(undefined);
  });
});
