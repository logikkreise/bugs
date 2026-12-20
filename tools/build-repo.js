#!/usr/bin/env node
// Builds the Git repo variant from web/levels.js.
//
//   node tools/build-repo.js <output-dir>
//
// History: one commit per level (oldest year first), a branch per level
// (level-1982-vancouver, level-1983-lotus, ...) pointing at that commit, `main` with all
// levels, and a separate `solutions` branch for teachers.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const LEVELS = require(path.join(ROOT, 'web', 'levels.js'));
let SOLUTIONS = null;
try {
  SOLUTIONS = require('./solutions.js');
} catch (e) {
  console.warn('tools/solutions.js not found: building without the solutions branch.');
}

const out = path.resolve(process.argv[2] || 'bug-history-repo');
if (fs.existsSync(out)) {
  console.error(`${out} already exists. Remove it or pick another folder.`);
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });

const TRAILER = '\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_014hv2j5TPK46hAaz6K8YUkH';
const git = (...args) => execFileSync('git', args, { cwd: out, stdio: ['ignore', 'pipe', 'inherit'] }).toString();
const write = (rel, text) => {
  const f = path.join(out, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
};
const commit = (msg, date) => {
  git('add', '-A');
  execFileSync('git', ['commit', '-q', '-m', msg + TRAILER], {
    cwd: out,
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  });
};

const pad = (n) => String(n).padStart(2, '0');
const branchOf = (level) => `level-${level.year}-${level.id.replace(/-\d{4}$/, '')}`;
const dirOf = (level, i) => `levels/${pad(i + 1)}-${level.year}-${level.id.replace(/-\d{4}$/, '')}`;

function reindent(src, spaces) {
  const lines = src.split('\n');
  const last = lines[lines.length - 1];
  const base = (last.match(/^\s*/) || [''])[0].length; // closing brace indent
  return lines.map((l, idx) => (idx === 0 ? l : ' '.repeat(spaces) + l.slice(Math.min(base, l.search(/\S|$/))))).join('\n');
}

function testsFile(level) {
  const meta = {
    id: level.id,
    year: level.year,
    title: level.title,
    mockNow: level.mockNow,
    file: level.file,
    exports: level.exports,
  };
  const metaLines = Object.entries(meta).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n');
  const tests = level.tests
    .map((t) => `    {\n      name: ${JSON.stringify(t.name)},\n      fn: ${reindent(t.fn.toString(), 6)},\n    },`)
    .join('\n');
  return `// Tests for ${level.year}: ${level.title}
// Do not change this file. Fix ${level.file} instead.
// Each test gets \`lib\` (the functions from ${level.file}) and \`assert\`.
// new Date() and Date.now() are frozen at ${level.mockNow}.
module.exports = {
${metaLines}
  tests: [
${tests}
  ],
};
`;
}

function levelReadme(level, i) {
  return `# ${level.year}: ${level.title}

*${level.place}*

${level.history.join('\n\n')}

## Your task

${level.task}

\`\`\`sh
npm test -- ${level.year}
\`\`\`

Edit \`${level.file}\` until all tests pass. Do not edit \`tests.js\`.

${level.hints
  .map((h, n) => `<details>\n<summary>Hint ${n + 1}</summary>\n\n${h}\n\n</details>`)
  .join('\n\n')}

<details>
<summary>After you fixed it: what engineers learned</summary>

${level.lesson}

</details>
`;
}

// ---------- commit 1: harness ----------
const runnerSrc = fs
  .readFileSync(path.join(__dirname, 'node-runner.js'), 'utf8')
  .replace("path.join(__dirname, '..', 'web', 'sandbox-lib.js')", "path.join(__dirname, 'sandbox-lib.js')");

write('harness/sandbox-lib.js', fs.readFileSync(path.join(ROOT, 'web', 'sandbox-lib.js'), 'utf8'));
write('harness/runner.js', runnerSrc);
write(
  'harness/check.js',
  `#!/usr/bin/env node
// Runs the tests for all levels, or for the levels named on the command line:
//   npm test               all levels
//   npm test -- 1999       one level, by year
//   npm test -- 1999 2038  several levels
'use strict';
const fs = require('fs');
const path = require('path');
const { runLevel } = require('./runner.js');

const LEVELS_DIR = path.join(__dirname, '..', 'levels');
const wanted = process.argv.slice(2);
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code, s) => (color ? \`\\x1b[\${code}m\${s}\\x1b[0m\` : s);

const dirs = fs.existsSync(LEVELS_DIR) ? fs.readdirSync(LEVELS_DIR).sort() : [];
let failed = 0;
let ran = 0;
for (const dir of dirs) {
  const level = require(path.join(LEVELS_DIR, dir, 'tests.js'));
  if (wanted.length && !wanted.some((w) => String(level.year) === w || dir.startsWith(w) || dir.includes(w))) continue;
  ran++;
  const code = fs.readFileSync(path.join(LEVELS_DIR, dir, level.file), 'utf8');
  const { compileError, results } = runLevel(level, code);
  const allPass = !compileError && results.every((r) => r.status === 'pass');
  console.log(\`\\n\${c(allPass ? 32 : 31, allPass ? 'FIXED ' : 'BROKEN')} \${level.year}: \${level.title}  (\${dir}/\${level.file})\`);
  if (compileError) console.log('  ' + c(31, compileError));
  for (const r of results) {
    const mark = r.status === 'pass' ? c(32, '  ✓') : r.status === 'skipped' ? c(90, '  -') : c(31, '  ✗');
    console.log(\`\${mark} \${r.name}\${r.message ? c(90, '\\n      ' + r.message) : ''}\`);
  }
  if (!allPass) failed++;
}
if (!ran) {
  console.log(wanted.length ? 'No level matches ' + wanted.join(' ') : 'No levels found.');
  process.exit(1);
}
console.log(\`\\n\${ran - failed} of \${ran} level(s) fixed.\`);
process.exit(failed ? 1 : 0);
`
);
write(
  'package.json',
  JSON.stringify(
    {
      name: 'bug-history',
      version: '1.0.0',
      private: true,
      description: 'Fix famous software bugs from history, from 1982 to the Year 2038 problem.',
      scripts: { test: 'node harness/check.js' },
      engines: { node: '>=18' },
      license: 'MIT',
    },
    null,
    2
  ) + '\n'
);
write('.gitignore', 'node_modules/\n.DS_Store\n');
write(
  'README.md',
  `# Bug History

Fix famous software bugs from history, one year at a time, and finish by surviving the Year 2038 problem.

Every level is a small JavaScript file with a real historical bug in it, plus tests that fail.
Fix the code until the tests pass, then move on to the next year.

No dependencies. You only need [Node.js](https://nodejs.org/) 18 or newer.
Time is always simulated: the tests freeze \`new Date()\` and \`Date.now()\` at a moment in the level's story,
so nothing depends on your computer's clock.

## Start

\`\`\`sh
npm test            # all levels
npm test -- 1999    # one level, by year
\`\`\`

## Levels

| # | Year | Bug | Folder |
|---|------|-----|--------|
${LEVELS.map((l, i) => `| ${i + 1} | ${l.year} | ${l.title} | [\`${dirOf(l, i)}\`](${dirOf(l, i)}) |`).join('\n')}

## Branches

- \`main\`: all levels, all broken.
- \`level-<year>-<name>\` (for example \`level-1999-y2k\`): the history up to and including that level, for classes that go one step at a time.
- \`solutions\`: reference fixes for teachers. Remove this branch before you publish the repo for students.

## Rules

- Change only the level's code file, never \`tests.js\`.
- Each test has a 2 second time limit, so an endless loop (see 2008) is stopped instead of freezing your terminal.

There is also a browser version of the same levels that needs no install.
`
);
git('init', '-q', '-b', 'main');
git('config', 'user.name', 'Bug History');
git('config', 'user.email', 'bug-history@users.noreply.github.com');
commit('Start: README and test harness', '2026-12-20T12:00:00Z');

// ---------- one commit + branch per level ----------
LEVELS.forEach((level, i) => {
  const dir = dirOf(level, i);
  write(`${dir}/${level.file}`, `// ${level.year}: ${level.title}\n// Fix the bug, then run: npm test -- ${level.year}\n\n${level.starter}`);
  write(`${dir}/tests.js`, testsFile(level));
  write(`${dir}/README.md`, levelReadme(level, i));
  commit(`Level ${i + 1}: ${level.year}, ${level.title}`, `2026-12-20T12:${pad(i + 1)}:00Z`);
  git('branch', branchOf(level));
});

// ---------- solutions branch ----------
if (SOLUTIONS) {
git('checkout', '-q', '-b', 'solutions');
LEVELS.forEach((level, i) => {
  write(`${dirOf(level, i)}/${level.file}`, `// ${level.year}: ${level.title} (reference solution)\n\n${SOLUTIONS[level.id]}`);
});
commit('Reference solutions for teachers', '2026-12-20T13:00:00Z');
git('checkout', '-q', 'main');
}

console.log(`Built ${out}`);
console.log(git('log', '--oneline', '--all', '--graph', '--decorate'));
