// Keep section navigation accessible beyond the first screen.
(() => {
  const mast = document.querySelector('.mast');
  const hero = document.querySelector('.hero');
  const header = new IntersectionObserver(([entry]) => {
    mast.classList.toggle('pinned', entry.boundingClientRect.bottom <= 0);
  });
  header.observe(hero);
})();
