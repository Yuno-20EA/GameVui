import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');

const FORBIDDEN_PATTERNS = [
  /sk-ant-[a-zA-Z0-9_-]{16,}/g,
  /sk-proj-[a-zA-Z0-9_-]{16,}/g,
  /sk-[a-zA-Z0-9]{32,}/g,
  /AIza[0-9A-Za-z_-]{35}/g,
  /ANTHROPIC_API_KEY/g,
  /GEMINI_API_KEY/g,
  /OPENAI_API_KEY/g,
  /DATABASE_URL/g,
];

function walkFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (/\.(js|mjs|html|css)$/i.test(entry)) {
      results.push(fullPath);
    }
  }
  return results;
}

const files = walkFiles(distDir);
if (files.length === 0) {
  console.error('No built assets found in apps/web/dist. Run build first.');
  process.exit(1);
}

const violations = [];
for (const file of files) {
  const content = readFileSync(file, 'utf8');
  for (const pattern of FORBIDDEN_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(content)) {
      violations.push(`${file} matched secret pattern ${String(pattern)}`);
    }
  }
}

if (violations.length > 0) {
  console.error('SECURITY GATE FAILED — potential secret exposure in apps/web/dist:');
  for (const v of violations) {
    console.error('  -', v);
  }
  process.exit(1);
}

console.log(`Bundle security audit passed (${String(files.length)} files scanned, 0 secrets found).`);
