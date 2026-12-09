const root = document.documentElement;
const toggle = document.querySelector('#theme');
toggle.addEventListener('click', () => {
  const dark = toggle.getAttribute('aria-pressed') === 'false';
  if (root.hasAttribute('data-bs-theme')) root.dataset.bsTheme = dark ? 'dark' : 'light';
  else root.classList.toggle('dark', dark);
  toggle.setAttribute('aria-pressed', String(dark));
  toggle.textContent = dark ? 'Гэрэлтэй горим' : 'Харанхуй горим';
});

const form = document.querySelector('#feedback-form');
const status = document.querySelector('#status');
form.addEventListener('invalid', () => {
  form.classList.add('was-validated');
  status.textContent = '';
}, true);
form.addEventListener('submit', event => {
  event.preventDefault();
  form.reset();
  form.classList.remove('was-validated');
  status.textContent = 'Санал хүсэлтийн маягт амжилттай шалгагдлаа.';
});
