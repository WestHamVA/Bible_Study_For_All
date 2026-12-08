# Bible Study For All

A fast, zero-install Progressive Web App (PWA) for Korean (`KM`) and English (`EM`) Family Worship guides, synced automatically from Google Drive.

## Quick Setup (3 Steps)

1. **Upload this folder to GitHub**: Upload the unzipped files to `https://github.com/WestHamVA/Bible_Study_For_All` (via GitHub's **Add file -> Upload files** button or `git push`).
2. **Turn on Free Hosting (GitHub Pages)**: In your repo, go to **Settings -> Pages**, set **Source** to **GitHub Actions**, and save. Your site will go live automatically at `https://westhamva.github.io/Bible_Study_For_All/`.
3. **Enable Automatic Full Drive Sync**: Create a free read-only Google Drive API key in Google Cloud Console and save it under **Settings -> Secrets and variables -> Actions -> New repository secret** named `GOOGLE_DRIVE_API_KEY`. Every day (or whenever you click **Actions -> Sync Google Drive & Deploy -> Run workflow**), GitHub will pull every new or updated study guide from your `Bible Study` Google Drive folder and publish it automatically.
