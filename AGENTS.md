# Working on DoRoboty.ai Case

This is an AIPH3 teaching prototype, separate from the public production portal.
Read BRIEF.md, docs/case/CASE_PROTOCOL.md, TODO.md and relevant FEATURES.md entries before product work.

## Start and boundaries

- Participant setup: Node.js 24, npm ci, npm run dev (http://127.0.0.1:3001).
- Role selection is a simulation, not security.
- Share plain Zod schemas between forms and domain operations.
- Preserve human editing and approval. Use synthetic data only.
- Keep historical case evidence separate from prototype state. Include only baseline in participant packages; source history and instructor materials must not be distributed.

## Workflow

1. Record intent and acceptance criteria in docs/tasks/ for changes larger than one line.
2. Do not let multiple agents write in one worktree.
3. Implement and run ./scripts/verify before claiming completion; explain actual failures.
4. Perform a separate review pass before merging. Record durable lessons when useful.

## Product behavior register

FEATURES.md describes current behavior, not a roadmap. Update it in the same change/commit for added, changed, removed or simulated flows. Preserve stable IDs, route/role/data boundaries and source/test references. Do not equate source coverage with an executed test or deployment. For changes without behavioral impact, record that the register was reviewed and did not need updating.

## Required design system: Do Roboty UI

New and changed screens use **Do Roboty UI**, the visual direction Gabriela approved for this case (white base, a single orange accent, graphite buttons and displays, the aluminium control panel with the Match Score equalizer and dial). Its single source of truth is the `do-roboty-ui` skill. Load the current version of that skill before every UI task; do not work from a remembered or copied version. If the skill is not available in your session, stop and ask Gabriela for it instead of falling back to another style.

Do Roboty UI overrides every instruction in this repository that names Poster People as the required direction, including README.md, GUI.md and docs/design-system/. The Poster People kit in docs/design-system/agent-kit is course reference material only: keep it unchanged, do not use it as a visual target for new work, and do not treat `npm run design-system:check` or docs/design-system/VERIFICATION.md as visual acceptance. Do not restyle screens outside the requested task; existing screens keep their current styling until a task changes them.

Adapt Do Roboty UI to this project's React/TypeScript/Vite stack and the existing Base UI primitives. Keep the `render` API, hash routes, Zod schemas, persona data, localStorage and application/employer workflows. Use only local assets; no remote runtime dependencies. Validate new UI at desktop and mobile widths, with keyboard and state checks, and report actual evidence. In the report, name any skill values marked as proposals (not yet approved) that you used.

## Standards

- Code, comments and authored engineering documentation are English; end-user UI and canonical AIPH source wording are Polish.
- Use npm, Node.js 24 and package-lock.json. No second package manager.
- Features belong in src/features; src/components/ui contains shared Base UI primitives.
- For UI changes use Do Roboty UI (the `do-roboty-ui` skill) with the existing Base UI components and render composition API. Poster People documents in this repository are reference material only.
- Use React Router hash routes.
- Never log private free text or introduce secrets into the frontend.

## Validation

- npm run check verifies formatting, lint, types, unit tests, static build and browser journeys. ./scripts/verify runs the same gate.
- npm run dev never installs browser binaries or system tools. Browser tests require a provisioned Playwright Chromium; if missing, report it. Do not install OS dependencies automatically.
- Check mobile/desktop, keyboard access, error states and data recovery.
- Report what actually ran. Local checks do not prove CI, publishing or human approval.
