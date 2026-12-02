# Decisions and unresolved points

The binding decisions below are implemented from `AGENTS.md`; they do not resolve requirements clarifications. Each item in `docs/requirements.md` Section 11.1 remains **Assumed, pending confirmation** until stakeholders confirm it.

- Four student categories: ACADEMIC, DEPARTMENT, INFRASTRUCTURE, OTHER. Staff uses STUDENT_RELATED, DEPARTMENT, INFRASTRUCTURE, OTHER. The selected category controls routing; AI category is separate and mismatch is authority-only.
- Editing is complainant-only until Resolved; category changes are Pending-only. Withdrawal is terminal and does not delete complaint history.
- One active HOD per department and one Principal are enforced at database/service level. HOD position ownership preserves department complaint history; Principal sees only assigned/forwarded work.
- Students log in using USN; staff, Proctor, HOD, Principal use PNO. IDs remain text, normalized uppercase. No email/phone/semester/designation is added.
- Passwords are generated randomly, hashed in storage, and exposed in one-time credential exports only. No plaintext password is printed in logs/API/docs.
- Supported imports follow existing CLI formats and import flags. Department comes from an explicit flag or optional department column; workbook setup also reads the Settings sheet. Do not infer a department from IDs.
- No admin UI or new role is introduced. Account/role/assignment changes use CLI.

Clarification inventory: see Section 11.1 of `docs/requirements.md`; all 20 entries remain **Assumed, pending confirmation**.
