'use strict';
(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const mast = one('.mast');
  const menu = one('#menu');
  const sections = all('#primary details');

  function closeMenus() {
    sections.forEach(section => section.open = false);
    mast.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  }
  menu.addEventListener('click', () => {
    if (mast.classList.contains('open')) closeMenus();
    else {
      mast.classList.add('open');
      menu.setAttribute('aria-expanded', 'true');
    }
  });
  sections.forEach(section => section.addEventListener('toggle', () => {
    if (section.open) sections.forEach(other => {
      if (section !== other) other.open = false;
    });
  }));
  document.addEventListener('click', event => {
    if (!mast.contains(event.target) || event.target.closest('a')) closeMenus();
  });
  document.addEventListener('focusin', event => {
    if (!mast.contains(event.target)) closeMenus();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const active = sections.find(section => section.open);
    if (active) {
      active.open = false;
      active.querySelector('summary').focus();
    } else if (mast.classList.contains('open')) {
      closeMenus();
      menu.focus();
    }
  });
  matchMedia('(max-width:940px)').addEventListener('change', closeMenus);

  // Links to a degree should open the correct list, even after reloading.
  function openDegree(hash) {
    const target = document.getElementById(hash.slice(1));
    if (target?.matches('.catalog > details')) {
      target.open = true;
      requestAnimationFrame(() => target.scrollIntoView());
    }
  }
  openDegree(location.hash);
  window.addEventListener('hashchange', () => openDegree(location.hash));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) openDegree(link.hash);
  });

  // Search local headings, services, programmes, departments and news.
  const dialog = one('#search');
  const input = one('#search input');
  const results = one('#results');
  const links = new Map();
  function add(url, text) {
    const label = text.replace(/\s+/g,' ').trim();
    if (url && label && !links.has(url)) links.set(url, label);
  }
  all('main section[id]:not(.hero)').forEach(section => add('#' + section.id, section.querySelector('h2')?.innerText || 'Географический факультет'));
  all('#primary a,main a').forEach(link => {
    const title = link.querySelector('h3')?.textContent || link.textContent;
    const profile = link.querySelector('small')?.textContent;
    const level = link.closest('details[name]')?.querySelector('summary')?.firstChild.textContent;
    add(link.getAttribute('href'), level ? level + ' · ' + (profile ? title.replace(profile, ' — ' + profile) : title) : title);
  });
  const normalize = value => value.toLowerCase().replaceAll('ё', 'е');
  function search() {
    const words = normalize(input.value).trim().split(/\s+/);
    results.replaceChildren();
    for (const [url, label] of links) {
      if (!words.every(word => normalize(label).includes(word))) continue;
      const link = document.createElement('a');
      link.textContent = label;
      link.href = url;
      results.append(link);
    }
    if (!results.childElementCount) results.textContent = 'Совпадений нет. Попробуйте другое слово.';
    results.scrollTop = 0;
  }
  one('#find').addEventListener('click', () => {
    closeMenus();
    input.value = '';
    search();
    dialog.showModal();
    input.focus();
  });
  input.addEventListener('input', search);
  results.addEventListener('click', event => { if (event.target.closest('a')) dialog.close(); });
  dialog.addEventListener('click', event => {
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });

  const slides = all('.slides > div');
  const photos = all('.backdrop img');
  let active = 0;
  function show(delta) {
    active = (active + slides.length + delta) % slides.length;
    slides.forEach((slide, i) => {
      slide.hidden = i !== active;
      photos[i].style.opacity = i === active ? '1' : '0';
    });
    one('.pager b').textContent = String(active + 1).padStart(2,'0');
    one('.pager i').style.setProperty('--offset', active * 100 + '%');
  }
  one('.pager .prev').onclick = () => show(-1);
  one('.pager .next').onclick = () => show(1);
  let start;
  one('.hero').addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  one('.hero').addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(55, 1.5 * Math.abs(dy))) show(dx < 0 ? 1 : -1);
    start = null;
  }, {passive:true});

  const track = one('#track');
  const prev = one('.news-nav .prev');
  const next = one('.news-nav .next');
  const range = one('.news-nav span');
  const step = () => track.children[1].getBoundingClientRect().left - track.children[0].getBoundingClientRect().left;
  const first = () => Math.round(track.scrollLeft / step());
  function update() {
    const count = Number(getComputedStyle(track).getPropertyValue('--count'));
    const total = track.children.length;
    const i = Math.max(0, Math.min(first(), total - count));
    prev.disabled = i === 0;
    next.disabled = i + count >= total;
    const label = (count === 1 ? i+1 : (i+1) + '–' + (i+count)) + ' из ' + total;
    if (range.textContent !== label) range.textContent = label;
  }
  function move(delta) {
    track.scrollTo({left: (first()+delta)*step(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  track.addEventListener('keydown', event => {
    if (event.target === track && ['ArrowRight','ArrowLeft'].includes(event.key)) {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  track.addEventListener('scroll', update, {passive:true});
  new ResizeObserver(update).observe(track);
  update();
})();
