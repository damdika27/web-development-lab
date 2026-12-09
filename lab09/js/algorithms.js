export function sumTo(n) {
  if (n < 0 || n % 1 !== 0) return NaN;
  let sum = 0;
  for (let i = 1; i <= n; i += 1) sum += i;
  return sum;
}

export function factorial(n) {
  if (n < 0 || n % 1 !== 0) return NaN;
  let product = 1;
  for (let i = 2; i <= n; i += 1) product *= i;
  return product;
}

export function isPrime(n) {
  if (n < 2 || n % 1 !== 0) return false;
  for (let i = 2; i * i <= n; i += 1) {
    if (n % i === 0) return false;
  }
  return true;
}

export function fizzBuzz(n) {
  if (n < 0 || n % 1 !== 0) return [];
  const result = [];
  for (let i = 1; i <= n; i += 1) {
    let value = '';
    if (i % 3 === 0) value += 'Fizz';
    if (i % 5 === 0) value += 'Buzz';
    result[result.length] = value || i;
  }
  return result;
}

const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZАБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ';
const lower = 'abcdefghijklmnopqrstuvwxyzабвгдеёжзийклмноөпрстуүфхцчшщъыьэюя';

function isLetterOrNumber(character) {
  for (const letter of lower) if (letter === character) return true;
  return character >= '0' && character <= '9';
}

function lowerLetter(character) {
  for (let i = 0; i < upper.length; i += 1) {
    if (upper[i] === character) return lower[i];
  }
  return character;
}

export function countVowels(text) {
  let count = 0;
  for (const character of text) {
    const normalized = lowerLetter(character);
    for (const vowel of 'aeiouаэиоуөүыёюяе') {
      if (normalized === vowel) count += 1;
    }
  }
  return count;
}

export function isPalindrome(text) {
  let normalized = '';
  for (const character of text) {
    const letter = lowerLetter(character);
    if (isLetterOrNumber(letter)) normalized += letter;
  }
  for (let i = 0; i * 2 < normalized.length; i += 1) {
    if (normalized[i] !== normalized[normalized.length - i - 1]) return false;
  }
  return true;
}

export function maxOf(numbers) {
  let largest = numbers[0];
  for (let i = 1; i < numbers.length; i += 1) {
    if (numbers[i] > largest) largest = numbers[i];
  }
  return largest;
}

export function digitSum(n) {
  if (n !== n || n % 1 !== 0) return NaN;
  let remaining = n < 0 ? -n : n;
  let sum = 0;
  while (remaining > 0) {
    const digit = remaining % 10;
    sum += digit;
    remaining = (remaining - digit) / 10;
  }
  return sum;
}
