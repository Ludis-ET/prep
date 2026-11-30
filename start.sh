#!/usr/bin/env bash
# Starts OA Prep Room (works offline). Double-click it, or run ./start.sh in a terminal.
# It runs in a terminal window: press Ctrl+C there, or close the window, to stop the app.
SELF="$(readlink -f "$0")"
DIR="$(dirname "$SELF")"
cd "$DIR" || exit 1

# Opened by double-click (no terminal)? Reopen in a terminal window so it stays visible.
if [ ! -t 0 ] && [ ! -t 1 ] && [ -z "$OAPREP_IN_TERMINAL" ]; then
  export OAPREP_IN_TERMINAL=1
  for term in konsole kgx gnome-terminal xfce4-terminal xterm; do
    command -v "$term" >/dev/null 2>&1 || continue
    case "$term" in
      konsole) exec konsole --workdir "$DIR" -e bash "$SELF" ;;
      kgx | gnome-terminal) exec "$term" -- bash "$SELF" ;;
      *) exec "$term" -e bash "$SELF" ;;
    esac
  done
fi

pause_on_error() {
  echo
  echo "$1"
  if [ -n "$OAPREP_IN_TERMINAL" ]; then read -r -p "Press Enter to close this window." _; fi
  exit 1
}

PORT="${PORT:-5178}"
export PORT

# Already running from this folder (for example a copy started without a window)? Restart it.
for pid in $(ss -ltnpH "sport = :$PORT" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); do
  if [ "$(readlink -f "/proc/$pid/cwd" 2>/dev/null)" = "$DIR" ]; then
    echo "OA Prep Room was already running (process $pid). Restarting it..."
    kill "$pid" 2>/dev/null
    for _ in $(seq 1 30); do kill -0 "$pid" 2>/dev/null || break; sleep 0.1; done
  fi
done

if [ ! -x backend/.venv/bin/python ]; then
  echo "Setting up the Python environment (needs internet once)..."
  python3 -m venv backend/.venv && backend/.venv/bin/pip install -q -r backend/requirements.txt || pause_on_error "Setting up Python failed (see above)."
fi
if [ ! -f frontend/dist/index.html ]; then
  npm run build || pause_on_error "Building the app failed (see above)."
fi

echo "Starting OA Prep Room. Keep this window open while you practise."
echo "To stop the app: press Ctrl+C here, or close this window."
echo
OPEN="--open"
[ -n "$OAPREP_NO_OPEN" ] && OPEN=""
node backend/server.mjs $OPEN
status=$?
[ "$status" -ne 0 ] && pause_on_error "The app stopped with an error (code $status). Read the message above."
exit 0
