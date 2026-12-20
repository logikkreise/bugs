#!/usr/bin/env node
// Checks beginner mode data: applying the correct choices in order fixes the
// level, and each wrong choice at the final step still leaves a failing test.
'use strict';
const path = require('path');
const LEVELS = require(path.join(__dirname, '..', 'web', 'levels.js'));
const { applyFix, findFixLine } = require(path.join(__dirname, '..', 'web', 'sandbox-lib.js'));
const { runLevel } = require('./node-runner.js');

const passes = (level, code) => {
  const r = runLevel(level, code);
  return !r.compileError && r.results.every((x) => x.status === 'pass');
};
let ok = true;
for (const level of LEVELS) {
  let code = level.starter;
  const problems = [];
  level.beginner.forEach((fix, n) => {
    if (findFixLine(code, fix) < 0) problems.push(`step ${n + 1}: buggy line not found`);
    const right = fix.choices.filter((c) => c.correct);
    if (right.length !== 1) problems.push(`step ${n + 1}: ${right.length} correct choices`);
    for (const c of fix.choices.filter((c) => !c.correct)) {
      if (passes(level, applyFix(code, fix, c.code))) problems.push(`step ${n + 1}: wrong choice passes: ${c.code}`);
    }
    code = applyFix(code, fix, right[0].code);
  });
  if (!passes(level, code)) problems.push('correct choices do not pass');
  console.log((problems.length ? 'BAD  ' : 'OK   ') + level.year + ' ' + level.id + (problems.length ? '\n     ' + problems.join('\n     ') : ''));
  if (problems.length) ok = false;
}
process.exit(ok ? 0 : 1);
