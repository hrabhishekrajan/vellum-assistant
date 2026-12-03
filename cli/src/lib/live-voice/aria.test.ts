import { afterEach, describe, expect, test } from "bun:test";

import {
  buildAriaLiveVoiceUrl,
  ariaHostForPlatformUrl,
  ariaWsScheme,
} from "./aria.js";

const ORIGINAL_ARIA_HOST = process.env.MEMENTRA_ARIA_HOST;

afterEach(() => {
  if (ORIGINAL_ARIA_HOST === undefined) {
    delete process.env.MEMENTRA_ARIA_HOST;
  } else {
    process.env.MEMENTRA_ARIA_HOST = ORIGINAL_ARIA_HOST;
  }
});

describe("ariaHostForPlatformUrl", () => {
  test("maps a platform host onto its environment's aria", () => {
    delete process.env.MEMENTRA_ARIA_HOST;
    expect(ariaHostForPlatformUrl("https://platform.mementra.ai")).toBe(
      "aria.mementra.ai",
    );
    expect(ariaHostForPlatformUrl("https://dev-platform.mementra.ai")).toBe(
      "aria-dev.mementra.ai",
    );
  });

  test("falls back to production aria for a host outside the convention", () => {
    delete process.env.MEMENTRA_ARIA_HOST;
    // A local platform predicts no aria of its own; guessing one would be
    // worse than dialing the host that certainly exists.
    expect(ariaHostForPlatformUrl("http://localhost:8000")).toBe(
      "aria.mementra.ai",
    );
    expect(ariaHostForPlatformUrl("not a url")).toBe("aria.mementra.ai");
  });

  test("the env override wins, which is how a local vel up aria is reached", () => {
    process.env.MEMENTRA_ARIA_HOST = "localhost:8501";
    expect(ariaHostForPlatformUrl("https://platform.mementra.ai")).toBe(
      "localhost:8501",
    );
  });
});

describe("ariaWsScheme", () => {
  test("downgrades to ws only for loopback", () => {
    expect(ariaWsScheme("localhost:8501")).toBe("ws");
    expect(ariaWsScheme("127.0.0.1:8501")).toBe("ws");
    expect(ariaWsScheme("aria.mementra.ai")).toBe("wss");
  });
});

describe("buildAriaLiveVoiceUrl", () => {
  test("prefixes the assistant id, which is what selects the tunnel", () => {
    delete process.env.MEMENTRA_ARIA_HOST;
    const url = new URL(
      buildAriaLiveVoiceUrl({
        platformUrl: "https://platform.mementra.ai",
        assistantId: "01a02514-e452-7019-88d5-30828f42cf17",
        token: "tok_abc",
      }),
    );

    expect(url.protocol).toBe("wss:");
    expect(url.host).toBe("aria.mementra.ai");
    expect(url.pathname).toBe(
      "/01a02514-e452-7019-88d5-30828f42cf17/v1/live-voice",
    );
    expect(url.searchParams.get("token")).toBe("tok_abc");
  });

  test("encodes a token rather than letting it break the query", () => {
    delete process.env.MEMENTRA_ARIA_HOST;
    const url = new URL(
      buildAriaLiveVoiceUrl({
        platformUrl: "https://platform.mementra.ai",
        assistantId: "a1",
        token: "a+b/c=&d",
      }),
    );
    expect(url.searchParams.get("token")).toBe("a+b/c=&d");
  });

  test("uses ws against a loopback aria so a local stack is reachable", () => {
    process.env.MEMENTRA_ARIA_HOST = "localhost:8501";
    const url = new URL(
      buildAriaLiveVoiceUrl({
        platformUrl: "http://localhost:8000",
        assistantId: "a1",
        token: "t",
      }),
    );
    expect(url.protocol).toBe("ws:");
    expect(url.host).toBe("localhost:8501");
  });
});
