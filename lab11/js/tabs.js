export const wrapIndex = (index, length) => length > 0 ? ((index % length) + length) % length : -1;

export function tabIndexFromKey(key, index, length) {
  if (key === 'ArrowRight') return wrapIndex(index + 1, length);
  if (key === 'ArrowLeft') return wrapIndex(index - 1, length);
  if (key === 'Home') return length ? 0 : -1;
  if (key === 'End') return length - 1;
  return -1;
}

export function filterByTab(photos, tab, liked) {
  if (tab === 'all') return [...photos];
  if (tab === 'liked') return photos.filter(({ id }) => liked.has(id));
  return photos.filter(({ category }) => category === tab);
}

export function bindTabs(tablist, panel, onChange) {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];

  function activate(index, focus) {
    const selected = tabs[index];
    tabs.forEach(tab => {
      tab.tabIndex = tab === selected ? 0 : -1;
      tab.setAttribute('aria-selected', String(tab === selected));
    });
    panel.setAttribute('aria-labelledby', selected.id);
    if (focus) selected.focus();
    onChange(selected.dataset.tab);
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(index, true));
    tab.addEventListener('keydown', event => {
      const next = tabIndexFromKey(event.key, index, tabs.length);
      if (next < 0) return;
      event.preventDefault();
      activate(next, true);
    });
  });
}
