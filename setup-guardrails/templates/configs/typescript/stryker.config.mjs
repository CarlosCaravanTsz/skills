// @ts-check
// Mutation testing (L5d), scheduled only. Place in the package that holds pure logic and run from there.
// TypeScript 7 (native) has no JS compiler API: keep checkers [] and "tsconfig.json" in ignorePatterns.
// On TypeScript <= 6 you may add "@stryker-mutator/typescript-checker" and drop both workarounds.
export default {
  packageManager: "npm",
  testRunner: "vitest",
  plugins: ["@stryker-mutator/vitest-runner"],
  checkers: [],
  mutate: ["src/**/*.ts", "!src/**/*.test.ts"],
  ignorePatterns: ["tsconfig.json", "reports", "coverage", "dist"],
  reporters: ["progress", "clear-text", "html"],
  thresholds: { high: 80, low: 60, break: 50 },
  incremental: true,
  incrementalFile: "reports/mutation/stryker-incremental.json",
}
