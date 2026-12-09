import { starterPhotos } from '../../shared/photos.js';
import { createCounter, toggleInSet } from './likes.js';
import { bindTabs, filterByTab } from './tabs.js';
import { bindLightbox } from './lightbox.js';
import { debounce, renderEcho } from './echo.js';

const grid = document.querySelector('#photos');
const panel = document.querySelector('#gallery');
const search = document.querySelector('#search');
const count = createCounter();
const openPhoto = bindLightbox(document.querySelector('#lightbox'), panel);
let tab = 'all';
let term = '';
let liked = new Set();
let visiblePhotos = [];

function makeCard(photo) {
  const article = document.createElement('article');
  article.className = 'card';
  const image = document.createElement('img');
  image.src = photo.image;
  image.alt = photo.title;
  image.width = 800;
  image.height = 600;
  const body = document.createElement('div');
  body.className = 'card-body';
  const heading = document.createElement('h2');
  heading.textContent = photo.title;
  const details = document.createElement('p');
  details.textContent = photo.place;
  const actionRow = document.createElement('div');
  actionRow.className = 'actions';
  const open = document.createElement('button');
  open.type = 'button';
  open.dataset.open = String(photo.id);
  open.textContent = 'Томруулах';
  open.setAttribute('aria-label', `Томруулах: ${photo.title}`);
  const like = document.createElement('button');
  like.type = 'button';
  like.dataset.like = String(photo.id);
  like.textContent = 'Таалагдсан';
  like.setAttribute('aria-label', `Таалагдсан: ${photo.title}`);
  like.setAttribute('aria-pressed', String(liked.has(photo.id)));
  actionRow.append(open, like);
  body.append(heading, details, actionRow);
  article.append(image, body);
  return article;
}

function render() {
  const candidates = filterByTab(starterPhotos, tab, liked);
  visiblePhotos = candidates.filter(({ title, place }) =>
    `${title} ${place}`.toLocaleLowerCase('mn').includes(term));
  grid.replaceChildren(...visiblePhotos.map(makeCard));
  document.querySelector('#result-count').textContent = visiblePhotos.length
    ? `${visiblePhotos.length} зураг` : 'Тохирох зураг олдсонгүй.';
}

grid.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.open) {
    openPhoto(visiblePhotos, Number(button.dataset.open), button);
    return;
  }
  const id = Number(button.dataset.like);
  liked = toggleInSet(liked, id);
  if (liked.has(id)) count.increment();
  else count.decrement();
  document.querySelector('#like-count').textContent = `Таалагдсан зураг: ${count.value()}`;
  render();
  const next = grid.querySelector(`[data-like="${id}"]`) ?? grid.querySelector('[data-like]') ?? panel;
  next.focus();
});

bindTabs(document.querySelector('[role="tablist"]'), panel, selected => {
  tab = selected;
  render();
});
search.addEventListener('input', debounce(() => {
  const query = search.value.trim();
  term = query.toLocaleLowerCase('mn');
  renderEcho(document.querySelector('#echo'), query);
  render();
}, 220));

renderEcho(document.querySelector('#echo'), '');
render();
