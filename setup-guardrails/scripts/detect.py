#!/usr/bin/env python3
"""Detect a repo's stacks and existing guardrails; print a layer plan as JSON.

Usage: python3 detect.py [repo-root]   (Python >= 3.9, stdlib only)
"""
import fnmatch
import json
import os
import re
import subprocess
import sys

SKIP_DIRS = {".git", "node_modules", ".venv", "venv", "vendor", "target", "dist", "build",
             ".next", ".turbo", "__pycache__", ".mypy_cache", ".ruff_cache", ".pytest_cache",
             "coverage", ".stryker-tmp", "mutants.out", ".tox", "site-packages"}
MAX_DEPTH = 4
SRC_EXT = {"typescript": (".ts", ".tsx", ".mts", ".cts"), "javascript": (".js", ".jsx", ".mjs", ".cjs"),
           "python": (".py",), "go": (".go",), "rust": (".rs",)}
OTHER_MANIFESTS = {"Gemfile": "ruby", "pom.xml": "jvm", "build.gradle": "jvm", "build.gradle.kts": "jvm",
                   "mix.exs": "elixir", "composer.json": "php", "Package.swift": "swift", "pubspec.yaml": "dart"}
JS_TOOLS = {"format": ["oxfmt", "prettier", "@biomejs/biome", "dprint"],
            "lint": ["oxlint", "eslint", "@biomejs/biome"],
            "typecheck": ["typescript", "@typescript/native-preview"],
            "boundaries": ["dependency-cruiser", "eslint-plugin-boundaries", "madge"],
            "deadcode": ["knip", "ts-prune"],
            "unit": ["vitest", "jest", "mocha", "ava"],
            "property": ["fast-check", "@fast-check/vitest"],
            "model": ["@xstate/test", "@xstate/graph"],
            "mutation": ["@stryker-mutator/core"],
            "e2e": ["@playwright/test", "playwright", "cypress"],
            "hooks": ["lefthook", "husky", "simple-git-hooks", "lint-staged"]}
JS_FRAMEWORKS = ["next", "react", "vue", "svelte", "@sveltejs/kit", "astro", "@remix-run/node", "react-router",
                 "@tanstack/react-start", "express", "hono", "fastify", "@nestjs/core", "effect", "xstate",
                 "prisma", "@prisma/client", "drizzle-orm", "@supabase/supabase-js", "electron"]
PY_TOOLS = {"format": ["ruff", "black"], "lint": ["ruff", "flake8", "pylint"],
            "typecheck": ["mypy", "pyright", "basedpyright", "ty"], "boundaries": ["import-linter"],
            "deadcode": ["vulture", "deptry"], "unit": ["pytest"], "property": ["hypothesis"],
            "model": ["hypothesis"], "mutation": ["mutmut", "cosmic-ray"],
            "e2e": ["playwright", "pytest-playwright"], "hooks": ["pre-commit", "prek"]}
PY_FRAMEWORKS = ["fastapi", "django", "flask", "sqlalchemy", "sqlmodel", "alembic", "pydantic", "celery", "transitions"]
WEB_UI = {"next", "react", "vue", "svelte", "@sveltejs/kit", "astro", "@remix-run/node", "react-router",
          "@tanstack/react-start", "electron", "django", "flask"}
SERVICE = {"express", "hono", "fastify", "@nestjs/core", "fastapi", "django", "flask", "net/http", "axum",
           "actix-web", "gin", "echo", "chi", "prisma", "@prisma/client", "drizzle-orm", "sqlalchemy",
           "sqlmodel", "@supabase/supabase-js", "sqlx", "diesel", "pgx", "gorm"}
SIGNALS = {"state": re.compile(r"state ?machine|createMachine|reducer|transition\(|RuleBasedStateMachine|enum \w*State\b"),
           "concurrency": re.compile(r"go func|sync\.Mutex|tokio::spawn|Arc<Mutex|asyncio\.gather|threading\.|new Worker\(|Promise\.all\(|celery|SELECT .* FOR UPDATE|advisory_lock"),
           "money": re.compile(r"\b(amount|balance|currency|cents|ledger|invoice|allocation)\b", re.I)}


def walk(root):
    for dirpath, dirnames, filenames in os.walk(root):
        rel = os.path.relpath(dirpath, root)
        depth = 0 if rel == "." else rel.count(os.sep) + 1
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith(".") or d in (".github", ".husky", ".githooks", ".guardrails")]
        yield rel, depth, dirnames, filenames


def read(path, limit=400_000):
    try:
        with open(path, encoding="utf-8", errors="replace") as fh:
            return fh.read(limit)
    except OSError:
        return ""


def load_toml(path):
    text = read(path)
    try:
        import tomllib  # Python >= 3.11
        return tomllib.loads(text), text
    except Exception:
        return {}, text


def git(root, *args):
    try:
        return subprocess.run(["git", "-C", root, *args], capture_output=True, text=True, timeout=20).stdout.strip()
    except Exception:
        return ""


def present(names, deps):
    return [n for n in names if n in deps]


def js_stack(root, rel, files_here):
    pkg = json.loads(read(os.path.join(root, rel, "package.json")) or "{}")
    deps = {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {}), **pkg.get("peerDependencies", {})}
    catalog = pkg.get("catalog", {}) or (pkg.get("workspaces", {}) if isinstance(pkg.get("workspaces"), dict) else {}).get("catalog", {})
    d = os.path.join(root, rel)
    pm = "npm"
    for lock, name in (("bun.lock", "bun"), ("bun.lockb", "bun"), ("pnpm-lock.yaml", "pnpm"), ("yarn.lock", "yarn"), ("package-lock.json", "npm")):
        if os.path.exists(os.path.join(d, lock)):
            pm = name
            break
    pm = (pkg.get("packageManager") or pm).split("@")[0]
    ws = pkg.get("workspaces") or []
    if isinstance(ws, dict):
        ws = ws.get("packages", [])
    if os.path.exists(os.path.join(d, "pnpm-workspace.yaml")):
        ws = ws or re.findall(r"-\s*['\"]?([^'\"\n]+)", read(os.path.join(d, "pnpm-workspace.yaml")))
    member_deps = dict(deps)
    for r2, _, _, fn in walk(d):
        if r2 != "." and "package.json" in fn:
            sub = json.loads(read(os.path.join(d, r2, "package.json")) or "{}")
            member_deps.update({**sub.get("dependencies", {}), **sub.get("devDependencies", {})})
    member_deps.update(catalog)
    ts = "typescript" in member_deps or os.path.exists(os.path.join(d, "tsconfig.json"))
    scripts = pkg.get("scripts", {})
    tools = {k: present(v, member_deps) for k, v in JS_TOOLS.items()}
    if any("bun test" in s for s in scripts.values()):
        tools["unit"].append("bun:test")
    runtime = "bun" if pm == "bun" else ("deno" if os.path.exists(os.path.join(d, "deno.json")) else "node")
    node_pin = next((f for f in (".node-version", ".nvmrc", ".tool-versions") if os.path.exists(os.path.join(d, f))), None)
    return {"lang": "typescript" if ts else "javascript", "root": rel, "package_manager": pm, "runtime": runtime,
            "monorepo": bool(ws), "workspaces": ws, "frameworks": present(JS_FRAMEWORKS, member_deps),
            "scripts": sorted(scripts), "tools": tools, "version_file": node_pin,
            "configs": sorted(f for f in files_here if re.match(r"(\.oxlintrc|\.oxfmtrc|eslint\.config|\.eslintrc|biome\.json|\.prettierrc|prettier\.config|knip\.|\.dependency-cruiser|stryker\.config|playwright\.config|vitest\.config|jest\.config|tsconfig)", f))}


def py_names(data, text):
    proj = data.get("project", {}) or {}
    specs = list(proj.get("dependencies", []))
    for group in list((proj.get("optional-dependencies", {}) or {}).values()) + list((data.get("dependency-groups", {}) or {}).values()):
        specs += [g for g in group if isinstance(g, str)]
    poetry = (data.get("tool", {}) or {}).get("poetry", {}) or {}
    specs += list((poetry.get("dependencies", {}) or {}).keys()) + list((poetry.get("dev-dependencies", {}) or {}).keys())
    for grp in (poetry.get("group", {}) or {}).values():
        specs += list((grp.get("dependencies", {}) or {}).keys())
    if not data:
        specs += re.findall(r"^\s*([A-Za-z0-9_.\-]+)", text, re.M)
    names = {m.group(0).lower().replace("_", "-") for m in (re.match(r"[A-Za-z0-9_.\-]+", x) for x in specs) if m}
    for t in ("ruff", "mypy", "pyright", "importlinter", "vulture", "deptry", "mutmut", "pytest", "ty"):
        if t in (data.get("tool", {}) or {}) or "[tool.%s" % t in text:
            names.add({"importlinter": "import-linter"}.get(t, t))
    return names


def py_stack(root, rel, files_here):
    d = os.path.join(root, rel)
    names, rp, members = set(), "", []
    for r2, _, _, fn in walk(d):
        for f in ("pyproject.toml", "requirements.txt", "requirements-dev.txt", "setup.cfg"):
            if f in fn:
                path = os.path.join(d, r2, f)
                data, text = load_toml(path) if f == "pyproject.toml" else ({}, read(path))
                names |= py_names(data, text)
                rp = rp or ((data.get("project", {}) or {}).get("requires-python", "") if data else "")
                if r2 != "." and f == "pyproject.toml":
                    members.append(r2)
        if ".importlinter" in fn:
            names.add("import-linter")
    pm = next((n for f, n in (("uv.lock", "uv"), ("poetry.lock", "poetry"), ("pdm.lock", "pdm"), ("Pipfile.lock", "pipenv")) if os.path.exists(os.path.join(d, f))), "pip")
    return {"lang": "python", "root": rel, "package_manager": pm, "requires_python": rp,
            "monorepo": bool(members), "members": members, "frameworks": present(PY_FRAMEWORKS, names),
            "tools": {k: present(v, names) for k, v in PY_TOOLS.items()},
            "version_file": ".python-version" if os.path.exists(os.path.join(d, ".python-version")) else None}


def go_stack(root, rel, files_here):
    d = os.path.join(root, rel)
    mod = read(os.path.join(d, "go.mod"))
    gov = (re.search(r"^go (\S+)", mod, re.M) or [None, None])[1]
    deps = set(re.findall(r"^\s*([\w./\-]+) v", mod, re.M))
    fw = [n for n, p in (("gin", "gin-gonic/gin"), ("echo", "labstack/echo"), ("chi", "go-chi/chi"), ("pgx", "jackc/pgx"), ("gorm", "gorm.io/gorm")) if any(p in x for x in deps)]
    has = lambda *fs: [f for f in fs if os.path.exists(os.path.join(d, f))]
    return {"lang": "go", "root": rel, "package_manager": "go", "go_version": gov,
            "monorepo": os.path.exists(os.path.join(d, "go.work")), "frameworks": fw,
            "tools": {"lint": has(".golangci.yml", ".golangci.yaml", ".golangci.toml"),
                      "boundaries": has(".go-arch-lint.yml", ".go-arch-lint.yaml"),
                      "property": [x for x in deps if x in ("pgregory.net/rapid", "github.com/leanovate/gopter")],
                      "mutation": has(".gremlins.yaml", ".gremlins.yml")}}


def rust_stack(root, rel, files_here):
    d = os.path.join(root, rel)
    data, text = load_toml(os.path.join(d, "Cargo.toml"))
    has = lambda *fs: [f for f in fs if os.path.exists(os.path.join(d, f))]
    return {"lang": "rust", "root": rel, "package_manager": "cargo",
            "monorepo": "[workspace]" in text, "frameworks": [f for f in ("axum", "actix-web", "tokio", "sqlx", "diesel") if re.search(r"^%s\s*=" % f, text, re.M)],
            "toolchain_file": (has("rust-toolchain.toml", "rust-toolchain") or [None])[0],
            "tools": {"format": has("rustfmt.toml", ".rustfmt.toml"), "lint": has("clippy.toml", ".clippy.toml"),
                      "boundaries": has("deny.toml"), "property": ["proptest"] if "proptest" in text else [],
                      "mutation": has("mutants.toml", ".cargo/mutants.toml")}}


def main():
    root = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
    stacks, unsupported, migrations, workflows = [], [], [], []
    candidates = []
    counts = {k: 0 for k in SRC_EXT}
    hits = {k: 0 for k in SIGNALS}
    scanned = 0
    top_src_dirs = set()
    for rel, depth, dirnames, files in walk(root):
        base = os.path.basename(rel)
        parent = os.path.basename(os.path.dirname(rel))
        if base in ("migrations", "migrate") or (base == "versions" and parent == "alembic") or (base == "drizzle" and "meta" in dirnames):
            migrations.append(rel)
        for f in files:
            for lang, exts in SRC_EXT.items():
                if f.endswith(exts):
                    counts[lang] += 1
                    top_src_dirs.add(rel.split(os.sep)[0])
                    if scanned < 3000:
                        scanned += 1
                        txt = read(os.path.join(root, rel, f), 200_000)
                        for k, rx in SIGNALS.items():
                            hits[k] += len(rx.findall(txt))
        if rel.startswith(".github" + os.sep + "workflows"):
            workflows += [os.path.join(rel, f) for f in files if f.endswith((".yml", ".yaml"))]
        if depth > MAX_DEPTH:
            continue
        for manifest, lang in (("package.json", "js"), ("pyproject.toml", "python"), ("setup.py", "python"),
                               ("requirements.txt", "python"), ("go.mod", "go"), ("Cargo.toml", "rust")):
            if manifest in files:
                candidates.append((lang, rel, files))
        for f, lang in OTHER_MANIFESTS.items():
            if f in files:
                unsupported.append({"lang": lang, "root": rel, "manifest": f})
    builders = {"js": js_stack, "python": py_stack, "go": go_stack, "rust": rust_stack}
    roots = {}
    for lang, rel, files in sorted(candidates, key=lambda c: (c[1] != ".", c[1].count(os.sep), c[1])):
        taken = roots.setdefault(lang, [])
        if rel in taken or any(t == "." or rel.startswith(t + os.sep) for t in taken):
            continue
        taken.append(rel)
        stacks.append(builders[lang](root, rel, files))
    exists = lambda *ps: [p for p in ps if os.path.exists(os.path.join(root, p))]
    hooks_path = git(root, "config", "--get", "core.hooksPath")
    hook_runner = ("lefthook" if exists("lefthook.yml", ".lefthook.yml", "lefthook.yaml", ".lefthook.yaml") else
                   "husky" if exists(".husky") else "pre-commit" if exists(".pre-commit-config.yaml") else
                   "custom" if hooks_path or exists(".githooks") else "none")
    wf_text = "".join(read(os.path.join(root, w)) for w in workflows)
    hook_text = "".join(read(os.path.join(root, p)) for p in exists("lefthook.yml", ".lefthook.yml", ".pre-commit-config.yaml", ".husky/pre-commit", ".githooks/pre-commit"))
    forbidden = [".env", ".env.*", "*.pem", "*.key", "*.p12", "*.pfx", "id_rsa", "id_ed25519"]
    allowed = [".env.example", ".env.sample", ".env.template"]
    tracked = git(root, "ls-files").splitlines()
    tracked_forbidden = [p for p in tracked if any(fnmatch.fnmatch(os.path.basename(p), g) for g in forbidden)
                         and not any(fnmatch.fnmatch(os.path.basename(p), g) for g in allowed)]
    oversized = sum(1 for p in tracked if os.path.isfile(os.path.join(root, p)) and os.path.getsize(os.path.join(root, p)) > 22000)
    gr_version = read(os.path.join(root, ".guardrails", "VERSION")).strip() or None
    gates = [l for l in read(os.path.join(root, ".guardrails", "gates")).splitlines() if l.strip() and not l.startswith("#")]
    existing = {"hook_runner": hook_runner, "hooks_path": hooks_path or None,
                "hygiene_wired": ".guardrails/hygiene.sh" in hook_text,
                "ci": workflows + exists(".gitlab-ci.yml", ".circleci/config.yml", "azure-pipelines.yml", "bitbucket-pipelines.yml"),
                "ci_runs_guardrails": ".guardrails/check.sh" in wf_text,
                "secret_scan": bool(exists(".gitleaks.toml") or "gitleaks" in wf_text + hook_text),
                "tracked_forbidden": tracked_forbidden, "files_over_22000_bytes": oversized,
                "guardrails_version": gr_version, "gates": len(gates),
                "agent_docs": exists("AGENTS.md", "CLAUDE.md", "CODING_STANDARDS.md", ".cursor/rules")}
    src_files = sum(counts.values())
    all_fw = {f for s in stacks for f in s.get("frameworks", [])}
    for s in stacks:  # go test and cargo test are built in
        if s["lang"] in ("go", "rust"):
            s["tools"].setdefault("unit", ["go test" if s["lang"] == "go" else "cargo test"])
    any_tool = lambda k: any(s.get("tools", {}).get(k) for s in stacks)
    monorepo = any(s.get("monorepo") for s in stacks) or len(stacks) > 1
    def L(i, name, adoption, decision, reason):
        return {"id": i, "name": name, "adoption": adoption, "decision": decision, "reason": reason}
    layers = [
        L("L1", "commit-hygiene", "always", "adopt", "every repo"),
        L("L2", "static-gates", "always", "adopt", "every repo"),
        L("L3a", "dead-code", "always", "adopt", "every repo"),
        L("L3b", "boundaries", "when-applicable",
          "adopt" if monorepo or src_files >= 40 or any_tool("boundaries") else "skip",
          "monorepo/multi-stack, >=40 source files, or already configured" if (monorepo or src_files >= 40 or any_tool("boundaries")) else "small single-module repo (%d source files)" % src_files),
        L("L4", "supply-chain", "always", "adopt", "every repo with dependencies"),
        L("L5a", "integration-e2e", "when-applicable",
          "adopt" if all_fw & (WEB_UI | SERVICE) or any_tool("e2e") else "skip",
          "frameworks: %s" % sorted(all_fw & (WEB_UI | SERVICE)) if all_fw & (WEB_UI | SERVICE) else "library/CLI: no UI or service framework"),
        L("L5b", "property-tests", "when-applicable", "adopt" if any_tool("unit") or any_tool("property") else "propose",
          "test runner present" if any_tool("unit") or any_tool("property") else "no test runner detected"),
        L("L5c", "model-based-tests", "opt-in", "propose" if hits["state"] >= 3 else "skip", "state-machine signals: %d" % hits["state"]),
        L("L5d", "mutation-tests", "opt-in", "propose" if src_files >= 30 and (any_tool("unit") or any_tool("property")) else "skip",
          "%d source files, tests %s" % (src_files, "present" if any_tool("unit") else "absent")),
        L("L6", "formal-methods", "opt-in",
          "propose" if src_files >= 50 and (hits["concurrency"] >= 5 or hits["state"] >= 5 or hits["money"] >= 20) else "skip",
          "signals concurrency=%d state=%d money=%d, %d source files" % (hits["concurrency"], hits["state"], hits["money"], src_files)),
        L("L7", "runtime-invariants", "when-applicable", "adopt" if all_fw & SERVICE else "skip",
          "service boundary present" if all_fw & SERVICE else "no external input boundary detected"),
        L("L8", "ci-gate", "always", "adopt", "hooks can be skipped with --no-verify; CI is authoritative"),
        L("L9", "judgment-and-feedback", "always", "adopt", "CODING_STANDARDS + rule table + review hand-offs"),
    ]
    out = {"root": root, "git": bool(git(root, "rev-parse", "--git-dir")), "default_branch": (git(root, "symbolic-ref", "--short", "refs/remotes/origin/HEAD") or "").replace("origin/", "") or None,
           "stacks": stacks, "unsupported": unsupported, "migrations": sorted(migrations),
           "source_files": counts, "signals": hits, "existing": existing, "layers": layers}
    json.dump(out, sys.stdout, indent=1)
    sys.stdout.write("\n")


if __name__ == "__main__":
    main()
