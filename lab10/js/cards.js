export function makeCard(photo) {
  const card = document.createElement('article');
  card.className = 'card';
  const image = document.createElement('img');
  image.src = photo.image;
  image.alt = photo.title;
  image.width = 800;
  image.height = 600;
  const body = document.createElement('div');
  body.className = 'card-body';
  const heading = document.createElement('h2');
  heading.textContent = photo.title;
  const description = document.createElement('p');
  description.textContent = `${photo.place} · ${photo.date}`;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.like = String(photo.id);
  button.textContent = `Таалагдсан · ${photo.likes}`;
  button.setAttribute('aria-label', `${photo.title}, таалагдсан ${photo.likes}`);
  body.append(heading, description, button);
  card.append(image, body);
  return card;
}

export function renderCards(container, photos) {
  container.replaceChildren(...photos.map(makeCard));
  if (photos.length === 0) container.textContent = 'Тохирох зураг олдсонгүй.';
}
