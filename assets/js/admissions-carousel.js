(() => {
  'use strict';

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  for (const track of document.querySelectorAll('[data-admissions-carousel]')) {
    const controls = document.querySelectorAll(`button[data-carousel-step][aria-controls="${track.id}"]`);
    const updateControls = () => {
      const position = track.scrollLeft;
      const end = track.scrollWidth - track.clientWidth;
      for (const button of controls) {
        button.disabled = Number(button.dataset.carouselStep) < 0 ? position < 2 : position >= end - 2;
      }
    };

    for (const button of controls) {
      button.addEventListener('click', () => {
        const [first, second] = track.children;
        if (!second) return;
        const distance = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
        track.scrollBy({
          left: distance * Number(button.dataset.carouselStep),
          behavior: reducedMotion.matches ? 'auto' : 'smooth'
        });
      });
    }
    track.addEventListener('scroll', updateControls, { passive: true });
    new ResizeObserver(updateControls).observe(track);
    updateControls();
  }
})();
