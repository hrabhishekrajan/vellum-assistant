import { describe, expect, test } from "bun:test";

import { diffLines, extractText, fetchText } from "./crawl.ts";

const SAMPLE_HTML = `<!doctype html>
<html>
  <head>
    <title>Example</title>
    <style>.hidden { display: none; }</style>
    <script>var ignored = true;</script>
  </head>
  <body>
    <h1>Pricing</h1>
    <p>Pro plan: $20 &amp; up</p>
    <ul>
      <li>Unlimited projects</li>
      <li>Email support</li>
    </ul>
    <!-- build comment -->
  </body>
</html>`;

describe("extractText", () => {
  test("strips tags, scripts, styles, and comments", () => {
    const text = extractText(SAMPLE_HTML);
    expect(text).toContain("Pricing");
    expect(text).toContain("Pro plan: $20 & up");
    expect(text).toContain("Unlimited projects");
    expect(text).not.toContain("ignored");
    expect(text).not.toContain("display: none");
    expect(text).not.toContain("build comment");
  });

  test("collapses whitespace into one line per block", () => {
    const text = extractText("<p>a</p>\n<p>  b   c  </p>");
    expect(text).toBe("a\nb c");
  });
});

describe("diffLines", () => {
  test("reports added and removed lines", () => {
    const diff = diffLines("old line\nshared", "new line\nshared");
    expect(diff.added).toEqual(["new line"]);
    expect(diff.removed).toEqual(["old line"]);
  });

  test("reports no changes for identical text", () => {
    const diff = diffLines("a\nb", "a\nb");
    expect(diff.added).toEqual([]);
    expect(diff.removed).toEqual([]);
  });
});

describe("fetchText", () => {
  test("returns body text on success", async () => {
    const fakeFetcher = (async () =>
      new Response("<p>hello</p>", { status: 200 })) as never;
    const body = await fetchText(
      "https://example.com",
      [],
      5,
      fakeFetcher as never,
    );
    expect(body).toContain("hello");
  });
});
