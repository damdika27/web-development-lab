export function validateName(value) {
  const name = value.trim();
  return name.length >= 2 && name.length <= 50 && !/\p{N}/u.test(name);
}

export function validateEmail(value) {
  return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u.test(value);
}

export function validatePassword(value) {
  return value.length >= 8 && !/\s/u.test(value) &&
    /(?=\p{L})[\p{Script=Cyrillic}\p{Script=Latin}]/u.test(value) && /\d/.test(value);
}

export function validateMessage(value) {
  const message = value.trim();
  return message.length >= 10 && message.length <= 500;
}
