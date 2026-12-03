import { describe, expect, test } from "bun:test";

import { isMementraStaff } from "@/lib/auth/staff";
import type { AuthUser } from "@/stores/auth-store";

function user(overrides: Partial<AuthUser>): AuthUser {
  return {
    kind: "platform",
    id: "user-123",
    username: null,
    email: "user@example.com",
    isStaff: false,
    firstName: "",
    lastName: "",
    ...overrides,
  };
}

describe("isMementraStaff", () => {
  test("accepts the platform staff bit", () => {
    expect(isMementraStaff(user({ isStaff: true }))).toBe(true);
  });

  test("accepts a Mementra address case-insensitively", () => {
    expect(isMementraStaff(user({ email: "alice@" + "MEMENTRA.AI" }))).toBe(true);
  });

  test("rejects a lookalike domain", () => {
    // Suffix matching includes the "@", so a domain that merely ends in
    // "mementra.ai" does not qualify.
    expect(isMementraStaff(user({ email: "eve@notmementra.ai" }))).toBe(false);
  });

  test("rejects regular users", () => {
    expect(isMementraStaff(user({ email: "user@example.com" }))).toBe(false);
  });

  test("rejects sessions carrying neither signal", () => {
    // Local gateway sessions have no email and no staff bit.
    expect(isMementraStaff(null)).toBe(false);
    expect(isMementraStaff(user({ email: null }))).toBe(false);
  });
});
