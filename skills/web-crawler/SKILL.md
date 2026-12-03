---
name: web-crawler
description: Crawl web pages in realtime: fetch any URL, extract clean readable text, detect changes since the last snapshot, and watch pages for updates on a polling interval. Use for monitoring product pages, pricing, docs, news feeds, RSS and Atom endpoints, job listings, status pages, or any site change. Supports custom request headers, tag-free text extraction, line-level diffs, and local snapshot storage for recurring checks.
compatibility: "Designed for Mementra personal assistants"
metadata:
  icon: assets/icon.svg
  emoji: "🕸️"
  mementra:
    category: "browsing"
    display-name: "Web Crawler"
---

Realtime web crawling for the assistant. Fetch pages, turn them into clean text, store snapshots, and detect what changed between checks.

## When to use

- The user asks to monitor a page (pricing, docs, a product listing, a status page) and get told when it changes.
- The user wants the current text of a page extracted for reading, summarizing, or diffing.
- The user wants a realtime poll loop on a URL or feed until something new appears.

## Usage

All commands are read-only over the network and store snapshots locally:

```bash
bun run scripts/crawl.ts crawl "<url>" [options]
bun run scripts/crawl.ts check "<url>" [options]
bun run scripts/crawl.ts watch "<url>" [options]
```

### `crawl` — fetch and extract

Fetches the URL, extracts readable text, and prints it.

| Flag            | Required | Description                                                     |
| --------------- | -------- | --------------------------------------------------------------- |
| `--timeout <s>` | No       | Request timeout in seconds. Defaults to `20`.                   |
| `--header <h>`  | No       | Extra request header, repeatable. Format `"Key: value"`.        |
| `--lines <n>`   | No       | Print only the first `n` extracted lines.                       |

### `check` — diff against the last snapshot

Fetches the URL, diffs the extracted text against the stored snapshot, then stores the new snapshot. Prints a line-level summary of what changed and exits `0` either way.

| Flag                 | Required | Description                                                        |
| -------------------- | -------- | ------------------------------------------------------------------ |
| `--data-dir <dir>`   | No       | Snapshot directory. Defaults to `.web-crawler-data` under the cwd. |
| `--timeout <s>`      | No       | Request timeout in seconds. Defaults to `20`.                      |
| `--header <h>`       | No       | Extra request header, repeatable. Format `"Key: value"`.           |
| `--context <n>`      | No       | Changed lines to print. Defaults to `10`.                          |

### `watch` — realtime polling

Runs `check` on a loop until the page changes, then prints the change and exits. Use it when the user wants to wait for an update right now; set up a background watcher (see the `watcher` skill) when they want recurring notifications instead.

| Flag                       | Required | Description                                        |
| -------------------------- | -------- | -------------------------------------------------- |
| `--interval <s>`           | No       | Seconds between checks. Defaults to `30`.          |
| `--max-iterations <n>`     | No       | Give up after `n` checks with no change.           |
| `--data-dir <dir>`         | No       | Snapshot directory. Defaults to `.web-crawler-data`.|
| `--timeout <s>`            | No       | Request timeout in seconds. Defaults to `20`.      |
| `--header <h>`             | No       | Extra request header, repeatable.                  |

### Examples

```bash
# Read a page now
bun run scripts/crawl.ts crawl "https://example.com/pricing"

# What changed since last check
bun run scripts/crawl.ts check "https://example.com/changelog"

# Wait for the docs page to update, checking every 20 seconds
bun run scripts/crawl.ts watch "https://example.com/docs" --interval 20 \
  --max-iterations 60

# Authenticated page (header collected via secure credentials prompt)
bun run scripts/crawl.ts crawl "https://example.com/dashboard" \
  --header "Authorization: Bearer $TOKEN"
```

## Notes

- Snapshots are keyed by a hash of the URL and stored in the data dir; delete the dir to reset history.
- RSS and Atom feeds work too — the extractor strips XML tags and diffs item text.
- Respect the target site's terms and robots policy; prefer official feeds or APIs when offered, and keep polling intervals reasonable (30 seconds or more).
- Never paste secrets into chat to use as headers — collect them through a secure credentials prompt.
