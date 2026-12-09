function loadLocalBootstrap(event) {
  if (event.target.id !== 'bootstrap-css') return;
  document.removeEventListener('error', loadLocalBootstrap, true);
  event.target.removeAttribute('integrity');
  event.target.href = 'vendor/bootstrap.min.css';
}
document.addEventListener('error', loadLocalBootstrap, true);
