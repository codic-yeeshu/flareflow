/**
 * Seed a test site into R2 + D1.
 *
 * Usage:
 *   pnpm tsx scripts/seed-site.ts                  # auto-generates subdomain
 *   pnpm tsx scripts/seed-site.ts my-test-site     # uses given subdomain
 *
 * After running, visit:
 *   https://<subdomain>.flareflow.yeeshu.dev
 */

import { execSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';

const BUCKET = 'flareflow-sites';
const DB = 'flareflow-db';

// Pick a subdomain: argv[2] if given, otherwise random
const adjectives = ['swift', 'bright', 'calm', 'bold', 'clever', 'cosmic', 'dapper', 'eager'];
const nouns = ['otter', 'falcon', 'panda', 'tiger', 'comet', 'fox', 'owl', 'wolf'];
const randomSubdomain = () =>
  `${adjectives[Math.floor(Math.random() * adjectives.length)]}-` +
  `${nouns[Math.floor(Math.random() * nouns.length)]}-` +
  `${Math.floor(Math.random() * 9000) + 1000}`;

const subdomain = process.argv[2] || randomSubdomain();

const RESERVED = ['www', 'api', 'dashboard', 'mail', 'webmail', 'blog'];
if (RESERVED.includes(subdomain)) {
  console.error(`❌ '${subdomain}' is reserved. Pick a different name.`);
  process.exit(1);
}

const siteId = randomBytes(8).toString('hex');
const version = 'v1';

console.log(`\n🌱 Seeding site: ${subdomain}`);
console.log(`   site_id: ${siteId}`);
console.log(`   version: ${version}\n`);

// Create temp HTML files
const tmpDir = mkdtempSync(join(tmpdir(), 'flareflow-seed-'));

const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${subdomain} — FlareFlow Test Site</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 640px; margin: 4rem auto; padding: 0 1rem; color: #1a1a1a; }
    h1 { color: #f6821f; }
    code { background: #f4f4f4; padding: 2px 6px; border-radius: 4px; }
    .meta { color: #666; font-size: 0.9rem; margin-top: 2rem; }
  </style>
</head>
<body>
  <h1>👋 Hello from ${subdomain}</h1>
  <p>This is a test site served by FlareFlow.</p>
  <p>If you're reading this, the full pipeline works:</p>
  <ul>
    <li>DNS routed <code>${subdomain}.flareflow.yeeshu.dev</code> to the Worker</li>
    <li>Worker extracted subdomain from the Host header</li>
    <li>Worker queried D1 for the site_id and version</li>
    <li>Worker fetched this file from R2</li>
  </ul>
  <p class="meta">
    site_id: <code>${siteId}</code><br />
    version: <code>${version}</code><br />
    seeded at: <code>${new Date().toISOString()}</code>
  </p>
</body>
</html>`;

const aboutHtml = `<!DOCTYPE html>
<html><body><h1>About ${subdomain}</h1><p>This is the about page.</p></body></html>`;

const indexPath = join(tmpDir, 'index.html');
const aboutPath = join(tmpDir, 'about.html');
writeFileSync(indexPath, indexHtml);
writeFileSync(aboutPath, aboutHtml);

// Helper to run wrangler commands
const run = (cmd: string) => {
  console.log(`   $ ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
};

try {
  // Upload files to R2
  console.log('📦 Uploading files to R2...');
  run(`wrangler r2 object put ${BUCKET}/${siteId}/${version}/index.html --file ${indexPath} --remote`);
  run(`wrangler r2 object put ${BUCKET}/${siteId}/${version}/about.html --file ${aboutPath} --remote`);

  // Register in D1
  console.log('\n📝 Registering in D1...');
  const sql = `INSERT INTO sites (id, subdomain, active_version) VALUES ('${siteId}', '${subdomain}', '${version}'); INSERT INTO deployments (id, site_id, version, file_count) VALUES ('${randomBytes(8).toString('hex')}', '${siteId}', '${version}', 2);`;
  run(`wrangler d1 execute ${DB} --remote --command "${sql}"`);

  console.log(`\n✅ Done!`);
  console.log(`\n   Visit: https://${subdomain}.yeeshu.dev`);
  console.log(`   (You won't see content until hour 4-8 routing is wired up)\n`);
} finally {
  rmSync(tmpDir, { recursive: true, force: true });
}