import { WhatIsMementraContent } from "@/app/docs/_components/what-is-mementra-content";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "What is Mementra? - Mementra Docs",
  description:
    "What is Mementra? A personal AI assistant with tools, memory, identity, and a private cloud workspace, different from ChatGPT or Claude.",
  path: "/docs/getting-started/what-is-mementra",
});

export default function WhatIsMementraPage() {
  return <WhatIsMementraContent />;
}
