#!/bin/sh
# Starts Planmill on this computer at http://127.0.0.1:8792/ (local only).
cd "$(dirname "$0")"
( sleep 1; open http://127.0.0.1:8792/ 2>/dev/null || xdg-open http://127.0.0.1:8792/ 2>/dev/null ) &
exec python3 -m http.server 8792 --bind 127.0.0.1
