# The studio
Adapted from @m4lkxx, "How to build a 3D motion studio" (2026-12-22), from films to a game.

One round:
1. director picks the worst defects from the last capture.
2. The owning agent fixes one. `node studio/capture.mjs r1 <shot>` to look.
3. `node studio/capture.mjs r1 && python3 studio/check.py r1 --against base`
4. `python3 studio/ab.py base r1`, then the reviewer judges blind. Keep only wins.
5. Debrief into the Lessons section of CLAUDE.md.

Agents live in `.claude/agents/`. Claude Code loads them in a new session.
