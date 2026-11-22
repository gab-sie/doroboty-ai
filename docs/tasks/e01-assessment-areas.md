# E01: assessment areas and Do Roboty UI

Intent: implement the E01 experiment flow agreed on the low-fi wireframes (version 6, 2026-11-22) and move the workspace to the Do Roboty UI visual direction.

Acceptance criteria

- Job form: „Opisz stanowisko” with Krótko/Szczegółowo tabs, optional project with visibility toggle, optional AI-prepared content (never invents a project), existing fields unchanged, „Zapisz na później” and „Opublikuj ofertę”.
- Assessment areas: separate section, proposed from the description, editable and reorderable without weights, saved also after publication.
- Candidate list: „Obszary oceny: opisane X z Y”, not sortable. Candidate view: „Obszary oceny” tab with verbatim fragments, source labels, „Nie opisano w zgłoszeniu”, optional recruiter rating, no Match Score.
- Moje oferty: draft status and Kopiuj.
- Explanation of how areas differ from Match Score in the form and list.

Checks run (2026-11-22): TypeScript (`tsc --noEmit`), ESLint and Prettier on changed files; manual browser pass on the running dev server at 1280 and 390 px (form, propose/save areas, publish, copy, candidate list, areas tab, rating, public offer project section).

Not run: Vitest and Playwright (the agent environment cannot install platform binaries). New unit tests: `areas.test.ts`, E01 block in `model.test.ts`. E2E updates: the job-creation flow uses the new form labels; Match Score assertions use the accessible name; three Poster People visual tests (offer layout, marketplace typography geometry, homepage action roles) are skipped until rewritten against Do Roboty UI. Functional e2e tests are unchanged in intent but have not been executed by the agent.

Follow-up (2026-11-22, consistency pass)

- Removed Poster People character illustrations from home, listing and offer pages; badges render as plain labels; dashboard counts use Do Roboty UI displays; public pages use hairline containers, Do Roboty UI headings and highlighter.
- Assessment sheet: at most one fragment per source, a match must share a word stem with the area name, and areas described by several sources show a comparison note.
- Checked at 1280 and 390 px in the running app: home, listing, offer, apply, person picker, candidate and employer dashboards, profile, settings, offers, job form, candidates, candidate sheet. No horizontal scroll.
- Still Poster People in structure: marketplace listing/offer layouts and map view; the three skipped e2e visual tests remain to be rewritten.
