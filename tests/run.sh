#!/usr/bin/env bash
# Runs the browser tests against a local copy of the site.
# Needs: python3, `pip install -r tests/requirements.txt`, `playwright install chromium`.
set -u
cd "$(dirname "$0")/.."

PORT="${PORT:-8765}"
export BASE_URL="http://127.0.0.1:${PORT}/"

python3 -m http.server "$PORT" --bind 127.0.0.1 --directory . >/dev/null 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null' EXIT
sleep 1

status=0
for test in tests/test_*.py; do
    echo "=== $test"
    python3 -I -u "$test" | grep -v '^PASS' || true
    [ "${PIPESTATUS[0]}" -eq 0 ] || status=1
done

[ "$status" -eq 0 ] && echo "ALL TESTS PASSED" || echo "SOME TESTS FAILED"
exit "$status"
