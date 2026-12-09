const collator = new Intl.Collator('mn');
const normalize = value => value.trim().toLocaleLowerCase('mn');
const copy = photos => structuredClone(photos);

export const searchPhotos = (photos, query) => {
  const term = normalize(query);
  return copy(photos.filter(photo => !term || [photo.title, photo.place, ...photo.tags]
    .some(value => normalize(value).includes(term))));
};
export const filterByCategory = (photos, category) =>
  copy(photos.filter(photo => !category || photo.category === category));
export const sortByLikes = photos => copy(photos).sort((a, b) => b.likes - a.likes || a.id - b.id);
export const sortByDate = photos => copy(photos).sort((a, b) => b.date.localeCompare(a.date) || a.id - b.id);
export const sortByTitle = photos => copy(photos).sort((a, b) => collator.compare(a.title, b.title));
export const topLiked = (photos, count = 3) => sortByLikes(photos).slice(0, Math.max(0, count));
export const photoTitles = photos => photos.map(({ title }) => title);
export const uniquePlaces = photos => [...new Set(photos.map(({ place }) => place))].sort(collator.compare);

export const groupByPlace = photos => Object.groupBy(copy(photos), ({ place }) => place);
