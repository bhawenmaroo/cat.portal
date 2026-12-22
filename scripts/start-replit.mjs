import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const signupCode = process.env.SIGNUP_CODE;
if (!signupCode) {
  console.error('Missing the SIGNUP_CODE Replit Secret.');
  process.exit(1);
}

const tempDir = await mkdtemp(join(tmpdir(), 'cat-portal-'));
const envFile = join(tempDir, '.env');
const vars = [`SIGNUP_CODE=${JSON.stringify(signupCode)}`];
if (process.env.REPLIT_DEV_DOMAIN) {
  vars.push(`REPLIT_ALLOWED_ORIGIN=${JSON.stringify(`https://${process.env.REPLIT_DEV_DOMAIN}:5000`)}`);
}
// Optional: switches on Ask Claude. Add these under Replit Secrets.
for (const name of ['ADMIN_USERNAME', 'ANTHROPIC_API_KEY', 'ASK_MODEL', 'ASK_PER_DAY', 'ASK_TOTAL_PER_DAY']) {
  if (process.env[name]) vars.push(`${name}=${JSON.stringify(process.env[name])}`);
}
await writeFile(envFile, `${vars.join('\n')}\n`, { mode: 0o600 });

const wrangler = spawn(
  'npx',
  ['wrangler', 'dev', '--ip', '0.0.0.0', '--port', '5000', '--env-file', envFile],
  { stdio: 'inherit' },
);

process.on('SIGINT', () => wrangler.kill('SIGINT'));
process.on('SIGTERM', () => wrangler.kill('SIGTERM'));

try {
  const exitCode = await new Promise((resolve, reject) => {
    wrangler.once('error', reject);
    wrangler.once('exit', (code) => resolve(code ?? 1));
  });
  process.exitCode = exitCode;
} finally {
  await rm(tempDir, { recursive: true, force: true });
}
