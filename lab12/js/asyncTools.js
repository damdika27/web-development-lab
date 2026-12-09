export class TimeoutError extends Error {
  constructor() {
    super('Хугацаа хэтэрсэн.');
    this.name = 'TimeoutError';
  }
}

export const abortError = () => new DOMException('Үйлдлийг цуцалсан.', 'AbortError');

export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      reject(abortError());
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function withTimeout(operation, ms, signal) {
  if (signal?.aborted) throw abortError();
  const controller = new AbortController();
  let timer;
  let onAbort;
  const stop = new Promise((_, reject) => {
    onAbort = () => {
      reject(abortError());
      controller.abort();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    timer = setTimeout(() => {
      reject(new TimeoutError());
      controller.abort();
    }, ms);
  });
  try {
    return await Promise.race([stop, Promise.resolve().then(() => operation(controller.signal))]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export async function retry(operation, { attempts = 3, delay = 50, signal, shouldRetry = () => true } = {}) {
  if (!Number.isInteger(attempts) || attempts < 1) throw new RangeError('attempts ≥ 1');
  for (let index = 1; index <= attempts; index += 1) {
    if (signal?.aborted) throw abortError();
    try {
      return await operation(index);
    } catch (error) {
      if (signal?.aborted) throw abortError();
      if (error?.name === 'AbortError' || index === attempts || !shouldRetry(error)) throw error;
      await sleep(delay, signal);
    }
  }
}

export async function mapLimit(items, limit, mapper) {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit ≥ 1');
  const results = new Array(items.length);
  let cursor = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && cursor < items.length) {
      const index = cursor++;
      try {
        results[index] = await mapper(items[index], index);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
