# `byox-http` Agent Skill
1. Consult `FEATURE_MAP.md` and `feature-map.json` before modifying parser, serializer, router, or TCP adapter.
2. Strict layer isolation: `src/core/` MUST NOT import `node:net`, `node:http`, `node:fs`, `adapters`, `ui`, or `cli`.
3. Zero comments in `src/**/*.ts`. No `useEffect`, explicit `any`, `eval`, or hardcoded secrets.
4. Run `node --test tests/*.test.ts` and `node scripts/run-guardrails.ts` after every change.
