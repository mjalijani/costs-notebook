const fs = require('node:fs');
const path = require('node:path');

// Inspect the exact Git index, or the intended source files before the first add.
const files = process.argv.includes('--stdin')
  ? fs.readFileSync(0, 'utf8').split('\0').filter(Boolean)
  : ['Code.gs', 'Index.html', 'appsscript.json', '.clasp.example.json', 'README.md'];
const rules = [
  ['private Google file URL', /https:\/\/(?:docs\.google\.com\/(?:spreadsheets|document)\/d|script\.google\.com\/(?:macros\/s|home\/projects))\/[A-Za-z0-9_-]{20,}/],
  ['Google deployment ID', /AKfy[A-Za-z0-9_-]{20,}/],
  ['Google OAuth client', /[\w-]+\.apps\.googleusercontent\.com/],
  ['Google API key', /AIza[\w-]{30,}/],
  ['GitHub token', /(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/],
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['personal Google email', /[\w.+-]+@(?:gmail|googlemail)\.com/i],
];
const forbiddenFiles = /(^|\/)(?:\.clasp\.json|\.clasprc\.json|\.env(?:\..*)?|credentials[^/]*\.json|token[^/]*\.json)$|(^|\/)(?:data|backups|exports|\.aws|\.codex|\.agents)\//;
let failures = 0;
for (const file of files) {
  if (forbiddenFiles.test(file)) { console.error(`Forbidden file: ${file}`); failures++; }
  if (['.jpg', '.png', '.woff2'].includes(path.extname(file))) continue;
  const text = fs.readFileSync(file, 'utf8').replace(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/g, '');
  for (const [label, pattern] of rules) {
    if (pattern.test(text)) { console.error(`${file}: ${label}`); failures++; }
  }
}
if (failures) process.exit(1);
console.log(`Public-source check passed (${files.length} files; screenshot contents require visual review).`);
