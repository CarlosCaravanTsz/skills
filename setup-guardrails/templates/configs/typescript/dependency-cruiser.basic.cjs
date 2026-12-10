// @ts-check
// Minimal dependency-cruiser config for an app without a packages/ layout (TS 7 + SWC).
// Add layering rules at the end of "forbidden" once the app has real layers.
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error", from: {}, to: { circular: true, dependencyTypesNot: ["type-only"], viaOnly: { dependencyTypesNot: ["type-only"] } } },
    { name: "not-to-unresolvable", comment: "absolute /paths are bundler public assets", severity: "error", from: {}, to: { couldNotResolve: true, pathNot: "^/" } },
    { name: "no-undeclared-npm-dependency", severity: "error", from: {}, to: { dependencyTypes: ["npm-no-pkg", "npm-unknown"] } },
    { name: "not-to-dev-dep", severity: "error", from: { path: "^src/", pathNot: "\\.(test|spec)\\.[jt]sx?$" }, to: { dependencyTypes: ["npm-dev"], dependencyTypesNot: ["type-only"] } },
    { name: "not-to-test", severity: "error", from: { pathNot: "(^|/)(tests?|__tests__)/|\\.(test|spec)\\.[jt]sx?$" }, to: { path: "(^|/)(tests?|__tests__)/|\\.(test|spec)\\.[jt]sx?$" } },
  ],
  options: {
    parser: "swc",
    // TypeScript <= 6 with "paths" aliases: add tsConfig: { fileName: "tsconfig.json" }.
    // TypeScript 7 has no compiler API: keep tsConfig unset and prefer package.json "imports" (#/...) aliases.
    tsPreCompilationDeps: false,
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(^|/)(dist|coverage|\\.stryker-tmp)/|\\.d\\.ts$" },
    enhancedResolveOptions: { exportsFields: ["exports"], conditionNames: ["import", "require", "node", "default", "types"], extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json"] },
  },
}
