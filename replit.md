# Running the app on Replit

The project needs Node.js 22 or newer. Install dependencies with `npm ci`.

The `Start application` workflow applies the D1 migrations locally, then runs
the Cloudflare Worker preview on port 5000:

```sh
npm run predev && npx wrangler dev --ip 0.0.0.0 --port 5000
```

No Cloudflare account or secrets are needed for local development. The local
D1 database is created under `.wrangler/`. To run the project's tests, use
`npm test`.
