import { topLiked } from './photoTools.js';

export class Album {
  #photos = [];

  constructor(photos = []) {
    photos.forEach(photo => this.add(photo));
  }

  get size() { return this.#photos.length; }
  get photos() { return structuredClone(this.#photos); }

  find(id) {
    const photo = this.#photos.find(item => item.id === id);
    return photo && structuredClone(photo);
  }

  add(photo) {
    const id = photo.id ?? (this.#photos.reduce((max, item) => Math.max(max, item.id), 0) + 1);
    if (!Number.isSafeInteger(id) || id < 1 || this.#photos.some(item => item.id === id)) {
      throw new RangeError('Зургийн ID эерэг бүхэл ба давтагдаагүй байна.');
    }
    const entry = structuredClone({ ...photo, id, likes: photo.likes ?? 0, tags: photo.tags ?? [] });
    this.#photos.push(entry);
    return structuredClone(entry);
  }

  remove(id) {
    const index = this.#photos.findIndex(item => item.id === id);
    if (index < 0) return false;
    this.#photos.splice(index, 1);
    return true;
  }

  like(id) {
    const photo = this.#photos.find(item => item.id === id);
    return photo ? ++photo.likes : null;
  }

  toJSON() { return this.photos; }

  static from(json) {
    return new this(typeof json === 'string' ? JSON.parse(json) : json);
  }
}

export class FeaturedAlbum extends Album {
  constructor(photos = [], limit = 3) {
    super(photos);
    this.limit = limit;
  }

  get featured() { return topLiked(super.photos, this.limit); }
}
