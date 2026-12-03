import { SkillsReferenceAppBuilderContent } from "@/app/docs/_components/skills-reference-app-builder-content";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "App Builder - Mementra Docs",
  description:
    "App Builder skill for Mementra — create interactive web apps with HTML, CSS, and JavaScript through conversation.",
  path: "/docs/skills-reference/app-builder",
});

export default function SkillsReferenceAppBuilderPage() {
  return <SkillsReferenceAppBuilderContent />;
}
