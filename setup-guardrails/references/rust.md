# Rust

Pins verified 2026-12-09 on crates.io. Toolchain from rust-toolchain.toml when present.

| Gate | Tool | Version |
| --- | --- | --- |
| hooks | lefthook binary, or .githooks with core.hooksPath | 2.3.2 |
| format | cargo fmt --check | toolchain |
| lint + dead code | cargo clippy -D warnings with [lints] from configs/rust/cargo-lints.toml | toolchain |
| unused deps | cargo-machete | 0.10.1 |
| boundaries + deps policy | cargo-deny (bans, licenses, sources); crate visibility (pub(crate)) and workspace crates for module boundaries | 0.22.3 |
| unit/property | cargo test + proptest | proptest 1.12.0 |
| model-based | proptest-state-machine | 0.9.0 |
| mutation | cargo-mutants | 27.1.0 |
| audit | cargo-deny advisories (cargo-audit 0.23.0 is the alternative) | 0.22.3 |
| faster tests (optional) | cargo-nextest | 0.9.152 |

## Configs

- deny.toml from configs/rust/deny.toml; run cargo deny check once and add real licenses to allow.
- Lints: merge configs/rust/cargo-lints.toml into Cargo.toml ([workspace.lints] for workspaces).
- Boundaries between crates: a dependency may only point down the layer list; encode with
  [bans] deny entries per crate (wrappers) or split crates so the wrong import fails to compile.

hygiene format check: format_check.rs = rustfmt --check --edition 2021, format_glob.rs = *.rs.

## Gotchas

- cargo install builds from source; in CI prefer taiki-e/install-action with the same versions.
- cargo-deny and cargo-mutants need a recent stable toolchain; check their MSRV against rust-toolchain.toml.
- Integration tests live in tests/; mark slow ones #[ignore] so check fast stays fast.
