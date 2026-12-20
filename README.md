# Bug History

A coding challenge through famous software bugs, ending with the Year 2038 problem.
Each level has a short history card, buggy code and failing tests. Fix the code and the next year unlocks.
Time is always simulated: `new Date()` and `Date.now()` are frozen at a moment in each level's story.

## Levels so far

| Year | Bug | What the player fixes |
|------|-----|-----------------------|
| 1982 | Vancouver Stock Exchange index | truncation instead of rounding |
| 1983 | Lotus 1-2-3 leap year | 1900 is not a leap year |
| 1987 | Therac-25 | a one-byte flag used as a counter |
| 1991 | Patriot missile clock drift | 0.1 in binary, 24 bits |
| 1996 | Ariane 5 flight 501 | float to 16-bit integer overflow |
| 1999 | Mars Climate Orbiter | pound-force vs newton units |
| 1999 | Y2K | two-digit years, windowing |
| 2008 | Debian OpenSSL weak keys | randomness line commented out |
| 2008 | Zune day 366 | endless loop on New Year's Eve |
| 2014 | goto fail | duplicated line skips signature check |
| 2014 | Heartbleed (simulated) | trusting a client-supplied length |
| 2014 | Gangnam Style view counter | 32-bit counter limit |
| 2015 | Boeing 787 248-day counter | 32-bit counter wraparound |
| 2017 | Leap second at Cloudflare | negative duration from a wall clock |
| 2019 | GPS week rollover | 10-bit week number |
| 2026 | Float money | 0.1 + 0.2 and splitting bills |
| 2038 | The Epochalypse (finale) | 32-bit Unix time |

Every level has a beginner mode (click the buggy line, then pick one of three explained fixes, no typing needed), three step-by-step hints, a "what engineers learned" note shown after the fix, and the page has a "How to play" panel with a JavaScript cheat sheet.

## What is in this folder

- `web/` the browser version. Fully static: open it from any web server. Player code runs in a Web Worker in the visitor's browser.
- `dist/` (not in git): packed files, built with the commands under "Adding a level".
- `dist/bug-history-repo.bundle` (not in git) the Git version, ready to clone: `git clone bug-history-repo.bundle bug-history`. Branches `main` (all levels), `level-<year>-<name>` (step by step) and `solutions` (for teachers).
- `deploy/` nginx config and security headers. See `DEPLOY.md`.
- `tools/` for maintainers, not deployed:
  - `verify.js` checks that every level's starter code fails and the reference solution passes
  - `verify-beginner.js` checks beginner mode: the right choices fix each level, every wrong choice still fails
  - `build-repo.js <dir>` rebuilds the Git version from `web/levels.js`
  - `solutions.js` reference solutions (kept out of this public repo; verify.js needs it)

## Adding a level

1. Add an entry to `web/levels.js` (history, task, hint, starter code, tests, mocked time).
2. Add its solution to `tools/solutions.js`.
3. Run `node tools/verify.js`.
4. Rebuild the Git version: `node tools/build-repo.js /tmp/repo && git -C /tmp/repo bundle create dist/bug-history-repo.bundle --all`.
5. Repack the web files: `tar -czf dist/bug-history-web.tar.gz -C web .`

## Try it locally

```sh
cd web && python3 -m http.server 8000
```

Then open http://localhost:8000. Add `?unlock=all` to the URL to open every year (handy for teachers).
