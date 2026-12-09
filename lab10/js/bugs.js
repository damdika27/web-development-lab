export const averageScore = values =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

export const hasTag = (photo, tag) =>
  photo.tags.some(value => value.toLocaleLowerCase('mn') === tag.toLocaleLowerCase('mn'));

export const newestFirst = photos =>
  [...photos].sort((a, b) => b.date.localeCompare(a.date));
