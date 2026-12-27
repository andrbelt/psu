'use strict';
(() => {
  const directory = document.querySelector('#directory');
  const input = directory.querySelector('input');
  const links = [...directory.querySelectorAll('a')];
  const menus = [...document.querySelectorAll('.mast')];

  function close(menu) {
    menu.classList.remove('open');
    menu.querySelector('.toggle').setAttribute('aria-expanded', 'false');
    menu.querySelectorAll('details').forEach(item => item.open = false);
  }
  function filter() {
    const query = input.value.toLocaleLowerCase('ru').trim().split(/\s+/);
    links.forEach(link => {
      const text = (link.textContent + ' ' + link.dataset.alias).toLocaleLowerCase('ru');
      link.hidden = !query.every(word => text.includes(word));
    });
    directory.querySelector('p').hidden = links.some(link => !link.hidden);
    directory.querySelector('#results').scrollTop = 0;
  }
  function choose() {
    menus.forEach(close);
    input.value = '';
    filter();
    directory.showModal();
  }
  input.addEventListener('input', filter);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      links.find(link => !link.hidden)?.click();
    }
  });
  directory.addEventListener('click', event => {
    const rect = directory.getBoundingClientRect();
    if (event.target.closest('a') || event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) directory.close();
  });
  document.querySelector('.skip').onclick = event => {
    event.preventDefault();
    choose();
  };

  menus.forEach(menu => {
    menu.querySelector('.choose').onclick = choose;
    const toggle = menu.querySelector('.toggle');
    toggle.onclick = () => {
      if (menu.classList.contains('open')) close(menu);
      else {
        menu.classList.add('open');
        toggle.setAttribute('aria-expanded','true');
      }
    };
    menu.querySelectorAll('details').forEach(item => {
      item.ontoggle = () => {
        if (item.open) menu.querySelectorAll('details').forEach(other => {
          if (other !== item) other.open = false;
        });
      };
    });
  });
  ['click','focusin'].forEach(type => document.addEventListener(type, event => {
    menus.forEach(menu => {
      if (!menu.contains(event.target) || (type === 'click' && event.target.closest('a'))) close(menu);
    });
  }));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || directory.open) return;
    const active = document.querySelector('.mast details[open]');
    const mobile = document.querySelector('.mast.open');
    if (active) {
      active.open = false;
      active.querySelector('summary').focus();
    } else if (mobile) {
      close(mobile);
      mobile.querySelector('.toggle').focus();
    }
  });
  matchMedia('(max-width:940px)').addEventListener('change', () => menus.forEach(close));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (!entry.isIntersecting) close(entry.target);
  });
  menus.forEach(menu => observer.observe(menu));
})();
