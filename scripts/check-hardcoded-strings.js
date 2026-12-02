/**
 * scripts/check-hardcoded-strings.js
 * Scans every shipped JSX file in app/ and components/ for untranslated user
 * text: literal accessibility labels and literal <Text> content. UI copy is
 * expected to pass through `t()` (or a locale lookup); a small allowlist
 * documents static accessible names, and a reviewed baseline records the
 * existing translation backlog so it can only shrink.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const IGNORE_PATTERNS = [
  'node_modules',
  '.expo',
  'scripts',
  'tests',
  'data',
  'docs',
  'StateGallery.tsx',
  path.join('app', 'dev'),
  '.test.',
];

// Accessible names that intentionally stay as a static, language-neutral
// label. Keep this list short; new labels should use t().
const ALLOWED_A11Y_LABELS = new Set([
  'Advanced filters',
  'Cancel',
  'Clear folder filter',
  'Clear search',
  'Close',
  'Copy hash',
  'Copy transaction ID',
  'Dismiss',
  'Go back',
  'Grid view',
  'I confirm I own this work and understand the record cannot be deleted',
  'Licensee DID',
  'List view',
  'Loading',
  'More options',
  'New owner DID',
  'New Project',
  'Notifications',
  'Open profile',
  'Open public verification page',
  'Pledge amount',
  'Project or idea title',
  'Publish a new idea',
  'Publish Intellectual Property',
  'Restart Application',
  'Save draft and close',
  'Search',
  'Search campaigns',
  'Search input',
  'Search projects',
  'Send message',
  'Share proof',
  'Start a campaign',
  'Summary and abstract',
  'Tap to browse or choose project files',
  'Type TRANSFER to confirm',
  'Upload file',
  'View certificate',
  'View milestone evidence',
  'View proof certificate',
]);

const SCAN_DIRS = [path.join(ROOT, 'app'), path.join(ROOT, 'components')];

// Existing user-facing JSX text that has not been moved into t() yet. This is
// a debt baseline, not an endorsement: any new literal text (or a new file)
// fails the audit, so the backlog can only shrink. The proof screen is not in
// the baseline, which keeps its title and share message translated.
const BASELINE_PATH = path.join(ROOT, 'scripts', 'hardcoded-text-baseline.json');
const baseline = new Set(
  (fs.existsSync(BASELINE_PATH)
    ? JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')).entries ?? []
    : []
  ).map((entry) => `${entry.file}|${entry.text}`),
);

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
    if (
      rawA11yMatch &&
      !ALLOWED_A11Y_LABELS.has(rawA11yMatch[1]) &&
      !line.includes('t(') &&
      !line.includes('{')
    ) {
      console.warn(
        `[Hardcoded a11y] ${path.relative(process.cwd(), file)}:${index + 1} -> "${rawA11yMatch[1]}"`,
      );
      failureCount++;
    }
  });

  // Literal text between <Text>...</Text> renders to users. It must go through
  // t() unless it is in the reviewed legacy baseline. Expressions (`{...}`)
  // and nested elements are skipped so this stays a cheap static check.
  const relative = path.relative(process.cwd(), file).split(path.sep).join('/');
  for (const match of content.matchAll(/<Text\b[^>]*>\s*([^<>{}\n][^<>{}]*?)\s*<\/Text>/gs)) {
    const visible = match[1].replace(/\s+/g, ' ').trim();
    if (visible.length < 3 || !/[A-Za-z]{2}/.test(visible)) continue;
    if (baseline.has(`${relative}|${visible}`)) continue;
    console.warn(`[Hardcoded text] ${relative} -> "${visible}"`);
    failureCount++;
  }
}

if (failureCount > 0) {
  console.log(`Completed with ${failureCount} flagged warning(s).`);
  process.exit(1);
} else {
  console.log('✓ All audited files passed hardcoded string verification.');
  process.exit(0);
}
