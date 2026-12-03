export function logHatchNextSteps(
  log: (message: string) => void,
  instanceName: string,
): void {
  log("Next steps:");
  log("  mementra client");
  log('  mementra message "hello"');
  log("  mementra events");
  log("  mementra ps");
  log(`  mementra use ${instanceName}`);
  log("");
}
