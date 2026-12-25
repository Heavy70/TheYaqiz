#!/usr/bin/env bash
# Set the Play Console figure shown on theyaqiz.com:  bash set-play-count.sh <number> <YYYY-MM-DD>
set -euo pipefail
[[ "${1:-}" =~ ^[0-9]+$ && "${2:-}" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] || { echo "usage: set-play-count.sh <number> <YYYY-MM-DD>"; exit 1; }
curl -sS --fail -X PATCH -H "Authorization: Bearer $(gcloud auth print-access-token)" -H 'Content-Type: application/json' \
  "https://firestore.googleapis.com/v1/projects/ultimate-delight-zwh20/databases/yaqiz-site/documents/counters/play${3:-}" \
  -d "{\"fields\":{\"n\":{\"integerValue\":\"$1\"},\"asof\":{\"stringValue\":\"$2\"}}}" >/dev/null
echo "saved: $1 ($2)"
