# Adding a stack

detect.py lists unknown manifests under "unsupported" (Ruby, JVM, Elixir, PHP, Swift, Dart, .NET).
To support one:

1. Fill one row per gate: L2 format, lint, typecheck; L3a dead code; L3b boundaries; L4 frozen install
   and audit; L5b unit + property; L5c model-based; L5d mutation; L5a e2e. Pick maintained tools, verify
   each version on the ecosystem registry, and write the date.
2. Write templates/gates/<stack>.gates with install, fast, full and scheduled lines.
3. Add the manifest to OTHER_MANIFESTS or a real builder in scripts/detect.py, and the toolchain setup
   step to templates/ci/github/guardrails.yml guarded by hashFiles.
4. Add the stack's lockfile and generated files to size_ignore in templates/guardrails/config.
5. Run the skill on a public repo of that stack and record the probe output in the test log.

Known equivalents to start from:

| Stack | Format/lint | Types | Dead code | Boundaries | Property | Mutation | Audit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ruby | rubocop | sorbet / rbs | debride | packwerk | rantly / prop_check | mutant | bundler-audit |
| JVM | spotless, errorprone | compiler | - | ArchUnit | jqwik | PIT | OWASP dependency-check |
| Elixir | mix format, credo | dialyzer | mix xref | boundary | StreamData | muzak | mix_audit |
| PHP | php-cs-fixer | phpstan / psalm | - | deptrac | eris | infection | composer audit |
| .NET | dotnet format | compiler | - | NetArchTest | FsCheck / CsCheck | Stryker.NET | dotnet list package --vulnerable |

These rows are unverified starting points: confirm maintenance and versions before adopting.
