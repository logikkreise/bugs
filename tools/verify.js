#!/usr/bin/env node
// Checks every level: the starter code must fail at least one test,
// the reference solution must pass all of them.
// Uses the same vm-based runner as the Git repo variant.
'use strict';
const path = require('path');
const LEVELS = require(path.join(__dirname, '..', 'web', 'levels.js'));
let SOLUTIONS;
try {
  SOLUTIONS = require('./solutions.js');
} catch (e) {
  console.error('tools/solutions.js is missing. It is kept out of the public repo; ask the maintainer for it.');
  process.exit(2);
}
const { runLevel } = require('./node-runner.js');

let ok = true;
for (const level of LEVELS) {
  const starter = runLevel(level, level.starter);
  const solved = runLevel(level, SOLUTIONS[level.id]);
  const starterFails = starter.compileError || starter.results.some((r) => r.status !== 'pass');
  const solutionPasses = !solved.compileError && solved.results.every((r) => r.status === 'pass');
  const line = `${level.year} ${level.id.padEnd(18)} starter: ${starter.results.map((r) => r.status[0]).join('')}  solution: ${solved.results.map((r) => r.status[0]).join('')}`;
  console.log((starterFails && solutionPasses ? 'OK   ' : 'BAD  ') + line);
  if (!starterFails || !solutionPasses) {
    ok = false;
    for (const r of solved.results) if (r.status !== 'pass') console.log('     solution:', r.name, r.message);
    if (solved.compileError) console.log('     solution compile error:', solved.compileError);
  }
}
process.exit(ok ? 0 : 1);
