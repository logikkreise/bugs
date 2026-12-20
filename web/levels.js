/*
 * Bug History: level definitions.
 *
 * Shared by the web app (page + Web Worker) and by the Git repo builder (Node).
 * Each test is a plain function (lib, assert) => void. It must be self-contained:
 * it is also serialised with Function.prototype.toString() for the Git variant.
 *
 * Time is always mocked: `mockNow` is what `new Date()` and `Date.now()` return
 * while the player's code runs. Nothing reads the real clock.
 */
(function (root) {
  'use strict';

  const LEVELS = [
    {
      id: 'vancouver-1982',
      year: 1982,
      title: 'The shrinking stock index',
      place: 'Vancouver Stock Exchange, Canada',
      mockNow: '1983-11-25T16:00:00Z',
      file: 'stock-index.js',
      exports: ['updateIndex'],
      history: [
        'In January 1982 the Vancouver Stock Exchange started a new index at 1000.000. It was recalculated after every trade, roughly 3,000 times a day.',
        'Each new value was cut off to three decimals (truncated) instead of rounded. Every trade lost a tiny fraction, always in the same direction.',
        'By November 1983 the index stood at about 524.811, although the market had gone up. Recalculated correctly, it was 1098.892.',
      ],
      task: 'Make updateIndex keep three decimals by rounding to the nearest value, so that thousands of tiny moves up and down cancel out.',
      hints: [
        'Truncating always moves in the same direction. What does that do over thousands of trades?',
        'Math.trunc always moves towards zero. Which Math function picks the nearest whole number instead?',
        'Replace Math.trunc with Math.round.',
      ],
      lesson:
        'Small rounding errors add up when they always point the same way. Round to nearest (or keep full precision and round only for display), and test long runs, not just one step.',
      beginner: [
        {
          line: 'return Math.trunc(raw * 1000) / 1000;',
          choices: [
            {
              code: 'return Math.floor(raw * 1000) / 1000;',
              correct: false,
              why: 'Math.floor always rounds down, so every trade still loses a little. The index still shrinks.',
            },
            {
              code: 'return Math.round(raw * 1000) / 1000;',
              correct: true,
              why: 'Math.round picks the nearest value. Sometimes it rounds up, sometimes down, so over thousands of trades the errors cancel out.',
            },
            {
              code: 'return Math.ceil(raw * 1000) / 1000;',
              correct: false,
              why: 'Math.ceil always rounds up. Now the index would slowly grow instead of shrink: same bug, other direction.',
            },
          ],
        },
      ],
      starter: `// Recalculate the index after a trade.
// The exchange stores the index with exactly 3 decimals.
function updateIndex(index, change) {
  const raw = index + change;
  return Math.trunc(raw * 1000) / 1000;
}
`,
      tests: [
        {
          name: 'a small rise is rounded up',
          fn: function (lib, assert) {
            assert.equal(lib.updateIndex(1000, 0.0006), 1000.001);
          },
        },
        {
          name: 'a small fall is rounded back to 1000',
          fn: function (lib, assert) {
            assert.equal(lib.updateIndex(1000, -0.0004), 1000);
          },
        },
        {
          name: '4,000 trades up and down do not drift',
          fn: function (lib, assert) {
            let index = 1000;
            for (let i = 0; i < 2000; i++) {
              index = lib.updateIndex(index, 0.0006);
              index = lib.updateIndex(index, -0.0006);
            }
            assert.near(index, 1000, 0.0015, 'index after 4,000 trades');
          },
        },
      ],
    },

    {
      id: 'lotus-1983',
      year: 1983,
      title: 'The day that never was',
      place: 'Lotus 1-2-3 (and Excel, to this day)',
      mockNow: '1983-01-26T09:00:00Z',
      file: 'calendar.js',
      exports: ['isLeapYear', 'daysInFebruary'],
      history: [
        'Lotus 1-2-3, the spreadsheet that made the IBM PC a business machine, treated 1900 as a leap year. It was not.',
        'When Microsoft built Excel, it copied the mistake on purpose so that Lotus files would open with the same dates. Excel still shows 29 February 1900 as a valid day.',
        'The Gregorian rule: a year is a leap year if it divides by 4, except years that divide by 100, unless they also divide by 400.',
      ],
      task: 'Fix isLeapYear so it follows the full Gregorian rule. 1900 and 2100 are not leap years, 2000 is.',
      hints: [
        'Check the rule against 1900: divisible by 4? By 100? By 400?',
        'You need three checks: % 4, % 100 and % 400.',
        'return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;',
      ],
      lesson:
        "Use your language's date library instead of writing calendar rules yourself. And a bug can live forever once other software depends on it: Excel keeps this one on purpose.",
      beginner: [
        {
          line: 'return year % 4 === 0;',
          choices: [
            {
              code: 'return year % 4 === 0 && year % 100 !== 0;',
              correct: false,
              why: 'Close! This correctly makes 1900 and 2100 normal years, but it also breaks 2000, which IS a leap year because it divides by 400.',
            },
            {
              code: 'return year % 400 === 0;',
              correct: false,
              why: 'Only every 400th year would be a leap year, so 2024 would be wrong.',
            },
            {
              code: 'return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;',
              correct: true,
              why: 'The full rule: every 4th year, except centuries, unless the century divides by 400.',
            },
          ],
        },
      ],
      starter: `// Is this a leap year in the Gregorian calendar?
function isLeapYear(year) {
  return year % 4 === 0;
}

function daysInFebruary(year) {
  return isLeapYear(year) ? 29 : 28;
}
`,
      tests: [
        {
          name: '2024 is a leap year, 2023 is not',
          fn: function (lib, assert) {
            assert.equal(lib.isLeapYear(2024), true, 'isLeapYear(2024)');
            assert.equal(lib.isLeapYear(2023), false, 'isLeapYear(2023)');
          },
        },
        {
          name: '1900 is NOT a leap year',
          fn: function (lib, assert) {
            assert.equal(lib.isLeapYear(1900), false, 'isLeapYear(1900)');
            assert.equal(lib.daysInFebruary(1900), 28, 'daysInFebruary(1900)');
          },
        },
        {
          name: '2000 IS a leap year (divisible by 400)',
          fn: function (lib, assert) {
            assert.equal(lib.isLeapYear(2000), true, 'isLeapYear(2000)');
            assert.equal(lib.isLeapYear(1600), true, 'isLeapYear(1600)');
          },
        },
        {
          name: '2100 is NOT a leap year',
          fn: function (lib, assert) {
            assert.equal(lib.isLeapYear(2100), false, 'isLeapYear(2100)');
          },
        },
      ],
    },

    {
      id: 'therac-1987',
      year: 1987,
      title: 'The 256th time',
      place: 'Therac-25 radiation therapy machine',
      mockNow: '1987-01-17T10:00:00Z',
      file: 'setup-check.js',
      exports: ['SetupTest'],
      history: [
        'This level is about real patients who were badly hurt. Please read it with that in mind.',
        'The Therac-25 treated cancer with radiation. Between 1985 and 1987 it gave at least six patients massive overdoses, and several of them died. Earlier models had hardware safety locks; the Therac-25 relied on software alone.',
        'One of the bugs (Yakima, Washington, January 1987): a one-byte flag meant "the beam position must be checked". Instead of setting it to a non-zero value, the code added 1 to it on every pass of the setup loop.',
        'A byte can only count to 255. On every 256th pass it rolled over to 0, the check was skipped, and if the operator pressed "set" at exactly that moment, the beam could fire with the machine in the wrong position.',
      ],
      task: 'Make needsPositionCheck() stay true however many times the setup loop runs, until the check has actually been done.',
      hints: [
        'Run the tests and look at which pass fails. Why that number?',
        'A Uint8Array holds values 0 to 255. What is 255 + 1 in a byte?',
        'A flag should be set, not counted. Replace the += 1 with an assignment.',
      ],
      lesson:
        'Use a flag as a flag (true/false), not as a counter. And keep hardware interlocks: safety should never depend on one piece of software. The Therac-25 accidents are now a standard case study in software safety.',
      beginner: [
        {
          line: 'this.flags[0] += 1;',
          choices: [
            {
              code: 'this.flags[0] += 2;',
              correct: false,
              why: 'Counting in steps of 2 still overflows: after 128 passes the byte is back at 0 and the check is skipped.',
            },
            {
              code: 'this.flags[0] = 1;',
              correct: true,
              why: 'Now the flag is set, not counted. It stays 1 no matter how many passes run, until the check really happens.',
            },
            {
              code: 'this.flags[0] -= 1;',
              correct: false,
              why: 'Counting down still wraps around: after 256 passes the byte is back at 0.',
            },
          ],
        },
      ],
      starter: `// One byte of memory: non-zero means
// "the beam position must be checked before treatment".
class SetupTest {
  constructor() {
    this.flags = new Uint8Array(1);
  }

  // Called on every pass of the setup loop.
  setupPass() {
    this.flags[0] += 1;
  }

  // Called when the position has really been checked.
  positionChecked() {
    this.flags[0] = 0;
  }

  needsPositionCheck() {
    return this.flags[0] !== 0;
  }
}
`,
      tests: [
        {
          name: 'after one setup pass a check is needed',
          fn: function (lib, assert) {
            const t = new lib.SetupTest();
            t.setupPass();
            assert.equal(t.needsPositionCheck(), true);
          },
        },
        {
          name: 'after the check, nothing is pending',
          fn: function (lib, assert) {
            const t = new lib.SetupTest();
            t.setupPass();
            t.positionChecked();
            assert.equal(t.needsPositionCheck(), false);
          },
        },
        {
          name: 'the check is still needed after 256 passes',
          fn: function (lib, assert) {
            const t = new lib.SetupTest();
            for (let i = 1; i <= 1000; i++) {
              t.setupPass();
              assert.ok(t.needsPositionCheck(), 'check skipped on pass ' + i);
            }
          },
        },
      ],
    },

    {
      id: 'patriot-1991',
      year: 1991,
      title: 'A third of a second',
      place: 'Dhahran, Saudi Arabia',
      mockNow: '1991-02-25T20:20:00Z',
      file: 'uptime.js',
      exports: ['uptimeSeconds'],
      history: [
        'On 25 February 1991 a Patriot missile battery in Dhahran failed to intercept an incoming Scud missile. The Scud hit a US Army barracks and 28 soldiers were killed.',
        'The system counted time in tenths of a second. To turn ticks into seconds it multiplied by 1/10, but 1/10 cannot be written exactly in binary. The value was cut off to fit a 24-bit register.',
        'The tiny error grew with uptime. After about 100 hours of continuous operation the clock was off by 0.34 seconds. A Scud travels about 1,676 metres per second, so the system looked in the wrong place.',
        'Engineers already knew about the drift and had advised rebooting the system regularly. Corrected software arrived in Dhahran the day after the attack.',
      ],
      task: 'Make uptimeSeconds exact, so that 100 hours of ticks are still exactly 360,000 seconds.',
      hints: [
        'Compare TENTH_24BIT with 0.1. How big is the difference after 3.6 million ticks?',
        'You do not need the 24-bit constant at all. Dividing by 10 at the end is exact for these numbers.',
        'return ticks / 10;',
      ],
      lesson:
        'Some decimal fractions cannot be stored exactly in binary, and the error grows with time. Keep counts as integers and convert as late as possible. And when a fix is known, ship it fast.',
      beginner: [
        {
          line: 'return ticks * TENTH_24BIT;',
          choices: [
            {
              code: 'return Math.round(ticks * TENTH_24BIT);',
              correct: false,
              why: 'Rounding to whole seconds throws away the tenths, so the clock is now off by up to half a second all the time.',
            },
            {
              code: 'return ticks / 10;',
              correct: true,
              why: 'Dividing the whole tick count by 10 at the end is exact for these numbers. No chopped constant, no growing error.',
            },
            {
              code: 'return ticks * (TENTH_24BIT / 10);',
              correct: false,
              why: 'That makes the clock ten times too slow. The chopped constant was the problem, not the scale.',
            },
          ],
        },
      ],
      starter: `// The clock counts "ticks" of 0.1 seconds.
// The hardware stores 1/10 as a chopped 24-bit binary fraction:
// 0.00011001100110011001100 (binary)
const TENTH_24BIT = 0b00011001100110011001100 / 2 ** 23;

function uptimeSeconds(ticks) {
  return ticks * TENTH_24BIT;
}
`,
      tests: [
        {
          name: 'one tick is 0.1 seconds',
          fn: function (lib, assert) {
            assert.near(lib.uptimeSeconds(1), 0.1, 1e-9);
          },
        },
        {
          name: '10 ticks are one second',
          fn: function (lib, assert) {
            assert.near(lib.uptimeSeconds(10), 1, 1e-9);
          },
        },
        {
          name: 'after 8 hours the clock is still exact',
          fn: function (lib, assert) {
            const ticks = 8 * 60 * 60 * 10;
            assert.near(lib.uptimeSeconds(ticks), 28800, 1e-6, 'seconds after 8 hours');
          },
        },
        {
          name: 'after 100 hours the clock is still exact',
          fn: function (lib, assert) {
            const ticks = 100 * 60 * 60 * 10;
            const error = Math.abs(lib.uptimeSeconds(ticks) - 360000);
            const metres = error * 1676;
            assert.ok(error < 1e-6, 'clock is off by ' + error.toFixed(4) + ' s, a Scud moves ' + metres.toFixed(0) + ' m in that time');
          },
        },
      ],
    },

    {
      id: 'ariane-1996',
      year: 1996,
      title: '37 seconds',
      place: 'Kourou, French Guiana',
      mockNow: '1996-06-04T12:34:30Z',
      file: 'inertial-reference.js',
      exports: ['toInt16', 'encodeHorizontalBias'],
      history: [
        'On 4 June 1996 the first Ariane 5 rocket lifted off. About 37 seconds later it veered off course, broke up and was destroyed. Nobody was hurt, but four science satellites were lost.',
        'The inertial reference software had been reused from Ariane 4. One value, the horizontal bias, was converted from a 64-bit floating-point number to a 16-bit signed integer. On Ariane 4 it always fitted.',
        'Ariane 5 was much faster, and the value grew past 32,767. The conversion failed, the inertial reference system shut down, and the backup unit failed the same way, because it ran the same code.',
        'The engineers had protected some conversions against overflow, but not this one. The inquiry report noted that this calculation was not even needed after liftoff.',
      ],
      task: 'Make toInt16 safe: values that do not fit must be clamped to the nearest 16-bit limit (-32,768 or 32,767) instead of wrapping around to nonsense.',
      hints: [
        'Think about toInt16(40000): what does an Int16Array do with a number that does not fit?',
        'Int16Array silently wraps big numbers. Use Math.min and Math.max to keep the rounded value between -32768 and 32767 before you store it.',
        'const clamped = Math.max(-32768, Math.min(32767, Math.round(value)));',
      ],
      lesson:
        'Reused code carries the assumptions of its old home. Check value ranges when the environment changes, protect every narrowing conversion, and do not run code you no longer need.',
      beginner: [
        {
          line: 'register[0] = Math.round(value);',
          choices: [
            {
              code: 'register[0] = Math.abs(Math.round(value));',
              correct: false,
              why: 'Making the value positive does not make it fit. 64,000 still wraps around, and negative biases are now wrong too.',
            },
            {
              code: 'register[0] = Math.round(value) % 32767;',
              correct: false,
              why: 'The remainder makes a big value small, but it is the wrong value: the guidance would get nonsense instead of the limit.',
            },
            {
              code: 'register[0] = Math.max(-32768, Math.min(32767, Math.round(value)));',
              correct: true,
              why: 'Clamping keeps the value inside the 16-bit range. Too-big values become the largest possible value instead of flipping sign.',
            },
          ],
        },
      ],
      starter: `// The inertial reference system sends the horizontal bias (BH)
// to the flight computer as a 16-bit signed integer.
// This code worked perfectly on Ariane 4.
function toInt16(value) {
  const register = new Int16Array(1);
  register[0] = Math.round(value);
  return register[0];
}

function encodeHorizontalBias(bh) {
  return toInt16(bh);
}
`,
      tests: [
        {
          name: 'Ariane 4 sized values are unchanged',
          fn: function (lib, assert) {
            assert.equal(lib.encodeHorizontalBias(1234.4), 1234, 'encodeHorizontalBias(1234.4)');
            assert.equal(lib.encodeHorizontalBias(-20000), -20000, 'encodeHorizontalBias(-20000)');
          },
        },
        {
          name: 'the limits themselves still fit',
          fn: function (lib, assert) {
            assert.equal(lib.toInt16(32767), 32767, 'toInt16(32767)');
            assert.equal(lib.toInt16(-32768), -32768, 'toInt16(-32768)');
          },
        },
        {
          name: 'a too-big value does not flip to negative',
          fn: function (lib, assert) {
            assert.equal(lib.toInt16(32768), 32767, 'toInt16(32768)');
          },
        },
        {
          name: 'Ariane 5 flight values are clamped',
          fn: function (lib, assert) {
            assert.equal(lib.encodeHorizontalBias(64000.7), 32767, 'encodeHorizontalBias(64000.7)');
            assert.equal(lib.encodeHorizontalBias(-100000), -32768, 'encodeHorizontalBias(-100000)');
          },
        },
      ],
    },

    {
      id: 'mars-orbiter-1999',
      year: 1999,
      title: 'Pounds or newtons?',
      place: 'Mars Climate Orbiter, NASA',
      mockNow: '1999-09-23T09:00:00Z',
      file: 'trajectory.js',
      exports: ['burnImpulse', 'totalImpulseNewtonSeconds'],
      history: [
        'On 23 September 1999 the Mars Climate Orbiter fired its engine to enter orbit around Mars, passed behind the planet and was never heard from again.',
        "For months, small thruster firings had been reported by ground software from the spacecraft builder in pound-force seconds. NASA's navigation software read those numbers as newton-seconds. One pound-force is about 4.45 newtons.",
        'Every small error pushed the predicted path a little further off. The spacecraft arrived around 57 km above the surface instead of the planned altitude, far too low to survive.',
        'The interface document said newton-seconds. Nobody checked that both sides actually used them.',
      ],
      task: "The builder's burnImpulse must keep returning pound-force seconds (that is its interface). Fix totalImpulseNewtonSeconds so it converts each burn to newton-seconds at the boundary.",
      hints: [
        'Which function works in which unit? Follow one burn from start to total.',
        'Multiply each burn by LBF_TO_N inside totalImpulseNewtonSeconds, not inside burnImpulse.',
        'total += burnImpulse(burn.thrustLbf, burn.seconds) * LBF_TO_N;',
      ],
      lesson:
        'Put units in names (impulseNs, thrustLbf) or use types that carry the unit, and convert at the boundary between systems. Test interfaces end to end with real data from both sides.',
      beginner: [
        {
          line: 'total += burnImpulse(burn.thrustLbf, burn.seconds);',
          choices: [
            {
              code: 'total += burnImpulse(burn.thrustLbf, burn.seconds) * LBF_TO_N;',
              correct: true,
              why: 'Each burn is converted from pound-force seconds to newton-seconds exactly where the two systems meet.',
            },
            {
              code: 'total += burnImpulse(burn.thrustLbf, burn.seconds) / LBF_TO_N;',
              correct: false,
              why: 'That converts the wrong way: the numbers get even smaller, and the spacecraft would be even further off.',
            },
            {
              code: 'total += burnImpulse(burn.thrustLbf, burn.seconds) + LBF_TO_N;',
              correct: false,
              why: 'Adding 4.45 to every burn is not a unit conversion. Converting units means multiplying.',
            },
          ],
        },
      ],
      starter: `// 1 pound-force = 4.4482216152605 newtons
const LBF_TO_N = 4.4482216152605;

// Spacecraft builder's ground software:
// impulse of one thruster burn, in POUND-FORCE seconds.
function burnImpulse(thrustLbf, seconds) {
  return thrustLbf * seconds;
}

// Navigation software: total impulse of all burns,
// in NEWTON-seconds.
function totalImpulseNewtonSeconds(burns) {
  let total = 0;
  for (const burn of burns) {
    total += burnImpulse(burn.thrustLbf, burn.seconds);
  }
  return total;
}
`,
      tests: [
        {
          name: 'burnImpulse still reports pound-force seconds',
          fn: function (lib, assert) {
            assert.equal(lib.burnImpulse(10, 2), 20);
          },
        },
        {
          name: 'no burns, no impulse',
          fn: function (lib, assert) {
            assert.equal(lib.totalImpulseNewtonSeconds([]), 0);
          },
        },
        {
          name: '1 lbf for 1 s is 4.448 N·s',
          fn: function (lib, assert) {
            assert.near(lib.totalImpulseNewtonSeconds([{ thrustLbf: 1, seconds: 1 }]), 4.4482216152605, 1e-9);
          },
        },
        {
          name: 'months of small burns add up correctly',
          fn: function (lib, assert) {
            const burns = [];
            for (let i = 0; i < 200; i++) burns.push({ thrustLbf: 0.2, seconds: 15 });
            assert.near(lib.totalImpulseNewtonSeconds(burns), 2668.9329691563, 1e-6, 'total impulse in N·s');
          },
        },
      ],
    },

    {
      id: 'y2k-1999',
      year: 1999,
      title: 'The millennium bug',
      place: 'Everywhere',
      mockNow: '1999-12-31T23:59:59Z',
      file: 'two-digit-years.js',
      exports: ['expandYear', 'age', 'isExpired'],
      history: [
        'In the 1960s and 70s, memory was expensive, so programs stored years with two digits: 1985 became "85". Nobody expected the code to still run in 2000.',
        'But it did. On 1 January 2000, "00" would read as 1900. Ages turned negative, cards looked 99 years expired, interest was calculated for a century.',
        'Governments and companies spent an estimated 300 billion US dollars or more checking and fixing code. Because of that work, the night itself was quiet.',
        'Many systems were fixed with "windowing": two-digit years below a pivot are read as 20xx, the rest as 19xx. That was a quick fix. The real fix is storing four digits.',
      ],
      task: 'Fix expandYear with a window: "00" to "49" mean 2000 to 2049, "50" to "99" mean 1950 to 1999. age and isExpired then work across the year 2000.',
      hints: [
        'Which two-digit years should mean 20xx?',
        'Turn yy into a number first. If it is below 50, add 2000, otherwise add 1900.',
        'const n = Number(yy); return n < 50 ? 2000 + n : 1900 + n;',
      ],
      lesson:
        'Store years with four digits. Windowing only moves the problem: with a pivot of 50, "50" breaks in 2050. Some systems patched in 1999 with a pivot of 20 broke again in 2020.',
      beginner: [
        {
          line: 'return 1900 + Number(yy);',
          choices: [
            {
              code: 'return 2000 + Number(yy);',
              correct: false,
              why: 'Now 2000 works, but 1985 becomes 2085. You just moved the problem.',
            },
            {
              code: 'return Number(yy) < 50 ? 2000 + Number(yy) : 1900 + Number(yy);',
              correct: true,
              why: 'Windowing: 00 to 49 become 2000 to 2049, 50 to 99 stay in the 1900s. (The real long-term fix is storing four digits.)',
            },
            {
              code: "return '19' + yy;",
              correct: false,
              why: "That glues text together: '19' + '85' is the text \"1985\", not the number, and '00' still becomes 1900.",
            },
          ],
        },
      ],
      starter: `// Old records store years with two digits, like "85" or "03".
function expandYear(yy) {
  return 1900 + Number(yy);
}

function age(birthYY, currentYY) {
  return expandYear(currentYY) - expandYear(birthYY);
}

function isExpired(expiryYY, currentYY) {
  return expandYear(expiryYY) < expandYear(currentYY);
}
`,
      tests: [
        {
          name: '"85" is still 1985',
          fn: function (lib, assert) {
            assert.equal(lib.expandYear('85'), 1985);
          },
        },
        {
          name: '"00" is 2000, not 1900',
          fn: function (lib, assert) {
            assert.equal(lib.expandYear('00'), 2000);
          },
        },
        {
          name: 'the window: "49" is 2049, "50" is 1950',
          fn: function (lib, assert) {
            assert.equal(lib.expandYear('49'), 2049, 'expandYear("49")');
            assert.equal(lib.expandYear('50'), 1950, 'expandYear("50")');
          },
        },
        {
          name: 'someone born in "85" is 15 in "00"',
          fn: function (lib, assert) {
            assert.equal(lib.age('85', '00'), 15);
          },
        },
        {
          name: 'a card valid until "03" is not expired in "99"',
          fn: function (lib, assert) {
            assert.equal(lib.isExpired('03', '99'), false);
          },
        },
      ],
    },

    {
      id: 'debian-openssl-2008',
      year: 2008,
      title: 'Only 32,768 keys',
      place: 'Debian and Ubuntu',
      mockNow: '2008-05-13T12:00:00Z',
      file: 'keygen.js',
      exports: ['EntropyPool', 'generateKey'],
      history: [
        'In 2006 a Debian maintainer ran a memory-checking tool on OpenSSL. It warned that some code read memory that had never been set. To silence the warning, two lines were commented out.',
        'One of them was the line that mixed real randomness into OpenSSL\'s random number generator. The change had even been discussed on an OpenSSL mailing list, but nobody spotted what it meant.',
        'From then on the only thing that changed between key generations was the process ID, a number from 1 to 32,768. Every SSH key and certificate made on Debian or Ubuntu for almost two years was one of a few thousand possible keys per type and size.',
        'It was found and announced on 13 May 2008. Attackers could simply generate all possible keys and try them. Millions of keys had to be replaced.',
        'Here the random generator is a tiny toy, but the bug is the same.',
      ],
      task: 'Make generateKey use the system noise again, so that knowing the process ID is not enough to recreate a key.',
      hints: [
        'Read generateKey line by line. Which inputs actually reach the pool?',
        'A comment is not code. One of the comments used to be the most important line in the function.',
        'Remove the // in front of pool.mix(noise); so the noise is mixed in again.',
      ],
      lesson:
        'Do not "fix" a warning in security code without understanding why the code is there, and get the change reviewed by people who know that code. Randomness bugs are invisible: the keys still look random, so test the input to the generator, not just the output.',
      beginner: [
        {
          line: '// pool.mix(noise);',
          choices: [
            {
              code: 'pool.mix(pid);',
              correct: false,
              why: 'Mixing the process ID twice adds nothing new. There are still only 32,768 possible keys, and an attacker can try them all.',
            },
            {
              code: 'pool.mix(noise);',
              correct: true,
              why: 'The system noise is mixed in again, so the key depends on something an attacker cannot guess, not just on the process ID.',
            },
            {
              code: 'pool.mix(0);',
              correct: false,
              why: 'Mixing in a constant is the same for everyone, so it adds no randomness at all.',
            },
          ],
        },
      ],
      starter: `// A tiny entropy pool. (Real ones are far more complex,
// but the idea is the same: mix inputs, then draw numbers.)
class EntropyPool {
  constructor() {
    this.state = 2166136261;
  }

  mix(values) {
    for (const v of [].concat(values)) {
      this.state = Math.imul(this.state ^ (v >>> 0), 16777619) >>> 0;
    }
  }

  next() {
    this.state = Math.imul(this.state ^ 0x9e3779b9, 16777619) >>> 0;
    return this.state;
  }
}

// pid: the process ID (1 to 32768).
// noise: unpredictable numbers from the system (timings, hardware events).
function generateKey(pid, noise) {
  const pool = new EntropyPool();
  pool.mix(pid);
  // A memory checker warned about the next line, so it was commented out:
  // pool.mix(noise);
  let key = '';
  for (let i = 0; i < 4; i++) {
    key += pool.next().toString(16).padStart(8, '0');
  }
  return key;
}
`,
      tests: [
        {
          name: 'a key is 32 hex characters',
          fn: function (lib, assert) {
            const key = lib.generateKey(1234, [83, 12, 200, 7]);
            assert.ok(/^[0-9a-f]{32}$/.test(key), 'got ' + key);
          },
        },
        {
          name: 'different process IDs give different keys',
          fn: function (lib, assert) {
            const noise = [83, 12, 200, 7];
            assert.ok(lib.generateKey(100, noise) !== lib.generateKey(101, noise), 'PID 100 and 101 gave the same key');
          },
        },
        {
          name: 'two servers with the same process ID get different keys',
          fn: function (lib, assert) {
            const a = lib.generateKey(4242, [83, 12, 200, 7, 31337]);
            const b = lib.generateKey(4242, [19, 255, 3, 140, 2718]);
            assert.ok(a !== b, 'both servers got key ' + a);
          },
        },
        {
          name: 'an attacker trying all 32,768 process IDs does not find the key',
          fn: function (lib, assert) {
            const secretNoise = [83, 12, 200, 7, 31337, 4096, 777];
            const target = lib.generateKey(4242, secretNoise);
            for (let pid = 1; pid <= 32768; pid++) {
              if (lib.generateKey(pid, [0]) === target) {
                assert.ok(false, 'attacker found the key by trying PID ' + pid);
              }
            }
          },
        },
      ],
    },

    {
      id: 'zune-2008',
      year: 2008,
      title: 'Day 366',
      place: 'Microsoft Zune 30 GB music players',
      mockNow: '2008-12-31T08:00:00Z',
      file: 'rtc.js',
      exports: ['yearFromDays'],
      history: [
        'On 31 December 2008, Zune 30 GB music players around the world froze while starting up.',
        'The clock driver counted days since 1 January 1980 and turned that into a year with a loop. 2008 was a leap year, and on day 366 the loop never finished.',
        "Microsoft's official advice: let the battery run flat, wait until after noon GMT on 1 January, and turn it on again. On 1 January the loop could finish.",
      ],
      task: 'Fix yearFromDays so it finishes on the last day of a leap year. Warning: the buggy code runs forever. The test runner stops it after 2 seconds.',
      hints: [
        'Pretend days is 366 and year is 2008. Step through the loop by hand.',
        'Look at the inner if. When days is exactly 366 in a leap year, nothing changes and the loop starts over. What should happen then?',
        'Add else { break; } to the inner if.',
      ],
      lesson: 'Every loop needs a guaranteed way out. Test the edges: the first day, the last day, and the last day of a leap year.',
      beginner: [
        {
          line: 'while (days > 365) {',
          choices: [
            {
              code: 'while (days >= 365) {',
              correct: false,
              why: 'Now the loop runs even more often. On day 366 of a leap year it still never ends. Try it: the test runner stops it after 2 seconds.',
            },
            {
              code: 'while (days > (isLeapYear(year) ? 366 : 365)) {',
              correct: true,
              why: 'The loop now knows that a leap year has 366 days. On day 366 it stops instead of spinning forever.',
            },
            {
              code: 'while (days > 366) {',
              correct: false,
              why: 'This stops the freeze, but in normal years day 366 is really 1 January of the next year, so those dates are now wrong.',
            },
          ],
        },
      ],
      starter: `function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

// days: 1 means 1 January 1980.
// Returns the year and the day number inside that year.
function yearFromDays(days) {
  let year = 1980;
  while (days > 365) {
    if (isLeapYear(year)) {
      if (days > 366) {
        days -= 366;
        year += 1;
      }
    } else {
      days -= 365;
      year += 1;
    }
  }
  return { year: year, dayOfYear: days };
}
`,
      tests: [
        {
          name: 'day 1 is 1 January 1980',
          fn: function (lib, assert) {
            assert.deepEqual(lib.yearFromDays(1), { year: 1980, dayOfYear: 1 });
          },
        },
        {
          name: 'day 367 is 1 January 1981',
          fn: function (lib, assert) {
            assert.deepEqual(lib.yearFromDays(367), { year: 1981, dayOfYear: 1 });
          },
        },
        {
          name: '1 January 1982 works',
          fn: function (lib, assert) {
            assert.deepEqual(lib.yearFromDays(732), { year: 1982, dayOfYear: 1 });
          },
        },
        {
          name: '30 December 2008 works',
          fn: function (lib, assert) {
            const days = (Date.UTC(2008, 11, 30) - Date.UTC(1980, 0, 1)) / 86400000 + 1;
            assert.deepEqual(lib.yearFromDays(days), { year: 2008, dayOfYear: 365 });
          },
        },
        {
          name: '31 December 2008 (day 366) does not freeze',
          fn: function (lib, assert) {
            const days = (Date.UTC(2008, 11, 31) - Date.UTC(1980, 0, 1)) / 86400000 + 1;
            assert.deepEqual(lib.yearFromDays(days), { year: 2008, dayOfYear: 366 });
          },
        },
        {
          name: '1 January 2009 works',
          fn: function (lib, assert) {
            const days = (Date.UTC(2009, 0, 1) - Date.UTC(1980, 0, 1)) / 86400000 + 1;
            assert.deepEqual(lib.yearFromDays(days), { year: 2009, dayOfYear: 1 });
          },
        },
      ],
    },

    {
      id: 'goto-fail-2014',
      year: 2014,
      title: 'goto fail;',
      place: 'Apple iOS and macOS',
      mockNow: '2014-02-21T18:00:00Z',
      file: 'ssl-verify.js',
      exports: ['verifyServerKeyExchange'],
      history: [
        "In February 2014 Apple shipped an urgent update for iOS and macOS. The bug was one duplicated line in the code that checks a server's TLS signature.",
        'The C code used "goto fail;" to jump to the error handling. A second, identical "goto fail;" line made the jump happen every time, right after the hash check, and skipped the signature check completely.',
        'At that point the error variable still said "no error". So any signature was accepted, and someone on the same Wi-Fi could pretend to be your bank\'s HTTPS server.',
        'JavaScript has no goto, so this level uses a labelled block: "break fail;" jumps to the end of it.',
      ],
      task: 'Make verifyServerKeyExchange reject a bad signature. A good hash and a good signature must still give 0 (no error).',
      hints: [
        'Read the code line by line, the way the computer does. Which lines can ever run?',
        'The indentation is lying. An if without braces only controls the next single statement.',
        'Delete the duplicated "break fail;" line. (Bonus: always use braces with if.)',
      ],
      lesson:
        'Always use braces with if, let the compiler warn about unreachable code, and test the failure path, not just the success path. One test with a bad signature would have caught this.',
      beginner: [
        {
          line: 'break fail;',
          occurrence: 2,
          choices: [
            {
              code: '',
              correct: true,
              why: 'Deleting the duplicated line means the signature check runs again. One extra line had switched off the whole security check.',
            },
            {
              code: 'return OK;',
              correct: false,
              why: 'This still skips the signature check, and even says everything is fine. Forged servers would be accepted.',
            },
            {
              code: 'break fail;\nbreak fail;',
              correct: false,
              why: 'More jumps do not help: the signature check below is still never reached.',
            },
          ],
        },
      ],
      starter: `const OK = 0;
const BAD_HASH = -9806;
const BAD_SIGNATURE = -9809;

function checkHash(hashOk) {
  return hashOk ? OK : BAD_HASH;
}

function checkSignature(signatureOk) {
  return signatureOk ? OK : BAD_SIGNATURE;
}

// Returns OK (0) if the server proved who it is, otherwise an error code.
function verifyServerKeyExchange(hashOk, signatureOk) {
  let err = OK;
  fail: {
    if ((err = checkHash(hashOk)) !== OK)
      break fail;
      break fail;
    if ((err = checkSignature(signatureOk)) !== OK)
      break fail;
  }
  return err;
}
`,
      tests: [
        {
          name: 'a genuine server is accepted',
          fn: function (lib, assert) {
            assert.equal(lib.verifyServerKeyExchange(true, true), 0);
          },
        },
        {
          name: 'a bad hash is rejected',
          fn: function (lib, assert) {
            assert.equal(lib.verifyServerKeyExchange(false, true), -9806);
          },
        },
        {
          name: 'a forged signature is rejected',
          fn: function (lib, assert) {
            assert.equal(lib.verifyServerKeyExchange(true, false), -9809);
          },
        },
      ],
    },

    {
      id: 'heartbleed-2014',
      year: 2014,
      title: 'Heartbleed',
      place: 'OpenSSL, on a large part of the web',
      mockNow: '2014-04-07T12:00:00Z',
      file: 'heartbeat.js',
      exports: ['heartbeatResponse'],
      history: [
        'On 7 April 2014 a bug in OpenSSL, the encryption library behind a large share of HTTPS websites, was made public. It had been there for about two years.',
        'TLS has a "heartbeat": the client sends a few bytes plus their length, and the server sends the same bytes back to show it is still alive.',
        'OpenSSL trusted the length the client claimed. Say "here are 4 bytes, but send me 64,000", and the server copied 64,000 bytes from its memory, including passwords, cookies and sometimes private keys.',
        'Everything here is simulated: the "memory" is a small array in your browser with fake secrets in it.',
      ],
      task: 'Make heartbeatResponse check the claimed length against the payload that really arrived. If the claim is too big, send nothing back (return null).',
      hints: [
        'The function gets both numbers: actualLength (what arrived) and claimedLength (what the client says).',
        'Which of the two should decide how many bytes are copied? Can you trust the other one?',
        'Add a check at the top: if claimedLength is bigger than actualLength, return null. RFC 6520 says such requests must be silently discarded.',
      ],
      lesson:
        'Never trust a length or size that comes from outside. Check it against what you actually received. Memory-safe languages and bounds-checked copies make this class of bug much rarer.',
      beginner: [
        {
          line: 'return memory.slice(offset, offset + claimedLength);',
          choices: [
            {
              code: 'return memory.slice(offset, claimedLength);',
              correct: false,
              why: 'Now the end of the copy is wrong, and a big claimed length still copies secrets out of memory.',
            },
            {
              code: 'return claimedLength > actualLength ? null : memory.slice(offset, offset + claimedLength);',
              correct: true,
              why: 'The server checks the claim against what really arrived, and ignores lying requests completely, as the standard says.',
            },
            {
              code: 'return memory.slice(offset, offset + actualLength);',
              correct: false,
              why: 'This no longer leaks memory, but it answers a broken request as if it were fine. The standard says such requests must be silently dropped, so attacks stay visible.',
            },
          ],
        },
      ],
      starter: `// memory: the server's memory (a Uint8Array).
// The request payload starts at "offset" and is "actualLength" bytes long.
// The client claims the payload is "claimedLength" bytes long.
// Returns the bytes to echo back, or null to send nothing.
function heartbeatResponse(memory, offset, actualLength, claimedLength) {
  return memory.slice(offset, offset + claimedLength);
}
`,
      tests: [
        {
          name: 'an honest heartbeat is echoed',
          fn: function (lib, assert) {
            const memory = new Uint8Array(64);
            memory.set([66, 73, 82, 68], 10); // "BIRD"
            const reply = lib.heartbeatResponse(memory, 10, 4, 4);
            assert.deepEqual(Array.from(reply), [66, 73, 82, 68]);
          },
        },
        {
          name: 'a shorter claim is also fine',
          fn: function (lib, assert) {
            const memory = new Uint8Array(64);
            memory.set([72, 65, 84], 5); // "HAT"
            assert.deepEqual(Array.from(lib.heartbeatResponse(memory, 5, 3, 2)), [72, 65]);
          },
        },
        {
          name: 'a lying heartbeat gets no reply and leaks no secret',
          fn: function (lib, assert) {
            const memory = new Uint8Array(256);
            memory.set([72, 65, 84], 0); // "HAT", the real payload
            const secret = 'password=hunter2';
            for (let i = 0; i < secret.length; i++) memory[3 + i] = secret.charCodeAt(i);
            const reply = lib.heartbeatResponse(memory, 0, 3, 200);
            assert.equal(reply, null, 'reply to "HAT" claimed as 200 bytes');
          },
        },
      ],
    },

    {
      id: 'gangnam-2014',
      year: 2014,
      title: 'Two billion views',
      place: 'YouTube',
      mockNow: '2014-12-01T12:00:00Z',
      file: 'view-counter.js',
      exports: ['ViewCounter'],
      history: [
        'In 2014 "Gangnam Style" by PSY was the first video to come close to 2,147,483,647 views on YouTube.',
        "That number is the largest signed 32-bit integer, and YouTube's view counter was a signed 32-bit integer. Nobody had expected a single video to be watched that often.",
        'YouTube engineers noticed in time and switched the counter to 64 bits before the limit was reached, then joked about it on social media. A good example of a bug that never happened because someone looked ahead.',
      ],
      task: 'You are the YouTube engineer. Make ViewCounter count far past 2,147,483,647 views.',
      hints: [
        'The limit comes from the storage, not from the add.',
        'Int32Array holds 32 bits. Is there a 64-bit typed array?',
        'Use a plain number (safe up to 9 quadrillion), or BigInt64Array with BigInt values. views() must still return a normal number.',
      ],
      lesson:
        'Ask "what is the biggest this could ever get?" for every counter and ID, and pick a type with lots of room. 64 bits is cheap today.',
      beginner: [
        {
          line: 'this.count = new Int32Array([start]);',
          choices: [
            {
              code: 'this.count = new Uint32Array([start]);',
              correct: false,
              why: 'Unsigned 32 bits go up to 4,294,967,295. That buys time, but Gangnam Style passed 5 billion views. Plan bigger.',
            },
            {
              code: 'this.count = new Float64Array([start]);',
              correct: true,
              why: 'A 64-bit float stores whole numbers exactly up to 9 quadrillion. That is over a million views for every person on Earth.',
            },
            {
              code: 'this.count = new Int16Array([start]);',
              correct: false,
              why: '16 bits only go up to 32,767. That would break on a cat video.',
            },
          ],
        },
      ],
      starter: `class ViewCounter {
  constructor(start = 0) {
    this.count = new Int32Array([start]);
  }

  addViews(n = 1) {
    this.count[0] += n;
  }

  views() {
    return this.count[0];
  }
}
`,
      tests: [
        {
          name: 'counting works for a normal video',
          fn: function (lib, assert) {
            const c = new lib.ViewCounter();
            c.addViews(3);
            c.addViews();
            assert.equal(c.views(), 4);
          },
        },
        {
          name: 'view 2,147,483,648 counts',
          fn: function (lib, assert) {
            const c = new lib.ViewCounter(2147483647);
            c.addViews();
            assert.equal(c.views(), 2147483648);
          },
        },
        {
          name: 'Gangnam Style today: over 5 billion',
          fn: function (lib, assert) {
            const c = new lib.ViewCounter(2000000000);
            for (let i = 0; i < 6; i++) c.addViews(600000000);
            assert.equal(c.views(), 5600000000);
          },
        },
      ],
    },

    {
      id: 'boeing-787-2015',
      year: 2015,
      title: '248 days',
      place: 'Boeing 787 Dreamliner',
      mockNow: '2015-04-30T12:00:00Z',
      file: 'generator-control.js',
      exports: ['Counter32', 'elapsed', 'partnerIsAlive'],
      history: [
        'In 2015 the US Federal Aviation Administration warned that a Boeing 787 left powered on for 248 days in a row could lose all its AC electrical power, possibly in flight.',
        'A counter inside the generator control units overflowed after that time, and all four units went into a fail-safe mode at once. Engineers pointed out that 248 days is almost exactly 2³¹ hundredths of a second.',
        'Until a software update arrived, airlines had to switch the planes completely off at regular intervals. No incident is known: planes are rarely powered for that long.',
        'Counters in hardware have a fixed size and will wrap around eventually. The trick is to make time differences work across the wrap.',
      ],
      task: 'The 32-bit register is hardware and cannot change. Fix elapsed so the difference between two counter readings is correct even when the counter has wrapped around in between.',
      hints: [
        'Why does elapsed give a huge negative number right after the wrap?',
        'Do the subtraction in 32-bit arithmetic too. In JavaScript, (a - b) | 0 wraps the result back into a signed 32-bit number.',
        'return (now - then) | 0;',
      ],
      lesson:
        'Fixed-size counters always wrap eventually. Compute differences with wraparound arithmetic, test with counters that start near their limit, and make sure one counter cannot take down all redundant units at once.',
      beginner: [
        {
          line: 'return now - then;',
          choices: [
            {
              code: 'return Math.abs(now - then);',
              correct: false,
              why: 'Taking the absolute value gives about 4.29 billion after the wrap instead of 150. The partner is still declared dead.',
            },
            {
              code: 'return (now - then) | 0;',
              correct: true,
              why: 'The subtraction now wraps around exactly like the 32-bit register does, so the difference is right even across the overflow.',
            },
            {
              code: 'return then - now;',
              correct: false,
              why: 'That flips every difference to negative, so even on day 1 the partner looks dead.',
            },
          ],
        },
      ],
      starter: `// The generator control unit counts hundredths of a second
// since power-up in a signed 32-bit hardware register.
class Counter32 {
  constructor(start = 0) {
    this.register = new Int32Array([start]);
  }
  tick(hundredths = 1) {
    this.register[0] += hundredths;
  }
  read() {
    return this.register[0];
  }
}

// Hundredths of a second between two counter readings.
function elapsed(now, then) {
  return now - then;
}

// The partner unit must send a heartbeat at least every 5 seconds.
function partnerIsAlive(now, lastHeartbeat) {
  const e = elapsed(now, lastHeartbeat);
  return e >= 0 && e <= 500;
}
`,
      tests: [
        {
          name: 'the register is still a 32-bit hardware register',
          fn: function (lib, assert) {
            const c = new lib.Counter32(2147483647);
            c.tick();
            assert.equal(c.read(), -2147483648, 'register after overflow');
          },
        },
        {
          name: 'elapsed works on day 1',
          fn: function (lib, assert) {
            assert.equal(lib.elapsed(1000, 400), 600);
          },
        },
        {
          name: 'elapsed works across the wrap',
          fn: function (lib, assert) {
            const c = new lib.Counter32(2147483600);
            const then = c.read();
            c.tick(150);
            assert.equal(lib.elapsed(c.read(), then), 150);
          },
        },
        {
          name: 'day 248: heartbeats every second keep the partner alive',
          fn: function (lib, assert) {
            const c = new lib.Counter32(2147483647 - 1000);
            let last = c.read();
            for (let second = 0; second < 30; second++) {
              c.tick(100);
              assert.ok(lib.partnerIsAlive(c.read(), last), 'partner declared dead after ' + (second + 1) + ' s near the overflow');
              last = c.read();
            }
          },
        },
        {
          name: 'a silent partner is still detected',
          fn: function (lib, assert) {
            const c = new lib.Counter32(2147483647 - 200);
            const last = c.read();
            c.tick(800);
            assert.equal(lib.partnerIsAlive(c.read(), last), false);
          },
        },
      ],
    },

    {
      id: 'leap-second-2017',
      year: 2017,
      title: '23:59:60',
      place: 'Cloudflare DNS',
      mockNow: '2016-12-31T23:59:59.900Z',
      file: 'resolver.js',
      exports: ['measureRtt', 'randomBelow', 'retryDelay'],
      history: [
        "Now and then a leap second is added to keep clocks in line with the Earth's rotation: the last minute of the day gets a 61st second, 23:59:60.",
        "At midnight UTC on 1 January 2017, Cloudflare's DNS software measured how long upstream servers took to answer. It subtracted two wall-clock times, but during the leap second the clock stepped back, and the result was negative.",
        'That negative number went into a random number function that only accepts positive numbers. It crashed, and a small share of DNS lookups failed until the fix was rolled out.',
        'Here the system clock is simulated: the tests hand you the timestamps.',
      ],
      task: 'Make retryDelay survive a clock that jumps backwards. measureRtt must never return a negative time. Do not remove the safety check in randomBelow.',
      hints: [
        'Run the tests. Which function throws, and what value does it get?',
        'A measured duration can never really be negative. What is the most sensible value when the clock says it is?',
        'In measureRtt, return Math.max(0, endMs - startMs). The real long-term fix is a monotonic clock (performance.now() in JavaScript), which never jumps.',
      ],
      lesson:
        'Use a monotonic clock to measure durations and the wall clock only to show the time of day. Wall clocks jump: leap seconds, NTP corrections, daylight saving, a user changing the time.',
      beginner: [
        {
          line: 'return endMs - startMs;',
          choices: [
            {
              code: 'return Math.abs(endMs - startMs);',
              correct: false,
              why: 'No crash, but the time is now 970 ms instead of about 0. The retry would wait far too long.',
            },
            {
              code: 'return startMs - endMs;',
              correct: false,
              why: 'Now every normal measurement is negative and the resolver crashes all the time, not just at the leap second.',
            },
            {
              code: 'return Math.max(0, endMs - startMs);',
              correct: true,
              why: 'A duration can never be negative, so it is clamped to 0. (The long-term fix is a monotonic clock that never jumps back.)',
            },
          ],
        },
      ],
      starter: `// Round-trip time in milliseconds, from two wall-clock readings.
function measureRtt(startMs, endMs) {
  return endMs - startMs;
}

// Random whole number from 0 to n - 1. n must be positive.
function randomBelow(n, random) {
  if (!(n > 0)) {
    throw new RangeError('randomBelow needs a positive number, got ' + n);
  }
  return Math.floor(random() * n);
}

// How long to wait before retrying: the RTT plus some random jitter.
function retryDelay(startMs, endMs, random) {
  const rtt = measureRtt(startMs, endMs);
  return rtt + randomBelow(rtt + 1, random);
}
`,
      tests: [
        {
          name: 'a normal lookup takes 30 ms',
          fn: function (lib, assert) {
            assert.equal(lib.measureRtt(1000, 1030), 30);
          },
        },
        {
          name: 'normal retry delay',
          fn: function (lib, assert) {
            assert.equal(
              lib.retryDelay(1000, 1030, function () {
                return 0.5;
              }),
              45,
            );
          },
        },
        {
          name: 'randomBelow still guards its input',
          fn: function (lib, assert) {
            let threw = false;
            try {
              lib.randomBelow(-5, function () {
                return 0.5;
              });
            } catch (e) {
              threw = true;
            }
            assert.ok(threw, 'randomBelow(-5) should still throw');
          },
        },
        {
          name: 'the leap second does not crash the resolver',
          fn: function (lib, assert) {
            const start = Date.UTC(2016, 11, 31, 23, 59, 59, 900);
            const end = start - 1000 + 30; // the clock stepped back one second
            assert.ok(lib.measureRtt(start, end) >= 0, 'measureRtt gave ' + lib.measureRtt(start, end));
            assert.equal(
              lib.retryDelay(start, end, function () {
                return 0.5;
              }),
              0,
            );
          },
        },
      ],
    },

    {
      id: 'gps-2019',
      year: 2019,
      title: 'Back to 1999',
      place: 'GPS receivers',
      mockNow: '2019-04-07T12:00:00Z',
      file: 'gps-week.js',
      exports: ['fullWeek', 'weekStart'],
      history: [
        'GPS satellites send the current week number, counted from 6 January 1980. But only 10 bits of it: the number goes from 0 to 1023 and then starts again at 0, about every 19.6 years.',
        'The first rollover was in August 1999. The second was on 6 April 2019. Receivers have to work out which 1024-week "era" they are in.',
        'Some older receivers simply assumed a fixed era. In April 2019 they jumped back to 1999, and a number of devices and systems needed firmware updates.',
        'A common fix: the firmware knows the week it was built in, and the right date is the first matching week on or after that.',
      ],
      task: 'Fix fullWeek: given the 10-bit week from the satellite and the full week the firmware was built in, return the first full week number on or after the build week that matches.',
      hints: [
        'Every full week w is broadcast as w % 1024.',
        'Start from the 1024-week era of the build week: Math.floor(buildWeek / 1024) * 1024 + week10.',
        'If that is still before buildWeek, add one more 1024.',
      ],
      lesson:
        'Every counter with a fixed number of bits rolls over. When you design a protocol, give the counter more bits than you think you need, and document what receivers must do at rollover.',
      beginner: [
        {
          line: 'return week10 + 1024;',
          choices: [
            {
              code: 'return week10 + 2048;',
              correct: false,
              why: 'That fixes April 2019, but now 2010 dates are wrong, and in 2038 the next rollover breaks it again.',
            },
            {
              code: 'return week10 + 1024 * Math.ceil((buildWeek - week10) / 1024);',
              correct: true,
              why: "It adds just enough 1024-week eras to land on or after the firmware's build week. That keeps working through future rollovers too.",
            },
            { code: 'return week10;', correct: false, why: 'Without any era the receiver thinks it is 1980 to 1999.' },
          ],
        },
      ],
      starter: `// The satellite sends only the low 10 bits of the GPS week (0..1023).
// This firmware was written in 2005 and assumes the second era.
function fullWeek(week10, buildWeek) {
  return week10 + 1024;
}

// First day (UTC) of a full GPS week, as "YYYY-MM-DD".
function weekStart(week) {
  const gpsEpoch = Date.UTC(1980, 0, 6);
  return new Date(gpsEpoch + week * 7 * 86400000).toISOString().slice(0, 10);
}
`,
      tests: [
        {
          name: 'in 2010 the receiver is right',
          fn: function (lib, assert) {
            assert.equal(lib.fullWeek(500, 1300), 1524);
            assert.equal(lib.weekStart(1524), '2009-03-22');
          },
        },
        {
          name: 'the build week itself',
          fn: function (lib, assert) {
            assert.equal(lib.fullWeek(1300 % 1024, 1300), 1300);
          },
        },
        {
          name: '7 April 2019 is not 1999',
          fn: function (lib, assert) {
            const w = lib.fullWeek(0, 1300);
            assert.equal(lib.weekStart(w), '2019-04-07');
          },
        },
        {
          name: 'a receiver built in 2020 also works',
          fn: function (lib, assert) {
            assert.equal(lib.fullWeek(100, 2090), 2148);
            assert.equal(lib.fullWeek(41, 2090), 3113);
          },
        },
      ],
    },

    {
      id: 'float-money-2026',
      year: 2026,
      title: '0.30000000000000004',
      place: 'Every shop, every day',
      mockNow: '2026-12-20T12:00:00Z',
      file: 'checkout.js',
      exports: ['cartTotal', 'splitEvenly'],
      history: [
        'This bug has no single famous date. It happens somewhere every day.',
        'Computers store decimal numbers like 0.1 in binary floating point, the IEEE 754 standard from 1985. Just like 1/3 cannot be written exactly in decimal, 0.1 cannot be written exactly in binary. In JavaScript, 0.1 + 0.2 is 0.30000000000000004.',
        'For science that is fine. For money it is not: totals are off by a cent, invoices do not add up, and splitting a bill loses or invents money.',
        'Banks and shops count in whole cents (integers), or use special decimal types.',
      ],
      task: 'Fix cartTotal so totals are exact to the cent, and splitEvenly so the parts are whole cents and add up exactly to the total (10.00 for 3 people is 3.34 + 3.33 + 3.33).',
      hints: [
        'In JavaScript, 19.99 * 100 is 1998.9999999999998, not 1999. Multiplying by 100 does not make a whole number of cents.',
        'In cartTotal, round each price to whole cents first: Math.round(item.price * 100).',
        'For splitEvenly: work in cents, give everyone Math.floor(cents / people), then hand out the remaining cents one each to the first people.',
      ],
      lesson:
        'Never store money in floating point. Use integer cents (or a decimal type), round once and on purpose, and make sure splits add back up to the total.',
      beginner: [
        {
          line: 'cents += item.price * 100 * item.qty;',
          choices: [
            {
              code: 'cents += Math.round(item.price * 100) * item.qty;',
              correct: true,
              why: 'Each price becomes an exact whole number of cents before anything is added. Step 1 of 2 done: now the bill split.',
            },
            {
              code: 'cents += Math.floor(item.price * 100) * item.qty;',
              correct: false,
              why: '19.99 * 100 is 1998.9999999999998, and Math.floor turns that into 1998: you lose a cent.',
            },
            {
              code: 'cents += item.price * item.qty;',
              correct: false,
              why: 'Now the euros are added as if they were cents. Totals are 100 times too small.',
            },
          ],
        },
        {
          line: 'return new Array(people).fill(share);',
          choices: [
            {
              code: 'return new Array(people).fill(Math.ceil((total * 100) / people) / 100);',
              correct: false,
              why: 'Everyone pays 3.34 for a 10.00 bill: 10.02 in total. Someone just got two cents for free.',
            },
            {
              code: 'return new Array(people).fill(Math.floor((total * 100) / people) / 100);',
              correct: false,
              why: 'Everyone pays 3.33: 9.99 in total. A cent is missing.',
            },
            {
              code: 'const cents = Math.round(total * 100);\nreturn Array.from({ length: people }, (_, i) => (Math.floor(cents / people) + (i < cents % people ? 1 : 0)) / 100);',
              correct: true,
              why: 'Everyone gets the same whole cents, and the leftover cents go one each to the first people. The parts always add up to the total.',
            },
          ],
        },
      ],
      starter: `// Prices are in euros, like 19.99.
// We count in whole cents to avoid rounding errors. Or do we?
function cartTotal(items) {
  let cents = 0;
  for (const item of items) {
    cents += item.price * 100 * item.qty;
  }
  return cents / 100;
}

// Split a total (in euros) between some people.
function splitEvenly(total, people) {
  const share = Math.round((total * 100) / people) / 100;
  return new Array(people).fill(share);
}
`,
      tests: [
        {
          name: '0.10 + 0.20 is 0.30',
          fn: function (lib, assert) {
            assert.equal(
              lib.cartTotal([
                { price: 0.1, qty: 1 },
                { price: 0.2, qty: 1 },
              ]),
              0.3,
            );
          },
        },
        {
          name: '3 x 19.99 + 0.70 is 60.67',
          fn: function (lib, assert) {
            assert.equal(
              lib.cartTotal([
                { price: 19.99, qty: 3 },
                { price: 0.7, qty: 1 },
              ]),
              60.67,
            );
          },
        },
        {
          name: 'a big order of small items adds up',
          fn: function (lib, assert) {
            const items = [];
            for (let i = 0; i < 1000; i++) items.push({ price: 0.01, qty: 7 });
            assert.equal(lib.cartTotal(items), 70);
          },
        },
        {
          name: '10.00 split 3 ways',
          fn: function (lib, assert) {
            assert.deepEqual(lib.splitEvenly(10, 3), [3.34, 3.33, 3.33]);
          },
        },
        {
          name: 'splitting never loses a cent',
          fn: function (lib, assert) {
            const parts = lib.splitEvenly(100, 7);
            const cents = parts.reduce(function (s, p) {
              return s + Math.round(p * 100);
            }, 0);
            assert.equal(cents, 10000, 'sum of parts in cents');
            parts.forEach(function (p) {
              assert.ok(Math.abs(p * 100 - Math.round(p * 100)) < 1e-6, p + ' is not whole cents');
            });
          },
        },
      ],
    },

    {
      id: 'epochalypse-2038',
      year: 2038,
      title: 'The Epochalypse',
      place: 'Every computer that still counts time in 32 bits',
      mockNow: '2038-01-19T03:14:00Z',
      file: 'system-clock.js',
      exports: ['SystemClock', 'secondsUntil'],
      finale: true,
      history: [
        "Unix time counts seconds since 1 January 1970, 00:00 UTC. For decades it was stored as a signed 32-bit integer (C's time_t).",
        'The largest signed 32-bit number is 2,147,483,647. That second is 19 January 2038, 03:14:07 UTC. One second later the counter wraps to -2,147,483,648, which is 13 December 1901.',
        'Most 64-bit systems switched to a 64-bit time_t long ago, and 32-bit Linux has offered 64-bit time since kernel 5.6 and glibc 2.34. But embedded devices, old file formats and database columns that store 32-bit seconds are still out there.',
        'This one has not happened yet. You can still fix it before it does.',
      ],
      task: 'Make SystemClock survive 19 January 2038. The clock must keep counting past 2,147,483,647 seconds, and dates before 1970 must still work.',
      hints: [
        'Find where the seconds are stored. How many bits does that have?',
        'Int32Array holds 32-bit numbers. Try a Float64Array (exact for whole seconds far beyond the year 275,000), a BigInt64Array, or a plain number property.',
        'Change new Int32Array(1) to new Float64Array(1).',
      ],
      lesson:
        'Use 64-bit time everywhere: in code, file formats, databases and network protocols. Check your own systems now, while there is still time.',
      beginner: [
        {
          line: 'this.store = new Int32Array(1);',
          choices: [
            {
              code: 'this.store = new Uint32Array(1);',
              correct: false,
              why: "Unsigned 32 bits last until 2106, but can't store dates before 1970. Better, but not the real fix.",
            },
            {
              code: 'this.store = new Int16Array(1);',
              correct: false,
              why: '16 bits run out after about 9 hours. The clock would already be broken on 1 January 1970.',
            },
            {
              code: 'this.store = new Float64Array(1);',
              correct: true,
              why: '64 bits store whole seconds exactly for millions of years, in both directions. 2038 is just another Tuesday.',
            },
          ],
        },
      ],
      starter: `// A tiny system clock that stores Unix time the way a
// 32-bit C time_t does: one signed 32-bit integer.
class SystemClock {
  constructor(startSeconds) {
    this.store = new Int32Array(1);
    this.store[0] = startSeconds;
  }

  now() {
    return this.store[0];
  }

  tick(seconds = 1) {
    this.store[0] = this.store[0] + seconds;
  }

  toISO() {
    return new Date(this.now() * 1000).toISOString();
  }
}

function secondsUntil(clock, targetSeconds) {
  return targetSeconds - clock.now();
}
`,
      tests: [
        {
          name: '03:14:07 UTC is fine',
          fn: function (lib, assert) {
            const clock = new lib.SystemClock(2147483647);
            assert.equal(clock.toISO(), '2038-01-19T03:14:07.000Z');
          },
        },
        {
          name: 'one second later it is 03:14:08, not 1901',
          fn: function (lib, assert) {
            const clock = new lib.SystemClock(2147483647);
            clock.tick();
            assert.equal(clock.toISO(), '2038-01-19T03:14:08.000Z');
          },
        },
        {
          name: 'a clock can start in 2040',
          fn: function (lib, assert) {
            const start = Date.UTC(2040, 0, 1) / 1000;
            const clock = new lib.SystemClock(start);
            assert.equal(clock.now(), start);
            assert.equal(clock.toISO(), '2040-01-01T00:00:00.000Z');
          },
        },
        {
          name: 'a reminder for 20 January 2038 is still in the future',
          fn: function (lib, assert) {
            const clock = new lib.SystemClock(Date.UTC(2038, 0, 19, 3, 14, 0) / 1000);
            for (let i = 0; i < 60; i++) clock.tick();
            const target = Date.UTC(2038, 0, 20) / 1000;
            assert.equal(lib.secondsUntil(clock, target), 74700);
          },
        },
        {
          name: 'dates before 1970 still work',
          fn: function (lib, assert) {
            const clock = new lib.SystemClock(-1);
            assert.equal(clock.toISO(), '1969-12-31T23:59:59.000Z');
          },
        },
      ],
    },
  ];

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LEVELS;
  } else {
    root.LEVELS = LEVELS;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
