# Security review

Review date: 2026-12-03. Scope: FastAPI routes, service access rules, import and attachment handling, frontend rendering and local configuration.

## Complaint route coverage

| Route group | Access enforcement |
| --- | --- |
| `GET /api/complaints`, `/api/dashboard/summary` | `visible_complaints_query` scopes rows before filtering/counting. |
| `GET /api/complaints/{id}`, revisions, attachments | `can_view_complaint`; missing and unauthorized records return 404. Attachment paths are resolved under the upload root before serving. |
| `PATCH /api/complaints/{id}`, withdraw | `complaint_edit_service` checks centralized visibility and complainant ownership/state. |
| `PATCH /api/complaints/{id}/priority` | `priority_service` checks centralized visibility, HANDLE access and current assignment. |
| status, messages, read markers, escalation, history | `workflow_service` resolves complaint with `_visible_complaint` (`can_view_complaint`); state changes also require HANDLE. |
| `/api/messages/unread-count` | Uses `visible_complaints_query`. |
| `/api/notifications*` | Queries and updates only rows owned by the authenticated user. |
| `/api/proctor/students*` | Proctor role dependencies and Proctor service verify roster scope; student search returns only USN and name. |
| `POST /api/complaints` | Authenticated submitter role check; routing and assignment rules are enforced in services. |

No route-specific ad-hoc complaint access policy is intended; the visibility service remains the source of truth.

## Checks and protections

- Login errors use one generic response for unknown login IDs and wrong passwords. Inactive marker alone does not deny login.
- Passwords are bcrypt/Argon2 hashes in the database; credential exports are ignored. No credential values are intentionally logged or returned by auth schemas.
- Authenticated response schemas omit user IDs; message/history/revision responses omit actor/recipient/editor IDs. Complaint and attachment IDs remain because the UI needs resource URLs.
- CORS is restricted to the configured frontend origin and methods; credentials are disabled for bearer-token auth.
- API adds nosniff, frame denial, referrer, permissions and CSP headers. Request bodies are capped; login and complaint writes use rate limits. Import files have compressed and expanded size/count checks.
- Attachment retrieval resolves paths under the configured upload root; uploads are type-checked, capped and randomized by the existing service.
- SQL uses SQLAlchemy bound expressions; no raw SQL interpolation was found in application routes/services. Frontend user text is rendered as React text; no `dangerouslySetInnerHTML`, `innerHTML`, or `outerHTML` use was found.
- `.gitignore` patterns were checked for generated credentials, `data/college_data.xlsx`, and generic real CSV/Excel/Word inputs. `git ls-files data` contains sample/template/training assets only.
- Access logs are disabled in launch scripts because request paths can include student identifiers.

## Remaining risks / not verified

- In-process rate limits reset on restart and are not shared across workers. Use a shared limiter before multi-worker public deployment.
- Security headers are API middleware; reverse proxy/static frontend deployment must independently configure equivalent headers and TLS/HSTS.
- No structured logging framework or redaction contract has been completed; current code avoids logging secrets but logs are not yet centrally structured.
- Automated SQL-injection/XSS review is source inspection, not a dynamic penetration test.
- Backend verification now passes: `scripts/test.bat` ran 271 backend tests, 13 frontend tests, and the frontend production build. `pip check` reported no broken Python requirements.
- Coverage was not measured, so the 85% target remains unverified. Ruff and mypy are installed but were not run in this environment. ESLint is not installed; npm registry access failed, so the frontend lint gate remains unavailable.
