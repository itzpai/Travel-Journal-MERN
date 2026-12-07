# AGENTS.md

## Project Map & Fast Commands
- Deps: `bun install` in `server/` and `client/` first (there is no root package.json)
- Typecheck: `bun run --cwd=server type-check` (server only; client has no typecheck script — `bun run --cwd=client build` covers it). Run BEFORE tests.
- Targeted test: `bun test <path>` (never run full suite during inner loop)
- Commands: Do not commit yourself (never)

## Workflow Routing
- For new features or multi-file changes, load `.agents/skills/project-delivery/SKILL.md` before editing files.

## Learned Guardrails (Promoted Rules)
- [2026-12-03] Always inspect `server/src/types/` before writing new API handlers; duplicate interfaces caused 3 review cycles.

## Learning Promotion Convention
- An insight that fires twice (2+ entries in `.learnings/run-log.md` with the same root cause or lesson) is promoted into "Learned Guardrails" above with its date and the concrete failure that caused it; the log row is then marked `promoted: yes`.
- Promotion is done autonomously by the agent during Post-Run Reflection; the user may prune guardrails at any review.
