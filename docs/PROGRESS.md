# Prompt 1 Progress

## Completed

- Extracted the use case specification from `AI_Based_College_Complaint_Management_Use_Case_Document.docx` into `docs/requirements.md`, preserving the section headings, tables, and open clarification list.
- Confirmed the original Word document remains in `docs/`.
- Added the required `TASK PROTOCOL` section to `AGENTS.md`; its existing product and security rules were retained.
- Added a root `Makefile` and setup, start, and test scripts for Windows (`.bat`) and macOS/Linux (`.sh`) under `scripts/`.
- Updated the root README with the one-click scripts and local URLs.

## Requirements comparison findings

- **Conflict to clarify:** The use case's Proctor actor and UC-11 describe adding/removing students from a Proctor's roster. `AGENTS.md` says assignments are created through CLI import scripts. Decide whether roster assignment changes are CLI-only or whether Proctors can make them in the application.
- **Rule missing from `AGENTS.md`:** The use case's business rules say each student has at most one active Proctor at a time, while one Proctor may have multiple students. `AGENTS.md` refers to a student's current Proctor but does not explicitly state this cardinality constraint.
- **Decision update:** UC-01 says an inactive account must be denied access. The user later directed that inactive status must not deny login; `AGENTS.md` now records that rule. `docs/requirements.md` remains a faithful source extraction.
- The use case asks who may access older academic complaints after a student is reassigned to another Proctor. This remains an open clarification in the source document; it has not been inferred here.

The requested intentional AGENTS.md extensions (category set, complainant editing/withdrawal, HOD/Principal cardinality, USN/PNO login, generated passwords, and Excel/Word import) are not reported as conflicts.

## Verification

- Backend pytest: 1 passed.
- Frontend production build: passed.
- Local API check: `GET /health` returned `{"status":"ok"}`.
- GNU Make 3.81 installed with winget; the project Makefile dry-run for `setup`, `start`, and `test` passed.
- Catch-up scripts are provided but have not been run as a combined setup/start/test workflow.

## Follow-up decision

The user clarified that an inactive account must not be denied login solely because it is inactive. This decision is recorded in `AGENTS.md`. The source use-case extraction in `requirements.md` remains unchanged and retains its original UC-01 wording.
