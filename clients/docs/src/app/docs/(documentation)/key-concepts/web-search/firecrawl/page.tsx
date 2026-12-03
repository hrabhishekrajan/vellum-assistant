import { WebSearchFirecrawlContent } from "@/app/docs/_components/web-search-firecrawl-content";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "Firecrawl - Web Search - Mementra Docs",
  description:
    "How to connect Firecrawl as your web search and web fetch provider in Mementra: API key setup, provider configuration, and usage.",
  path: "/docs/key-concepts/web-search/firecrawl",
});

export default function FirecrawlPage() {
  return <WebSearchFirecrawlContent />;
}
