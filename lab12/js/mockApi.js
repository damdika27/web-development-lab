import { sleep } from './asyncTools.js';

export const benchmarkNumbers = ['800001', '800002', '800003', '800004', '800005'];
export const benchmarkDelays = [80, 120, 160, 200, 240];
const delays = new Map(benchmarkNumbers.map((number, index) => [number, benchmarkDelays[index]]));

export async function mockApi(number, { signal, attempt = 1 } = {}) {
  await sleep(number === '999999' ? 1600 : (delays.get(number) ?? 200), signal);
  if (number === '000000' || (number === '222222' && attempt === 1)) {
    throw new Error('Жишиг серверийн түр алдаа.');
  }
  const won = number === '123456' || number === '800004';
  return { won, prize: won ? 50000 : 0 };
}
