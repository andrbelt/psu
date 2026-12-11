(() => {
  'use strict';
  const main = document.querySelector('.program-detail');
  if (!main) return;
  const navs = [...main.querySelectorAll('.program-sidebar nav, .program-mobile-nav')].map(nav => {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const sections = links.map(link => main.querySelector(link.hash));
    return { links, sections };
  });
  let framePending = false;
  function updateActiveSection() {
    const headerHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 86;
    const mobileNavHeight = parseFloat(getComputedStyle(main).getPropertyValue('--program-mobile-nav-height')) || 0;
    const marker = headerHeight + mobileNavHeight + 100;
    for (const { links, sections } of navs) {
      let active = sections[0];
      for (const section of sections) if (section.getBoundingClientRect().top <= marker) active = section;
      links.forEach(link => {
        if (link.hash === '#' + active.id) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
    }
    framePending = false;
  }
  window.addEventListener('scroll', () => {
    if (!framePending) { framePending = true; requestAnimationFrame(updateActiveSection); }
  }, {passive:true});
  window.addEventListener('resize', updateActiveSection);
  updateActiveSection();

  const faqItems = [...main.querySelectorAll('.program-faq-item')];
  faqItems.forEach(item => item.addEventListener('toggle', () => {
    if (item.open) faqItems.forEach(other => { if (other !== item) other.open = false; });
  }));

  const courseTabs = [...main.querySelectorAll('.program-course-tabs button')];
  function selectCourse(index) {
    courseTabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected',String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      main.querySelector('#' + tab.getAttribute('aria-controls')).hidden = i !== index;
    });
  }
  courseTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectCourse(index));
    tab.addEventListener('keydown', event => {
      if (!['ArrowRight','ArrowLeft','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? courseTabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + courseTabs.length) % courseTabs.length;
      selectCourse(next);
      courseTabs[next].focus();
    });
  });

  main.querySelectorAll('[data-carousel]').forEach(carousel => {
    const track = carousel.querySelector('.program-carousel-track');
    const prev = carousel.querySelector('[data-prev]');
    const next = carousel.querySelector('[data-next]');
    const progress = carousel.querySelector('[data-progress]');
    const cards = [...track.children];
    const video = cards[0].matches('[data-vk-player]') ? cards[0] : null;
    let player;
    let videoIsActive = true;
    if (video) {
      const connectPlayer = () => {
        try {
          player = window.VK.VideoPlayer(video);
        } catch {
          return;
        }
        const pauseOffscreen = () => {
          if (!videoIsActive) player.pause();
        };
        player.on('inited', pauseOffscreen);
        player.on('started', pauseOffscreen);
        pauseOffscreen();
      };
      if (window.VK?.VideoPlayer) {
        connectPlayer();
        if (!player) video.addEventListener('load', connectPlayer, { once: true });
      } else document.getElementById('program-vk-player-api')?.addEventListener('load', connectPlayer, { once: true });
    }
    const behavior = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    function update() {
      const width = cards[0].getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const step = width + gap;
      const first = Math.max(0,Math.round(track.scrollLeft / step));
      if (video) {
        if (videoIsActive && first > 0) player?.pause();
        videoIsActive = first === 0;
      }
      const visible = Math.max(1,Math.floor((track.clientWidth + gap + 1) / step));
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      const last = Math.min(cards.length,first + visible);
      const range = last === first + 1 ? String(last) : `${first + 1}–${last}`;
      progress.textContent = `${range} / ${cards.length}`;
    }
    prev.addEventListener('click', () => track.scrollBy({left:-track.clientWidth,behavior:behavior()}));
    next.addEventListener('click', () => track.scrollBy({left:track.clientWidth,behavior:behavior()}));
    track.addEventListener('scroll', update, {passive:true});
    track.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        track.scrollBy({left:(event.key === 'ArrowRight' ? 1 : -1) * track.clientWidth,behavior:behavior()});
      }
    });
    new ResizeObserver(update).observe(track);
    update();
  });
})();
