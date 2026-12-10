# Go

Pins verified 2026-12-09 (proxy.golang.org, GitHub releases). Requires the go version in go.mod.

| Gate | Tool | Version |
| --- | --- | --- |
| hooks | lefthook (go install github.com/evilmartians/lefthook/v2@v2.3.2) | 2.3.2 |
| format | gofmt -l (toolchain) | toolchain |
| lint | golangci-lint v2 (includes staticcheck, unused, depguard, gosec) | v2.16.0 |
| typecheck | go vet ./... (go build is implied) | toolchain |
| dead code | deadcode -test (golang.org/x/tools/cmd/deadcode) + golangci unused | v0.54.0 |
| module tidy | go mod tidy -diff (Go >= 1.23) | toolchain |
| boundaries | go-arch-lint (components) or golangci depguard (deny lists) | v1.19.3 |
| unit/property | go test -race + pgregory.net/rapid, native fuzzing (go test -fuzz) | rapid v1.3.0 |
| model-based | rapid state machines (t.Repeat with action map) | v1.3.0 |
| mutation | gremlins | v0.8.0 |
| audit | govulncheck (golang.org/x/vuln/cmd/govulncheck) | v1.10.0 |

## Configs

- .golangci.yml from configs/go/golangci.yml. Keep "version: 2". Point depguard rules at real packages.
- .go-arch-lint.yml from configs/go/go-arch-lint.yml when the repo has internal/ layers; otherwise use
  only depguard and skip go-arch-lint (remove it from the tools gate).
- Add rapid with: go get pgregory.net/rapid@v1.3.0.

hygiene format check: gofmt -l prints instead of failing, so use
format_check.go = sh -c 'test -z "$(gofmt -l "$@")"' gofmt and format_glob.go = *.go.

## Gotchas

- golangci-lint upstream prefers binary installs over go install; go install works and keeps local and CI
  versions identical. Switch to the official install script if build time matters.
- deadcode starts from main packages. In a library (no package main) it reports the public API as
  unreachable: drop the dead-code gate there and rely on golangci-lint "unused".
- deadcode exits 0 even when it reports; the gate wraps it in test -z.
- A go.mod without a "go" directive breaks setup-go's go-version-file: add the directive (go mod edit -go=<version>).
- Integration tests use the "integration" build tag (//go:build integration) so check fast skips them.
- Generated code (protobuf, sqlc, mocks): exclude in .golangci.yml "exclusions.paths" and in size_ignore.
