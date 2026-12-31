'use strict'
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
const paths = {
  right: 'M3 12h18m-8-8 8 8-8 8',
  left: 'M21 12H3m8-8-8 8 8 8',
  down: 'm5 9 7 7 7-7',
  up: 'M12 21V3m-8 8 8-8 8 8',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5',
  bookmark: 'M5 4q0-1.5 1.5-1.5h11Q19 2.5 19 4v17l-7-4.5L5 21Z',
  close: 'M5 5l14 14m0-14L5 19',
  menu: 'M2 5h20M2 12h20M2 19h20',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  calendar:
    'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M8 14h.1m3.9 0h.1m3.9 0h.1M8 17.5h.1m3.9 0h.1',
  out: 'M5 19 19 5M6 5h13v13',
  filter:
    'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  museum: 'M2 9h20L12 3 2 9ZM5 12v6m4.7-6v6m4.6-6v6m4.7-6v6M2 21h20',
  campus: 'm3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16',
  faculty: 'M9 2h6m-5 0v8L4 20q-.5 2 1 2h14q1.5 0 1-2l-6-10V2M7 15h10',
}
function icon(name) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[name] + '"/></svg>'
}
$$('[data-icon]').forEach((x) => (x.outerHTML = icon(x.dataset.icon)))
const byId = (id) => programs.find((x) => x.id === id)
const saved = new Set()
try {
  JSON.parse(localStorage.getItem('psu-visit-v1') || '[]')
    .filter(byId)
    .forEach((id) => saved.add(id))
} catch {}
const dialog = $('dialog'),
  content = $('#content'),
  filters = $('#filters')
let kind = 'all',
  limit = 6,
  slide = 0
function show(html) {
  content.innerHTML = html
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('#modalTitle').setAttribute('tabindex', '-1')
  $('#modalTitle').focus({ preventScroll: true })
}
dialog.addEventListener('click', (e) => {
  const r = dialog.getBoundingClientRect()
  if (
    e.target === dialog &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    dialog.close()
})
function updateSaved() {
  $('#badge').hidden = !saved.size
  $('#badge').textContent = saved.size
  $$('[data-save]').forEach((b) => {
    const active = saved.has(b.dataset.save)
    b.setAttribute('aria-pressed', active)
    const label = active ? 'Убрать из визита' : 'В мой визит'
    b.setAttribute('aria-label', label + ' — ' + byId(b.dataset.save).title)
    b.title = label
    if (b.querySelector('span')) b.querySelector('span').textContent = label
  })
}
const favorite = (x, details = false) =>
  '<button data-save="' +
  x.id +
  '" class="' +
  (details ? 'btn' : 'save') +
  '">' +
  icon('bookmark') +
  (details ? '<span></span>' : '') +
  '</button>'
function mini(x) {
  return (
    '<button class="mini" data-open="' +
    x.id +
    '"><img alt="" src="' +
    imageURL(x) +
    '"><span>' +
    x.title +
    '<span class="meta">' +
    (departments[x.dept] || kinds[x.kind]) +
    '</span></span>' +
    icon('right') +
    '</button>'
  )
}
function savedView() {
  show(
    '<div class="detail"><h2 id="modalTitle">Мой визит</h2><p class="note">Здесь хранятся закладки на этом устройстве. Добавление программы не бронирует место.</p>' +
      (saved.size
        ? [...saved].map((id) => mini(byId(id))).join('')
        : '<p>Нажмите на значок закладки в карточке, чтобы сохранить программу.</p>') +
      '<a class="btn red" href="#catalog">К экскурсиям и музеям ' +
      icon('right') +
      '</a></div>',
  )
}
function search() {
  show(
    '<div class="detail"><h2 id="modalTitle">Поиск по программам</h2><input id="searchBox" aria-label="Поиск по программам" type="search" placeholder="Например, минералы"><div id="found"></div></div>',
  )
  const input = $('#searchBox')
  input.oninput = () => {
    const norm = (s) => s.toLowerCase().replaceAll('ё', 'е')
    const hits = programs.filter((x) =>
      norm([x.title, x.desc, x.subject, kinds[x.kind], departments[x.dept]].join(' ')).includes(
        norm(input.value.trim()),
      ),
    )
    $('#found').innerHTML = hits.map(mini).join('') || '<p>Ничего не найдено. Попробуйте другое слово.</p>'
  }
  input.oninput()
  input.focus()
}
function meta(x) {
  if (x.kind === 'faculty') return departments[x.dept] + ' · ' + x.grade + '–11 классы'
  if (x.kind === 'campus') return x.minutes + ' мин · ' + (x.stops ? 'Самостоятельно' : 'С экскурсоводом')
  if (x.id === 'flora') return 'Без записи · Корпус 2'
  if (x.phone) return 'По записи · ' + (x.id === 'perm' ? 'Корпус 8' : 'Корпус 1')
  return departments[x.dept] || 'Общеуниверситетский музей'
}
function card(x, i) {
  return (
    '<article><button class="item" data-open="' +
    x.id +
    '"><span class="picture"><img ' +
    (i > 2 ? 'loading="lazy"' : '') +
    ' src="' +
    imageURL(x) +
    '" alt=""><span class="tag">' +
    icon(x.kind) +
    kinds[x.kind] +
    '</span></span><h3>' +
    x.title +
    icon('right') +
    '</h3><span class="meta">' +
    meta(x) +
    '</span></button>' +
    favorite(x) +
    '</article>'
  )
}
const field = filters.elements
for (let n = 1; n <= 11; n++) field.grade.add(new Option(n + ' класс', n))
for (const subject of [...new Set(programs.map((x) => x.subject))].sort())
  field.subject.add(new Option(subject, subject))
for (const [id, title] of Object.entries(departments)) field.faculty.add(new Option(title, id))
const audience = (x, a) => !a || a === 'pupil' || (x.kind !== 'faculty' && (a !== 'family' || x.grade <= 6))
function render() {
  const f = Object.fromEntries(new FormData(filters))
  $('[data-kind="tours"]').hidden = kind !== 'tours'
  $('[data-kind="museum"]').hidden = kind === 'tours'
  const list = programs.filter(
    (x) =>
      (kind === 'all' || x.kind === kind || (kind === 'tours' && x.kind !== 'museum')) &&
      audience(x, f.audience) &&
      (!f.grade || x.grade <= +f.grade) &&
      (!f.subject || f.subject === x.subject) &&
      (!f.faculty || f.faculty === x.dept),
  )
  const n = Object.values(f).filter(Boolean).length
  $('#filterCount').textContent = n ? ' (' + n + ')' : ''
  $('#results').textContent = 'Найдено программ — ' + list.length
  $$('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === kind))
  $('#cards').innerHTML =
    list.slice(0, limit).map(card).join('') ||
    '<div class="empty">С такими параметрами программ нет. Измените условия или посмотрите весь каталог.<button class="textlink" data-action="reset">Сбросить фильтры</button></div>'
  $('.more').hidden = list.length <= limit
  $('.more').innerHTML = 'Показать ещё ' + Math.min(6, list.length - limit) + ' ' + icon('down')
  updateSaved()
}
function toggleFilters(open) {
  filters.hidden = !open
  $('.filterBtn').setAttribute('aria-expanded', open)
}
function selectKind(k, reset = false) {
  kind = k
  limit = 6
  if (reset) filters.reset()
  render()
}
filters.onchange = () => {
  limit = 6
  render()
}
function menu(open) {
  $('#nav').classList.toggle('open', open)
  $('#menu').setAttribute('aria-expanded', open)
  $('#menu').innerHTML = icon(open ? 'close' : 'menu')
}
function navigate(hash) {
  menu(false)
  if (['#catalog', '#museums', '#tours', '#faculty', '#campus'].includes(hash)) {
    selectKind(
      { '#museums': 'museum', '#tours': 'tours', '#faculty': 'faculty', '#campus': 'campus' }[hash] || 'all',
      true,
    )
    toggleFilters(hash === '#catalog')
    $('#catalog').scrollIntoView()
  } else if (['#events', '#location', '#schools', '#top'].includes(hash)) $(hash).scrollIntoView()
}
function detail(id) {
  const x = byId(id),
    zoo = ['bugs', 'zoo'].includes(id)
  const url =
    '<a class="textlink" target="_blank" rel="noopener" href="' +
    x.link +
    '">' +
    (id === 'perm' ? 'Описание на Paleo-Tours' : 'Страница музея на сайте ПГНИУ') +
    ' ' +
    icon('out') +
    '</a>'
  let text =
    '<img class="cover" src="' +
    imageURL(x) +
    '" alt=""><div class="detail"><small>' +
    kinds[x.kind] +
    (x.dept ? ' · ' + departments[x.dept] : '') +
    '</small><h2 id="modalTitle">' +
    x.title +
    '</h2><p>' +
    x.desc +
    '</p>'
  if (x.stops) text += '<ol>' + x.stops.map((s) => '<li>' + s + '</li>').join('') + '</ol>'
  if (x.kind === 'museum') {
    text += '<h3>Как посетить</h3><p>' + x.hours + '</p>'
    if (x.address)
      text +=
        '<p><a target="_blank" rel="noopener" href="https://yandex.ru/maps/50/perm/?text=' +
        encodeURIComponent('Пермь, ' + x.address.split(', корпус')[0]) +
        '">' +
        x.address +
        '</a></p>'
    const phone = x.phone || '239-64-35'
    text +=
      '<p>' +
      (x.phone ? 'Телефон музея' : 'Справочная университета') +
      '<br><a href="tel:+7342' +
      phone.replaceAll('-', '') +
      '">+7 (342) ' +
      phone +
      '</a></p>'
    if (zoo)
      text +=
        '<p class="note">Запись на сайте зоомузеев. Можно объединить оба музея. Список группы предоставляют минимум за три рабочих дня. Для детей до 12 лет нужны двое взрослых. Группы более 15 человек обычно делят.</p>'
    text += url
    if (x.id === 'history')
      text +=
        '<a href="https://vk.com/museumpsu" class="textlink" rel="noopener" target="_blank">Музей во ВКонтакте</a>'
    if (x.id === 'flora')
      text +=
        '<a href="https://sweetgum.nybg.org/science/ih/herbarium-details/?irn=126787" class="textlink" rel="noopener" target="_blank">Гербарий в Index Herbariorum</a>'
  } else {
    text +=
      '<p><b>' +
      x.minutes +
      ' мин</b>' +
      (x.max ? ' · до ' + x.max + ' человек · с ' + x.grade + ' класса' : '') +
      '</p>' +
      (x.dept
        ? '<a class="textlink" href="' + x.dept + '.html">О подразделении ' + icon('right') + '</a>'
        : '<p>Начало маршрута — ' + campusAddress + '</p>') +
      '<p class="note">Пример программы. Дата, стоимость и условия посещения требуют согласования с университетом.</p>'
  }
  if (x.kind !== 'museum' && !x.stops) {
    const next = events.find((e) => e.x === x)
    if (next)
      text +=
        '<button class="textlink" data-event="' +
        next.i +
        '">Ближайший сеанс (демо) · ' +
        longDate(next.date) +
        '</button>'
  }
  let action = ''
  if (zoo)
    action =
      '<a href="https://zm.psu.ru/" target="_blank" rel="noopener" class="btn red">Запись в зоомузеи ' +
      icon('out') +
      '</a>'
  else if (x.kind !== 'museum' && !x.stops)
    action =
      '<button class="btn red" data-request="' + x.id + '">Запросить дату ' + icon('right') + '</button>'
  else action = '<a href="#location" class="btn red">Как добраться ' + icon('pin') + '</a>'
  show(text + '<div class="actions">' + action + favorite(x, true) + '</div></div>')
  updateSaved()
}
// Для демонстрации календаря используем календарные даты в часовом поясе Перми.
const locale = 'ru-RU'
const now = new Date(Date.now() + 5 * 3600000)
const today = new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
const plus = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)
const dateKey = (d) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
const longDate = (d) => d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
let monthOffset = 0,
  day = ''
const events = []
for (let i = 0; i < 42; i++) {
  const [title, type, people, program, time, seats] = agenda[i % agenda.length]
  let date = plus(today, 2 + 3 * i)
  if (date.getDay() === 0) date = plus(date, 1)
  if (date.getDay() === 6 && byId(program).kind === 'museum') date = plus(date, -1)
  events.push({ i, title, type, people, x: byId(program), time, seats, date })
}
const firstMonth = events[0].date.getMonth() === today.getMonth() ? 0 : 1
monthOffset = firstMonth
const type = $('#eventType'),
  age = $('#eventAge')
for (const a of new Set(agenda.map((e) => e[1]))) type.add(new Option(a, a))
function calendar() {
  const date = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1)
  const caption = date.toLocaleDateString(locale, { month: 'long', year: 'numeric' })
  let block =
    '<div class="monthHead"><button data-month="-1" aria-label="Предыдущий месяц" ' +
    (monthOffset === firstMonth ? 'disabled' : '') +
    '>' +
    icon('left') +
    '</button>' +
    caption[0].toUpperCase() +
    caption.slice(1) +
    '<button data-month="1" aria-label="Следующий месяц" ' +
    (monthOffset === firstMonth + 3 ? 'disabled' : '') +
    '>' +
    icon('right') +
    '</button></div><div class="week">'
  block +=
    ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => '<span>' + d + '</span>').join('') +
    '<div></div>'.repeat((date.getDay() + 6) % 7)
  const matched = events.filter(
    (e) => (!type.value || e.type === type.value) && (!age.value || e.people === age.value),
  )
  const days = new Set(matched.map((e) => dateKey(e.date)))
  for (let i = 1; i <= new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate(); i++) {
    const d = plus(date, i - 1),
      k = dateKey(d)
    block +=
      '<button data-day="' +
      k +
      '" class="' +
      (k === day ? 'chosen' : '') +
      '" aria-pressed="' +
      (k === day) +
      '" aria-label="' +
      longDate(d) +
      '" ' +
      (days.has(k) ? '' : 'disabled') +
      '>' +
      i +
      '</button>'
  }
  $('#month').innerHTML = block + '</div>'
  const list = matched.filter((e) => (day ? dateKey(e.date) === day : e.date >= date)).slice(0, 5)
  $('#eventlist').innerHTML =
    list
      .map(
        (e) =>
          '<button class="event" data-event="' +
          e.i +
          '"><time>' +
          e.date.toLocaleDateString(locale, { day: 'numeric', month: 'short' }) +
          '<span class="meta">' +
          e.time +
          '</span></time><span><strong>' +
          e.title +
          '</strong><span class="meta">' +
          [e.type, e.people, e.seats ? 'По записи' : 'Свободный вход'].join(' · ') +
          '</span></span>' +
          icon('out') +
          '</button>',
      )
      .join('') || '<p class="empty">Подходящих событий нет. Измените фильтры или выберите все даты.</p>'
}
type.onchange = age.onchange = () => {
  day = ''
  calendar()
}
function eventPage(e) {
  const x = e.x
  show(
    '<div class="detail"><small>Демо · ' +
      e.type +
      '</small><h2 id="modalTitle">' +
      e.title +
      '</h2><p>' +
      longDate(e.date) +
      ' в ' +
      e.time +
      ' по Перми · ' +
      e.people +
      '</p><p>' +
      x.desc +
      '</p><p>' +
      x.title +
      '<br>' +
      (x.address || departments[x.dept] || 'Место встречи уточняется') +
      '</p><p class="note">Пример события. ' +
      (e.seats
        ? 'Бесплатно, мест для записи — ' + e.seats + '.'
        : 'Свободный вход на выставку. Уточните условия прохода в корпус.') +
      ' Реальная регистрация не ведётся.</p><div class="actions">' +
      (e.seats
        ? '<button class="btn red" data-book="' + e.i + '">Записаться ' + icon('right') + '</button>'
        : '<a class="btn red" href="#location">Как добраться</a>') +
      '<button class="btn" data-open="' +
      x.id +
      '">О программе</button></div></div>',
  )
}
function booking(x, e) {
  const title = e ? e.title : x.title
  const group = !e
  show(
    '<div class="detail"><small>Демонстрационная ' +
      (group ? 'заявка' : 'регистрация') +
      '</small><h2 id="modalTitle">' +
      title +
      '</h2><p class="note">Форма работает только в этом окне. Не вводите реальные персональные данные. Места не бронируются.</p><form id="request"><div class="fields">' +
      (group
        ? '<label>Желаемая дата<input name="day" type="date" min="' +
          dateKey(plus(today, 1)) +
          '" required></label><label>Время по Перми<select name="time"><option>10:00</option><option>12:00</option><option>14:00</option></select></label><label class="full">Школа и класс или название группы<input name="group" placeholder="Например, 9-й класс" required maxlength="90" pattern=".*\\S.*"></label>'
        : '<p class="full">' + longDate(e.date) + ' в ' + e.time + ' по Перми</p>') +
      '<label>Участники, до ' +
      (e?.seats || x.max) +
      ' чел.<input name="count" type="number" min="1" max="' +
      (e?.seats || x.max) +
      '" value="1" required></label><label>Электронная почта<input type="email" placeholder="guest@example.org" required autocomplete="off"></label>' +
      (x.kind === 'faculty' && group
        ? '<label class="full">Дополнить визит<select name="extra"><option value="">Только факультет</option>' +
          [walks[0], ...museums].map((m) => '<option>' + m.title + '</option>').join('') +
          '</select></label>'
        : '') +
      '</div><div class="actions"><button type="submit" class="btn red">Проверить заявку ' +
      icon('right') +
      '</button><button type="button" class="btn" ' +
      (group ? 'data-open="' + x.id + '"' : 'data-event="' + e.i + '"') +
      '>Назад</button></div></form></div>',
  )
  $('#request').onsubmit = (ev) => {
    ev.preventDefault()
    const f = new FormData(ev.target)
    const date = group ? longDate(new Date(f.get('day') + 'T12:00:00')) : longDate(e.date)
    show(
      '<div class="detail"><small>Демонстрация</small><h2 id="modalTitle">Заявка заполнена</h2><p>' +
        title +
        (f.get('extra') ? ' и ' + f.get('extra') : '') +
        '</p><p>' +
        date +
        ' в ' +
        (e?.time || f.get('time')) +
        ' · Участников — ' +
        Number(f.get('count')) +
        '</p><p class="note">Заявка не отправлена. ' +
        (group
          ? 'При реальной записи координатор согласует дату с подразделениями и пришлёт ответ.'
          : 'При реальной регистрации вы получите письмо с подтверждением и адресом встречи.') +
        '</p><button class="btn red" data-action="close">Готово</button></div>',
    )
  }
}
const actions = {
  search,
  saved: savedView,
  menu: () => menu(!$('#nav').classList.contains('open')),
  close: () => dialog.close(),
  more: () => {
    const old = limit
    limit += 6
    render()
    $$('.item')[old]?.focus({ preventScroll: true })
  },
  reset: () => selectKind('all', true),
  filter: () => toggleFilters(filters.hidden),
  school: () => {
    selectKind('faculty', true)
    field.audience.value = 'pupil'
    toggleFilters(true)
    render()
    $('#catalog').scrollIntoView()
  },
  clearDate: () => {
    monthOffset = firstMonth
    day = ''
    type.value = age.value = ''
    calendar()
  },
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') menu(false)
})
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[href^="#"]')
  if (a) {
    ev.preventDefault()
    if (dialog.open) dialog.close()
    const hash = a.getAttribute('href')
    if (location.hash !== hash) history.pushState(null, '', hash)
    navigate(hash)
    return
  }
  const b = ev.target.closest('button')
  if (!ev.target.closest('#nav,#menu')) menu(false)
  if (!b || b.disabled) return
  const d = b.dataset
  if (d.action) actions[d.action]()
  if (d.step) {
    const images = $$('.slides img')
    slide = (slide + Number(d.step) + images.length) % images.length
    images.forEach((img, i) => {
      img.classList.toggle('active', i === slide)
      img.setAttribute('aria-hidden', i !== slide)
    })
    $('#current').textContent = '0' + (slide + 1)
    $('.track').style.setProperty('--offset', slide * 100 + '%')
  }
  if (d.kind) {
    selectKind(d.kind)
    const target = {
      all: '#catalog',
      campus: '#campus',
      museum: '#museums',
      faculty: '#faculty',
      tours: '#tours',
    }[kind]
    if (location.hash !== target) history.replaceState(null, '', target)
  }
  if (d.save) {
    if (saved.has(d.save)) saved.delete(d.save)
    else saved.add(d.save)
    try {
      localStorage.setItem('psu-visit-v1', JSON.stringify([...saved]))
    } catch {}
    updateSaved()
  }
  if (d.open) detail(d.open)
  if (d.month) {
    monthOffset += Number(d.month)
    day = ''
    calendar()
  }
  if (d.day) {
    day = day === d.day ? '' : d.day
    calendar()
  }
  if (d.event) eventPage(events[d.event])
  if (d.book) booking(events[d.book].x, events[d.book])
  if (d.request) booking(byId(d.request))
})
window.addEventListener('popstate', () => navigate(location.hash || '#top'))
render()
calendar()
if (location.hash) navigate(location.hash)
