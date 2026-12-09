export const copyPhoto = ({ tags = [], ...photo }) => ({ ...photo, tags: [...tags] });
export const renamePhoto = (photo, title) => ({ ...copyPhoto(photo), title });
export const addTag = (photo, tag) => {
  const { tags, ...fields } = copyPhoto(photo);
  return { ...fields, tags: [...new Set([...tags, tag])] };
};
export const omitPrivate = ({ internalNote, ...photo }) => copyPhoto(photo);
export const summarizePhoto = ({ title, place, likes }) => ({ title, place, likes });
export const mergeSettings = (defaults, overrides) => structuredClone({ ...defaults, ...overrides });
export const indexById = photos => Object.fromEntries(photos.map(photo => [photo.id, copyPhoto(photo)]));
export const splitPhotos = ([first, ...rest]) => ({
  first: first === undefined ? undefined : copyPhoto(first),
  rest: rest.map(copyPhoto)
});
