@echo off
rem Runs the site on http://localhost:8000 (needs Python or Node.js)
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:8000/
  python -m http.server 8000
  goto :eof
)
where npx >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:8000/
  npx --yes serve -l 8000 .
  goto :eof
)
echo Python or Node.js is not installed.
echo Install one of them, or open this folder in VS Code and use the Live Server extension.
pause
