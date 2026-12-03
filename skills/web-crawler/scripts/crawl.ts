#!/usr/bin/env bun
// Realtime web crawler: fetch, extract, snapshot, diff, and watch URLs.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DEFAULT_TIMEOUT_SECONDS = 20;
const DEFAULT_DATA_DIR = ".web-crawler-data";
const DEFAULT_INTERVAL_SECONDS = 30;
const DEFAULT_CONTEXT_LINES = 10;

type HeaderList = Array<{ key: string; value: string }>;

function parseHeaders(values: Array<string | undefined>): HeaderList {
  const headers: HeaderList = [];
  for (const value of values ?? []) {
    const separator = value.indexOf(":");
    if (separator <= 0) {
      fail(`Invalid --header value: "${value}". Use "Key: value".`);
    }
    headers.push({
      key: value.slice(0, separator).trim(),
      value: value.slice(separator + 1).trim(),
    });
  }
  return headers;
}

function fail(message: string): never {
  console.error(`web-crawler: ${message}`);
  process.exit(1);
}

export function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec) =>
      String.fromCodePoint(Number.parseInt(dec, 10)),
    )
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function extractText(html: string): string {
  const withoutInvisible = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|head)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(
      /<\/(p|div|section|article|li|tr|h[1-6]|br|title|option|blockquote|pre|header|footer|main|nav|td|th|dt|dd|figcaption|summary)\s*>/gi,
      "\n",
    )
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  return decodeEntities(withoutInvisible)
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n");
}

export type Fetcher = (
  url: string,
  init: { headers: Record<string, string>; signal: AbortSignal },
) => Promise<Response>;

export async function fetchText(
  url: string,
  headers: HeaderList,
  timeoutSeconds: number,
  fetcher: Fetcher = fetch,
): Promise<string> {
  const headerRecord: Record<string, string> = {};
  for (const { key, value } of headers) {
    headerRecord[key] = value;
  }
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    timeoutSeconds * 1000,
  );
  try {
    const response = await fetcher(url, {
      headers: headerRecord,
      signal: controller.signal,
    });
    if (!response.ok) {
      fail(`Request failed: HTTP ${response.status} for ${url}`);
    }
    return await response.text();
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      fail(`Request timed out after ${timeoutSeconds}s for ${url}`);
    }
    fail(
      `Request failed for ${url}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  } finally {
    clearTimeout(timer);
  }
}

export function diffLines(
  before: string,
  after: string,
): { added: Array<string>; removed: Array<string> } {
  const beforeSet = new Set(before.split("\n"));
  const afterSet = new Set(after.split("\n"));
  const added: Array<string> = [];
  for (const line of after.split("\n")) {
    if (!beforeSet.has(line) && !added.includes(line)) {
      added.push(line);
    }
  }
  const removed: Array<string> = [];
  for (const line of before.split("\n")) {
    if (!afterSet.has(line) && !removed.includes(line)) {
      removed.push(line);
    }
  }
  return { added, removed };
}

function snapshotPath(dataDir: string, url: string): string {
  const digest = createHash("sha256").update(url).digest("hex").slice(0, 24);
  return join(dataDir, `${digest}.txt`);
}

function printDiff(
  label: string,
  diff: { added: Array<string>; removed: Array<string> },
  contextLines: number,
): void {
  const addedCount = diff.added.length;
  const removedCount = diff.removed.length;
  if (addedCount === 0 && removedCount === 0) {
    console.log(`${label}: no changes`);
    return;
  }
  console.log(
    `${label}: changed (+${addedCount} / -${removedCount} lines)`,
  );
  if (removedCount > 0) {
    console.log("--- removed");
    for (const line of diff.removed.slice(0, contextLines)) {
      console.log(`- ${line}`);
    }
    if (removedCount > contextLines) {
      console.log(`- ... ${removedCount - contextLines} more removed`);
    }
  }
  if (addedCount > 0) {
    console.log("+++ added");
    for (const line of diff.added.slice(0, contextLines)) {
      console.log(`+ ${line}`);
    }
    if (addedCount > contextLines) {
      console.log(`+ ... ${addedCount - contextLines} more added`);
    }
  }
}

function readSnapshot(dataDir: string, url: string): string | null {
  const path = snapshotPath(dataDir, url);
  return existsSync(path) ? readFileSync(path, "utf8") : null;
}

function writeSnapshot(dataDir: string, url: string, text: string): void {
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(snapshotPath(dataDir, url), text, "utf8");
}

async function runCrawl(args: Array<string>): Promise<void> {
  const url = args[0];
  if (!url) fail("crawl requires a <url> argument");
  let timeout = DEFAULT_TIMEOUT_SECONDS;
  let maxLines: number | null = null;
  const headerValues: Array<string> = [];
  for (let i = 1; i < args.length; i += 1) {
    if (args[i] === "--timeout") timeout = Number(args[++i]);
    else if (args[i] === "--lines") maxLines = Number(args[++i]);
    else if (args[i] === "--header") headerValues.push(args[++i]);
    else fail(`Unknown option for crawl: ${args[i]}`);
  }
  const headers = parseHeaders(headerValues);
  const html = await fetchText(url, headers, timeout);
  const text = extractText(html);
  if (maxLines !== null) {
    console.log(text.split("\n").slice(0, maxLines).join("\n"));
    return;
  }
  console.log(text);
}

async function runCheck(args: Array<string>): Promise<boolean> {
  const url = args[0];
  if (!url) fail("check requires a <url> argument");
  let dataDir = DEFAULT_DATA_DIR;
  let timeout = DEFAULT_TIMEOUT_SECONDS;
  let contextLines = DEFAULT_CONTEXT_LINES;
  const headerValues: Array<string> = [];
  for (let i = 1; i < args.length; i += 1) {
    if (args[i] === "--data-dir") dataDir = args[++i];
    else if (args[i] === "--timeout") timeout = Number(args[++i]);
    else if (args[i] === "--context") contextLines = Number(args[++i]);
    else if (args[i] === "--header") headerValues.push(args[++i]);
    else fail(`Unknown option for check: ${args[i]}`);
  }
  const headers = parseHeaders(headerValues);
  const html = await fetchText(url, headers, timeout);
  const text = extractText(html);
  const previous = readSnapshot(dataDir, url);
  writeSnapshot(dataDir, url, text);
  if (previous === null) {
    console.log(`${url}: first snapshot stored (${text.split("\n").length} lines)`);
    return false;
  }
  printDiff(url, diffLines(previous, text), contextLines);
  return previous !== text;
}

async function runWatch(args: Array<string>): Promise<void> {
  const url = args[0];
  if (!url) fail("watch requires a <url> argument");
  let interval = DEFAULT_INTERVAL_SECONDS;
  let maxIterations: number | null = null;
  const rest: Array<string> = [];
  for (let i = 1; i < args.length; i += 1) {
    if (args[i] === "--interval") interval = Number(args[++i]);
    else if (args[i] === "--max-iterations") maxIterations = Number(args[++i]);
    else rest.push(args[i]);
  }
  if (!Number.isFinite(interval) || interval < 1) {
    fail("--interval must be a number of seconds >= 1");
  }
  for (let iteration = 1; iteration !== maxIterations; iteration += 1) {
    const changedNow = await runCheck(rest);
    if (changedNow) {
      console.log(`web-crawler: change detected after ${iteration} check(s)`);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, interval * 1000));
  }
  console.log(
    `web-crawler: no change detected after ${maxIterations ?? "unbounded"} checks`,
  );
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  if (command === "crawl") await runCrawl(args);
  else if (command === "check") await runCheck(args);
  else if (command === "watch") await runWatch(args);
  else {
    fail(
      "usage: bun run scripts/crawl.ts <crawl|check|watch> <url> [options]",
    );
  }
}

if (import.meta.main) {
  await main();
}
