// Must be the first import in index.ts so that process.env.MEMENTRA_ENVIRONMENT
// is seeded before any other module reads it at module scope.
declare const __MEMENTRA_ENVIRONMENT__: string;

process.env.MEMENTRA_DESKTOP_APP = "1";

if (
  typeof __MEMENTRA_ENVIRONMENT__ === "string" &&
  !process.env.MEMENTRA_ENVIRONMENT
) {
  process.env.MEMENTRA_ENVIRONMENT = __MEMENTRA_ENVIRONMENT__;
}
