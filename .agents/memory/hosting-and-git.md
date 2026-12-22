---
name: Hosting and shared git
description: Where accounts are stored, publishing caveat, and collaboration on origin/main
---
- The workspace preview stores accounts in a local development database. The app is built to be published on Cloudflare (see README), not as a Replit deployment running `wrangler dev`.
  **Why:** a local database inside a deployment would not keep accounts reliably.
  **How to apply:** do not suggest Replit publishing without first solving data storage.
- A collaborator also pushes and merges into origin/main. Fetch before committing or pushing.
