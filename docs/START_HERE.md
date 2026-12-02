# Start here

This guide uses the repository's Windows scripts. Use synthetic sample data first; never place a real roster or generated passwords in Git.

## 1. Install and prepare

Install Python 3.11 or newer, Node.js 20 or newer, npm, and Git. Open PowerShell in the project folder and run:

```powershell
scripts\setup.bat
```

The setup creates `backend\.venv`, installs the backend and frontend dependencies, and prepares local environment files only when they do not already exist. Do not replace an existing `.env` or copy secrets into documentation.

## 2. Prepare source data

Make a copy of `data\college_data_TEMPLATE.xlsx`. Fill its Settings, Students, Teachers, and Roles sheets. Keep USN/PNO columns as text so leading zeroes survive. Supply department code/name in Settings; departments are not inferred from user IDs. Remove all example rows. Only one HOD per department and one Principal are allowed. The bundled `data\sample_college_data.xlsx` is synthetic and suitable for practice.

Supported account imports include the setup workbook and the CLI's supported CSV/Excel/Word roster inputs. Review `campus-care --help` and `campus-care imports --help` for exact CLI options. Role and department setup is done by CLI, not an admin screen.

## 3. Load data and distribute passwords

Run the setup workbook loader or the documented import commands with the intended department code. The command prints paths to one-time generated credential files, never their passwords. Hand each person only their own password using a private channel, require the first-login change, and securely remove the generated CSV/PDF after distribution. Never commit or email the files broadly.

## 4. Start and sign in

```powershell
scripts\start.bat
```

Open the frontend URL printed by Vite (normally `http://localhost:5173`). Students sign in with USN; staff, Proctors, HODs, and the Principal sign in with PNO. IDs are case-insensitive and normalized to uppercase. Use the one-time password from the private credential export, then change it when prompted.

## 5. Routine account work

Use the CLI help for password reset, HOD replacement, Principal replacement, Proctor setup, and assignments. Password reset outputs a new one-time credential file; distribute it privately. A HOD change reassigns open work as documented by the CLI and creates audit/history records.

To add a department later, prepare a separate workbook with a different `department_code`, then import it using the matching department flag/settings. Do not hardcode department names into application code.

## 6. AI model and backups

Training/evaluation data belongs in the AI training workflow, not student roster exports. Follow `docs/ai-evaluation.md` and the CLI help for retraining; use only approved, de-identified examples. Back up the database and upload directory together, encrypt the backup, restrict access, and test restoration before relying on it.

For tests and known environment issues, see `docs/PROGRESS.md` and `docs/security-review.md`.
