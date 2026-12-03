---
name: project-delivery
description: Standard workflow for implementing, verifying, and reviewing features in this repo.
---

## Execution Phases & Time Targets

1. **Requirement Capture (Phase 0, < 2 min):** Write the acceptance criteria (what "done" means for this task) and an explicit "will NOT do" list. Re-read both before finishing the task — they are the drift guard and the checklist for the Requirement Review.
2. **Context Discovery (< 2 min):** Read target files + existing tests first. Always inspect `server/src/types/` before writing new API handlers. Do not run broad repo greps if paths are known.
3. **Implementation:** Make minimal, scoped edits matching existing patterns. Stay inside the Phase 0 scope; new scope means updating Phase 0 first.
4. **Fast Verification (< 1 min):** Run typecheck first, then targeted unit tests. Fix failures before broader checks. `bun run typecheck` covers code only — for docs-only changes, verify by re-reading the files and checking every referenced path exists.
5. **Requirement Review:** Check every Phase 0 acceptance criterion against the actual change. Any failure returns to Implementation. Max 3 refine cycles; if criteria still fail, stop and report which criteria fail and why.
6. **Post-Run Reflection:** Append one entry to `.learnings/run-log.md` (schema below) with actual vs target phase durations and the reason for any missed target. On any command failure, append a failure entry immediately — do not wait for end of run.

## Run Log Schema (`.learnings/run-log.md`)

`| date | task | criteria result | durations (actual vs target) | failures | root cause | insight | promoted |`

- One row per run; append only, never rewrite history.
- Mid-run command failures get their own row immediately with `criteria result: partial` and the failing step.
- New insights start with `promoted: no`.

## Learning Promotion

- An insight that fires twice (2+ log entries with the same root cause or lesson) is promoted into AGENTS.md → "Learned Guardrails" with its date and the concrete failure that caused it, then marked `promoted: yes` in the log.
- Promotion is performed by the agent autonomously during Post-Run Reflection; the user may prune guardrails at any review.
