/** Neutral entry point for the phase's test-only replay. */
export function main(_args: readonly string[]): number {
  return 0;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
