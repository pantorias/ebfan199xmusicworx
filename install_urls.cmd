@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
  python patch_urls.py
) else (
  py -3 patch_urls.py
)
pause
