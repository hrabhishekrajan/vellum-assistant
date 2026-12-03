/**
 * Prefix-based secret patterns — sourced from the shared
 * `@mementra/service-contracts/secret-detection` module, the single source
 * of truth for prefix-based secret detection across the daemon and clients.
 */

export {
  PREFIX_PATTERNS,
  REDACTION_PREFIX_PATTERNS,
  type SecretPrefixPattern,
} from "@mementra/service-contracts/secret-detection";
