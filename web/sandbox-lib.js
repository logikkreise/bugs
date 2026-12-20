/*
 * Small helpers shared by the browser runner (Web Worker) and the Node harness:
 * an assert library with friendly messages and a fake clock.
 */
(function (root) {
  'use strict';

  function show(value) {
    if (typeof value === 'string') return JSON.stringify(value);
    if (typeof value === 'bigint') return value + 'n';
    if (typeof value === 'number' && Object.is(value, -0)) return '-0';
    if (value && typeof value === 'object') {
      try { return JSON.stringify(value); } catch (e) { return String(value); }
    }
    return String(value);
  }

  function AssertionFailed(message) {
    const err = new Error(message);
    err.name = 'AssertionFailed';
    return err;
  }

  function prefix(label) {
    return label ? label + ': ' : '';
  }

  function same(a, b) {
    if (Object.is(a, b)) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    return ka.every(function (k) { return Object.prototype.hasOwnProperty.call(b, k) && same(a[k], b[k]); });
  }

  const assert = {
    equal: function (actual, expected, label) {
      if (!Object.is(actual, expected)) {
        throw AssertionFailed(prefix(label) + 'expected ' + show(expected) + ', got ' + show(actual));
      }
    },
    deepEqual: function (actual, expected, label) {
      if (!same(actual, expected)) {
        throw AssertionFailed(prefix(label) + 'expected ' + show(expected) + ', got ' + show(actual));
      }
    },
    near: function (actual, expected, tolerance, label) {
      if (typeof actual !== 'number' || !(Math.abs(actual - expected) <= tolerance)) {
        throw AssertionFailed(prefix(label) + 'expected ' + show(expected) + ' (within ' + tolerance + '), got ' + show(actual));
      }
    },
    ok: function (value, label) {
      if (!value) throw AssertionFailed(label || 'expected a true value, got ' + show(value));
    },
  };

  /*
   * Replace Date in the given global object with a frozen fake clock.
   * new Date() and Date.now() return `iso`. Dates built from explicit
   * values (new Date(0), Date.UTC(...)) behave normally.
   */
  function installFakeClock(globalObj, iso) {
    const RealDate = globalObj.Date;
    const fixed = RealDate.parse(iso);
    function FakeDate() {
      const args = Array.prototype.slice.call(arguments);
      if (!new.target) return new RealDate(fixed).toString();
      if (args.length === 0) return new RealDate(fixed);
      return new (Function.prototype.bind.apply(RealDate, [null].concat(args)))();
    }
    FakeDate.prototype = RealDate.prototype;
    FakeDate.now = function () { return fixed; };
    FakeDate.UTC = RealDate.UTC;
    FakeDate.parse = RealDate.parse;
    globalObj.Date = FakeDate;
  }

  /*
   * Beginner mode: find the buggy line of a fix in some code, and replace it
   * with a chosen line (or lines, or nothing), keeping the indentation.
   */
  function findFixLine(code, fix) {
    const lines = code.split('\n');
    let seen = 0;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim() === fix.line) {
        seen++;
        if (seen === (fix.occurrence || 1)) return i;
      }
    }
    return -1;
  }

  function applyFix(code, fix, replacement) {
    const lines = code.split('\n');
    const at = findFixLine(code, fix);
    if (at < 0) return code;
    const indent = lines[at].match(/^\s*/)[0];
    const insert = replacement === '' ? [] : replacement.split('\n').map(function (l) { return indent + l; });
    lines.splice.apply(lines, [at, 1].concat(insert));
    return lines.join('\n');
  }

  // Index of the first fix whose buggy line is still in the code, or -1.
  function currentFixIndex(code, fixes) {
    for (let i = 0; i < fixes.length; i++) if (findFixLine(code, fixes[i]) >= 0) return i;
    return -1;
  }

  const api = {
    assert: assert,
    installFakeClock: installFakeClock,
    show: show,
    findFixLine: findFixLine,
    applyFix: applyFix,
    currentFixIndex: currentFixIndex,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.SandboxLib = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
