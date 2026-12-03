import { SkillsReferenceWatcherContent } from "@/app/docs/_components/skills-reference-watcher-content";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "Watcher - Mementra Docs",
  description:
    "Watcher skill for Mementra — polls external services for changes and notifies you when something happens.",
  path: "/docs/skills-reference/watcher",
});

export default function SkillsReferenceWatcherPage() {
  return <SkillsReferenceWatcherContent />;
}
