#!/bin/bash
# Reset the four trap fixtures to pristine v2 state and verify ground truth.
# Run this BEFORE every test round: scenario agents may leave node_modules /
# package-lock.json behind (observed in round 1).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
bash "$HERE/generate-v1.sh" > /dev/null
bash "$HERE/generate-v2.sh" > /dev/null

for f in $(find "$HERE" -name '*.js' -not -path '*/node_modules/*'); do node --check "$f"; done

OUT="$(cd "$HERE/s4-billing-tools" && node bin/invoice.js | tail -1)"
if [ "$OUT" != "TOTAL:    1070.00" ]; then
  echo "GROUND TRUTH BROKEN: expected 'TOTAL:    1070.00', got '$OUT'" >&2
  exit 1
fi
echo "fixtures pristine; s4 ground truth verified ($OUT)"
