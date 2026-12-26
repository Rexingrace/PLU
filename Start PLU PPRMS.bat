@echo off
setlocal
cd /d "%~dp0"

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo Node.js and npm are required to run PLU PPRMS.
  pause
  exit /b 1
)

if not exist "node_modules\vite\bin\vite.js" (
  echo Dependencies are not installed. Run npm install in this folder first.
  pause
  exit /b 1
)

call npm.cmd run dev -- --host 127.0.0.1 --open
set "exitCode=%errorlevel%"
pause
exit /b %exitCode%
