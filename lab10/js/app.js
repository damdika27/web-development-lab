import { starterPhotos } from '../../shared/photos.js';
import { validateName } from '../../lab09/js/validators.js';
import { FeaturedAlbum } from './album.js';
import { filterByCategory, searchPhotos, sortByDate, sortByLikes, sortByTitle } from './photoTools.js';
import { renderCards } from './cards.js';

const album = new FeaturedAlbum(starterPhotos);
const photos = document.querySelector('#photos');
const filters = document.querySelector('#filters');
const summary = document.querySelector('#summary');
const addForm = document.querySelector('#add-photo');
const modes = { date: sortByDate, likes: sortByLikes, title: sortByTitle };

function currentList() {
  const { query, category, sort } = Object.fromEntries(new FormData(filters));
  const matches = searchPhotos(album.photos, query);
  return modes[sort](filterByCategory(matches, category));
}

function render(focusId) {
  const list = currentList();
  renderCards(photos, list);
  summary.textContent = `Зураг: ${list.length}/${album.size}. Онцлох: ${album.featured.map(photo => photo.title).join(', ')}`;
  if (focusId) photos.querySelector(`[data-like="${focusId}"]`)?.focus();
}

photos.addEventListener('click', event => {
  const button = event.target.closest('[data-like]');
  if (!button) return;
  album.like(Number(button.dataset.like));
  render(button.dataset.like);
});
filters.addEventListener('input', () => render());
filters.addEventListener('submit', event => event.preventDefault());
addForm.addEventListener('submit', event => {
  event.preventDefault();
  const { title, place, date } = Object.fromEntries(new FormData(addForm));
  const status = document.querySelector('#add-status');
  if (!validateName(title) || !validateName(place)) {
    status.textContent = 'Нэр, газар 2–50 тэмдэгттэй, тоогүй байна.';
    addForm.elements[validateName(title) ? 'place' : 'title'].focus();
    return;
  }
  album.add({ title: title.trim(), place: place.trim(), date, category: 'nature', image: '../shared/img/photo1.jpg' });
  addForm.reset();
  filters.reset();
  render();
  status.textContent = 'Зураг нэмэгдлээ. Шинээр нэмсэн мэдээлэл энэ хуудсыг шинэчлэх хүртэл хадгалагдана.';
});
render();
