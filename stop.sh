#!/usr/bin/env bash
# Stops OA Prep Room if it's running (for example a copy started without a window).
DIR="$(dirname "$(readlink -f "$0")")"
PORT="${PORT:-5178}"
stopped=""
for pid in $(ss -ltnpH "sport = :$PORT" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); do
  if [ "$(readlink -f "/proc/$pid/cwd" 2>/dev/null)" = "$DIR" ]; then
    kill "$pid" 2>/dev/null && stopped="$stopped $pid"
  fi
done
if [ -n "$stopped" ]; then msg="OA Prep Room stopped."; else msg="OA Prep Room wasn't running."; fi
echo "$msg"
command -v notify-send >/dev/null 2>&1 && [ ! -t 1 ] && notify-send "OA Prep Room" "$msg"
exit 0
