#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${GCP_PROJECT_ID:-$(gcloud config get project --quiet)}"
SERVICE_NAME="${SERVICE_NAME:-desk-for-ceos}"
REGION="${REGION:-asia-south1}"

echo "Building Desk for CEOs frontend bundle..."
npm run build

echo "Deploying ${SERVICE_NAME} to Google Cloud Run (project=${PROJECT_ID}, region=${REGION})..."
CLOUDSDK_CORE_INTERACTIVE_UX_STYLE=OFF gcloud alpha run deploy "${SERVICE_NAME}" \
  --project="${PROJECT_ID}" \
  --source . \
  --no-build \
  --base-image=nodejs22 \
  --run-upload \
  --region="${REGION}" \
  --allow-unauthenticated \
  --max=1 \
  --no-cpu-boost \
  --labels=managed-by=antigravity \
  --quiet

echo "Live Service URL:"
gcloud run services describe "${SERVICE_NAME}" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --format="value(status.url)" \
  --quiet
