---
name: runbook-first
description: Use when starting to investigate how a system, config, pipeline, or architecture works on a machine that keeps session memory (claude-mem, .remember/ notes, runbooks, docs); when about to trace code to answer a question a past session may have answered; when a recorded fact conflicts with the code or the live system; or when closing any investigation whose findings the next session will need.
---

# Runbook First

## Overview

On this machine, most "how does X work" questions have already been answered by a past session, and the answer is queryable in seconds. Re-deriving it from source costs 33k-82k tokens per incident, and it keeps happening: the same plugin was re-traced from scratch five times in three days. Worse, wrong records survive: an observation that misidentified the production model sat uncorrected for three weeks while the correct record sat beside it, because sessions that discovered the truth never flagged the bad record.

The procedure below is ordered. Its steps are cheap; skipping them is what is expensive.

## The Procedure

1. **Query persisted knowledge before opening any source file.** In order of cost: claude-mem (load via ToolSearch: `select:mcp__plugin_claude-mem_mcp-search__search,mcp__plugin_claude-mem_mcp-search__get_observations`, filter by project), the project's `.remember/*.md`, then `docs/`/README/runbooks. Two minutes, then stop querying. A recorded fact someone hands you is still recall, not a head start past this step - query for the records that confirm, contradict, or supersede it before opening the source it cites. If nothing relevant comes back, say "no prior record" in one clause and continue to step 5 - do not narrate empty queries. On a machine with no persistence layer at all, this step is vacuous - go directly to step 5.
2. **Treat recall as hypothesis, not truth.** Pick the 1-2 load-bearing facts your answer will rest on and spot-check each at the decisive layer - the layer that determines runtime behavior (env file, running container/process, deploy config), not code defaults. One grep or one command per fact, not a re-trace. A recorded fact you built on without a spot-check is a guess with a citation.
3. **When records conflict - with each other or with your spot-check - name the loser.** Identify the wrong or stale record explicitly (its ID or date), state which version is current and what evidence decided it. Picking the convenient record silently leaves the trap armed for the next session.
4. **Write back before closing.** Persist the refreshed fact and any correction where the next session will look: the project's `.remember/` notes, or the runbook/doc that was wrong. State which old record it supersedes. `observation_add` is unavailable in this harness's worker runtime, so `.remember/` is the write path. If the task forbids writing files, do not write any - instead, the exact note text plus its intended destination becomes a required part of your answer, so the requester can paste it in. The handoff must still happen; the file write may not.
5. **When memory has nothing: trace, then leave the map.** The trace you just paid for is the artifact the next session needs. Write it back per step 4 - a trace whose findings live only in chat is the 80k-token version of a scratch file.

## When NOT to Use

- Lookups a single grep or file-read answers - querying memory about them is ceremony.

## Worked Example (real incident, 2026-07-07)

Question: "Which provider/model does the hermes fast-path actually run in production? The code suggests otherwise."

1. Memory query (seconds): three records answer it - two say `minimax-direct / MiniMax-M2.7-highspeed` via the `active.env` override (Jun 14, Jun 28); one says `kimi-k2.6 on opencode-go` (Jun 16). Conflict found.
2. Spot-check both load-bearing facts at the decisive layer, one command each: `config/ecosystem/active.env` sets `FASTPATH_PROVIDER=minimax-direct` and `FASTPATH_MODEL=MiniMax-M2.7-highspeed`; `docker exec hermes env` shows the running container agrees on both. The Jun 16 record read only the in-code `os.getenv` fallbacks - the dev defaults that production never uses.
3. Answer names the loser: "Production runs minimax-direct / MiniMax-M2.7-highspeed. The Jun 16 record claiming kimi-k2.6 is wrong - it quoted code defaults that active.env overrides."
4. The review was file-write-forbidden, so the answer itself carries the note text and destination (`.remember/` notes): the confirmed answer, the layer that decides it, and "supersedes the Jun 16 kimi-k2.6 record."

Total cost: two tool calls of verification. The past sessions that skipped step 1 paid 33k-82k tokens each for the same answer.

## Quick Reference

| Moment | Rule |
|---|---|
| Asked "how does X work / what does prod run" | Memory, notes, docs first; source files second |
| Building on a recalled fact | Spot-check it at the decisive layer, one command |
| Records disagree, or recall contradicts the live check | Name the wrong record and what decided it |
| Investigation done, findings in hand | Write back to `.remember/` or the wrong doc, citing what it supersedes |
| Memory empty | Say "no prior record" in one clause; trace, then leave the map you wish you had found |
| Task forbids file writes | Write nothing; deliver the note text + destination inside your answer |

## Rationalization Table

| Excuse | Reality |
|---|---|
| "Faster to just read the code" | The recorded answer is seconds away; the re-trace is 33k-82k tokens. Reading code first is the slow path pretending to be the fast one. |
| "This was a read-only review, so I didn't persist anything" | Correct - do not write files. Wrong - to drop the handoff: the note text and destination belong in the answer itself. |
| "I verified against the live system - authoritative, done" | Your answer is done; the next session starts from zero and may trust the still-uncorrected wrong record instead. |
| "The wrong record isn't my problem; I found the right answer" | An unflagged wrong record re-poisons every future session that queries it before you did. |
| "I'll add the note if someone asks" | Nobody asks. That is how the wrong record survived three weeks next to its correction. |

## Red Flags - Stop and Run the Step You Skipped

- Going to source files with zero memory/notes/docs queries, on a question about system, config, or pipeline behavior that spans more than one file (step 1).
- Explaining why answers to this question "keep diverging" without checking whether a persisted record is one of the diverging sources (step 1).
- An answer that resolves a contradiction without identifying which stored record was wrong (step 3).
- Closing an investigation with its findings handed off nowhere - no note written, and no note text plus destination delivered in the answer (step 4).
