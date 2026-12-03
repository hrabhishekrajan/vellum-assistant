import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";

import { drizzle } from "drizzle-orm/bun-sqlite";

import type { DrizzleDb } from "../../persistence/db-connection.js";
import { migrateCreateProviderConnections } from "../../persistence/migrations/243-provider-connections.js";
import { migrateProviderConnectionStatusLabel } from "../../persistence/migrations/244-provider-connection-status-label.js";
import { migrateProviderConnectionBaseUrlAndModels } from "../../persistence/migrations/250-provider-connection-base-url-and-models.js";
import * as schema from "../../persistence/schema/index.js";
import { createAdapterFromConnection } from "../inference/adapter-factory.js";
import type { Auth, ProviderConnection } from "../inference/auth.js";
import type { ResolvedAuth } from "../inference/auth.js";
import { effectiveConnectionAuth } from "../inference/auth.js";
import {
  createConnection,
  getConnection,
  listConnections,
} from "../inference/connections.js";
import { isMementraManagedConnection } from "../mementra-model-routing.js";

function setupDb(): DrizzleDb {
  const sqlite = new Database(":memory:");
  sqlite.exec("PRAGMA journal_mode=WAL");
  const db = drizzle(sqlite, { schema });
  migrateCreateProviderConnections(db);
  migrateProviderConnectionStatusLabel(db);
  migrateProviderConnectionBaseUrlAndModels(db);
  return db;
}

const mementraConnection = {
  name: "mementra",
  provider: "mementra",
  auth: { type: "platform" },
  label: "Mementra",
} as unknown as ProviderConnection;

const resolvedAuth: ResolvedAuth = {
  kind: "header",
  headers: { Authorization: "Bearer test-key" },
  baseUrl: "https://platform.example/v1/runtime-proxy/fireworks",
};

describe("mementra connection routing", () => {
  test("isMementraManagedConnection identifies the sentinel connection", () => {
    expect(isMementraManagedConnection(mementraConnection)).toBe(true);
    // The provider column alone decides: a concrete provider is never the
    // managed route (platform auth always pairs with provider "mementra";
    // DB migration 361 reconciles stored rows).
    expect(isMementraManagedConnection({ provider: "fireworks" })).toBe(false);
    expect(isMementraManagedConnection({ provider: "mementra" })).toBe(true);
  });

  test("the mementra sentinel does not dispatch without an override", () => {
    // No `provider` override → the connection column is the routing
    // sentinel and must not build an adapter, even though Mementra-hosted
    // GPU models share this catalog id.
    const adapter = createAdapterFromConnection(
      mementraConnection,
      resolvedAuth,
      {
        model: "accounts/fireworks/models/kimi-k2p5",
      },
    );
    expect(adapter).toBeNull();
  });

  test("provider override routes the mementra connection to the real upstream", () => {
    const adapter = createAdapterFromConnection(
      mementraConnection,
      resolvedAuth,
      {
        model: "accounts/fireworks/models/kimi-k2p5",
        provider: "fireworks",
      },
    );
    expect(adapter).not.toBeNull();
  });

  test("provider override mementra routes GPU models through MementraProvider", () => {
    const adapter = createAdapterFromConnection(
      mementraConnection,
      {
        kind: "header",
        headers: { Authorization: "Bearer test-key" },
        baseUrl: "https://platform.example/v1/runtime-proxy/mementra",
      },
      {
        model: "qwen/qwen3-8b",
        provider: "mementra",
      },
    );
    expect(adapter).not.toBeNull();
    expect(adapter?.name).toBe("mementra");
  });
});

describe("effectiveConnectionAuth", () => {
  test("a mementra row dispatches on platform auth regardless of the stored variant", () => {
    for (const stored of [
      { type: "api_key", credential: "vault/x" },
      { type: "none" },
      { type: "platform" },
    ] as Auth[]) {
      expect(
        effectiveConnectionAuth({ provider: "mementra", auth: stored }),
      ).toEqual({ type: "platform" });
    }
  });

  test("payload-carrying rows keep their stored auth verbatim", () => {
    const keyed: Auth = { type: "api_key", credential: "vault/anthropic" };
    expect(
      effectiveConnectionAuth({ provider: "anthropic", auth: keyed }),
    ).toBe(keyed);
    const subscription: Auth = { type: "oauth_subscription" } as Auth;
    expect(
      effectiveConnectionAuth({ provider: "openai", auth: subscription }),
    ).toBe(subscription);
  });

  test("a deliberately keyed keyless provider keeps its key", () => {
    // Keyless means no key REQUIRED, not no key possible: the ollama adapter
    // accepts one, so stored api_key auth on an ollama row is payload and
    // must never be derived away.
    const keyed: Auth = { type: "api_key", credential: "vault/ollama" };
    expect(effectiveConnectionAuth({ provider: "ollama", auth: keyed })).toBe(
      keyed,
    );
  });
});

describe("mementra connection persistence (DB round-trip)", () => {
  // Guards the P1: a persisted `provider: "mementra"` row must survive the DB
  // loaders and create route, which validate against VALID_CONNECTION_PROVIDERS.
  // Without the sentinel on that allowlist these all reject the row and the
  // routing above never runs on a real config.
  test("createConnection accepts a mementra sentinel row", () => {
    const db = setupDb();
    const result = createConnection(db, {
      name: "mementra",
      provider: "mementra",
      auth: { type: "platform" },
      label: "Mementra",
    });
    expect(result.ok).toBe(true);
  });

  test("getConnection loads a persisted mementra row (not dropped as invalid)", () => {
    const db = setupDb();
    createConnection(db, {
      name: "mementra",
      provider: "mementra",
      auth: { type: "platform" },
    });
    const loaded = getConnection(db, "mementra");
    expect(loaded).not.toBeNull();
    expect(loaded?.provider).toBe("mementra");
    expect(isMementraManagedConnection(loaded!)).toBe(true);
  });

  test("listConnections includes a persisted mementra row", () => {
    const db = setupDb();
    createConnection(db, {
      name: "mementra",
      provider: "mementra",
      auth: { type: "platform" },
    });
    const names = listConnections(db).map((c) => c.name);
    expect(names).toContain("mementra");
  });
});
