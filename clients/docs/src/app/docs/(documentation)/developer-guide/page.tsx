import { DeveloperGuideContent } from "@/app/docs/_components/developer-guide-content";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "Developer Guide - Mementra Docs",
  description:
    "Technical reference for contributors and developers working on the Mementra Assistant platform.",
  path: "/docs/developer-guide",
});

export default function DeveloperGuidePage() {
  return <DeveloperGuideContent />;
}
