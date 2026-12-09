import { wrapIndex } from './tabs.js';

export const stepIndex = (index, offset, length) => wrapIndex(index + offset, length);
export const captionText = (photo, index, total) =>
  photo ? `${index + 1}/${total} · ${photo.title} · ${photo.place}` : '';

export function bindLightbox(dialog, fallbackFocus) {
  const image = dialog.querySelector('#large-image');
  const caption = dialog.querySelector('#caption');
  let photos = [];
  let index = 0;
  let opener;

  function show() {
    const photo = photos[index];
    image.src = photo.image;
    image.alt = photo.title;
    caption.textContent = captionText(photo, index, photos.length);
  }

  function step(offset) {
    index = stepIndex(index, offset, photos.length);
    show();
  }

  dialog.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => step(Number(button.dataset.step)));
  });
  dialog.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });
  dialog.addEventListener('close', () => (opener?.isConnected ? opener : fallbackFocus).focus());

  return (visiblePhotos, photoId, button) => {
    const selected = visiblePhotos.findIndex(photo => photo.id === photoId);
    if (selected < 0 || dialog.open) return;
    photos = visiblePhotos;
    index = selected;
    opener = button;
    show();
    dialog.showModal();
  };
}
