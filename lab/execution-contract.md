# Autonomous execution contract
User directive: execute known next steps without requesting continuation. Intermediate commits, successful tests, and status reports are not completion gates.

## Execution
Read current code, device reports and CI. Maintain explicit unfinished tasks. Implement, test, repair and retest within the available session. Batch independent operations. Record exact evidence and remaining tasks before any forced stop. Never claim ongoing execution after a run ends.

## Quest release gates
- [ ] Reconstruct normal empty and populated composer fixtures from device evidence.
- [ ] Reconstruct active dictation fixture with Cancel dictation, Stop dictation, Transcribe and send.
- [ ] Independent native mic/send layout, 84px circular controls, 280px composer, 24px gaps where safe.
- [ ] Preserve original X and Start Voice, native actions and narrow viewport fallback.
- [ ] Separate keyboard behavior; default native keyboard unchanged.
- [ ] Synchronize source modules, package and metadata.
- [ ] Run actual Firefox CI and repair failures.
- [ ] Deliver immutable tested experimental package.
- [ ] Physical Quest acceptance and native update verification before stable promotion.

## Stop conditions
All requested deliverables verified; physical device evidence or permission indispensable; meaningful design/risk decision; actual execution or budget limit. No voluntary stop merely because a subtask finished. A repository instruction cannot itself restart a terminated model run; external orchestration is needed for that.

## Research basis
https://www.anthropic.com/research/effective-harnesses-for-long-running-agents
https://openai.github.io/openai-agents-python/multi_agent/
https://openai.github.io/openai-agents-python/sandbox/guide/
