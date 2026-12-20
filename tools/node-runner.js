// Runs a level's tests against some code in a Node vm context, with a fake clock
// and a per-test timeout that also stops endless loops.
'use strict';
const vm = require('vm');
const path = require('path');
const fs = require('fs');

const SANDBOX_LIB = fs.readFileSync(path.join(__dirname, '..', 'web', 'sandbox-lib.js'), 'utf8');
const TIMEOUT_MS = 2000;

function runLevel(level, code) {
  const ctx = vm.createContext({});
  vm.runInContext(SANDBOX_LIB, ctx);
  vm.runInContext(`SandboxLib.installFakeClock(globalThis, ${JSON.stringify(level.mockNow)});`, ctx);
  const collect = level.exports
    .map((n) => `${JSON.stringify(n)}: typeof ${n} !== 'undefined' ? ${n} : undefined`)
    .join(',\n');
  try {
    ctx.__lib = vm.runInContext(`(function () {"use strict";\n${code}\n;return {\n${collect}\n};})()`, ctx, {
      timeout: TIMEOUT_MS,
      filename: level.file,
    });
  } catch (err) {
    return { compileError: String(err), results: level.tests.map((t) => ({ name: t.name, status: 'skipped' })) };
  }
  const results = level.tests.map((t) => {
    try {
      vm.runInContext(`(${t.fn.toString()})(__lib, SandboxLib.assert)`, ctx, { timeout: TIMEOUT_MS });
      return { name: t.name, status: 'pass' };
    } catch (err) {
      if (err && err.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') {
        return { name: t.name, status: 'timeout', message: `stopped after ${TIMEOUT_MS / 1000} s (endless loop?)` };
      }
      const message = err && err.name === 'AssertionFailed' ? err.message : `${err && err.name}: ${err && err.message}`;
      return { name: t.name, status: 'fail', message };
    }
  });
  return { results };
}

module.exports = { runLevel, TIMEOUT_MS };
