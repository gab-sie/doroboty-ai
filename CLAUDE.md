@AGENTS.md

Start with npm ci and npm run dev. Do not infer work from historical course material. Keep durable task notes in docs/tasks and review the actual diff before claiming completion.

## UI work uses Do Roboty UI

The required visual direction for new and changed screens is Do Roboty UI, defined by the `do-roboty-ui` skill. Load the current version of the skill before every UI task. If it is not available, ask Gabriela for it; do not fall back to Poster People or invent a style.

Do Roboty UI overrides README.md, GUI.md and docs/design-system/, which still describe Poster People. Treat the Poster People kit in docs/design-system/agent-kit as immutable course reference only, not as a visual target; its checks (`npm run design-system:check`, VERIFICATION.md) do not establish visual acceptance.

Adapt the style into existing React features and Base UI `render` components; preserve hash routing, Zod, persona data, localStorage and application/employer workflows. Scope visual changes to the requested task. Validate at desktop/mobile widths with keyboard/state checks, run ./scripts/verify, update FEATURES.md for actual behavior changes and report actual evidence.
