/* Bug History: page logic. No dependencies, no network. */
(function () {
  'use strict';

  const LEVELS = window.LEVELS;
  const STORE_KEY = 'bugHistory.v1';
  const TEST_TIMEOUT_MS = 2000;

  const $ = function (id) { return document.getElementById(id); };

  // ---------- progress (localStorage only) ----------
  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return { solved: raw.solved || {}, code: raw.code || {}, current: raw.current || LEVELS[0].id, beginner: !!raw.beginner };
    } catch (e) {
      return { solved: {}, code: {}, current: LEVELS[0].id };
    }
  }
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  const state = loadState();
  // Teachers can open the page with ?unlock=all to jump to any year.
  const unlockAll = new URLSearchParams(location.search).get('unlock') === 'all';

  function indexOf(id) { return LEVELS.findIndex(function (l) { return l.id === id; }); }
  function isUnlocked(i) { return unlockAll || i === 0 || !!state.solved[LEVELS[i - 1].id]; }

  // ---------- rendering ----------
  function renderTimeline() {
    const ol = $('timeline');
    ol.textContent = '';
    LEVELS.forEach(function (level, i) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      const y = document.createElement('span');
      y.className = 'y';
      y.textContent = String(level.year);
      const s = document.createElement('span');
      s.className = 's';
      const unlocked = isUnlocked(i);
      if (state.solved[level.id]) { s.textContent = 'fixed'; b.classList.add('solved'); }
      else if (unlocked) { s.textContent = level.finale ? 'finale' : 'open'; }
      else { s.textContent = 'locked'; }
      if (level.finale) b.classList.add('finale');
      b.append(y, s);
      b.disabled = !unlocked;
      b.setAttribute('aria-current', level.id === state.current ? 'true' : 'false');
      b.setAttribute('aria-label', level.year + ': ' + level.title + ' (' + s.textContent + ')');
      b.addEventListener('click', function () { openLevel(level.id); });
      li.append(b);
      ol.append(li);
    });
    const cur = ol.querySelector('[aria-current="true"]');
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const solvedCount = LEVELS.filter(function (l) { return state.solved[l.id]; }).length;
    $('progress').textContent = solvedCount + ' of ' + LEVELS.length + ' years fixed';
  }

  function current() { return LEVELS[indexOf(state.current)] || LEVELS[0]; }

  function openLevel(id) {
    const i = indexOf(id);
    if (i < 0 || !isUnlocked(i)) return;
    state.current = id;
    saveState();
    $('finale').hidden = true;
    $('level').hidden = false;
    const level = LEVELS[i];
    $('level-year').textContent = String(level.year);
    $('level-place').textContent = level.place;
    $('level-title').textContent = level.title;
    const hist = $('level-history');
    hist.textContent = '';
    level.history.forEach(function (para) {
      const p = document.createElement('p');
      p.textContent = para;
      hist.append(p);
    });
    $('level-task').textContent = level.task;
    hintsShown = 0;
    renderHints(level);
    showLesson(level);
    $('level-file').textContent = level.file;
    $('level-clock').textContent = 'Simulated time: ' + level.mockNow.replace('T', ' ').replace('Z', ' UTC');
    $('code').value = state.code[id] != null ? state.code[id] : level.starter;
    showPendingTests(level);
    $('compile-error').hidden = true;
    $('next').hidden = !state.solved[id];
    resetBeginner();
    applyMode();
    renderTimeline();
  }

  // ---------- hints and lessons ----------
  let hintsShown = 0;

  function renderHints(level) {
    const ol = $('level-hints');
    ol.textContent = '';
    level.hints.slice(0, hintsShown).forEach(function (h) {
      const li = document.createElement('li');
      li.textContent = h;
      ol.append(li);
    });
    const btn = $('hint-btn');
    btn.hidden = hintsShown >= level.hints.length;
    btn.textContent = hintsShown === 0 ? 'Get a hint' : 'Another hint (' + (hintsShown + 1) + ' of ' + level.hints.length + ')';
  }

  function showLesson(level) {
    $('lesson-text').textContent = level.lesson;
    $('lesson').hidden = !state.solved[level.id];
  }

  function setHelp(open) {
    $('howto').hidden = !open;
    $('help-toggle').setAttribute('aria-expanded', String(open));
    $('help-toggle').textContent = open ? 'Close help' : 'How to play';
  }

  // ---------- beginner mode ----------
  const SB = window.SandboxLib;
  let b = { step: -2, found: false, misses: 0, tried: {} };

  function resetBeginner() {
    b = { step: -2, found: false, misses: 0, tried: {} };
    setFeedback('', '');
  }

  function setFeedback(text, kind) {
    const f = $('b-feedback');
    f.textContent = text;
    f.className = 'feedback' + (kind ? ' ' + kind : '');
  }

  function setCode(code) {
    $('code').value = code;
    state.code[state.current] = code;
    saveState();
  }

  function applyMode() {
    const on = !!state.beginner;
    $('mode-toggle').setAttribute('aria-pressed', String(on));
    $('mode-toggle').textContent = 'Beginner mode: ' + (on ? 'on' : 'off');
    $('mode-note').textContent = on
      ? 'Prefer to type the fix yourself? Switch it off.'
      : 'No coding needed: find the buggy line and pick the right fix.';
    $('beginner').hidden = !on;
    $('code').hidden = on;
    $('run').hidden = on;
    if (on) renderBeginner();
  }

  function renderBeginner() {
    const level = current();
    const code = $('code').value;
    const step = SB.currentFixIndex(code, level.beginner);
    if (step !== b.step) {
      b.step = step;
      b.found = false;
      b.misses = 0;
      b.tried = {};
    }
    const fix = step >= 0 ? level.beginner[step] : null;
    const bugAt = fix ? SB.findFixLine(code, fix) : -1;

    const ol = $('b-lines');
    ol.textContent = '';
    code.split('\n').forEach(function (text, i) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = text;
      btn.disabled = !fix || b.found || !!running;
      if (fix && i === bugAt && b.found) btn.classList.add('bug');
      else if (fix && i === bugAt && b.misses >= 2) btn.classList.add('reveal');
      btn.addEventListener('click', function () { clickLine(i, bugAt, btn); });
      li.append(btn);
      ol.append(li);
    });

    const steps = level.beginner.length;
    const prefix = steps > 1 && fix ? 'Step ' + (step + 1) + ' of ' + steps + ': ' : '';
    if (!fix) {
      $('b-instruction').textContent = state.solved[level.id]
        ? 'Fixed! Every test is green.'
        : 'This code has changed too much for beginner mode to follow. Press "Reset code" to start again.';
    } else if (!b.found) {
      $('b-instruction').textContent = prefix + 'Click the line you think contains the bug.';
    } else {
      $('b-instruction').textContent = prefix + 'Which change fixes it? Each choice is tested.';
    }
    renderChoices(fix);
  }

  function clickLine(i, bugAt) {
    if (i === bugAt) {
      b.found = true;
      setFeedback('Yes, that is the line. Now pick the fix.', 'good');
    } else {
      b.misses += 1;
      setFeedback(b.misses >= 2 ? 'That line is fine. The buggy line is now highlighted in yellow.' : 'That line is fine. Look again, or open a hint.', 'bad');
    }
    renderBeginner();
  }

  function renderChoices(fix) {
    const box = $('b-choices');
    box.textContent = '';
    box.hidden = !fix || !b.found;
    if (box.hidden) return;
    fix.choices.forEach(function (choice, n) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice' + (b.tried[n] ? ' tried-wrong' : '');
      btn.textContent = choice.code === '' ? '(delete this line)' : choice.code;
      btn.disabled = !!running;
      btn.addEventListener('click', function () { tryChoice(fix, choice, n); });
      box.append(btn);
    });
  }

  function tryChoice(fix, choice, n) {
    const before = $('code').value;
    setCode(SB.applyFix(before, fix, choice.code));
    setFeedback('Running the tests…', '');
    runTests(function () {
      if (choice.correct) {
        setFeedback('✓ ' + choice.why, 'good');
      } else {
        b.tried[n] = true;
        setCode(before);
        setFeedback('✗ ' + choice.why + ' The red tests show what goes wrong. Try another fix.', 'bad');
      }
      renderBeginner();
    });
    document.querySelectorAll('#beginner button').forEach(function (btn) { btn.disabled = true; });
  }

  function showPendingTests(level) {
    const ol = $('results');
    ol.textContent = '';
    level.tests.forEach(function (t) {
      const li = document.createElement('li');
      li.className = 'skipped';
      li.textContent = t.name;
      ol.append(li);
    });
  }

  function setResult(index, cls, message) {
    const li = $('results').children[index];
    if (!li) return;
    li.className = cls;
    const old = li.querySelector('.msg');
    if (old) old.remove();
    if (message) {
      const m = document.createElement('span');
      m.className = 'msg';
      m.textContent = message;
      li.append(m);
    }
  }

  // ---------- running tests in a Web Worker ----------
  let running = null;

  function runTests(onDone) {
    if (running) return;
    const level = current();
    const code = $('code').value;
    state.code[level.id] = code;
    saveState();

    showPendingTests(level);
    $('compile-error').hidden = true;
    $('run').disabled = true;

    const worker = new Worker('runner-worker.js');
    const results = [];
    let timer = null;
    let currentIndex = -1;

    function finish() {
      clearTimeout(timer);
      worker.terminate();
      running = null;
      $('run').disabled = false;
      const allPassed = results.length === level.tests.length && results.every(Boolean);
      if (allPassed) markSolved(level);
      if (typeof onDone === 'function') onDone(allPassed);
    }

    function armTimer() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (currentIndex >= 0) {
          setResult(currentIndex, 'timeout', 'Stopped after ' + TEST_TIMEOUT_MS / 1000 + ' s. Your code seems to be stuck in a loop.');
          for (let k = currentIndex + 1; k < level.tests.length; k++) setResult(k, 'skipped', 'not run');
        } else {
          showError('Stopped after ' + TEST_TIMEOUT_MS / 1000 + ' s while loading your code. Is there an endless loop at the top level?');
        }
        finish();
      }, TEST_TIMEOUT_MS);
    }

    worker.onmessage = function (e) {
      const msg = e.data || {};
      if (msg.type === 'start') {
        currentIndex = msg.index;
        setResult(msg.index, 'running');
        armTimer();
      } else if (msg.type === 'pass') {
        results[msg.index] = true;
        setResult(msg.index, 'pass');
      } else if (msg.type === 'fail') {
        results[msg.index] = false;
        setResult(msg.index, 'fail', msg.message);
      } else if (msg.type === 'compile-error') {
        showError(msg.message);
      } else if (msg.type === 'done') {
        finish();
      }
    };
    worker.onerror = function (e) {
      e.preventDefault();
      showError(e.message || 'The test runner crashed.');
      finish();
    };

    running = worker;
    armTimer();
    worker.postMessage({ levelId: level.id, code: code });
  }

  function showError(text) {
    const box = $('compile-error');
    box.textContent = text;
    box.hidden = false;
  }

  function markSolved(level) {
    const first = !state.solved[level.id];
    state.solved[level.id] = true;
    saveState();
    renderTimeline();
    showLesson(level);
    $('next').hidden = false;
    $('next').textContent = level.finale ? 'Finish →' : 'Next year →';
    if (first) $('next').focus();
  }

  function goNext() {
    const i = indexOf(state.current);
    if (LEVELS[i].finale || i === LEVELS.length - 1) {
      $('level').hidden = true;
      $('finale').hidden = false;
      return;
    }
    openLevel(LEVELS[i + 1].id);
  }

  // ---------- editor niceties ----------
  $('code').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (!state.beginner) runTests();
    } else if (e.key === 'Tab' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const t = e.target;
      const s = t.selectionStart;
      t.setRangeText('  ', s, t.selectionEnd, 'end');
    }
  });
  $('code').addEventListener('input', function () {
    state.code[state.current] = $('code').value;
    saveState();
  });

  $('run').addEventListener('click', function () { runTests(); });
  $('mode-toggle').addEventListener('click', function () {
    state.beginner = !state.beginner;
    saveState();
    resetBeginner();
    applyMode();
  });
  $('hint-btn').addEventListener('click', function () {
    hintsShown += 1;
    renderHints(current());
  });
  $('help-toggle').addEventListener('click', function () {
    setHelp($('howto').hidden);
  });
  $('reset').addEventListener('click', function () {
    const level = current();
    $('code').value = level.starter;
    delete state.code[level.id];
    saveState();
    showPendingTests(level);
    $('compile-error').hidden = true;
    resetBeginner();
    if (state.beginner) renderBeginner();
  });
  $('next').addEventListener('click', goNext);
  $('replay').addEventListener('click', function () { openLevel(LEVELS[0].id); });
  $('reset-progress').addEventListener('click', function (e) {
    e.preventDefault();
    if (!window.confirm('Forget all fixed years and your code?')) return;
    state.solved = {};
    state.code = {};
    state.current = LEVELS[0].id;
    saveState();
    openLevel(state.current);
  });

  // ---------- start ----------
  // First visit: open the help.
  if (!Object.keys(state.solved).length && !Object.keys(state.code).length) setHelp(true);
  const startIndex = indexOf(state.current);
  openLevel(startIndex >= 0 && isUnlocked(startIndex) ? state.current : LEVELS[0].id);
})();
