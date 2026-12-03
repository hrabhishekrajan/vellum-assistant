import { beforeEach, describe, expect, mock, test } from "bun:test";

import type { GuardianDelivery } from "@mementra/gateway-client";

let mockGuardians: GuardianDelivery[] | null = [];

mock.module("../contacts/guardian-delivery-reader.js", () => ({
  getGuardianDelivery: async () => mockGuardians,
  guardianForChannel: (list: GuardianDelivery[], channelType: string) =>
    list.find((g) => g.channelType === channelType && g.status === "active"),
}));

import { findContactByAddress } from "../contacts/contact-store.js";
import { getDb } from "../persistence/db-connection.js";
import { initializeDb } from "../persistence/db-init.js";
import { healGuardianBindingDrift } from "../runtime/guardian-mementra-migration.js";
import { createGuardianBinding } from "./helpers/create-guardian-binding.js";

await initializeDb();

function resetTables(): void {
  const db = getDb();
  db.run("DELETE FROM contact_channels");
  db.run("DELETE FROM contacts");
}

/**
 * Gateway delivery for the mementra guardian. `principalId` is the gateway-owned
 * binding principal; `address` is the local channel address the heal resolves
 * its write target by (defaults to the principal for same-principal bindings).
 */
function gatewayGuardian(
  principalId: string,
  address: string = principalId,
): GuardianDelivery {
  return {
    channelType: "mementra",
    contactId: "guardian-contact",
    principalId,
    address,
    status: "active",
  };
}

/** Read the local mementra guardian channel/contact by its channel address. */
function localMementraGuardian(address: string) {
  const contact = findContactByAddress("mementra", address);
  const channel = contact?.channels.find((c) => c.type === "mementra");
  return contact && channel ? { contact, channel } : null;
}

describe("healGuardianBindingDrift", () => {
  beforeEach(() => {
    resetTables();
    mockGuardians = [];
  });

  test("heals drift when both principals have mementra-principal- prefix", async () => {
    // Simulate DB reset: new guardian binding with a different UUID
    createGuardianBinding({
      channel: "mementra",
      guardianExternalUserId: "mementra-principal-new-uuid",
      guardianDeliveryChatId: "local",
      guardianPrincipalId: "mementra-principal-new-uuid",
      verifiedVia: "startup-migration",
    });
    mockGuardians = [gatewayGuardian("mementra-principal-new-uuid")];

    // Client arrives with the old JWT principal
    const healed = await healGuardianBindingDrift("mementra-principal-old-uuid");
    expect(healed).toBe(true);

    // The heal repairs the channel identity address to match the JWT. The
    // principalId column is gateway-owned and no longer written locally.
    const guardian = localMementraGuardian("mementra-principal-old-uuid");
    expect(guardian).not.toBeNull();
    expect(guardian!.channel.address).toBe("mementra-principal-old-uuid");
  });

  test("repairs the local mirror toward the JWT when the gateway diverges", async () => {
    // Gateway principal diverges from the incoming JWT — the drift signal. The
    // /v1/messages trust path still reads the local mirror in this plan, so the
    // mirror is repaired toward the JWT or the actor stays `unknown`.
    createGuardianBinding({
      channel: "mementra",
      guardianExternalUserId: "mementra-principal-stale-local",
      guardianDeliveryChatId: "local",
      guardianPrincipalId: "mementra-principal-stale-local",
      verifiedVia: "startup-migration",
    });
    // Gateway address matches the local channel address so the heal can resolve
    // its local write target; only the gateway principal has drifted.
    mockGuardians = [
      gatewayGuardian(
        "mementra-principal-gateway",
        "mementra-principal-stale-local",
      ),
    ];

    const healed = await healGuardianBindingDrift("mementra-principal-jwt");
    expect(healed).toBe(true);

    // The local mirror's identity address now matches the JWT, so a subsequent
    // local trust resolution classifies the actor as guardian rather than
    // unknown. The principalId column is gateway-owned and not written locally.
    const guardian = localMementraGuardian("mementra-principal-jwt");
    expect(guardian!.channel.address).toBe("mementra-principal-jwt");
  });

  test("no-op when principals already match", async () => {
    createGuardianBinding({
      channel: "mementra",
      guardianExternalUserId: "mementra-principal-same",
      guardianDeliveryChatId: "local",
      guardianPrincipalId: "mementra-principal-same",
      verifiedVia: "startup-migration",
    });
    mockGuardians = [gatewayGuardian("mementra-principal-same")];

    const healed = await healGuardianBindingDrift("mementra-principal-same");
    expect(healed).toBe(false);
  });

  test("refuses to heal when incoming principal lacks mementra-principal- prefix", async () => {
    createGuardianBinding({
      channel: "mementra",
      guardianExternalUserId: "mementra-principal-aaa",
      guardianDeliveryChatId: "local",
      guardianPrincipalId: "mementra-principal-aaa",
      verifiedVia: "startup-migration",
    });
    mockGuardians = [gatewayGuardian("mementra-principal-aaa")];

    // External/platform principal — should NOT be adopted
    const healed = await healGuardianBindingDrift("platform-user-12345");
    expect(healed).toBe(false);

    // Guardian unchanged: the local channel identity address still resolves to
    // the original binding (principalId is gateway-owned, no longer local).
    const guardian = localMementraGuardian("mementra-principal-aaa");
    expect(guardian!.channel.address).toBe("mementra-principal-aaa");
  });

  test("refuses to heal when the gateway principal lacks mementra-principal- prefix", async () => {
    createGuardianBinding({
      channel: "mementra",
      guardianExternalUserId: "verified-phone-guardian",
      guardianDeliveryChatId: "local",
      guardianPrincipalId: "verified-phone-guardian",
      verifiedVia: "challenge",
    });
    mockGuardians = [gatewayGuardian("verified-phone-guardian")];

    // Even with a mementra-principal- incoming, don't overwrite a real binding
    const healed = await healGuardianBindingDrift("mementra-principal-attacker");
    expect(healed).toBe(false);

    // Guardian unchanged: the local channel identity address still resolves to
    // the original binding (principalId is gateway-owned, no longer local).
    const guardian = localMementraGuardian("verified-phone-guardian");
    expect(guardian!.channel.address).toBe("verified-phone-guardian");
  });

  test("returns false when gateway reports no guardian binding", async () => {
    mockGuardians = [];
    const healed = await healGuardianBindingDrift("mementra-principal-orphan");
    expect(healed).toBe(false);
  });

  test("returns false when the gateway is unreachable (null list)", async () => {
    createGuardianBinding({
      channel: "mementra",
      guardianExternalUserId: "mementra-principal-aaa",
      guardianDeliveryChatId: "local",
      guardianPrincipalId: "mementra-principal-aaa",
      verifiedVia: "startup-migration",
    });
    mockGuardians = null;

    const healed = await healGuardianBindingDrift("mementra-principal-old-uuid");
    expect(healed).toBe(false);
  });
});
