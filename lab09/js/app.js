import * as algorithms from './algorithms.js';
import { validateName, validateEmail, validatePassword, validateMessage } from './validators.js';

const examples = [42, '42', Boolean('false'), Number('42'), 0.1 + 0.2, null, undefined];
console.table(examples.map(value => ({ value, төрөл: typeof value })));

const samples = [
  ['sumTo(5)', algorithms.sumTo(5)], ['factorial(5)', algorithms.factorial(5)],
  ['isPrime(29)', algorithms.isPrime(29)], ['fizzBuzz(15)', algorithms.fizzBuzz(15).join(', ')],
  ['countVowels("Улаанбаатар")', algorithms.countVowels('Улаанбаатар')],
  ['isPalindrome("Ана")', algorithms.isPalindrome('Ана')],
  ['maxOf([-4, -2, -9])', algorithms.maxOf([-4, -2, -9])],
  ['digitSum(-502)', algorithms.digitSum(-502)]
];
for (const [name, result] of samples) {
  const item = document.createElement('li');
  item.textContent = `${name} = ${result}`;
  document.querySelector('#algorithm-results').append(item);
}

const rules = {
  name: [validateName, 'Нэр 2–50 тэмдэгттэй, тоогүй байна.'],
  email: [validateEmail, 'Имэйлийг нэр@домэйн.өргөтгөл хэлбэрээр зайгүй оруулна.'],
  password: [validatePassword, '8-аас доошгүй тэмдэгт, үсэг ба тоо оруулна. Зай хэрэглэхгүй.'],
  message: [validateMessage, 'Санал хүсэлт 10–500 тэмдэгттэй байна.']
};

const form = document.querySelector('#feedback');
const status = document.querySelector('#form-status');
function check(field) {
  const [validate, message] = rules[field.name];
  const valid = validate(field.value);
  field.setAttribute('aria-invalid', String(!valid));
  document.getElementById(`${field.name}-error`).textContent = valid ? '' : message;
  return valid;
}

form.addEventListener('input', event => {
  status.textContent = '';
  if (event.target.getAttribute('aria-invalid') === 'true') check(event.target);
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const invalid = Object.keys(rules).map(name => form.elements.namedItem(name)).filter(field => !check(field));
  if (invalid.length) {
    status.textContent = 'Талбаруудын алдааг засна уу.';
    invalid[0].focus();
    return;
  }
  form.reset();
  status.textContent = 'Бүх талбар амжилттай шалгагдлаа.';
});
