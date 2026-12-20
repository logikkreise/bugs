/*
 * Runs the player's code and the level tests inside a dedicated Web Worker.
 *
 * - A fresh worker is created for every run and terminated afterwards,
 *   so nothing survives between runs.
 * - The page kills the worker if a test takes longer than 2 seconds
 *   (needed for the Zune level, whose bug is an endless loop).
 * - Network and storage APIs are removed before the player's code runs.
 *   The real guard is the Content-Security-Policy that nginx sends for
 *   this file (connect-src 'none'), see DEPLOY.md.
 * - Date is replaced with a fake clock: the real time is never read.
 */
'use strict';

importScripts('sandbox-lib.js', 'levels.js');

(function () {
  const post = self.postMessage.bind(self);
  const LEVELS = self.LEVELS;
  const assert = self.SandboxLib.assert;
  const installFakeClock = self.SandboxLib.installFakeClock;

  const BLOCKED = [
    'fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'EventSource', 'WebTransport',
    'importScripts', 'indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker',
    'Notification', 'navigator', 'requestFileSystem', 'webkitRequestFileSystem',
  ];

  function lockdown() {
    BLOCKED.forEach(function (name) {
      try {
        Object.defineProperty(self, name, { value: undefined, writable: false, configurable: false });
      } catch (e) { /* not present in this browser */ }
    });
  }

  function errorText(err) {
    if (err && err.name === 'AssertionFailed') return err.message;
    if (err && err.name) return err.name + ': ' + err.message;
    return String(err);
  }

  self.onmessage = function (event) {
    self.onmessage = null; // one run per worker
    const levelId = event.data && event.data.levelId;
    const code = String((event.data && event.data.code) || '');
    const level = LEVELS.find(function (l) { return l.id === levelId; });
    if (!level) {
      post({ type: 'compile-error', message: 'Unknown level' });
      post({ type: 'done' });
      return;
    }

    installFakeClock(self, level.mockNow);
    lockdown();

    let lib;
    try {
      const collect = level.exports
        .map(function (name) { return JSON.stringify(name) + ': typeof ' + name + " !== 'undefined' ? " + name + ' : undefined'; })
        .join(',\n');
      // eslint-disable-next-line no-new-func
      lib = new Function('"use strict";\n' + code + '\n;return {\n' + collect + '\n};')();
    } catch (err) {
      post({ type: 'compile-error', message: errorText(err) });
      post({ type: 'done' });
      return;
    }

    const missing = level.exports.filter(function (name) { return lib[name] === undefined; });
    if (missing.length) {
      post({ type: 'compile-error', message: 'Your code must still define: ' + missing.join(', ') });
      post({ type: 'done' });
      return;
    }

    level.tests.forEach(function (test, index) {
      post({ type: 'start', index: index });
      try {
        test.fn(lib, assert);
        post({ type: 'pass', index: index });
      } catch (err) {
        post({ type: 'fail', index: index, message: errorText(err) });
      }
    });
    post({ type: 'done' });
  };
})();
