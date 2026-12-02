# Requirements traceability

Endpoint/page/test names below are the current implementation surface. Backend test suite verification passed on 2026-12-03 (271 tests); see `docs/PROGRESS.md` for the exact run.

| Requirement | API / page | Tests / status |
| --- | --- | --- |
| FR-01 / UC-01 authentication | `/api/auth/login`, `/api/auth/me`; Login, ChangePassword | `test_auth.py`, LoginPage tests; backend suite passed |
| FR-02 / UC-02, UC-03 complaint registration | `POST /api/complaints`; NewComplaintPage | submission tests; backend suite passed |
| FR-03 / UC-05 AI classification | submission service; authority detail AI panel | AI service tests; backend suite passed |
| FR-04 / UC-06 routing | submission service; complaint detail assignment | routing tests in submission suite; backend suite passed |
| FR-05 / UC-11 Proctor assignment | `/api/proctor/students*`; My Students | `test_proctor_management.py`; backend suite passed |
| FR-06 / UC-06, UC-12 academic routing | complaint service/access | submission and access matrix tests; backend suite passed |
| FR-07 / UC-07 priority | complaint/workflow priority APIs; authority detail | `test_priority_service.py`; backend suite passed |
| FR-08 / UC-09 status | `/api/complaints/{id}/status`; authority detail | `test_workflow.py`; backend suite passed |
| FR-09 / UC-08 tracking | complaint list/detail/history APIs; student and authority pages | access matrix and frontend flow tests |
| FR-10 / UC-10 messaging | complaint messages APIs; detail tabs | `test_workflow.py`; backend suite passed |
| FR-11 / UC-13 HOD handling | complaint visibility/workflow; HOD dashboard | access matrix/workflow tests; backend suite passed |
| FR-12 / UC-14 Principal handling | scoped complaint query; Principal dashboard/inbox | access matrix tests; backend suite passed |
| FR-13 / UC-14, UC-08, UC-15 Principal access/escalation | escalation/history APIs; Principal workspace | workflow/access tests; backend suite passed |
| UC-04 image attachment | upload and authorized attachment endpoint; complaint forms | submission/access tests; backend suite passed |
| UC-15 escalation | `/api/complaints/{id}/escalate`; authority detail | workflow tests; backend suite passed |
| UC-16 history | `/api/complaints/{id}/history`; detail timelines | workflow/access tests; backend suite passed |

**Missing or incomplete verification:** automated 85% service/access coverage is not yet measured; lint/CI gates have not been run. The `demo-seed` CLI and its scripts are not implemented. Docker Compose and beginner documentation exist but are not runtime-verified.
