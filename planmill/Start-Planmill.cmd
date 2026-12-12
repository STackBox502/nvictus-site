@echo off
title Planmill Studio - Local server
cd /d "%~dp0"
echo Opening Planmill Studio...
where python >nul 2>nul
if errorlevel 1 (py -3 studio.py --open) else (python studio.py --open)
if errorlevel 1 pause
