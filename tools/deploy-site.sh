#!/usr/bin/env bash
# Deploy theyaqiz.com (Cloud Run service "yaqiz"). Creates the counter database once and gives the service access to that database only.
set -euo pipefail
P=ultimate-delight-zwh20; R=europe-west1; S=yaqiz; DB=yaqiz-site
cd "$(dirname "$0")/.."
SA=$(gcloud run services describe "$S" --region "$R" --project "$P" --format='value(spec.template.spec.serviceAccountName)')
[ -n "$SA" ] || SA="$(gcloud projects describe "$P" --format='value(projectNumber)')-compute@developer.gserviceaccount.com"
gcloud firestore databases describe --database="$DB" --project "$P" >/dev/null 2>&1 || gcloud firestore databases create --database="$DB" --location="$R" --type=firestore-native --project "$P"
gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$SA" --role=roles/datastore.user \
  --condition="expression=resource.name==\"projects/$P/databases/$DB\",title=yaqiz-site-counter" --quiet >/dev/null
# first value only; later changes go through set-play-count.sh
bash tools/set-play-count.sh 8 2026-12-21 '?currentDocument.exists=false' >/dev/null 2>&1 || true
gcloud run deploy "$S" --source . --region "$R" --project "$P" --quiet
echo "--- counter check (a new permission can take a few minutes) ---"
curl -s -A 'Mozilla/5.0 (deploy check)' -H 'Sec-Fetch-Site: same-origin' https://www.theyaqiz.com/api/downloads; echo
