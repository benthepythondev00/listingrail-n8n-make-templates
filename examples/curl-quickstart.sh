#!/usr/bin/env bash
set -euo pipefail

# 1. Keyless zero-cost sandbox (5 live unredacted rows, 0 credits)
curl -sS "https://listingrail.com/v1/sandbox/sample?source=zillow" | head -c 600
echo ""

# 2. Keyless list of all 24 sources across 22 portals in 13 countries
curl -sS "https://listingrail.com/v1/sources" | head -c 600
echo ""

# 3. Keyless Manchester daily change feed diff sample
curl -sS "https://listingrail.com/v1/feed-sample" | head -c 600
echo ""

# 4. Authenticated live search (requires LISTINGRAIL_API_KEY from https://listingrail.com/#key)
if [[ -n "${LISTINGRAIL_API_KEY:-}" ]]; then
  curl -sS -X POST "https://listingrail.com/v1/listings/search" \
    -H "Authorization: Bearer ${LISTINGRAIL_API_KEY}" \
    -H "Content-Type: application/json" \
    -d '{"source":"zillow","location":"Austin, TX","type":"sale","maxPrice":550000,"minBeds":3,"limit":10}'
  echo ""
fi
