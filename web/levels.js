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
      hint: 'Math.trunc always moves towards zero. Which Math function picks the nearest whole number instead?',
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
      hint: 'You need three checks: % 4, % 100 and % 400.',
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
      hint: 'You do not need the 24-bit constant at all. Dividing by 10 at the end is exact for these numbers.',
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
      hint: 'Turn yy into a number first. If it is below 50, add 2000, otherwise add 1900.',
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
        'Microsoft\'s official advice: let the battery run flat, wait until after noon GMT on 1 January, and turn it on again. On 1 January the loop could finish.',
      ],
      task: 'Fix yearFromDays so it finishes on the last day of a leap year. Warning: the buggy code runs forever. The test runner stops it after 2 seconds.',
      hint: 'Look at the inner if. When days is exactly 366 in a leap year, nothing changes and the loop starts over. What should happen then?',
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
      id: 'epochalypse-2038',
      year: 2038,
      title: 'The Epochalypse',
      place: 'Every computer that still counts time in 32 bits',
      mockNow: '2038-01-19T03:14:00Z',
      file: 'system-clock.js',
      exports: ['SystemClock', 'secondsUntil'],
      finale: true,
      history: [
        'Unix time counts seconds since 1 January 1970, 00:00 UTC. For decades it was stored as a signed 32-bit integer (C\'s time_t).',
        'The largest signed 32-bit number is 2,147,483,647. That second is 19 January 2038, 03:14:07 UTC. One second later the counter wraps to -2,147,483,648, which is 13 December 1901.',
        'Most 64-bit systems switched to a 64-bit time_t long ago, and 32-bit Linux has offered 64-bit time since kernel 5.6 and glibc 2.34. But embedded devices, old file formats and database columns that store 32-bit seconds are still out there.',
        'This one has not happened yet. You can still fix it before it does.',
      ],
      task: 'Make SystemClock survive 19 January 2038. The clock must keep counting past 2,147,483,647 seconds, and dates before 1970 must still work.',
      hint: 'Int32Array holds 32-bit numbers. Try a Float64Array (exact for whole seconds far beyond the year 275,000), a BigInt64Array, or a plain number property.',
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
