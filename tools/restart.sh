#!/usr/bin/env bash
# Restart the API cleanly, freeing the port first.
set -e
cd "$(dirname "$0")/../app"
PID=$(lsof -nP -iTCP:4310 -sTCP:LISTEN -t 2>/dev/null || true)
[ -n "$PID" ] && kill -9 $PID 2>/dev/null || true
sleep 1
node server/index.js > /tmp/tender-server.log 2>&1 &
sleep 2.5
curl -s -m 3 -o /dev/null -w "api: %{http_code}\n" http://127.0.0.1:4310/api/health
