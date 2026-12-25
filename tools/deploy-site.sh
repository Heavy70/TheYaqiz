#!/usr/bin/env bash
# Deploy theyaqiz.com (Cloud Run service "yaqiz") and print the account that needs read access to Play reports.
set -euo pipefail
P=ultimate-delight-zwh20; R=europe-west1; S=yaqiz
cd "$(dirname "$0")/.."
gcloud run deploy "$S" --source . --region "$R" --project "$P" --quiet
SA=$(gcloud run services describe "$S" --region "$R" --project "$P" --format='value(spec.template.spec.serviceAccountName)')
[ -n "$SA" ] || SA="$(gcloud projects describe "$P" --format='value(projectNumber)')-compute@developer.gserviceaccount.com"
echo
echo "Invite this account in Play Console > Users and permissions (View app information and download bulk reports, read-only):"
echo "$SA"
