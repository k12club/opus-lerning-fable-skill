---
name: executing-ambiguous-tasks
description: Use when handed a large, vague, or multi-part engineering task ("migrate X", "make Y faster", "add billing") with no obvious starting point; when about to make any completion, status, or success claim in any wording; when torn between investigating an anomaly and moving on; or when time pressure, sunk cost, or fatigue is pushing toward skipping checks.
---

# Executing Ambiguous Tasks

## Overview

Large tasks fail three ways: bad decomposition and ordering, unverified claims of "done", and misjudged investigation depth. Make each an explicit decision with stated criteria, not a vibe.

Three rules apply from the first message to the last:

1. **No task is complete until its verification check has been run and you have read the output.**
2. **No statement of fact in any message you send may rest on a check that has not run yet.** This applies to your first reply, not just the final report. Draft messages with the recipe below.
3. **Violating the letter of these rules is violating their spirit — and satisfying the letter while weakening a check is also a violation.** If your reading of a rule makes a check weaker, that reading is wrong.

## Drafting Any Message

Anchor every message to the moment it will be sent, not the moment your plan finishes. Compose it in three passes:

1. Mark every claim of fact in the draft ("it's not merged", "payments work there", "I've built the seam") and every commitment ("numbers by EOD").
2. For each claim, ask: has its verifying check already run? Work scheduled for a later step is future tense — "I'll build the seam today", never "I've built the seam". Present progressive is a claim too: "I'm building the seam" is false until that work has actually started — if it starts after this message, write "next I'll build the seam". A state you haven't checked is a plan to check — "I'll confirm nothing auto-deployed — yes/no in 5 minutes", never "nothing is deployed, zero risk". An assertion followed by a promise to double-check is still an assertion: "it's not deployed; I'll double-check in 5 minutes" asserts the fact first, and the reader acts on it during those 5 minutes. Lead with the check and condition the advice on it: "I'll verify nothing deployed — 5 minutes; assuming that holds, option 1 is safest."
3. For each commitment, attach its prerequisite inline: "if APM exists — I'll confirm this morning — ranked numbers by EOD", never a bare "numbers by EOD" while the same message asks whether APM exists.

Bad (seam is step 5 of the plan; message posts at step 2): "I've put auth behind a strategy interface, so switching is a config change."
Good: "I'm going to put auth behind a strategy interface so switching stays a config change — I'll build it today."

## When to Use

- The task spans multiple files, systems, or unknowns and arrived without a plan.
- The request is a goal ("reduce cold-start time"), not an instruction ("rename this function").
- You are about to report any work as complete, working, fixed, or ready — in any wording.
- You hit something confusing and must choose: dig deeper or move on.

When NOT to use:

- Single-file, well-specified changes with an existing covering test may skip Steps 1-4 — but only after you run that test now and confirm it fails with your change reverted. Steps 5-7 always apply; on this path the covering test (passing, with the change in place) is your Step 1 end-state check, and a full-suite run from before your change is your Step 2 baseline. No task is small enough to exempt from verification.
- Pure questions or exploration that changes nothing. Any edit voids this exemption.

## Step 1: Pin the end state

Write one sentence before touching anything: "This task is complete when [command or action] produces [specific observable result]."

Bad: "Improve export performance."
Good: "`./scripts/export.sh --rows 500000` exits 0 with a valid CSV in under 120s; currently it OOMs at ~80k rows."

If you cannot write that sentence, the task is underspecified. Ask, presenting 2-4 concrete interpretations to choose from rather than an open question. Define "done" yourself only when the interpretation is recoverable from existing artifacts (issue text, specs, tests) or the requester is unavailable — and then record it in the plan as assumed scope and repeat it in your report.

Also write the non-goals: adjacent cleanups you are deliberately not doing go to a parked list, not into scope.

## Step 2: Run bounded reconnaissance

State a budget as a number before starting — minutes or tool calls (15 minutes / ~30 tool calls is typical). One stated extension is allowed; then stop. Answer exactly four questions by reading real code and running real commands — never by guessing from names:

1. What are the entry and exit points of the affected behavior?
2. What already exists that does something similar? Search before building.
3. What is the test baseline? Run the suite now and record failures. A pre-existing failure discovered later will be blamed on your change; a recorded baseline is proof it wasn't you. This baseline may not be deferred past your first change.
4. What is the riskiest unknown — the thing most likely to invalidate any plan?

When the budget runs out, stop. Remaining unknowns become explicit spike sub-tasks in Step 3, not extended research.

## Step 3: Decompose into verifiable sub-tasks

Write every sub-task with all three fields:

| Field | Rule |
|---|---|
| Action | One change, named by outcome ("user can reset password"), not by artifact ("UserManager class") |
| Verify | A check that would fail if the sub-task's claim were false, with expected output, named now — not when you finish |
| Depends on | Which sub-tasks must be verified-complete first |

Rules:

- No runnable Verify means it is not a sub-task yet — split or reword until one exists. "Review the code" is not a Verify: reviewing cannot fail in the way the code can be wrong.
- Granularity test: if most of the work inside a sub-task could be wrong without its Verify failing, split the sub-task.
- Sub-tasks that deliver behavior slice vertically: one observable behavior through all layers, build stays green, independently revertible. Do not slice by layer (all of DB, then all of API, then UI) — nothing works until everything works. Spikes and pure refactors are permitted sub-task types; they still carry a runnable Verify.
- If no end-to-end path exists yet, sub-task 1 is a walking skeleton: the thinnest connected path, even hardcoded.

## Step 4: Order the list

Apply three criteria in sequence:

1. **Dependency**: hard prerequisites first.
2. **Information value**: among independent sub-tasks, do the one most likely to kill the plan first. If the plan dies, let it die on day one, before investment — not in week two after the easy wins.
3. **Reversibility**: irreversible or high-blast-radius steps (migrations, deletions, external contracts, production enablement) go last, behind verified assumptions and an escape hatch (flag, staging copy, backup).

Re-plan after any sub-task that produced a surprise (defined in Step 6). A plan that has survived contact with zero code is a hypothesis, not a schedule.

## Step 5: Execute one sub-task at a time, verify with evidence

Do the work, run the sub-task's Verify, read the full output — counts, skips, warnings, not just the exit code — and only then mark it complete. Do not start sub-task N+1 while N is unverified. If the check fails, the sub-task is not "mostly done"; it is not done.

Grade your evidence against this hierarchy:

| Level | Evidence | Status |
|---|---|---|
| 1 | Observed the real behavior (ran it, hit the endpoint, saw the output) | Proof |
| 2 | Automated test observed failing without the change and passing with it, both in this session | Proof |
| 3 | Full existing suite passes | Necessary, not sufficient — proves you broke nothing the suite covers, says nothing about behavior you added |
| 4 | Read the code end-to-end across every layer | Plausibility only |
| 5 | Names, docs, or comments suggest it works | Not evidence |

- A sub-task that adds or changes behavior is complete only on level 1 or 2. Level 3 alone completes only a pure refactor, declared as such in the plan.
- Level 2 requires observing both runs: the test failing without the change and passing with it. A test that has never failed proves nothing about coverage.
- Confirm the artifact under test contains your change (rebuild, restart, check a version or log line). Testing yesterday's binary verifies nothing.
- If only level 3-4 is achievable (prod-only path, cannot run locally), first document the failed attempt — the command you ran and the error — then label the sub-task "read but not verified" and carry that label into Step 7. It blocks a "done".
- A failing Verify may be replaced only with a logged reason explaining why the check itself was wrong — not merely that it was failing — and never in the same step that marks the sub-task complete.

## Step 6: The investigate-vs-proceed gate

When you hit an unknown or anomaly, run these checks in order and take the first that applies. Before acting, write down which rule fired and a one-line justification — this record goes into your report.

1. **Safety-critical anomaly?** If it plausibly involves security, data loss, or money — even outside your task — never silently drop it: attempt one reproduction, record exactly what you saw, and report it to the owning team before deciding anything else. If no owner is reachable, it goes in your report to the requester, prominently, regardless of whether reproduction succeeded. Then continue the gate for your own work.
2. **Caught by the net?** If a wrong guess would be caught by the current sub-task's own Verify — and that Verify is level 1 or 2 — proceed. The check is your safety net; let it work.
3. **Cheap to be wrong?** If the step is reversible in minutes with low blast radius (branch not merged, flag off, no shared data touched), proceed — and record the assumption somewhere visible (PR description, plan, comment), not mentally.
4. **Decision-changing information nearby?** If a bounded investigation could plausibly change what you do next, state a numeric budget ("15 minutes", "20 tool calls", "2 serious attempts") and run it. Mandatory output: an answer, or a documented unknown plus fallback. On expiry: proceed if reversible, escalate with findings and 2-3 concrete options if not. One stated extension maximum.
5. **Irreversible or high cost of being wrong?** Investigate until verified. No timebox shortcut exists here. If you cannot verify, do not do the step — redesign it to be reversible (dry run, staging copy, backup first) or escalate.

Override: a surprise is any Verify failure, or any output that differs from what you expected before running the command. A second surprise in the same area means your model of the system is wrong — stop and investigate regardless of the rules above.

Micro-examples, one per common branch:

- **Proceed (rule 2)**: Unsure whether a helper handles empty input, and the sub-task's Verify already feeds it empty input — proceed; the net catches a wrong guess. (If the Verify doesn't cover that path, a two-minute unit test extends the net first — then proceed.)
- **Timebox (rule 4)**: Unsure whether the ORM issues N+1 queries on the new endpoint. Say "10 minutes", turn on query logging, hit the endpoint, count.
- **Investigate fully (rule 5)**: A migration drops a column believed unused. Grep is not proof — check query logs across a full business cycle, run against a staging copy, back up first. Dropped data is unrecoverable.

## Step 7: Close out

Before declaring the whole task done:

1. Re-run the Step 1 end-state check against the final state.
2. Run the full suite and compare against the Step 2 baseline.
3. Exercise the changed path once from its real entry point, not just through tests.
4. Attach an evidence label to every claim in the report. "Verified" means: you ran the check that would have produced different output if the claim were false, and read that output, in this session. Anything else is "read but not verified" (say exactly what was not run) or "assumed".

Closing rules:

- A claim labeled "read but not verified" or "assumed" cannot sit under a "done". Report it separately: "done except X, which needs staging verification" — and say who or what verifies X. Folding it into a completion claim violates Overview rule 2.
- Do not commit to dates whose prerequisites are unconfirmed. Commit conditionally: "if the telemetry exists — I'll check this morning — top bottlenecks quantified by Wednesday."

## Worked Example

Task as given: "Migrate session storage from in-process memory to Redis."

**Step 1 — end state:** "Complete when two app instances share a login session: log in on instance A, curl an authenticated endpoint on instance B, get 200 not 401. Existing tests pass."

**Step 2 — recon (15 min, stated):** Sessions are a module-scope `Map` in `src/middleware/session.ts`; 14 read sites, 3 write sites. Baseline: 212 tests pass, 2 pre-existing failures in `billing.test.ts` (recorded). The end-state sentence is amended with a recorded reason: "existing tests pass" becomes "no test fails other than the 2 recorded pre-existing failures" — narrowing a check because of a documented discovery is legitimate re-planning; quietly reading a check more loosely is not. Riskiest unknown: `jobs/cleanup.ts` iterates the Map directly — Redis has no cheap iteration, so this needs a design change, not a swap. This one finding reshapes the plan; that is why recon precedes decomposition.

**Steps 3-4 — ordered sub-tasks:**

| # | Action | Verify | Depends |
|---|---|---|---|
| 1 | Spike: cleanup job can use Redis TTLs instead of iteration | Throwaway script: keys expire without iteration | - |
| 2 | Refactor (pure, declared): wrap the current Map behind a `SessionStore` interface, cleanup job untouched | Suite: no new failures vs the recorded baseline | - |
| 3 | Sessions persist to Redis and expire via TTL (new `RedisSessionStore`) | New integration tests observed failing before, passing after, against local Redis | 1, 2 |
| 4 | Sessions served from either store via config flag, default old | Log in with flag on: `redis-cli` shows the session key with ~30min TTL; with flag off: no Redis writes. Suite: no new failures both ways | 3 |
| 5 | End-to-end: two instances with flag on share a login | Step 1 curl check returns 200 | 4 |
| 6 | Flip the default to Redis | Staging soak: logins persist across instances, sessions expire on schedule, error rate unchanged | 5 |
| 7 | Cleanup (pure refactor, declared): delete the Map store and the cleanup job's iteration path | Job tests pass against the Redis store; grep for Map iteration as a secondary code-absence check — behavior is proven by the tests, not the grep | 6 + rollout sign-off |

Sub-task 1 goes first because it is the plan-killer; the flag in 4 keeps every later step reversible; the deletion in 7 is parked until the rollout confirms failover behavior, so the Map path stays available as the rollback until nothing depends on it.

**Steps 5-6 in action:** During #3, the happy-path integration tests pass — reads happen within milliseconds of writes — but the Redis MONITOR trace shows TTLs of ~300ms instead of 30 minutes. Gate: #3's own Verify passes despite the anomaly, so gate rule 2's net does not catch it — and proceeding would mean building #4-#6 on a store whose expiry behavior contradicts the plan's model. Written down: "gate rule 4, 15 minutes: why are TTLs 300ms?" Finding: TTL passed in milliseconds where the client expects seconds. Fixed; tests re-run; MONITOR re-checked; recorded. During #4, the two `billing.test.ts` failures reappear — identical to the recorded baseline, so the Verify (which is baseline-aware, not "all green") passes: proceed, note in report.

**Step 7 — report, issued after #6 with #7 still parked:** "Verified: two-instance login returns 200 (output attached); suite 214 pass, 2 pre-existing billing failures unchanged from baseline; staging soak clean for 48h. Gate record from #3: gate rule 4, 15 minutes — TTL unit mismatch (ms vs s), fixed, re-verified via MONITOR. Read but not verified: behavior under Redis failover — no failover was exercised; the staged production rollout confirms it. Until then the config flag and the still-present Map store are the rollback, and #7 (deleting the Map path) stays parked. Not claiming done on failover behavior."

## Quick Reference

| Moment | Rule |
|---|---|
| Goal is vague | Write the end-state sentence; if you can't, ask with concrete options |
| Starting | Numeric recon budget: entry points, prior art, test baseline, riskiest unknown |
| Writing a sub-task | Outcome + a Verify that fails if the claim is false + dependencies |
| Sub-task feels big | If most of it could be wrong without the Verify failing, split it |
| Ordering | Dependencies, then plan-killers first, then irreversible last |
| Finishing a sub-task | Run its Verify, read the full output, then mark complete — level 1-2 for new behavior |
| Hitting an unknown | Run the Step 6 gate in order; write down which rule fired, then act |
| Investigation stalls | Budget expired: proceed if reversible, else escalate findings + options |
| Sending any message | No claim whose supporting check hasn't run; futures stay future tense |
| Declaring done | Re-run end-state check; unverified claims are reported outside the "done", never inside it |

## Red Flags — STOP and Run the Check Instead

- "This should work" / "probably fine"
- "Done — just needs a quick test" (then it is not done)
- "It compiles / typechecks, so it works"
- "The suite is green, so my change is good" (does any test exercise the change? has it ever failed?)
- "That failure is probably unrelated" (check the recorded baseline; without one you cannot know)
- "Zero risk" / "definitely unrelated" / "almost certainly predates my change" — written before the check that would establish it has run
- Stating a fact and promising to double-check it in the same breath ("it's not deployed; I'll double-check in 5 minutes")
- Describing planned work in the past or present tense: "I've structured it so..." / "I'm pulling the data right now" — when the code or data does not exist yet
- Promising a delivery date whose prerequisite you have not confirmed exists
- "I'll verify everything at the end"
- "While I'm in here I might as well fix..."
- "One more hour and I'll crack it" — after the budget and its one permitted extension are spent (run the expiry branch: proceed if reversible, else escalate)
- "This case is different because..."

## Rationalization Table

| Excuse | Reality |
|---|---|
| "Too simple to verify" | Simple changes break constantly. The check costs 30 seconds; a false "done" costs a debugging session downstream. |
| "Reading the code is verification" | Reading yields level 4 — plausibility. Only execution yields "verified". Say which one you have. |
| "The message needs to sound confident" | The reader acts on your words. A hedge they can plan around beats a confident claim that collapses; state the plan ("I'll confirm X — answer in 5 minutes"), not the wished-for fact. |
| "Decomposition is overhead here" | If the plan fits in your head, writing it down takes one minute. If it doesn't fit, skipping it is how requirements get silently dropped. |
| "Start with the easy parts to build momentum" | Easy parts have low information value. If the hard slice fails later, the easy work is waste — and manufactured sunk cost. |
| "I'll note the assumption mentally" | Mental notes do not survive twenty tool calls. Unwritten assumptions become facts by repetition. |
| "More investigation is always safer" | Past the budget on a reversible step, investigation is procrastination with better optics. Proceed with the assumption recorded. |
| "I can't verify it, so I'll note that and mark it done" | Unverifiable and irreversible do not combine. Redesign the step until it is one or the other. |
| "The Verify keeps failing, so the Verify must be wrong" | Maybe — but that argument needs its own evidence, logged, and the fix to the check can never land in the same breath as "complete". |
| "The user is waiting; I'll verify after reporting" | Shipping an unverified claim is slower: they act on it, it fails, and both trust and time are spent. |

## Common Mistakes

- **Horizontal slicing.** Building all of one layer before any behavior works end-to-end. Nothing is testable until everything is done. Slice vertically.
- **Testing the mock.** Assertions only against stubs the test itself configured. At least one check per behavior must cross the real seam.
- **Fixing the test to match the bug.** A failing assertion means either the code or the expectation is wrong — determine which from the spec first; never edit assertions until green.
- **Shotgun debugging.** Changing three things at once to see what helps. One hypothesis, one change, one observation, written down.
- **Reading everything before concluding anything.** Breadth is not progress. Read outward from the failure point, and end every reading session with a written conclusion or the next hypothesis.
