---
name: exit-path-parity
description: Use when implementing or modifying a rule, guard, state transition, cleanup step, or side-effect in code that has more than one entry point, flow variant, or exit path - for example adding validation, expiry, or permission checks to one endpoint of a resource, adding a feature that exists in a sibling flow, or changing what happens when an operation completes or fails.
---

# Exit-Path Parity

## Overview

A recurring authoring defect on this machine: an invariant implemented on exactly the path the ticket names, while sibling paths over the same resource keep violating it. Shipped examples: a 30-day expiry enforced in saveAnswer but not in submit - and nothing ever set the expired status, so users resumed dead attempts; a coupon consumed in a new flow without the consumed-event its sibling flow emits, so the pending banner never cleared; failure branches that skip the cleanup the success branch performs, wedging rooms permanently.

The ticket names one path because that is where the reporter got hurt. The invariant belongs to the resource. Implement to the resource.

## The Procedure

1. **Restate the ticket as a resource-level invariant before coding.** Not "reject saves on expired attempts" but "an attempt older than 30 days is expired: no operation may treat it as active, and it must end in the expired state." The rewrite exposes every obligation the one-path phrasing hides.
2. **Enumerate the entry points.** Grep for every consumer of the resource, store, or module the rule protects - exported functions that read or write it, routes that reach it, flow variants over it. Write the list down. Every entry point that could violate the invariant gets the rule; entry points that cannot are named as exempt in your summary.
3. **One chokepoint, not copies.** Put the rule in one function on the shared path (an assertNotExpired, a shared confirm) and call it from every entry point. Pasting the same guard into a second place means extract it first.
4. **A new state must be reachable.** If the rule introduces a state value (expired, cancelled, locked), some line of your diff must assign it. A status that only appears in comparisons exists only in error messages.
5. **Match the sibling's full contract.** When adding to one flow variant what its sibling already does, read the sibling end to end and match every side effect - events emitted, cleanup performed, statuses written, notifications sent - or route through the sibling's chokepoint. The sibling defines what "done" means; the ticket sentence does not.
6. **Verify once per entry point.** Exercise the new rule through each entry point you enumerated - the expired attempt through save AND submit, the coupon through both checkout variants - not once through the path the ticket named.

## When NOT to Use

- The grep in step 2 finds a single entry point - implement it there and move on; no parity exists to enforce.
- Pure reads: changes that cannot violate or establish an invariant.
- Siblings whose contracts genuinely differ by design - state that explicitly in your summary, with the evidence, instead of silently matching or silently skipping.

## Worked Example (real incident)

Ticket: "saving answers to an attempt older than 30 days must be rejected with an EXPIRED error."

1. Invariant restated: an attempt past 30 days is expired - no operation treats it as active, and it ends in status `expired`.
2. Entry points touching attempts: `saveAnswer`, `submitAttempt` (grep of the store's consumers). Both can violate the invariant.
3. Chokepoint: `assertNotExpired(attempt)` called at the top of both.
4. Reachable state: the chokepoint sets `attempt.status = 'expired'` when the age check trips - the terminal state now exists in data, not just in errors.
5. No sibling-contract delta beyond the guard here.
6. Verified through both doors: an expired attempt rejects the save AND rejects the submit, and its stored status reads `expired`; a fresh attempt still saves and submits.

The version that shipped without this procedure guarded `saveAnswer` only: submit kept grading month-old attempts, nothing ever wrote `expired`, and the defect surfaced as users resuming dead attempts whose every save then failed.

## Quick Reference

| Moment | Rule |
|---|---|
| Ticket asks for a guard/rule on one operation | Restate as a resource invariant; enumerate every entry point via grep |
| Same guard needed twice | Extract a chokepoint; call it everywhere |
| Rule implies a new state value | Your diff must assign it somewhere |
| Adding what a sibling flow already has | Match the sibling's full side-effect contract, or share its chokepoint |
| Declaring the change done | One verification per enumerated entry point |
| Sibling is genuinely different by design | Say so in the summary with evidence - never silently |

## Rationalization Table

| Excuse | Reality |
|---|---|
| "The ticket only says saveAnswer" | The ticket names where the reporter got hurt first. The invariant belongs to the attempt; every door to it must agree. |
| "The other paths are out of scope / a separate ticket" | A half-enforced invariant is worse than none: state wedges, listeners starve, and users walk through the unguarded door. |
| "I mirrored the code the task pointed at" | Mirror the contract - all side effects - not the one line. The sibling's emit/cleanup/status writes are part of the feature. |
| "I noted the remaining paths in my summary" | The shipped incidents all had summaries. Notes do not guard doors; chokepoints do. |
| "Checking every path is scope creep" | Step 2 bounds the work: only entry points over the same resource. That list is the actual scope of the ticket. |

## Red Flags - Stop and Run Step 2

- Your diff adds a guard, status, or event in exactly one function while grep shows other functions reading the same store.
- Your diff compares against a state value that no line of your diff assigns.
- Your summary contains "per the ticket's wording" about a sibling path you chose not to cover.
- After your change, one flow variant emits fewer events or performs less cleanup than its sibling.
