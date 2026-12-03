# CI/CD & Upstream Cross-Update Runbook

How CI/CD and GitHub Actions run in this repository, what to always check,
and exactly what to do when the original application
(`vellum-ai/vellum-assistant`, upstream of this rebrand) updates, halts, or
closes. The Copilot coding agent reads
[.github/copilot-instructions.md](../.github/copilot-instructions.md); this
document is the human-operated counterpart.

---

## 1. What runs, and when

All workflows live in `.github/workflows/`. Actions are SHA-pinned; Bun is
pinned to `1.3.11` (`.tool-versions` and every `bun-version:` input); runner
images that install Playwright browsers are pinned to `ubuntu-24.04`
(`ubuntu-latest` now resolves to Ubuntu 26.04, which the locked
`playwright-core` cannot target).

| Trigger                  | Workflows                                                                                                                                                                                                                                                    | Purpose                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Pull request             | `pr-<package>.yaml` per package (assistant, gateway, cli, web, linux, macos, windows, android, ios, chrome-extension, docs, design-library, skills, ipc-contract, credential-executor, environments, local-mode, marketplace, native-drift, avatar-manifest) | Lint, type-check, test, build, and generated-artifact checks for every touched package                  |
| Push to `main`           | `ci-main-<package>.yaml`                                                                                                                                                                                                                                     | Same matrix post-merge                                                                                  |
| Manual dispatch only     | `create-release-branch.yml`, `release.yml`, `release-android/ios/windows.yaml`, `publish-*.yaml`, `deploy-platform-web-spa.yaml`, `dev-release.yaml`                                                                                                         | Releases and deploys. **Never run automatically** — explicit human confirmation is required (AGENTS.md) |
| Daily 09:00 UTC schedule | `upstream-sync.yaml`                                                                                                                                                                                                                                         | Detects new upstream commits and opens an `upstream-sync` issue                                         |
| Schedules / housekeeping | `stale.yml`, `linear-release-sync.yml`                                                                                                                                                                                                                       | Issue hygiene, Linear mirroring                                                                         |

PR skills checks are dynamic: `pr-skills.yaml` discovers changed skill
directories and fans out per-skill Prettier jobs. Any commit touching `skills/`
must be followed by regenerating `skills/catalog.json`
(`node scripts/skills/generate-catalog.mjs`).

### Generated artifacts checked by CI

| Check                                   | Where                                                      | Fix command                                                                       |
| --------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `skills/catalog.json` up to date        | pr-skills / ci-main-skills                                 | `node scripts/skills/generate-catalog.mjs`                                        |
| `assistant/openapi.yaml` up to date     | pr-assistant / ci-main-assistant                           | `cd assistant && bun run generate:openapi`                                        |
| `meta/llm-provider-catalog.json` synced | gateway CI ("Sync feature flag registry" + bundled copies) | `cd assistant && bun run sync:llm-catalog && bun run meta/sync-bundled-copies.ts` |
| Prettier per skill dir                  | pr-skills                                                  | `npx prettier@3.8.1 --write "skills/<skill>/**"`                                  |

### Running a workflow manually

```bash
gh workflow run upstream-sync.yaml --repo hrabhishekrajan/vellum-assistant
gh workflow view <run-id> --repo hrabhishekrajan/vellum-assistant --log-failed
gh pr checks <pr-number> --repo hrabhishekrajan/vellum-assistant
```

---

## 2. What to ALWAYS check (every PR, before pushing)

1. **Generated artifacts are regenerated** in the same PR as the change that
   invalidated them (catalog.json, openapi.yaml, bundled meta copies).
2. **Brand-derived golden values**: Telegram entity `length:` fields,
   `AvatarCacheTest.MEMENTRA_SHA256`, `ingressDeclarationDigest` golden
   digests. These hash brand strings; upstream value changes or rebrand token
   changes silently break them.
3. **Rebrand completeness of new code**: any new file from upstream must go
   through the mapping table in `.github/copilot-instructions.md`.
4. **Prettier + catalog check** on every touched skill directory.
5. **The narrowest PR CI slice** for each touched package — do not assume a
   package you didn't touch is unaffected when you changed shared
   `packages/` code.
6. **Runner pins**: new workflows that `bun install` at the workspace root
   (which triggers the Playwright browser postinstall) must use
   `ubuntu-24.04`, not `ubuntu-latest`.

---

## 3. Upstream cross-updates (the original application)

### 3.1 The automation

`upstream-sync.yaml` runs daily. It compares the current
`vellum-ai/vellum-assistant@main` head with the last head recorded in an
`upstream-sync` issue. On movement it opens an issue containing the commit
log, a compare link, and the checklist below. **It never merges, rebases, or
rebrands anything automatically.** A human (or an agent acting on explicit
instruction) performs the update.

### 3.2 When upstream ships an update — do, in order

1. **Triage the issue**: read the commit log; classify changes as
   (a) brand-neutral fixes/features, (b) brand-bearing code (needs the
   rebrand mapping), (c) contract changes (wire schemas, config schemas,
   provider catalog), (d) CI/workflow changes.
2. **Fetch and integrate** on a branch:
   ```bash
   git remote add upstream https://github.com/vellum-ai/vellum-assistant.git  # once
   git fetch upstream main
   git checkout -b cross-update/upstream-<short-sha> main
   git merge --no-ff upstream/main        # or rebase; expect conflicts in rebranded files
   ```
3. **Re-apply the rebrand mapping** to the incoming diff only (see
   `.github/copilot-instructions.md` for the full token table, including the
   `Velay → Aria` relay rename).
4. **Regenerate every derived artifact** (catalog.json, openapi.yaml,
   `sync:llm-catalog` + bundled copies).
5. **Recompute golden values** that hash brand strings, using the real
   functions (never by hand):
   ```bash
   cd gateway && bun -e 'import { ingressDeclarationDigest } from "./src/channels/plugin-ingress-approvals.ts"; console.log(ingressDeclarationDigest([{ kind: "http", signer: "mementra", handshake: "signed-headers", description: "events", path: "hook" }]))'
   printf 'mementra' | sha256sum
   ```
6. **Run the full PR CI matrix** on the cross-update PR and merge only when
   green.
7. **Close the `upstream-sync` issue** with a summary; its body's recorded
   head becomes the next baseline.

### 3.3 What to check in the original application, every cycle

- **Releases & tags**: security patches land there first; a released
  `vX.Y.Z` upstream that our fork lacks is a priority cross-update.
- **`SECURITY.md` / GitHub security advisories** on
  `vellum-ai/vellum-assistant` — patch immediately, bypassing the normal
  cadence.
- **Wire-protocol and schema changes** (`packages/service-contracts`,
  `assistant/src/config/schemas`, gateway IPC) — these are the changes most
  likely to break the rebranded clients and bundled catalogs.
- **Provider/model catalog changes** (`model-catalog.ts`) — new pricing,
  new models, removed models; re-run parity tests after carrying them over.
- **CI workflow changes** — carry over runner pins, action bumps, and new
  checks, rebranding any Vellum-specific names.

---

## 4. If the original application halts, archives, or deletes

The fork is designed to survive upstream death:

1. **Detect**: `upstream-sync.yaml` reports the clone failing (workflow error)
   or the head frozen for weeks. `git ls-remote` returning an error in the
   workflow log is the archival signal.
2. **Freeze the baseline**: open an issue titled
   `Upstream halted at <sha>` recording the last observed head and date, and
   disable the schedule (`on: schedule` block in `upstream-sync.yaml`) so the
   daily run stops failing.
3. **Preserve a mirror** outside the platform (bundle or bare clone):
   ```bash
   git clone --bare https://github.com/vellum-ai/vellum-assistant.git vellum-upstream.git
   ```
   Keep it wherever your backups live; the MIT license grants the permanent
   right to copy, modify, and distribute.
4. **This fork becomes the source of truth**: remove the upstream remote,
   retire the rebrand-mapping delta tracking (no more incoming changes to
   map), and continue feature development directly on `main`.
5. **License continuity**: MIT © Vellum AI (upstream notice in `LICENSE`)
   plus the Mementra copyright line must be preserved in all redistribution.

---

## 5. Monitoring conventions

- Watch `gh pr checks <n>` after every push; report and fix failures in the
  same PR.
- Treat a test that fails identically on a pristine upstream checkout as
  pre-existing environment flakiness — do not block a rebrand/cross-update PR
  on it, but file it.
- CI green on `main` is the merge gate; releases additionally require the
  explicit human dispatch described in AGENTS.md.
