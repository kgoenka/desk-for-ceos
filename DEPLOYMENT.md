# Desk for CEOs — Google Cloud Run & Custom Domain Deployment Guide

## 1. One-Command Cloud Run Deployment

```bash
chmod +x deploy.sh
./deploy.sh
```

This builds `dist/` locally and uploads the Node.js 22 runtime bundle directly to Google Cloud Run (`asia-south1` Mumbai canonical region) with zero idle cost (`min-instances=0`).

## 2. Free `.cloud.run` Custom Domain (`deskforceos.cloud.run`)

Map the free Cloud Run custom domain directly to the service:

```bash
gcloud alpha run domain-mappings create \
  --service=desk-for-ceos \
  --domain=deskforceos.cloud.run \
  --project="$(gcloud config get project --quiet)" \
  --region=asia-south1 \
  --quiet
```

*(Note: `https://deskforceos.cloud.run` propagates in 8–10 seconds. Mapping a third-party apex domain such as `deskforceos.run` or `deskforceos.in` requires upgrading from Starter Tier to a billed Google Cloud project and verifying DNS ownership in Cloud Run Domain Mappings.)*

## 3. Live Google Drive CMS (`Workbench / Desk for CEOs / Desk for CEOs Content`)

- **Folder:** `Workbench / Desk for CEOs` (`1_xcLlnBLdnULC0D3IGkvo9aUzt-dS6Ai`)
- **Document:** `Desk for CEOs Content` (`1X7c5Vo476pKXZeaXYBjhHWSPB-ZRA8zclClnXpSnvXE`)
- Sign in to `/admin` with Google (`goenka.kshitij@gmail.com`) -> **01 · Drive CMS Doc** -> click **1-Click Pull Live from Private Google Doc (OAuth)**, or enable *Anyone with the link: Viewer* on the Google Doc for automatic 60-second background synchronization.
