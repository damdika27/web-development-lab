import { checkMany } from './lottery.js';

const statuses = { ok: 'Шалгагдсан', invalid: 'Буруу дугаар', timeout: 'Хугацаа хэтэрсэн', error: 'Серверийн алдаа', aborted: 'Цуцлагдсан' };

export function setBusy(elements, busy) {
  const { submit, cancel, numbers, limit, results } = elements;
  submit.disabled = numbers.disabled = limit.disabled = busy;
  cancel.disabled = !busy;
  results.setAttribute('aria-busy', String(busy));
}

export const parseNumbers = value => value.trim().split(/[\s,;]+/u).filter(Boolean);

export function showResult(row, result) {
  const [number, status, details] = row.cells;
  number.textContent = result.number;
  status.textContent = statuses[result.status];
  details.textContent = result.status !== 'ok' ? '—' :
    result.won ? `Хожил: ${result.prize.toLocaleString('mn-MN')} ₮` : 'Хожилгүй';
}

export async function onSubmit(event, elements, run, checker = checkMany) {
  event.preventDefault();
  if (run.controller) return;
  const { body, feedback, numbers, limit, cancel, submit } = elements;
  const values = parseNumbers(numbers.value);
  const maxActive = Number(limit.value);
  if (!values.length || !Number.isInteger(maxActive) || maxActive < 1 || maxActive > 20) {
    feedback.textContent = 'Дугаар оруулж, хязгаарыг 1–20 хооронд сонгоно уу.';
    return;
  }
  const controller = new AbortController();
  run.controller = controller;
  body.replaceChildren();
  const rows = values.map(number => {
    const row = body.insertRow();
    row.insertCell().textContent = number;
    row.insertCell().textContent = 'Хүлээгдэж байна';
    row.insertCell();
    return row;
  });

  setBusy(elements, true);
  cancel.focus();
  feedback.textContent = `${values.length} дугаар шалгаж байна…`;
  try {
    const results = await checker(values, {
      limit: maxActive, signal: controller.signal,
      onResult: (result, index) => showResult(rows[index], result)
    });
    const completed = results.filter(result => result.status !== 'aborted').length;
    feedback.textContent = controller.signal.aborted
      ? `Цуцлагдсан. Дууссан: ${completed}/${values.length}.`
      : `Шалгаж дууслаа. Нийт: ${results.length}.`;
  } catch {
    feedback.textContent = 'Шалгах явцад алдаа гарлаа.';
  } finally {
    run.controller = null;
    const restore = cancel.ownerDocument.activeElement === cancel;
    setBusy(elements, false);
    if (restore) submit.focus();
  }
}
