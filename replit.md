# Running the app on Replit

The project needs Node.js 22 or newer. Install dependencies with `npm ci`.

Add `SIGNUP_CODE` under Replit Secrets. The `Start application` workflow applies
the D1 migrations locally and runs the Cloudflare Worker preview on port 5000.
It passes the secret to Wrangler through a short-lived, private temporary file;
the invite code is not stored in source control.

The `ADMIN_USERNAME` environment variable names the account that can open the
Admin page.

To switch on Ask Claude, also add `ANTHROPIC_API_KEY` under Replit Secrets and
restart the workflow.

```sh
npm run predev && node scripts/start-replit.mjs
```

The local D1 database is created under `.wrangler/`. To run the project's
tests, use `npm test`.
