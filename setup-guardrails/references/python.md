# Python

Pins verified 2026-12-09 on PyPI. uv is the default runner; poetry/pdm/pip repos keep theirs.

| Gate | Default tool | Version | Keep instead when present |
| --- | --- | --- | --- |
| hooks | lefthook (pip/uv) or existing pre-commit/prek | 2.3.2 / 4.7.0 | pre-commit, prek |
| format + lint | ruff | 0.17.6 | black + flake8/isort: propose replacing with ruff |
| typecheck | mypy --strict | 2.4.1 | pyright 1.1.414, basedpyright 1.40.2, ty |
| dead code | vulture | 2.16 | - |
| unused/missing deps | deptry | 0.25.1 | - |
| boundaries | import-linter (lint-imports) | 2.17 (Python >= 3.11) | - |
| unit/property | pytest + hypothesis | 9.2.0 / 6.170.36 | - |
| model-based | hypothesis.stateful (RuleBasedStateMachine) | 6.170.36 | - |
| mutation | mutmut (Linux/macOS) | 3.10.0 | cosmic-ray 8.9.0 (Windows, or distributed runs) |
| e2e | pytest-playwright + playwright | 0.10.0 / 1.65.3 | - |
| audit | pip-audit (run in the project env) | 2.10.1 | - |

## Package managers

| PM | Frozen install | Run prefix | Add dev tool |
| --- | --- | --- | --- |
| uv | uv sync --locked --all-groups | uv run | uv add --dev ruff==0.17.6 |
| poetry | poetry install --sync (poetry check --lock first) | poetry run | poetry add --group dev ruff==0.17.6 |
| pdm | pdm sync --clean | pdm run | pdm add -dG dev ruff==0.17.6 |
| pip | pip install -r requirements-dev.txt (hash-pinned with pip-compile) | python -m | add to requirements-dev.in |

## Configs

Merge configs/python/pyproject.guardrails.toml into the project's pyproject.toml: add missing tables,
keep stricter existing values, and replace PACKAGE with the import name. import-linter contracts come
from the real package layout; delete the example contract that does not fit.

hygiene format check: format_check.py = uv run ruff format --check, format_glob.py = *.py *.pyi.

## Gotchas

- In a uv workspace, run gates from the member that owns the code (cd backend && uv run ...), or from the
  root with --package.
- mypy --strict on a legacy repo: start with strict = true plus per-module ignore_errors overrides listed
  as a ratchet, and delete one override per change that touches the module.
- vulture reports framework entry points (FastAPI routes, pydantic validators, pytest fixtures) as unused:
  vulture --make-whitelist > vulture_whitelist.py, add it to [tool.vulture] paths and to ruff "extend-exclude".
- deptry flags drivers and plugins loaded by name (psycopg, python-multipart, email-validator) as DEP002:
  list them in [tool.deptry.per_rule_ignores] with the reason in a comment.
- import-linter: forbidden contracts that name external packages need include_external_packages = true.
- A root conftest.py with autouse fixtures that need services (DB) makes every test an integration test.
  Put pure property tests in a sibling folder without that conftest (tests_pure/) for the fast gate.
- mutmut 3 does not run on Windows; use cosmic-ray there.
- pip-audit audits the active environment; uv run --with pip-audit keeps it out of the lockfile.
- Hypothesis profiles: register a "ci" profile with more examples and select it in CI with
  HYPOTHESIS_PROFILE=ci.
