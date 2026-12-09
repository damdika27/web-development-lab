const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => entities[character]);
}

export function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

export function renderEcho(element, query) {
  // textContent keeps user input as text. escapeHtml is available for HTML string contexts.
  element.textContent = query ? `Хайлт: ${query}` : 'Нэр эсвэл газраар хайна.';
}
