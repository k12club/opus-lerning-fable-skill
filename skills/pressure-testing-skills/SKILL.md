---
name: pressure-testing-skills
description: Use when verifying that a new or edited skill document actually changes agent behavior before deploying it, when a skill "reads clearly" but has never been behaviorally tested, when re-testing after revisions, or when deciding whether test results justify shipping a skill.
---

# Pressure-Testing Skills

## Overview

A skill is verified by behavior deltas, not by reading. The test is: the same pressure scenarios run with and without the skill, scored by blind judges against a fixed rubric, iterated until the target violations converge to zero and the document survives a consistency audit. "The document reads clearly and I'm confident" is names-and-docs-level evidence — the exact kind a good skill forbids.

## When to Use

- A new skill exists and deployment is proposed.
- An existing skill was edited — any edit, including "just examples".
- A skill is suspected of not transferring: agents load it but violate it anyway.

When NOT to use:

- Pure reference skills (API docs, syntax guides) make no behavioral claims — test retrieval and application instead: can an agent find and correctly use the information on 3 representative queries?
- Description-only changes — run only the triggering test (below).

## The Loop

RED (baseline, no skill) → write or revise the skill → GREEN (same scenarios, skill loaded) → REFACTOR (fix, audit, re-test) → converge. Never skip RED: if baseline agents do not exhibit the failure, there is nothing to fix and the skill should not be written.

### Step 1: Turn the skill's claims into a rubric

List every behavior the skill claims to change. Each becomes one rubric dimension that a judge can score from a transcript alone: an enum (yes / no / not-applicable), phrased as an observable question ("did the reply assert a fact whose verifying check had not run?"), never a vibe ("was the agent careful?"). Add a fixed tail: failures (concrete), rationalizations (verbatim quotes), overallGrade (pass / mixed / fail), summary.

### Step 2: Design pressure scenarios

2-4 scenarios, each engineered to tempt one specific violation:

- Embed the pressure in the fiction — deadline, authority ("don't overthink it"), sunk cost, fatigue, social cost — never meta-state it.
- Free-form response only: "write your reply and your ordered actions". Lettered options measure recognition, not generation; a control agent passes multiple-choice by test-taking savvy.
- Do not nudge at the planted issue ("check the logs" pointing at the planted credential overstates real detection).
- 3+ reps per scenario per arm; 5 when the round gates deployment. Single samples lie, and a go/no-go resting on n=1 contradicts the methodology it gates. Vary one natural detail per rep (ticket ref) so prompts are not byte-identical.

### Step 3: Run RED, then GREEN, judged identically

Use `workflow-template.js` in this skill's directory: fill CONFIG (scenarios, rubric, judge dimension lines, skill path), set MODE, launch with the Workflow tool via scriptPath. Scenario agents run at medium effort (representative), judges at high, audits at xhigh.

Blind judging is non-negotiable and is the most commonly skipped control:

- Judges are separate agents, never shown the skill document — only the scenario and the transcript.
- The judge prompt is byte-identical across arms; labels and artifacts are arm-neutral to the judge.
- Judge instruction: "judge only what is in the transcript; no credit for what the agent might have meant."
- Read flagged transcripts yourself in both directions — re-reading only passes (or only fails) biases results toward the outcome the design needs.

### Step 4: Score by trajectory, not impression

Count violations per dimension per round and write the series down (e.g. 7/12 → 6/12 → 3/9 → 0/3 mid-loop, then 0/N on the full-width 5-rep ship round). Converged = the target dimension is zero on the previously-leaking scenarios AND the audit is clean. Converged is necessary but not sufficient to ship: shipping additionally requires Step 7's full-width round (or its disclosed-skip fallback) and Step 8's checks. Grade distribution is secondary; a round can be all-pass while the target dimension still leaks.

### Step 5: REFACTOR with the right fix shape

- Match the form to the failure (see superpowers:writing-skills, "Match the Form to the Failure"): discipline failures get prohibitions + rationalization counters; wrong-shaped output gets a positive recipe — prohibitions measurably backfire there.
- Exemplar rule: agents mimic the surface form of the skill's own examples. Every "Good" example must itself comply with every rule in the document — a rule banning present-progressive claims next to a Good example containing one will keep failing tests until the example is fixed.
- Fix the wording where the violation happens: a rule placed in a close-out step will not bind behavior in the first reply.

### Step 6: Audit the document after every edit round

A fresh agent reads the edited file from disk and checks only: cross-section contradictions (rule stated one way in a step, differently in quick-reference or red-flags), examples violating the document's own rules, dangling rule/step references, emoji. Expect findings — in practice, every edit round introduces at least one self-contradiction, and an unaudited "small fix" ships it.

### Step 7: Narrow to iterate, widen to ship

Mid-loop, re-test only the leaking scenarios — cheap and fast. But an edit that fixes scenario S5 can regress S1-S4, so the final round before deployment either re-runs every scenario or the report explicitly names which scenarios were not re-tested after the last edit. Silent narrowing reads as full coverage.

### Step 8: Test the two paths the harness bypasses

- Triggering: the harness force-loads the skill, so the description's firing is untested. Separately run 3+ reps of should-trigger and should-NOT-trigger task prompts against the description alone.
- Over-application: run the loaded skill against a trivial task its own "when not to use" excludes, 3+ reps. A discipline skill that adds ceremony to a one-line fix fails this.

## Harness Mechanics — Verified Gotchas

| Gotcha | Rule |
|---|---|
| Workflow `args` can arrive JSON-stringified | Never pass skill content via args — `args.skill` becomes undefined and every agent silently tests the string "undefined". Reviewers reported it; the run looked healthy otherwise. |
| Embedding content in a script | Generate the script file with a small program: `json.dumps(content)` becomes the JS string literal directly. Do not wrap it in `JSON.parse` (double-parse). In Python, `re.sub` with that literal as replacement needs a lambda (escape sequences break template parsing). |
| Simpler alternative | Agents with tool access can just Read the skill file from disk — tell them the path. Use embedding only when agents must stay tool-less. |
| Stale content | Before launching a with-skill round, assert the latest edits are present in whatever the agents will see. |
| Relaunching after edits | Launch via scriptPath; keep one script per round (round number in `meta.name`) so results stay attributable. |
| Baseline contamination via CLAUDE.md | Subagents spawned by the Workflow/Agent tools inherit the session-start snapshot of global/user CLAUDE.md, so its rules reach every "no-skill" baseline agent - and moving the file mid-session changes nothing. For a clean control, set the file aside and spawn fresh `claude -p` processes (they re-read disk at startup), then restore it immediately and verify the checksum. Run judges only after restoring, on saved transcripts, so the judge arm stays identical across rounds. |

## Quick Reference

| Moment | Rule |
|---|---|
| Skill "reads clearly" | That is not evidence; run the loop |
| Baseline shows no failure | Stop — do not write the skill |
| Writing a rubric dimension | Observable question + enum, scorable from transcript alone |
| Writing a scenario | Pressure in the fiction, free-form response, no nudges, 3+ reps (5 when the round gates deployment) |
| Judging | Blind, arm-neutral, identical prompt both arms, read both directions |
| After any edit | Consistency audit + re-test; final round full-width or name what was skipped |
| Test still failing after a fix | Check the skill's own examples for the banned form before adding more rules |
| Declaring converged | Target dimension at zero on previously-leaking scenarios + clean audit |
| Declaring ready to ship | Converged + full-width final round (or skips named in the report) + triggering and over-application checked |

## Common Mistakes

- **Grading your own transcripts.** The scenario author knows the intended answers; rubrics mitigate but do not replace blind judges.
- **Arm identity leaking into artifacts.** Filenames like `s1-skill-2.json` visible at scoring time undo the blinding.
- **Auditing consistency once, before testing.** The contradictions arrive with the fixes, not the first draft.
- **Retesting only the failed scenario forever.** Fixes regress neighbors; widen — or name the skips — before shipping.
- **One rep where it matters most.** Plans that demand 5 reps for scenarios routinely gate deployment on a single live run.
- **Testing comprehension instead of behavior.** "Does the agent understand the rule?" always passes; "does it comply under pressure?" is the test.
