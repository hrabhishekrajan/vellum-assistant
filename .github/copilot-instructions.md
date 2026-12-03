# Mementra Assistant — Copilot Agent Instructions

GitHub Copilot coding agent guidance for this repository. For the full CI/CD
and upstream cross-update runbook, see [docs/ci-cd.md](../docs/ci-cd.md). For
general contributor rules, see [AGENTS.md](../AGENTS.md).

## Repository

This is the Mementra rebrand of `vellum-ai/vellum-assistant` (MIT). It is a
Bun + TypeScript monorepo: `assistant/` (backend daemon), `gateway/` (channel
ingress), `cli/` (management CLI), `clients/` (web/iOS/Android/macOS/Windows/
Linux/Chrome surfaces), `packages/` (shared contracts), `skills/` (first-party
skill catalog), `meta/` (workspace-level CI/build metadata — never imported at
runtime by services).

## Rebrand mapping (apply to ALL incoming changes)

Every upstream change must be rebranded before it lands here:

| Upstream token                                       | Mementra token                       |
| ---------------------------------------------------- | ------------------------------------ |
| `Vellum` / `vellum` / `VELLUM`                       | `Mementra` / `mementra` / `MEMENTRA` |
| `Velay` / `velay` / `VELAY` (realtime relay service) | `Aria` / `aria` / `ARIA`             |
| `@vellumai/*` (npm scope)                            | `@mementra/*`                        |
| `app.vellum.ai` and subdomains                       | `app.mementra.ai` and subdomains     |
| `VELLUM_*` env vars/secrets                          | `MEMENTRA_*`                         |
| `ai.vellum.assistant` (Android/iOS package)          | `ai.mementra.assistant`              |
| skill metadata key `vellum:`                         | `mementra:`                          |

Watch for values derived from brand strings, not just the strings themselves:

- Telegram entity `length:` values in gateway tests (they encode
  `/summary@<BotUsername>` and `/new@<BotUsername>` lengths).
- `MEMENTRA_SHA256` in `clients/android/.../AvatarCacheTest.java` — the
  SHA-256 of the literal test payload string.
- Golden digests in `gateway/src/channels/plugin-ingress-approvals.test.ts`
  (`ingressDeclarationDigest` values hash a `signer` brand string). Recompute
  with the real function; never hand-edit a digest.

## Generated artifacts — regenerate, never hand-edit

| Artifact                         | Regenerate with                                                                                 |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| `skills/catalog.json`            | `node scripts/skills/generate-catalog.mjs`, verify with `node scripts/skills/check-catalog.mjs` |
| `assistant/openapi.yaml`         | `cd assistant && bun run generate:openapi` (CI check: `-- --check`)                             |
| `meta/llm-provider-catalog.json` | `cd assistant && bun run sync:llm-catalog`, then `bun run meta/sync-bundled-copies.ts`          |

Parity tests (`assistant/src/__tests__/llm-catalog-parity.test.ts` and
friends) fail when the daemon catalog (`assistant/src/providers/model-catalog.ts`)
and the JSON projections drift.

## Adding an LLM provider

1. Catalog entry in `assistant/src/providers/model-catalog.ts` (mirror the
   field set of an existing BYOK entry, e.g. `together`).
2. Client in `assistant/src/providers/<id>/client.ts` — OpenAI-compatible
   upstreams extend `OpenAIChatCompletionsProvider` with a fixed default
   `baseURL`.
3. Factory entry + import in
   `assistant/src/providers/inference/adapter-factory.ts` (the module-load
   parity guard fails fast when catalog and factories drift).
4. Add the id to `KNOWN_LLM_PROVIDERS` in `assistant/src/config/schemas/llm.ts`.
5. Run `sync:llm-catalog` + `meta/sync-bundled-copies.ts`; run the parity
   tests.

## Local checks before pushing

```bash
bun install
cd assistant && bun run lint && bun run typecheck:fast && bun test src/path/to/changed.test.ts
cd gateway && bun run lint && bun run typecheck && bun test src/path/to/changed.test.ts
cd cli && bun run lint && bun run typecheck && bun test
npx prettier@3.8.1 --check "skills/<changed-skill>/**"
node scripts/skills/check-catalog.mjs
```

Run the narrowest relevant slice of the PR CI matrix (`.github/workflows/pr-*.yaml`)
for every package you touch. Some gateway/assistant suites are
environment-dependent locally (IPC sockets, DB-backed channels, network); when
a failure reproduces identically on a pristine upstream checkout it is
pre-existing — do not chase it in a rebrand PR.

## Rules that override automation

- Never cut or promote a release automatically; `create-release-branch.yml`
  and `release.yml` require explicit human dispatch (see AGENTS.md).
- Never auto-merge an upstream sync. The scheduled `upstream-sync.yaml` only
  opens an issue; a human drives the update.
- `meta/` is not importable by services. Static runtime config belongs in the
  owning service package.
- GitHub Actions `uses:` are pinned to 40-char SHAs with `# vX.Y.Z` comments.
- Exact dependency versions only (`bun add --exact`).
