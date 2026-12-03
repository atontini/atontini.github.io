(() => {
  'use strict';
  const toggle = document.querySelector('.theme-toggle');
  if (!toggle) return;

  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const syncToggle = () => {
    const preference = root.dataset.theme;
    toggle.setAttribute('aria-checked', String(preference ? preference === 'dark' : system.matches));
  };

  syncToggle();
  toggle.hidden = false;
  system.addEventListener('change', syncToggle);
  toggle.addEventListener('click', () => {
    const theme = toggle.getAttribute('aria-checked') === 'true' ? 'light' : 'dark';
    root.dataset.theme = theme;
    syncToggle();
    try {
      localStorage.setItem('theme', theme);
    } catch (error) { /* The selected theme still works without storage. */ }
  });
})();
