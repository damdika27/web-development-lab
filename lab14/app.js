const gallery = document.querySelector('#gallery');
const count = document.querySelector('#count');
const notice = document.querySelector('#notice');
const filters = document.querySelector('#filters');
const pagination = document.querySelector('#pagination');
const query = new URLSearchParams();
let currentPage = 1;
let listRequest;

if (/^[1-9]\d*$/.test(new URLSearchParams(location.search).get('created') ?? '')) {
  notice.textContent = 'Зураг амжилттай бүртгэгдлээ.';
}

async function request(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Хүсэлт амжилтгүй.');
  return data;
}

function makeCard(photo) {
  const card = document.createElement('article');
  card.className = 'card';
  const img = document.createElement('img');
  img.src = photo.image;
  img.alt = photo.title;
  img.width = 800;
  img.height = 600;
  const body = document.createElement('div');
  body.className = 'card-body';
  const title = document.createElement('h2');
  title.textContent = photo.title;
  const meta = document.createElement('p');
  meta.textContent = `${photo.place} · ${photo.date}`;
  const like = document.createElement('button');
  like.type = 'button';
  like.dataset.like = photo.id;
  like.textContent = `Таалагдсан · ${photo.likes}`;
  like.setAttribute('aria-label', `Таалагдсан: ${photo.title}, ${photo.likes}`);
  body.append(title, meta, like);
  card.append(img, body);
  return card;
}

async function load(page = 1, focusId) {
  listRequest?.abort();
  const controller = new AbortController();
  listRequest = controller;
  query.set('page', page);
  query.set('perPage', 3);
  try {
    const data = await request(`/api/photos?${query}`, { signal: controller.signal });
    currentPage = data.page;
    gallery.replaceChildren(...data.items.map(makeCard));
    count.textContent = data.total ? `Нийт ${data.total} зураг` : 'Тохирох зураг олдсонгүй.';
    document.querySelector('#page').textContent = `${data.page} / ${data.totalPages}`;
    pagination.querySelector('[data-step="-1"]').disabled = data.page <= 1;
    pagination.querySelector('[data-step="1"]').disabled = data.page >= data.totalPages;
    if (focusId) gallery.querySelector(`[data-like="${focusId}"]`)?.focus();
  } catch (error) {
    if (error.name !== 'AbortError') count.textContent = error.message;
  }
}

filters.addEventListener('submit', event => {
  event.preventDefault();
  for (const [key, value] of new FormData(filters)) query.set(key, value);
  load();
});
pagination.addEventListener('click', event => {
  const button = event.target.closest('[data-step]');
  if (button) load(currentPage + Number(button.dataset.step));
});
gallery.addEventListener('click', async event => {
  const button = event.target.closest('[data-like]');
  if (!button) return;
  button.disabled = true;
  try {
    const photo = await request(`/api/photos/${button.dataset.like}/like`, { method: 'POST' });
    notice.textContent = `${photo.title}: ${photo.likes} таалагдсан.`;
    if (button.isConnected) await load(currentPage, button.dataset.like);
  } catch (error) {
    notice.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
load();
