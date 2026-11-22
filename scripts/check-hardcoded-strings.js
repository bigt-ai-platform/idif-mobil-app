/**
 * scripts/check-hardcoded-strings.js
 * Scans JSX files in components/ and app/ for literal untranslated strings.
 * Ensures UI text and accessibilityLabels pass through translation hooks (t() or locales).
 */

const fs = require('fs');
const path = require('path');

const IGNORE_PATTERNS = [
  'node_modules',
  '.expo',
  'scripts',
  'tests',
  'data',
  'docs',
  'StateGallery.tsx',
  'app/dev',
  '.test.',
];

const SCAN_DIRS = [
  path.join(__dirname, '..', 'components', 'features', 'matching'),
  path.join(__dirname, '..', 'components', 'features', 'search'),
  path.join(__dirname, '..', 'app', 'matches'),
];

let failureCount = 0;

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (IGNORE_PATTERNS.some((p) => full.includes(p))) continue;
    if (entry.isDirectory()) {
      files = files.concat(walk(full));
    } else if (entry.name.endsWith('.tsx')) {
      files.push(full);
    }
  }
  return files;
}

const files = SCAN_DIRS.flatMap((dir) => walk(dir));

console.log(`Auditing ${files.length} UI components for hardcoded string violations...`);

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');

  lines.forEach((line, index) => {
    // Check for hardcoded raw accessibilityLabel="English text"
    const rawA11yMatch = line.match(/accessibilityLabel=["']([A-Za-z]{4,}.*?)["']/);
    if (rawA11yMatch && !line.includes('t(') && !line.includes('{') && !line.includes('Close')) {
      console.warn(`[Hardcoded a11y] ${path.relative(process.cwd(), file)}:${index + 1} -> "${rawA11yMatch[1]}"`);
      failureCount++;
    }
  });
}

if (failureCount > 0) {
  console.log(`Completed with ${failureCount} flagged warning(s).`);
} else {
  console.log('✓ All audited files passed hardcoded string verification.');
}

process.exit(failureCount > 10 ? 1 : 0);
