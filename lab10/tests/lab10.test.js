import test from 'node:test';
import assert from 'node:assert/strict';
import { starterPhotos as photos } from '../../shared/photos.js';
import { Album, FeaturedAlbum } from '../js/album.js';
import { average, clamp, greet, makeCounter, applyN, compose } from '../js/utils.js';
import * as list from '../js/photoTools.js';
import * as objects from '../js/objectTools.js';
import { averageScore, hasTag, newestFirst } from '../js/bugs.js';

test('Arrow функцийн утга, default, closure, compose', () => {
  assert.deepEqual([clamp(10, 0, 3), average(2, 4), greet(), applyN(x => x + 2, 3, 1),
    compose(x => x * 2, x => x + 1)(3)], [3, 3, 'Сайн байна уу, Зочин!', 7, 8]);
  const a = makeCounter(2);
  const b = makeCounter();
  assert.deepEqual([a(), a(), b()], [3, 4, 1]);
});
test('Массивын найман функц', () => {
  assert.equal(list.searchPhotos(photos, ' ХӨВСГӨЛ ').length, 1);
  assert.equal(list.filterByCategory(photos, 'city').length, 2);
  assert.equal(list.sortByLikes(photos)[0].id, 5);
  assert.equal(list.sortByDate(photos)[0].id, 6);
  assert.equal(list.sortByTitle(photos).length, 6);
  assert.deepEqual(list.topLiked(photos).map(photo => photo.id), [5, 2, 3]);
  assert.equal(list.photoTitles(photos).length, 6);
  assert.equal(list.uniquePlaces(photos).length, 5);
  assert.equal(list.groupByPlace(photos).Улаанбаатар.length, 2);
  assert.equal(photos[0].id, 1);
});
test('Объектын найман функц', () => {
  const photo = { ...photos[0], internalNote: 'private' };
  assert.notEqual(objects.copyPhoto(photo).tags, photo.tags);
  assert.equal(objects.renamePhoto(photo, 'Шинэ').title, 'Шинэ');
  assert.deepEqual(objects.addTag(photo, 'хот').tags, ['хот']);
  assert.equal(objects.omitPrivate(photo).internalNote, undefined);
  assert.equal(objects.summarizePhoto(photo).place, 'Улаанбаатар');
  assert.deepEqual(objects.mergeSettings({ a: 1, b: 3 }, { a: 2 }), { a: 2, b: 3 });
  assert.equal(objects.indexById(photos)[1].id, 1);
  assert.equal(objects.splitPhotos(photos).rest.length, 5);
});
test('Album үүсгэх, нэмэх, устгах, JSON сэргээх', () => {
  const original = new Album(photos);
  assert.equal(original.add({ title: 'Зураг' }).id, 7);
  assert.equal(original.find(7).likes, 0);
  assert.deepEqual(original.find(7).tags, []);
  assert.equal(original.remove(7), true);
  assert.equal(original.remove(7), false);
  assert.equal(Album.from(JSON.stringify(original)).size, 6);
});
test('Гурван алдааны regression', () => {
  assert.equal(averageScore([1, 3, 8]), 4);
  assert.equal(hasTag(photos[0], 'ХОТ'), true);
  assert.equal(hasTag(photos[0], 'ХӨДӨӨ'), false);
  assert.equal(newestFirst(photos)[0].id, 6);
  assert.equal(photos[0].id, 1);
});
test('Нэмэлт 1 · хоосон массив', () => assert.deepEqual(list.sortByLikes([]), []));
test('Нэмэлт 2 · давтан like', () => {
  const album = new Album(photos);
  assert.deepEqual([album.like(1), album.like(1), album.like(99)], [3, 4, null]);
});
test('Нэмэлт 3 · зөвхөн зайтай хайлт', () => assert.deepEqual(list.searchPhotos(photos, '  '), photos));
test('Нэмэлт 4 · гүн хуулбар', () => {
  const album = new Album(photos);
  album.photos[0].tags.push('нэмэлт');
  album.find(1).tags.length = 0;
  assert.deepEqual(album.find(1).tags, ['хот']);
});
test('Нэмэлт 5 · онцлох жагсаалт шинэчлэгдэнэ', () => {
  const album = new FeaturedAlbum(photos, 1);
  assert.equal(album.featured[0].id, 5);
  for (let i = 0; i < 9; i += 1) album.like(1);
  assert.equal(album.featured[0].id, 1);
});
