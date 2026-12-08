(() => {
  const menu = document.querySelector('.lyceum-nav');
  const hero = document.querySelector('.lyceum-hero');
  const header = document.querySelector('[data-header]');

  function updateMenu() {
    menu.classList.toggle('is-pinned', hero.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom + 1);
  }

  window.addEventListener('scroll', updateMenu, { passive: true });
  const observer = new ResizeObserver(updateMenu);
  observer.observe(hero);
  observer.observe(header);
  updateMenu();
})();
