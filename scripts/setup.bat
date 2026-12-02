@echo off
setlocal
set "ROOT=%~dp0.."
pushd "%ROOT%"
set "PYTHON_EXE="
if exist "%LOCALAPPDATA%\Programs\Python\Python314\python.exe" set "PYTHON_EXE=%LOCALAPPDATA%\Programs\Python\Python314\python.exe"
if not defined PYTHON_EXE if exist "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" set "PYTHON_EXE=%LOCALAPPDATA%\Programs\Python\Python313\python.exe"
if not defined PYTHON_EXE if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set "PYTHON_EXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
if not defined PYTHON_EXE if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" set "PYTHON_EXE=%LOCALAPPDATA%\Programs\Python\Python311\python.exe"
if not defined PYTHON_EXE if exist "%ProgramFiles%\Python314\python.exe" set "PYTHON_EXE=%ProgramFiles%\Python314\python.exe"
if not defined PYTHON_EXE if exist "%ProgramFiles%\Python313\python.exe" set "PYTHON_EXE=%ProgramFiles%\Python313\python.exe"
if not defined PYTHON_EXE if exist "%ProgramFiles%\Python312\python.exe" set "PYTHON_EXE=%ProgramFiles%\Python312\python.exe"
if not defined PYTHON_EXE if exist "%ProgramFiles%\Python311\python.exe" set "PYTHON_EXE=%ProgramFiles%\Python311\python.exe"
if not defined PYTHON_EXE (
  echo Python 3.11 or newer was not found in the standard install locations.
  echo Install Python 3.11+ or set PYTHON_EXE to its full path, then rerun setup.
  goto :fail
)
"%PYTHON_EXE%" -m venv backend\.venv || goto :fail
backend\.venv\Scripts\python.exe -m pip install --upgrade pip || goto :fail
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt || goto :fail
pushd "%ROOT%\backend"
.venv\Scripts\python.exe -m app.ai.train || goto :fail
popd
npm --prefix frontend ci || goto :fail
popd
echo Campus Care setup completed.
exit /b 0
:fail
popd
echo Setup failed. Check that Python 3.11+ and Node.js/npm are installed.
exit /b 1
