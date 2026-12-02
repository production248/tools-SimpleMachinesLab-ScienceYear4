@echo off
cd /d "%~dp0"
if exist ".tools\node-v22.16.0-win-x64\node.exe" (
  ".tools\node-v22.16.0-win-x64\node.exe" scripts\serve.cjs
) else (
  where node >nul 2>nul
  if errorlevel 1 (
    echo Node.js was not found. Opening the offline HTML version.
    start "" "%~dp0index.html"
  ) else (
    node scripts\serve.cjs
  )
)
