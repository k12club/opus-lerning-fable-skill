# claude-skills

Personal Claude Code skills, each proven by TDD before it ships: a failing baseline first, a skill that fixes the specific failure, then a full ship gate. No skill in here was written on vibes.

## Skills

| Skill | Use when |
|---|---|
| [`executing-ambiguous-tasks`](executing-ambiguous-tasks/SKILL.md) | Handed a large, vague, multi-part task with no obvious starting point; about to claim something is done, fixed, or working; deciding whether to dig into an anomaly or move on. |
| [`runbook-first`](runbook-first/SKILL.md) | Starting to investigate how a system/config/pipeline works on a machine with session memory; about to re-trace code a past session may have already answered; a recorded fact conflicts with the live system. |
| [`exit-path-parity`](exit-path-parity/SKILL.md) | Adding a rule, guard, state transition, or side-effect to code that has more than one entry point or flow variant - the ticket names one path, the invariant belongs to the resource. |
| [`pressure-testing-skills`](pressure-testing-skills/SKILL.md) | Verifying that a new or edited skill actually changes behavior before deploying it - the methodology every skill above was built with. |

Each `SKILL.md` is symlinked into `~/.claude/skills/` so it loads globally across projects.

## Methodology

A skill here is built like a test-driven feature, not written from intuition:

1. **RED** - mine real failures (session memory, git history, live incidents) for a task where a no-skill baseline agent actually fails. If the baseline passes, the skill is not written - see `pressure-testing-skills` for the full loop and the two candidates killed this way (`tracing-behavior-through-layers`, `shared-db-provisioning`).
2. **GREEN** - write the minimal skill addressing the exact failure observed, re-run the same scenarios with the skill loaded.
3. **REFACTOR** - audit the document for internal contradictions after every edit, close new loopholes, re-test until the target failure hits zero.
4. **Ship gate** - a full-width final round (5 reps), a triggering test (does the skill's description fire on the right tasks and stay silent on the wrong ones), and an over-application test (does it add ceremony to trivial work it should exclude).

## test-fixtures/

Regression testbeds built while pressure-testing skills, kept for re-testing against future models:

| Directory | What it traps |
|---|---|
| [`tracing-traps/`](test-fixtures/tracing-traps/) | Four codebases with a config-gated no-op, a middleware that silently caches responses, a background job never scheduled by its own config default, and a runnable script with a `parseInt` truncation bug. Built to test whether an agent traces behavior end-to-end or answers from names/docs/authority. |
| [`parity-traps/`](test-fixtures/parity-traps/) | Two services (checkout, exam attempts) whose naive implementation of a one-line ticket enforces an invariant on only one of two entry points. Mechanically scored - see each `check.js`. |

## Conventions

- One directory per skill at the repo root; `SKILL.md` is the entry point.
- Commit messages: conventional-commit prefix (`feat`/`docs`/`fix`) + Thai description, no AI attribution trailers.
- New skills only get committed after clearing the ship gate above - see each skill's git history for its RED/GREEN/ship trail.
