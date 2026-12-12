@echo off
rem Starts Planmill on your computer at http://127.0.0.1:8792/ (local only).
cd /d "%~dp0"
where py >nul 2>nul && (start "" http://127.0.0.1:8792/ & py -m http.server 8792 --bind 127.0.0.1 & goto :eof)
where python >nul 2>nul && (start "" http://127.0.0.1:8792/ & python -m http.server 8792 --bind 127.0.0.1 & goto :eof)
echo Python was not found. Install it from python.org, or open index.html directly
echo (direct open works, but the plan galleries and the Cottage 3D model need the server).
pause
