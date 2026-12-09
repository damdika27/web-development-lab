import test from 'node:test';
import assert from 'node:assert/strict';
import { mapLimit, retry, sleep, withTimeout } from '../js/asyncTools.js';
import { checkMany, checkOne } from '../js/lottery.js';
import { onSubmit, parseNumbers, setBusy, showResult } from '../js/ui.js';

const win = async () => ({ won: true, prize: 50000 });
const fail = async () => { throw new Error('temporary'); };
const aborted = () => {
  const controller = new AbortController();
  controller.abort();
  return controller.signal;
};
const aborts = { name: 'AbortError' };
const timedOut = { name: 'TimeoutError' };

test('01 · sleep resolves', async () => assert.equal(await sleep(0), undefined));
test('02 · sleep respects pre-abort', () => assert.rejects(sleep(20, aborted()), aborts));
test('03 · sleep aborts pending timer', async () => {
  const controller = new AbortController();
  const result = sleep(100, controller.signal);
  controller.abort();
  await assert.rejects(result, aborts);
});
test('04 · timeout returns operation result', async () => assert.equal(await withTimeout(() => 42, 40), 42));
test('05 · timeout cancels child signal', async () => {
  let inner;
  await assert.rejects(withTimeout(signal => { inner = signal; return sleep(100, signal); }, 5), timedOut);
  assert.equal(inner.aborted, true);
});
test('06 · timeout respects caller pre-abort', () => assert.rejects(withTimeout(win, 10, aborted()), aborts));
test('07 · timeout respects live caller abort', async () => {
  const controller = new AbortController();
  const result = withTimeout(signal => sleep(100, signal), 200, controller.signal);
  controller.abort();
  await assert.rejects(result, aborts);
});
test('08 · timeout propagates operation errors', () => assert.rejects(withTimeout(fail, 20), /temporary/));
test('09 · retry succeeds on third attempt', async () => {
  const result = await retry(attempt => attempt < 3 ? fail() : 7, { delay: 0 });
  assert.equal(result, 7);
});
test('10 · retry stops at maximum attempts', async () => {
  let calls = 0;
  await assert.rejects(retry(() => { calls++; return fail(); }, { attempts: 2, delay: 0 }), /temporary/);
  assert.equal(calls, 2);
});
test('11 · retry checks policy', async () => {
  let calls = 0;
  await assert.rejects(retry(() => { calls++; return fail(); }, { shouldRetry: () => false }), /temporary/);
  assert.equal(calls, 1);
});
test('12 · retry cancels during backoff', async () => {
  const controller = new AbortController();
  const result = retry(fail, { delay: 500, signal: controller.signal });
  await sleep(0);
  controller.abort();
  await assert.rejects(result, aborts);
});

test('13 · winning result', async () => assert.deepEqual(await checkOne('123456', { api: win }),
  { number: '123456', status: 'ok', won: true, prize: 50000 }));
test('14 · loss result', async () => {
  const result = await checkOne('123456', { api: async () => ({ won: false, prize: 0 }) });
  assert.deepEqual([result.status, result.won, result.prize], ['ok', false, 0]);
});
test('15 · empty input invalid', async () => assert.equal((await checkOne('', null)).status, 'invalid'));
test('16 · letter invalid', async () => assert.equal((await checkOne('A12345')).status, 'invalid'));
test('17 · no API call for invalid length', async () => {
  let calls = 0;
  const result = await checkOne('123', { api: () => { calls++; } });
  assert.deepEqual([result.status, calls], ['invalid', 0]);
});
test('18 · preserve leading zero', async () => assert.equal((await checkOne('012345', { api: win })).number, '012345'));
test('19 · trim input', async () => assert.equal((await checkOne('  123456 ', { api: win })).number, '123456'));
test('20 · classify timeout', async () => {
  const result = await checkOne('123456', { timeout: 5, api: async (_, { signal }) => sleep(100, signal) });
  assert.equal(result.status, 'timeout');
});
test('21 · classify server error', async () => assert.equal((await checkOne('123456', { api: fail, delay: 0 })).status, 'error'));
test('22 · classify pre-abort', async () => assert.equal((await checkOne('123456', { api: win, signal: aborted() })).status, 'aborted'));
test('23 · live cancel returns aborted', async () => {
  const controller = new AbortController();
  const result = checkOne('123456', { signal: controller.signal, api: (_, { signal }) => sleep(200, signal) });
  controller.abort();
  assert.equal((await result).status, 'aborted');
});
test('24 · transient failure retries', async () => {
  const result = await checkOne('123456', { api: (_, { attempt }) => attempt === 1 ? fail() : win(), delay: 0 });
  assert.equal(result.status, 'ok');
});

test('25 · empty map', async () => assert.deepEqual(await mapLimit([], 2, fail), []));
test('26 · sequential map', async () => {
  const log = [];
  await mapLimit([1, 2], 1, async value => { log.push(value); await sleep(1); log.push(-value); });
  assert.deepEqual(log, [1, -1, 2, -2]);
});
test('27 · maximum concurrency = 3', async () => {
  let active = 0;
  let peak = 0;
  await mapLimit([1, 2, 3, 4, 5], 3, async () => {
    peak = Math.max(peak, ++active);
    await sleep(2);
    active--;
  });
  assert.equal(peak, 3);
});
test('28 · results keep input order', async () => {
  assert.deepEqual(await mapLimit([10, 2, 1], 3, async value => { await sleep(value); return value; }), [10, 2, 1]);
});
test('29 · mapper index', async () => assert.deepEqual(await mapLimit(['a', 'b'], 2, (v, i) => v + i), ['a0', 'b1']));
test('30 · limit larger than list', async () => assert.deepEqual(await mapLimit([5], 20, v => v * 2), [10]));
test('31 · reject zero limit', () => assert.rejects(mapLimit([], 0, win), RangeError));
test('32 · reject decimal limit', () => assert.rejects(mapLimit([], 1.5, win), RangeError));
test('33 · propagate mapper error', () => assert.rejects(mapLimit([1, 2], 1, fail), /temporary/));
test('34 · checkMany empty', async () => assert.deepEqual(await checkMany([]), []));
test('35 · checkMany input order and mixed statuses', async () => {
  const results = await checkMany(['123456', '?', '999999'], {
    api: number => number === '999999' ? fail() : win(), attempts: 1
  });
  assert.deepEqual(results.map(result => result.status), ['ok', 'invalid', 'error']);
});
test('36 · checkMany preserves duplicate inputs', async () => {
  const results = await checkMany(['010101', '010101'], { api: win });
  assert.equal(results.length, 2);
  assert.deepEqual(results[0], results[1]);
});
test('37 · report original index as each result arrives', async () => {
  const order = [];
  await checkMany(['123456', '?'], {
    api: async () => { await sleep(15); return win(); }, onResult: (_, index) => order.push(index)
  });
  assert.deepEqual(order, [1, 0]);
});
test('38 · abort stops queued requests', async () => {
  let calls = 0;
  const controller = new AbortController();
  const result = checkMany(['111111', '222222', '333333'], {
    limit: 1, signal: controller.signal,
    api: (_, { signal }) => { calls++; return sleep(200, signal); }
  });
  await sleep(0);
  controller.abort();
  assert.deepEqual((await result).map(item => item.status), ['aborted', 'aborted', 'aborted']);
  assert.equal(calls, 1);
});
test('39 · checkMany timeout releases its slot', async () => {
  const results = await checkMany(['111111', '222222'], {
    limit: 1, timeout: 8, api: (number, { signal }) => number === '111111' ? sleep(100, signal) : win()
  });
  assert.deepEqual(results.map(result => result.status), ['timeout', 'ok']);
});
test('40 · handle sync API results', async () => {
  const results = await checkMany(['123456'], { api: () => ({ won: false, prize: 0 }) });
  assert.equal(results[0].won, false);
});

function stubElements() {
  const document = { activeElement: null };
  const control = () => ({
    disabled: false, ownerDocument: document,
    focus() { document.activeElement = this; }
  });
  const rows = [];
  return {
    submit: control(), cancel: control(), numbers: { ...control(), value: '123456, abc' },
    limit: { ...control(), value: '2' },
    results: { setAttribute(key, value) { this[key] = value; } }, feedback: {},
    body: {
      rows,
      replaceChildren() { rows.length = 0; },
      insertRow() {
        const row = { cells: [], insertCell() { const cell = {}; this.cells.push(cell); return cell; } };
        rows.push(row);
        return row;
      }
    }
  };
}

test('41 · setBusy controls and aria', () => {
  const items = stubElements();
  setBusy(items, true);
  assert.deepEqual([items.submit.disabled, items.cancel.disabled, items.results['aria-busy']], [true, false, 'true']);
  setBusy(items, false);
  assert.deepEqual([items.numbers.disabled, items.limit.disabled, items.results['aria-busy']], [false, false, 'false']);
});
test('42 · parse user numbers and separators', () => assert.deepEqual(parseNumbers(' 012345,\n 543210;909090 '),
  ['012345', '543210', '909090']));
test('43 · showResult renders literal text', () => {
  const row = { cells: [{}, {}, {}] };
  showResult(row, { number: '<b>дугаар</b>', status: 'invalid' });
  assert.equal(row.cells[0].textContent, '<b>дугаар</b>');
  assert.equal(row.cells[0].innerHTML, undefined);
});
test('44 · submit renders two outcomes and restores state', async () => {
  const items = stubElements();
  const run = { controller: null };
  await onSubmit({ preventDefault() {} }, items, run, (numbers, options) => checkMany(numbers, { ...options, api: win }));
  assert.equal(items.body.rows.length, 2);
  assert.equal(items.body.rows[0].cells[1].textContent, 'Шалгагдсан');
  assert.equal(items.body.rows[1].cells[1].textContent, 'Буруу дугаар');
  assert.equal(run.controller, null);
  assert.equal(items.submit.disabled, false);
});
test('45 · submit rejects missing input', async () => {
  const items = stubElements();
  items.numbers.value = '  ';
  await onSubmit({ preventDefault() {} }, items, { controller: null }, fail);
  assert.equal(items.body.rows.length, 0);
  assert.match(items.feedback.textContent, /Дугаар оруулж/);
});
