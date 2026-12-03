#!/usr/bin/env sh

mementra_is_kata_family_runtime() {
  case "${MEMENTRA_SANDBOX_RUNTIME:-}" in
    kata|firecracker|cloud-hypervisor)
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}
