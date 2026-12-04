#!/bin/sh
# Runs the site on http://localhost:8000 (needs Python 3 or Node.js)
cd "$(dirname "$0")"
URL="http://localhost:8000/"
open_url() { (sleep 1; (command -v open >/dev/null && open "$URL") || (command -v xdg-open >/dev/null && xdg-open "$URL")) >/dev/null 2>&1 & }
if command -v python3 >/dev/null 2>&1; then
  open_url; exec python3 -m http.server 8000
elif command -v npx >/dev/null 2>&1; then
  open_url; exec npx --yes serve -l 8000 .
else
  echo "Python 3 or Node.js is not installed."
  echo "Install one of them, or open this folder in VS Code and use the Live Server extension."
fi
