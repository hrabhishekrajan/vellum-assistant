import type { IpcRenderer } from "electron";

import type { MementraBridge } from "@mementra/ipc-contract";

type RendererIpc = Pick<IpcRenderer, "invoke">;

export const createLocalModeBridge = (
  ipc: RendererIpc,
): MementraBridge["localMode"] => ({
  guardianToken: (assistantId) =>
    ipc.invoke("mementra:localMode:guardianToken", assistantId),
  hatch: (species, remote) =>
    ipc.invoke("mementra:localMode:hatch", species, remote),
  listDevices: (assistantId) =>
    ipc.invoke("mementra:localMode:listDevices", assistantId),
  pairingCancel: (handle) =>
    ipc.invoke("mementra:localMode:pairingCancel", handle),
  pairingPoll: (handle, name) =>
    ipc.invoke("mementra:localMode:pairingPoll", handle, name),
  pairingStart: (address) =>
    ipc.invoke("mementra:localMode:pairingStart", address),
  readAssistantAvatar: (assistantId) =>
    ipc.invoke("mementra:localMode:readAssistantAvatar", assistantId),
  readLockfile: () => ipc.invoke("mementra:localMode:readLockfile"),
  renameLockfileAssistant: (assistantId, name) =>
    ipc.invoke("mementra:localMode:renameLockfileAssistant", assistantId, name),
  stampLockfileAssistantOnboarded: (assistantId, onboardedAt) =>
    ipc.invoke(
      "mementra:localMode:stampLockfileAssistantOnboarded",
      assistantId,
      onboardedAt,
    ),
  replacePlatformAssistants: (assistants, organizationId) =>
    ipc.invoke(
      "mementra:localMode:replacePlatformAssistants",
      assistants,
      organizationId,
    ),
  retire: (assistantId) => ipc.invoke("mementra:localMode:retire", assistantId),
  revokeDevice: (assistantId, hashedDeviceId) =>
    ipc.invoke("mementra:localMode:revokeDevice", assistantId, hashedDeviceId),
  saveLockfileAssistant: (assistant, activeAssistant) =>
    ipc.invoke(
      "mementra:localMode:saveLockfileAssistant",
      assistant,
      activeAssistant,
    ),
  sleep: (assistantId) => ipc.invoke("mementra:localMode:sleep", assistantId),
  status: (assistantId) => ipc.invoke("mementra:localMode:status", assistantId),
  unpair: (assistantId) => ipc.invoke("mementra:localMode:unpair", assistantId),
  upgrade: (assistantId, options) =>
    ipc.invoke("mementra:localMode:upgrade", assistantId, options),
  wake: (assistantId, options) =>
    ipc.invoke("mementra:localMode:wake", assistantId, options),
});
