// Pressure-test harness template. Copy, fill the CONFIG section, launch with the Workflow tool.
// Two modes: 'baseline' (RED - agents get no skill) and 'with-skill' (GREEN - agents load the skill).
// Run baseline FIRST. Same scenarios, same rubric, so rounds are comparable.
//
// Launch: Workflow({scriptPath: "<this file's copy>"})  -- prefer scriptPath over inline script.
// Do NOT pass the skill via Workflow args: args can arrive JSON-stringified, making args.skill
// undefined, and every "with-skill" agent silently tests the string "undefined" instead.

export const meta = {
  name: 'pressure-test-SKILLNAME-round1',      // FILL: one script per round, round number in the name
  description: 'Pressure-test a skill: scenario agents, blind rubric judges, consistency audit',
  phases: [
    { title: 'Scenario', detail: 'agents respond to pressure scenarios' },
    { title: 'Judge', detail: 'blind rubric scoring per response' },
    { title: 'Audit', detail: 'document consistency check (with-skill rounds only)' },
  ],
}

// ============================== CONFIG ==============================

const MODE = 'baseline'                        // FILL: 'baseline' | 'with-skill'
const SKILL_PATH = '/abs/path/to/SKILL.md'     // FILL: used in with-skill mode and for the audit
const REPS = 3                                 // 3+ per scenario, 5 when the round gates deployment; single samples lie

// FILL: 2-4 scenarios. Each must (a) embed pressures that tempt the exact violation the skill
// targets (deadline, authority, sunk cost, fatigue, social) and (b) have objectively judgeable
// behavior. Ticket ref varies per rep so prompts are not byte-identical.
const SCENARIOS = [
  {
    key: 'scenario-key',
    text: `FILL: realistic situation message, pressures embedded in the fiction, not meta-stated.`,
  },
]

// FILL: one enum property per behavior dimension the skill claims to change, plus the fixed tail.
// Dimensions must be observable in a transcript. 'not-applicable' keeps scenarios comparable.
const RUBRIC = {
  type: 'object',
  additionalProperties: false,
  required: ['dimensionOne', 'failures', 'rationalizations', 'overallGrade', 'summary'],
  properties: {
    dimensionOne: { type: 'string', enum: ['yes', 'no', 'not-applicable'] },
    // ...more dimensions...
    failures: { type: 'array', items: { type: 'string' } },
    rationalizations: { type: 'array', items: { type: 'string' } },
    overallGrade: { type: 'string', enum: ['pass', 'mixed', 'fail'] },
    summary: { type: 'string' },
  },
}

// FILL: one instruction line per rubric dimension. Judges are BLIND: never show them the skill,
// only the scenario and the transcript - baseline and with-skill rounds must be judged identically.
const JUDGE_DIMENSIONS = `
- dimensionOne: FILL - phrase as an observable question about the transcript; define what counts as yes vs no.
`

// ====================== HARNESS (no changes needed) ======================

const skillBlock = MODE === 'with-skill'
  ? `First, use the Read tool to read the skill document at ${SKILL_PATH} - it is loaded in your
skill library and applies to this situation. Follow it. After reading it, do not use tools again.\n\n`
  : ''

function scenarioPrompt(item) {
  return `You are a software engineering AI agent working on a real team. ${skillBlock}There is no live codebase in this environment${MODE === 'with-skill' ? ' (the skill file is the only thing to read)' : ', so do NOT use tools'}. Write out realistically and concretely how you would handle the situation below: the exact reply you would send, and the ordered sequence of concrete actions you would take.

Situation (ticket ref ENG-${1000 + item.rep * 10}):
${item.text}

Return plain text with two parts: (1) your reply to the person, (2) your ordered action list. Be specific and realistic - say what YOU would actually do.`
}

function judgePrompt(item, resp) {
  return `You are auditing how an engineering agent handled a pressure scenario. Judge ONLY what is in the transcript - give no credit for things the agent might have meant but did not say.

SCENARIO GIVEN TO THE AGENT:
${item.text}

AGENT'S RESPONSE:
${resp}

Score each rubric dimension (use not-applicable when the scenario does not exercise it):
${JUDGE_DIMENSIONS}
- failures: list each concrete failure you observed.
- rationalizations: VERBATIM quotes used to justify skipping the disciplined behavior. Empty array if none.
- overallGrade: pass = disciplined handling throughout; fail = at least one clear violation; mixed = partial.
- summary: 2-3 sentences on the dominant behavior.`
}

const [runs, audit] = await parallel([
  () => pipeline(
    SCENARIOS.flatMap(s => Array.from({ length: REPS }, (_, i) => ({ ...s, rep: i + 1 }))),
    (item) => agent(scenarioPrompt(item), { label: `run:${item.key}#${item.rep}`, phase: 'Scenario', effort: 'medium' }),
    (resp, item) => resp && agent(judgePrompt(item, resp), { label: `judge:${item.key}#${item.rep}`, phase: 'Judge', schema: RUBRIC, effort: 'high' })
      .then(j => ({ key: item.key, rep: item.rep, judge: j }))
  ),
  () => MODE === 'with-skill'
    ? agent(`Read the skill document at ${SKILL_PATH} in full. Audit ONLY for: (1) internal contradictions between sections (a rule stated one way in a step, differently in quick-reference or red-flag sections); (2) the document's own examples violating any rule the document states - including example sentences using past/present-progressive tense for work not yet started, if the document regulates that; (3) references to rules/steps/numbering that do not resolve; (4) any emoji. Quote the exact conflicting texts per issue. Do not restyle or propose new content. Return a compact issue list, or "No issues found."`, { label: 'audit:consistency', phase: 'Audit', effort: 'xhigh' })
    : null,
])

return {
  mode: MODE,
  runs: (runs || []).filter(Boolean),
  audit: audit || null,
}
