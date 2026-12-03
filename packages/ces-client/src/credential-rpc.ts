/**
 * @mementra/ces-client/credential-rpc
 *
 * Re-exports the credential RPC surface from `@mementra/service-contracts` so
 * consumers that depend on `@mementra/ces-client` can access the CES wire
 * protocol types through this package without a separate dependency on
 * `@mementra/service-contracts`.
 *
 * Prefer importing directly from `@mementra/service-contracts/credential-rpc`
 * for new code outside of the ces-client boundary.
 */

export * from "@mementra/service-contracts/credential-rpc";
