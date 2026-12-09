import { mapLimit, retry, withTimeout } from './asyncTools.js';
import { mockApi } from './mockApi.js';

export async function checkOne(value, options = {}) {
  let number = '';
  try {
    number = String(value ?? '').trim();
    const { api = mockApi, timeout = 650, attempts = 2, delay = 50, signal } = options ?? {};
    if (signal?.aborted) return { number, status: 'aborted' };
    if (!/^\d{6}$/.test(number)) return { number, status: 'invalid' };
    const result = await retry(attempt => withTimeout(
      requestSignal => api(number, { signal: requestSignal, attempt }), timeout, signal
    ), { attempts, delay, signal, shouldRetry: error => error?.name !== 'TimeoutError' });
    return { number, status: 'ok', won: result.won, prize: result.prize };
  } catch (error) {
    if (error?.name === 'AbortError') return { number, status: 'aborted' };
    if (error?.name === 'TimeoutError') return { number, status: 'timeout' };
    return { number, status: 'error' };
  }
}

export async function checkMany(numbers, { limit = 3, onResult = () => {}, ...options } = {}) {
  return mapLimit(numbers, limit, async (number, index) => {
    const result = await checkOne(number, options);
    onResult(result, index);
    return result;
  });
}
