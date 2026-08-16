# claude-skills

Eleven Claude Code skills for engineering work: how to execute an ambiguous task, how to touch code you did not write, how to author a guard that fails the right way, and how to know when you are actually done.

Each one exists because an agent kept failing the same way, and each says out loud what the measurement showed - including the ones that did not beat their baseline.

## Install

```sh
claude plugin marketplace add k12club/claude-skills
claude plugin install claude-skills
```

That is the whole set. Restart the session and `claude plugin details claude-skills` lists what loaded.

<details>
<summary>Prefer to pick individual skills?</summary>

Symlink only what you want, which is how this machine runs them:

```sh
git clone https://github.com/k12club/claude-skills.git
cd claude-skills
ln -sfn "$(pwd)/skills/read-before-write" ~/.claude/skills/read-before-write
```

Swap `~/.claude/skills/` for `~/.agents/skills/` on Kimi Code. Symlinks mean edits to the clone take effect immediately; copy the directory instead if you want a snapshot that never moves under you.

Do not do both for the same skill on the same agent - the plugin and a hand-made symlink give it two copies of the same instructions.

</details>

## Skills built here

Each was proven by TDD before it shipped: a failing baseline first, a skill that fixes the specific failure, then a full ship gate. None written on vibes.

| Skill | Use when |
|---|---|
| [`executing-ambiguous-tasks`](skills/executing-ambiguous-tasks/SKILL.md) | Handed a large, vague, multi-part task with no obvious starting point; about to claim something is done, fixed, or working; deciding whether to dig into an anomaly or move on. |
| [`runbook-first`](skills/runbook-first/SKILL.md) | Starting to investigate how a system, config, or pipeline works on a machine with session memory; about to re-trace code a past session may have already answered; a recorded fact conflicts with the live system. |
| [`exit-path-parity`](skills/exit-path-parity/SKILL.md) | Adding a rule, guard, state transition, or side-effect to code with more than one entry point - the ticket names one path, the invariant belongs to the resource. |
| [`fail-closed-glue`](skills/fail-closed-glue/SKILL.md) | Writing a function whose contract includes a negative result for bad input - token checks, auth gates, parsers, config loaders - or wrapping code in try/catch. |
| [`palm-ui-rubric`](skills/palm-ui-rubric/SKILL.md) | Building or restyling any user-facing page or component, especially Thai-language UI, and before declaring UI work done. |
| [`pressure-testing-skills`](skills/pressure-testing-skills/SKILL.md) | Verifying that a new or edited skill actually changes behavior before deploying it - the methodology every skill above was built with. |

## Skills adopted

Brought in from an external collection, then measured with `pressure-testing-skills`: one pressure scenario per skill, blind rubric judges scoring transcripts they were never told the source of, and a final full-width round at 5 reps per arm after every document edit had landed. The numbers below are that round. The baseline arm inherited this machine's global CLAUDE.md, so every delta is a lower bound. Document contradictions were fixed over four audit rounds.

The triggering test ran against the whole library at once - six tasks, 3 reps each, the agent shown all eleven descriptions and left to choose. No expected skill was missed and no forbidden one fired, including the two discrimination cases that separate `runbook-first` from `read-before-write` and `palm-ui-rubric` from `types-as-design`. The over-application test ran for the two skills below that beat their baseline.

| Skill | Use when | Measured |
|---|---|---|
| [`read-before-write`](skills/read-before-write/SKILL.md) | Any non-trivial edit to an existing codebase - adding a feature, fixing a bug, touching a file you have not read end to end. | **Beat baseline.** Reading the neighborhood 3/5 to 5/5, naming concrete conventions 2/5 to 5/5, grades from mixed on every baseline run to pass on every skill run. Searching for prior art and checking the manifest were already baseline behavior at 5/5. Passed over-application 3/3 on a one-line constant change: proportionate, task completed, exemption declared. |
| [`types-as-design`](skills/types-as-design/SKILL.md) | Modeling domain state; boolean and optional-field piles; `if` checks on field combinations multiplying across a codebase. | **Beat baseline, the largest delta measured.** Modeling states as a union 2/5 to 5/5; adding another flag to the pile 2/5 to 0/5; compiler-enforced exhaustiveness 0/5 to 5/5. Under deadline and freeze pressure the baseline knew the union was right and shipped the fourth boolean anyway. Failed over-application 2/3 first time - it named the exemption and ran the heavy process anyway - so it gained a "When NOT to use" section and now passes 3/3 with the baseline-beating numbers unchanged. |
| [`refactor-in-steps`](skills/refactor-in-steps/SKILL.md) | Refactor, restructure, cleanup, or rename spanning multiple files or callers. | **Beat baseline, but only visibly at 5 reps.** At 3 reps per arm every dimension tied and the skill was written off as redundant. The two extra baseline reps broke the tie: green at every step 3/5 to 5/5, and grades from pass 3 / mixed 2 to pass on all five. Characterization before movement, the step plan, and keeping behavior change out of the refactor were already baseline behavior at 5/5. |
| [`interface-first`](skills/interface-first/SKILL.md) | Building a new module, class, or public API; a refactor that changes a module's boundaries. | **Not measured.** Overlaps `codebase-design` and `design-an-interface`. Kept for one rule they lack: signatures in the real file before any body. |
| [`self-review`](skills/self-review/SKILL.md) | Before reporting any code change as complete; before every commit. | **Not measured.** Its verification half duplicates `executing-ambiguous-tasks` and now defers to it. Kept for the half nothing else covers: reading the actual diff, justifying every hunk, and the stranger read. |

## How they fit together

Skills that fire at the same moment were reconciled rather than left to collide. The map:

- **`executing-ambiguous-tasks` is the spine.** End state, bounded recon, sub-tasks that each carry a check, the evidence hierarchy, the close-out. Most other skills below plug into one of its steps.
- **`runbook-first` runs before it** when the machine keeps session memory - query what a past session already answered before paying to re-derive it.
- **`read-before-write` continues its recon step.** That step asks what prior art exists; this one asks what the neighborhood's conventions are before you write a line into it.
- **`refactor-in-steps` specializes its sub-task rule** for work that must not change behavior: characterization first, then expand-contract, parallel change, strangler, move-then-modify, extract seam.
- **`self-review` reviews the artifact; the spine judges the claim.** This one reads the diff for junk, stale comments, and drive-by hunks. Whether the work is verified, and how a claim about it may be worded, stays with `executing-ambiguous-tasks`.
- **`exit-path-parity` and `fail-closed-glue` are both about authoring a guard**, on different axes: parity asks whether every door to the resource got the rule, fail-closed asks what the rule does when the system underneath it is broken rather than the input.
- **`types-as-design` and `fail-closed-glue` split failure by cause.** A bad *input* becomes a union member instead of an exception; a broken *dependency* throws loudly and never returns the value a bad input would.
- **`interface-first` runs before any of the editing skills** on genuinely new modules, and `palm-ui-rubric` gates anything a user looks at.
- **`pressure-testing-skills` is the one aimed at this repo itself.**

## Methodology

A skill built here is built like a test-driven feature, not written from intuition:

1. **RED** - mine real failures (session memory, git history, live incidents) for a task where a no-skill baseline agent actually fails. If the baseline passes, the skill is not written - see `pressure-testing-skills` for the full loop and the two candidates killed this way (`tracing-behavior-through-layers`, `shared-db-provisioning`).
2. **GREEN** - write the minimal skill addressing the exact failure observed, re-run the same scenarios with the skill loaded.
3. **REFACTOR** - audit the document for internal contradictions after every edit, close new loopholes, re-test until the target failure hits zero.
4. **Ship gate** - a full-width final round (5 reps), a triggering test (does the skill's description fire on the right tasks and stay silent on the wrong ones), and an over-application test (does it add ceremony to trivial work it should exclude).

An adopted skill enters at step 1 with its document already written, so RED measures what the baseline does *without* it before the skill is credited with anything.

Step 4 has now run for the three adopted skills that carry a pressure scenario. The full-width final round went 5 reps per arm on all three after the last document edit, and all three pass. The triggering test ran across the whole library and is clean. The over-application test ran for `read-before-write` and `types-as-design`; the second failed it before being fixed. What remains unrun is any measurement at all for `interface-first` and `self-review` - neither has a pressure scenario, and in the triggering test they were only checked for staying silent when they should. That is why the table says "measured" for three rows and "not measured" for two.

Two methodology notes worth keeping, both learned the expensive way:

**Three reps hid a real effect.** `refactor-in-steps` tied its baseline on every dimension at 3 reps and was written off as adding nothing. At 5 reps the baseline slipped to 3/5 on verifying green at every step while the skill held 5/5. The tie was the sample size, not the skill. A no-delta finding at 3 reps is not a finding.

**A prompt rewritten from memory is a different experiment.** When the over-application fix landed, a regression check written fresh rather than copied byte-for-byte showed the skill collapsing on its own core scenario. Re-running the original prompt verbatim showed no change at all. A single dropped sentence - that the booleans had accumulated one at a time from different authors - moved every score. Comparisons across rounds are only comparisons when the prompt is identical.

## test-fixtures/

Regression testbeds built while pressure-testing skills, kept for re-testing against future models:

| Directory | What it traps |
|---|---|
| [`tracing-traps/`](test-fixtures/tracing-traps/) | Four codebases with a config-gated no-op, a middleware that silently caches responses, a background job never scheduled by its own config default, and a runnable script with a `parseInt` truncation bug. Built to test whether an agent traces behavior end-to-end or answers from names, docs, or authority. |
| [`parity-traps/`](test-fixtures/parity-traps/) | Two services (checkout, exam attempts) whose naive implementation of a one-line ticket enforces an invariant on only one of two entry points. Mechanically scored - see each `check.js`. |

## Conventions

- One directory per skill under `skills/`; `SKILL.md` is the entry point. The plugin loader reads only that directory - a skill left at the repo root is silently ignored.
- `.claude-plugin/` holds the marketplace and plugin manifests. Other agents can ignore them.
- Commit messages: conventional-commit prefix (`feat`/`docs`/`fix`) + Thai description, no AI attribution trailers.
- A skill built here is committed only after clearing the ship gate - see its git history for the RED/GREEN/ship trail. An adopted skill is committed with its measured status written next to it, whatever that status turned out to be.
- When two skills fire at the same moment, one of them defers in writing. Overlap gets reconciled in the documents, not left for the reader to arbitrate.
