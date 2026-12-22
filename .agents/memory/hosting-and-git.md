---
name: Hosting and shared git
description: Where accounts are stored, publishing caveat, and collaboration on origin/main
---
- The workspace preview stores accounts in a local development database. The app is built to be published on Cloudflare (see README), not as a Replit deployment running `wrangler dev`.
  **Why:** a local database inside a deployment would not keep accounts reliably.
  **How to apply:** do not suggest Replit publishing without first solving data storage.
- A collaborator also pushes and merges into origin/main. Fetch before committing or pushing.
- Pushing to origin/main triggers a Cloudflare Workers Builds deploy (seen 2026-12-23). The D1 database is auto-provisioned (no database_id in config) and the Worker creates its own tables.
  **Why:** the user works from dashboards, not a Cloudflare CLI.
  **How to apply:** new tables must go in both a migration and the Worker's schema list; keep preview_database_id so local preview data survives.
