import {
  BridgeCapabilityRegistry,
  installCapabilityModules,
  type CapabilityModuleExport,
} from "@mementra/electron-desktop/capability-registry";
import type { MementraBridge } from "@mementra/ipc-contract";

const modules = import.meta.glob<
  CapabilityModuleExport<BridgeCapabilityRegistry<MementraBridge>>
>("./features/*.ts", { eager: true });

export const composePreloadFeatures = (
  base: Partial<MementraBridge>,
): Partial<MementraBridge> => {
  const registry = new BridgeCapabilityRegistry<MementraBridge>(base);
  installCapabilityModules(registry, modules);
  return registry.build();
};
