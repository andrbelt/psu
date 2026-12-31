// Keep section navigation accessible beyond the first screen.
(() => {
  const mast = document.querySelector('.mast');
  const hero = document.querySelector('.hero');
  const header = new IntersectionObserver(([entry]) => {
    mast.classList.toggle('pinned', entry.boundingClientRect.bottom <= 0);
  });
  header.observe(hero);
})();

// Deep links from search also work after a visitor collapses a course list.
(() => {
  function revealCourse(hash) {
    const course = document.getElementById(hash.slice(1));
    if (!course?.matches('.course')) return;
    course.closest('details').open = true;
    requestAnimationFrame(() => course.scrollIntoView());
  }
  revealCourse(location.hash);
  window.addEventListener('hashchange', () => revealCourse(location.hash));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) revealCourse(link.hash);
  });
})();
