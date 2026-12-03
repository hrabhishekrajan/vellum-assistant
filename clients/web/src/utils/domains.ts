/** Apex domain that redirects to the canonical www host. */
export const APEX_DOMAIN = "mementra.ai";

/** Canonical marketing site domain. */
export const WWW_DOMAIN = "www.mementra.ai";

/** The eTLD+1 shared by all Mementra domains. Cookie domain uses a leading dot. */
export const MEMENTRA_COOKIE_DOMAIN = ".mementra.ai";

/**
 * Hostnames where the assistant is platform-hosted (not local daemon).
 * Used to detect platform-hosted mode for assistant lifecycle management.
 */
export const PLATFORM_HOSTED_HOSTNAMES: readonly string[] = [
  WWW_DOMAIN,
  APEX_DOMAIN,
];

/** True when `host` is `domain` itself or any subdomain of it. */
export function hostMatchesDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

/** Check if a hostname belongs to the mementra.ai domain family. */
export function isMementraDomain(host: string): boolean {
  return hostMatchesDomain(host, APEX_DOMAIN);
}
