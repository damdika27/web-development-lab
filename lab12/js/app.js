import { checkMany } from './lottery.js';
import { benchmarkNumbers, benchmarkDelays } from './mockApi.js';
import { onSubmit } from './ui.js';

const form = document.querySelector('#lottery');
const elements = {
  submit: document.querySelector('#check'), cancel: document.querySelector('#cancel'),
  numbers: form.elements.numbers, limit: form.elements.limit,
  results: document.querySelector('#results'), body: document.querySelector('#results tbody'),
  feedback: document.querySelector('#feedback')
};
const run = { controller: null };
form.addEventListener('submit', event => onSubmit(event, elements, run));
elements.cancel.addEventListener('click', () => run.controller?.abort());

export function theoreticalTime(delays, limit) {
  const lanes = Array.from({ length: limit }, () => 0);
  for (const delay of delays) {
    const next = lanes.indexOf(Math.min(...lanes));
    lanes[next] += delay;
  }
  return Math.max(...lanes);
}

const benchmark = document.querySelector('#benchmark');
benchmark.addEventListener('click', async () => {
  const body = document.querySelector('#benchmark-results');
  const status = document.querySelector('#benchmark-status');
  benchmark.disabled = true;
  body.replaceChildren();
  status.textContent = 'Хэмжиж байна…';
  try {
    for (const limit of [1, 3, 5]) {
      const start = performance.now();
      await checkMany(benchmarkNumbers, { limit });
      const duration = Math.round(performance.now() - start);
      const row = body.insertRow();
      for (const value of [limit, `${theoreticalTime(benchmarkDelays, limit)} мс`, `${duration} мс`]) {
        row.insertCell().textContent = value;
      }
    }
    status.textContent = 'Хэмжилт дууслаа.';
  } finally {
    benchmark.disabled = false;
  }
});
