/* BEKNAZAURUS — шаблоны страниц и логика. Контент — в content.js */

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- язык интерфейса ---------- */
let lang = 'ru';
const UI = {
  ru: { 'nav.stories': 'Истории', 'nav.travel': 'Путешествия', 'nav.about': 'О нас', 'ui.search': 'Поиск',
        'snd.lbl': 'Музыка', 'snd.hint': 'Нажмите — включится музыка', 'f.all': 'Все', 'ui.soon': 'Скоро',
        'ui.allstories': 'Все истории', 'ui.back': 'Все истории', 'ui.more': 'Узнать больше', 'ui.open': 'Открыть',
        'ui.empty': 'В этой теме пока нет историй.', 'ui.noresults': 'Ничего не найдено', 'acct.login': 'Войти', 'acct.account': 'Кабинет', 'acct.admin': 'Админ', 'ui.next': 'Дальше',
        'about.author': 'Об авторе', 'about.project': 'О проекте', 'about.works': 'Работы', 'about.services': 'Услуги', 'about.partner': 'Партнёрство',
        'foot.contacts': 'Контакты', 'foot.write': 'Напишите мне' },
  en: { 'nav.stories': 'Stories', 'nav.travel': 'Journeys', 'nav.about': 'About', 'ui.search': 'Search',
        'snd.lbl': 'Music', 'snd.hint': 'Tap to play music', 'f.all': 'All', 'ui.soon': 'Soon',
        'ui.allstories': 'All stories', 'ui.back': 'All stories', 'ui.more': 'Learn more', 'ui.open': 'Open',
        'ui.empty': 'No stories in this topic yet.', 'ui.noresults': 'Nothing found', 'acct.login': 'Sign in', 'acct.account': 'Account', 'acct.admin': 'Admin', 'ui.next': 'Next',
        'about.author': 'Author', 'about.project': 'Project', 'about.works': 'Works', 'about.services': 'Services', 'about.partner': 'Partnership',
        'foot.contacts': 'Contacts', 'foot.write': 'Write to me' },
  ky: { 'nav.stories': 'Окуялар', 'nav.travel': 'Саякаттар', 'nav.about': 'Биз жөнүндө', 'ui.search': 'Издөө',
        'snd.lbl': 'Музыка', 'snd.hint': 'Музыканы угуу үчүн басыңыз', 'f.all': 'Баары', 'ui.soon': 'Жакында',
        'ui.allstories': 'Бардык окуялар', 'ui.back': 'Бардык окуялар', 'ui.more': 'Кененирээк', 'ui.open': 'Ачуу',
        'ui.empty': 'Бул темада азырынча окуя жок.', 'ui.noresults': 'Эч нерсе табылган жок', 'acct.login': 'Кирүү', 'acct.account': 'Кабинет', 'acct.admin': 'Админ', 'ui.next': 'Андан ары',
        'about.author': 'Автор жөнүндө', 'about.project': 'Долбоор жөнүндө', 'about.works': 'Иштер', 'about.services': 'Кызматтар', 'about.partner': 'Өнөктөштүк',
        'foot.contacts': 'Байланыш', 'foot.write': 'Мага жазыңыз' }
};
const t = k => (UI[lang] && UI[lang][k]) || UI.ru[k] || k;
const catName = id => { const c = CATEGORIES.find(c => c[0] === id); return c ? c[{ ru: 1, en: 2, ky: 3 }[lang]] : id; };

/* ---------- данные ---------- */
const published = list => list.filter(x => x.status === 'published');
const story = slug => STORIES.find(s => s.slug === slug && s.status !== 'draft');
const trip = slug => TRAVEL.find(x => x.slug === slug);
const work = slug => WORKS.find(x => x.slug === slug && x.status === 'published');

/* ---------- медиа с заглушкой ---------- */
// Если файла нет — показываем заглушку с подписью, какой файл положить.
// Фото из media/img хранятся в трёх размерах: name-sm (1200px), name-md (2400px) и name (оригинал).
// Браузер сам выбирает нужный под экран; в увеличенном просмотре всегда открывается оригинал.
function imgSet(src) {
  const m = /media\/img\/([\w-]+?)(-sm|-md)?\.jpg$/.exec(src || '');
  const dm = m && typeof IMGDIMS !== 'undefined' && IMGDIMS[m[1]];
  if (!dm) return null;
  const base = 'media/img/' + m[1], w = dm[0], h = dm[1];
  const at = L => w >= h ? Math.min(L, w) : Math.round(Math.min(L, h) * w / h);
  return { full: base + '.jpg', srcset: base + '-sm.jpg ' + at(1200) + 'w, ' + base + '-md.jpg ' + at(2400) + 'w, ' + base + '.jpg ' + w + 'w' };
}
function imgTag(src, opt) {
  opt = opt || {};
  const set = imgSet(src);
  const sizes = opt.sizes || (/\b(bg|mv)\b/.test(opt.cls || '') ? '100vw' : '(max-width:700px) 50vw, 25vw');
  return '<img src="' + esc(src) + '"' + (set ? ' srcset="' + set.srcset + '" sizes="' + sizes + '"' : '') +
    (opt.fallback ? ' data-fb="' + esc(opt.fallback) + '"' : '') +
    ' alt="' + esc(opt.alt || '') + '"' + (opt.eager ? '' : ' loading="lazy"') + ' decoding="async"' +
    (opt.zoom ? ' data-zoom data-full="' + esc(set ? set.full : src) + '"' : '') + '>';
}
function fig(src, opt) {
  opt = opt || {};
  const label = opt.label || (src || '').split('/').slice(-3).join('/');
  return '<figure class="ph ' + (opt.cls || '') + '" data-label="' + esc(label) + '"' + (opt.style ? ' style="' + opt.style + '"' : '') + '>' +
    (src ? imgTag(src, opt) : '') + '</figure>';
}
document.addEventListener('error', e => {
  const el = e.target;
  if (el.tagName !== 'IMG') return;
  if (el.dataset.fb) { el.src = el.dataset.fb; delete el.dataset.fb; return; }
  const f = el.closest('figure.ph'); if (f) { f.classList.add('missing'); el.remove(); }
}, true);
// если картинка ещё не загрузилась к моменту рендера, но уже упала
function checkBroken() {
  $$('figure.ph img').forEach(img => { if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) img.dispatchEvent(new Event('error')); });
}

/* ---------- карточка истории ---------- */
function card(s, opt) {
  opt = opt || {};
  const soon = s.status === 'soon';
  const media = s.cover && s.cover.video
    ? '<figure class="ph"><video class="mv" muted loop playsinline preload="none" poster="' + esc(s.cover.img) + '" data-src="' + esc(s.cover.video) + '"></video></figure>'
    : fig(coverFor(s, 'v'), { fallback: s.cover && s.cover.fallback, label: s.title, alt: s.title, sizes: '(max-width:480px) 50vw, (max-width:960px) 25vw, 15vw' });
  const meta = s.tag ? s.tag : s.cats.map(catName).join(' · ') + (s.place && !opt.noPlace ? ' · ' + s.place : '');
  const inner = '<div class="poster">' + media +
    '<span class="fmt">' + esc(soon ? t('ui.soon') : s.type) + '</span>' +
    (opt.num ? '<span class="num">' + opt.num + '</span>' : '') + '</div>' +
    '<div class="cap"><h3>' + esc(s.title) + '</h3><p>' + esc(s.excerpt) + '</p><p class="meta">' + esc(meta) + '</p></div>';
  return soon
    ? '<div class="card soon" aria-label="' + esc(s.title) + ' — ' + t('ui.soon') + '">' + inner + '</div>'
    : '<a class="card" href="#/stories/' + s.slug + '">' + inner + '</a>';
}

/* видео в карточках играет, только когда карточка на экране */
const cardObs = new IntersectionObserver(es => es.forEach(en => {
  const v = $('video', en.target); if (!v) return;
  if (en.isIntersecting) { if (!v.src) v.src = v.dataset.src; const p = v.play(); if (p && p.catch) p.catch(() => {}); }
  else v.pause();
}), { threshold: .5 });
const watchCards = () => $$('.card').forEach(c => cardObs.observe(c));
const vidObs = new IntersectionObserver(es => es.forEach(en => {
  const v = en.target;
  if (en.isIntersecting) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
}), { threshold: .2 });
function prepVideos() {
  $$('video[data-inview]').forEach(v => vidObs.observe(v));
  $$('video[data-rate]').forEach(v => { const r = +v.dataset.rate; const set = () => { v.defaultPlaybackRate = r; v.playbackRate = r; }; set(); v.addEventListener('loadedmetadata', set); v.addEventListener('play', set); });
}

/* ---------- общие блоки: живой коллаж и карусель фото ---------- */
// коллаж «Мои работы»: каждая плитка — короткое зацикленное видео
const COLLAGE = [
  ['m1', '#/stories/nomad-games', 'c-horse', 'Всадница на коне в горной долине'],
  ['m2', '#/stories/tolkundanyp', 'c-felt', 'Руки создают войлочный узор'],
  ['m3', '#/stories/kaibar', 'c-qaibar', 'Музыканты Qaibar'],
  ['m4', '#/stories/avletim', 'c-field', 'Дорога через поля Аксы'],
  ['m5', '#/stories/light-silence', 'c-mosque', 'Мечеть: свет и арки'],
  ['m6', '#/stories/frunze-ensemble', 'c-frunze', 'Ансамбль играет вместе']];
function collageHtml(cls) {
  return '<div class="' + cls + '">' + COLLAGE.map(c =>
    '<a class="' + c[0] + '" href="' + c[1] + '"><video muted loop playsinline preload="metadata" data-inview poster="' + PIC(c[2]) + '" src="' + VID(c[2]) + '" aria-label="' + esc(c[3]) + '"></video></a>').join('') + '</div>';
}
// карусель: видно 3–4 фото, остальные листаются кнопками, мышью или пальцем
function carousel(list, alt) {
  return '<div class="car"><button type="button" class="car-btn prev" aria-label="Назад">‹</button><div class="car-track">' +
    list.map(n => '<figure class="car-item">' + imgTag(n.indexOf('/') > -1 ? n : PIC(IMGDIMS[n] ? n + '-sm' : n), { zoom: true, alt: alt || '', sizes: '(max-width:600px) 70vw, (max-width:900px) 33vw, 25vw' }) + '</figure>').join('') +
    '</div><button type="button" class="car-btn next" aria-label="Вперёд">›</button></div>';
}
document.addEventListener('click', e => {
  const b = e.target.closest('.car-btn'); if (!b) return;
  const tr = b.parentNode.querySelector('.car-track');
  tr.scrollBy({ left: (b.classList.contains('next') ? 1 : -1) * tr.clientWidth * 0.8, behavior: 'smooth' });
});
// перетаскивание мышью
let drag = null;
document.addEventListener('pointerdown', e => {
  const tr = e.target.closest('.car-track'); if (!tr || e.pointerType !== 'mouse') return;
  drag = { tr, x: e.clientX, left: tr.scrollLeft, moved: false }; tr.classList.add('dragging');
});
document.addEventListener('pointermove', e => {
  if (!drag) return; const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 4) drag.moved = true;
  drag.tr.scrollLeft = drag.left - dx;
});
document.addEventListener('pointerup', () => { if (!drag) return; drag.tr.classList.remove('dragging'); const m = drag.moved; setTimeout(() => { drag = null; }, 0); if (m) window.__carDragged = Date.now(); });
document.addEventListener('click', e => { if (window.__carDragged && Date.now() - window.__carDragged < 80 && e.target.closest('.car-track')) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ====================================================================
   ГЛАВНАЯ
   ==================================================================== */
function pageHome() {
  const H = L('home');
  const fresh = ['sezim', 'kaibar', 'nomad-games'].map(story).filter(x => x && x.status === 'published');
  const feat = story('avletim');
  return '' +
  /* 1. Первый экран — видео (замедленное) */
  '<section class="fh fh-hero">' +
    '<video class="fh-bg" autoplay muted loop playsinline preload="auto" data-rate="0.7" poster="' + PIC('hero-poster') + '" aria-label="Девушка в белом платье бежит по зелёному склону">' +
      '<source src="' + VID('hero-1080') + '" type="video/mp4" media="(max-width: 900px)"><source src="' + VID('hero') + '" type="video/mp4"></video>' +
    '<div class="fh-hero-txt">' +
      '<h1 class="fh-t78">BEKNAZAURUS</h1>' +
      '<p class="fh-sub35">' + H.heroSub + '</p>' +
    '</div>' +
  '</section>' +

  /* 2. Коллаж — мои работы (видео) */
  '<section class="fh fh-collage">' +
    '<div class="fh-top">' +
      '<h2 class="fh-t47 c-gold">BEKNAZAURUS</h2>' +
      '<p class="fh-p22 fh-col-p">' + H.collage + '</p>' +
    '</div>' +
    collageHtml('fh-mosaic') +
  '</section>' +

  /* 3. Об авторе */
  '<section class="fh fh-author">' +
    fig(PIC('author-lake'), { cls: 'fh-img', alt: 'Бекназар у озера', sizes: '100vw' }) +
    '<a class="fh-top" href="#/about/author">' +
      '<h2 class="fh-t40 c-green">' + H.meTitle + '</h2>' +
      '<p class="fh-p22 fh-bold c-orange">' + H.meText + '</p>' +
    '</a>' +
  '</section>' +

  /* 4. Авторское медиа */
  '<section class="fh fh-media">' +
    fig(PIC('beach'), { cls: 'fh-img', alt: 'Мама и ребёнок на берегу на закате', sizes: '100vw' }) +
    '<div class="fh-top">' +
      '<h2 class="fh-t63 c-brown">BEKNAZAURUS</h2>' +
      '<p class="fh-sub34 c-green">' + H.mediaSub + '</p>' +
      '<p class="fh-p22 fh-media-p">' + H.mediaText + '</p>' +
    '</div>' +
    '<p class="fh-foot">' + H.mediaFoot + '</p>' +
  '</section>' +

  /* 5. Истории — бирюзовая бухта и ролик «Авлетим» */
  '<section class="fh fh-stories">' +
    fig(PIC('bay2-md'), { cls: 'fh-img', alt: 'Бирюзовая бухта Иссык-Куля сверху', sizes: '100vw' }) +
    '<div class="fh-top">' +
      '<h2 class="fh-t63 c-yellow">' + H.storiesTitle + '</h2>' +
      '<p class="fh-tag">' + H.storiesTag + '</p>' +
      '<p class="fh-upper">' + H.storiesText + '</p>' +
    '</div>' +
    (feat ? '<a class="fh-feat" href="#/stories/' + feat.slug + '">' +
      '<video muted loop playsinline preload="metadata" data-inview poster="' + PIC('avletim-feature') + '" src="' + VID('avletim-feature') + '"></video>' +
      '<span class="fh-feat-label">' + H.featLabel + '</span>' +
      '<span class="fh-feat-cap"><b>' + esc(feat.title) + '</b>' + esc(feat.excerpt) + '</span></a>' : '') +
  '</section>' +

  /* 6. Новые истории */
  '<section class="fh-cards">' +
    '<div class="wrap">' +
      '<div class="fh-cards-head"><h2 class="fh-t47">' + H.newStories + '</h2><a class="pill-link" href="#/stories">' + t('ui.allstories') + ' →</a></div>' +
      '<div class="cards fh-three">' + fresh.map(s => card(s)).join('') + '</div>' +
    '</div>' +
  '</section>' +

  travelCta();
}

/* 7. Путешествия */
function travelCta() {
  const H = L('home');
  return '<section class="fh fh-cta">' + fig(PIC('sunset-v'), { cls: 'fh-img', alt: '', sizes: '100vw' }) +
    '<div class="fh-cta-in">' +
      '<div class="fh-cta-txt">' +
        '<p class="fh-cta-label">' + H.travelLabel + '</p>' +
        '<h2 class="fh-cta-t">' + H.travelTitle + '</h2>' +
        '<p class="fh-cta-p">' + H.travelText + '</p>' +
        '<p class="fh-cta-routes">' + H.travelRoutes + '</p>' +
        '<a class="pill-link pay" href="#/travel">' + H.travelBtn + ' →</a>' +
      '</div>' +
      '<a class="fh-cta-card" href="#/travel">' + fig(PIC('water-sm'), { alt: 'Человек входит в озеро на закате', sizes: '34vw' }) +
        '<span class="tc-btn">' + t('nav.travel') + ' →</span></a>' +
    '</div>' +
  '</section>';
}

/* ====================================================================
   ИСТОРИИ — каталог
   ==================================================================== */
let filter = 'all';
function pageStories() {
  const H = L('home');
  return '' +
  '<section class="page-hero ph-stories">' +
    fig(PIC('bay2'), { cls: 'bg', eager: true, alt: 'Бирюзовая бухта Иссык-Куля сверху' }) +
    '<div class="ph-txt">' +
      '<h1 class="display c-yellow">' + H.storiesTitle + '</h1>' +
      '<p class="fh-tag">' + H.storiesTag + '</p>' +
      '<p class="fh-upper">' + H.storiesText + '</p>' +
    '</div>' +
  '</section>' +
  '<section class="catalog">' +
    '<div class="chips" id="chips" role="tablist">' + chips() + '</div>' +
    '<div class="wrap"><div class="cards" id="grid"></div></div>' +
  '</section>';
}

function chips() {
  return [['all', t('f.all')]].concat(CATEGORIES.map(c => [c[0], catName(c[0])]))
    .map(f => '<button class="chip' + (f[0] === filter ? ' active' : '') + '" role="tab" aria-selected="' + (f[0] === filter) + '" data-f="' + f[0] + '">' + esc(f[1]) + '</button>').join('');
}
function renderGrid() {
  const list = published(STORIES).filter(s => filter === 'all' || s.cats.includes(filter));
  $('#grid').innerHTML = list.length ? list.map(s => card(s)).join('') : '<p class="empty">' + t('ui.empty') + '</p>';
  watchCards(); checkBroken();
}

/* ====================================================================
   ИСТОРИЯ — гибкий шаблон из блоков
   ==================================================================== */
const ytEmbed = (id, bg) => 'https://www.youtube-nocookie.com/embed/' + id +
  (bg ? '?autoplay=1&mute=1&loop=1&playlist=' + id + '&controls=0&modestbranding=1&playsinline=1&rel=0&disablekb=1&iv_load_policy=3'
      : '?autoplay=1&rel=0&modestbranding=1&playsinline=1');

const BLOCKS = {
  'hero-film': b =>
    '<section class="b-herofilm">' +
      '<div class="yt-bg"><img src="' + esc(b.poster) + '" alt="">' +
        (b.video ? '<video autoplay muted loop playsinline poster="' + esc(b.poster) + '" src="' + esc(b.video) + '" aria-hidden="true"></video>'
          : '<iframe src="' + ytEmbed(b.youtube, true) + '" title="Трейлер" allow="autoplay; encrypted-media" tabindex="-1" aria-hidden="true"></iframe>') + '</div>' +
      '<div class="hf-txt">' +
        '<h1 class="display huge">' + b.title + '</h1>' +
        '<p class="by">' + esc(b.by) + '</p>' +
        '<p class="meta">' + esc(b.meta) + '</p>' +
        '<p class="line">' + esc(b.line) + '</p>' +
      '</div>' +
    '</section>',

  'hero': (b, s) =>
    '<section class="b-hero' + (b.vertical ? ' vert' : '') + '">' +
      (b.video ? '<video class="mv" muted loop autoplay playsinline poster="' + esc(b.img) + '" src="' + esc(b.video) + '"></video>' : fig(b.img, { cls: 'mv', eager: true, alt: s.title })) +
      '<div class="in"><p class="eyebrow">' + esc(s.cats.map(catName).join(' · ') + ' · ' + s.type) + '</p><h1 class="display">' + esc(s.title) + '</h1>' +
      (s.place ? '<p class="meta">' + esc(s.place) + '</p>' : '') + '</div>' +
    '</section>',

  'poster': b =>
    '<section class="b-poster"><div class="wrap two">' +
      '<div class="pt-txt rv"><h2 class="display">' + b.title + '</h2><p class="lead">' + esc(b.text) + '</p>' +
        '<ul class="facts">' + b.facts.map(f => Array.isArray(f) ? '<li><span>' + esc(f[0]) + '</span>' + esc(f[1]) + '</li>' : '<li>' + esc(f) + '</li>').join('') + '</ul></div>' +
      '<div class="pt-img rv">' + fig(b.img, { cls: 'poster-fig', alt: 'Официальный постер', zoom: true }) + '<p class="caption">' + esc(b.caption) + '</p></div>' +
    '</div></section>',

  'text': b =>
    '<section class="b-text"><div class="narrow">' +
      (b.title ? '<h2 class="display md rv">' + esc(b.title) + '</h2>' : '') +
      b.paras.map(p => '<p class="rv">' + p + '</p>').join('') +
      (b.draft ? '<p class="draft">Черновик: полный текст автор добавит позже.</p>' : '') +
    '</div>' +
    (b.quote ? '<blockquote class="hl rv">' + b.quote + '</blockquote>' : '') +
    '</section>',

  'portrait': b =>
    '<section class="b-portrait">' + fig(b.img, { cls: 'bg', alt: b.name }) +
      '<div class="pr-txt rv"><h2 class="display">' + esc(b.name) + '</h2><p class="role">' + esc(b.role) + '</p>' +
      '<p>' + esc(b.text) + '</p><p class="handle">' + esc(b.handle) + '</p></div>' +
    '</section>',

  'note': b =>
    '<section class="b-note"><div class="narrow">' +
      '<p class="label rv">' + esc(b.label) + '</p><h2 class="display md rv">' + esc(b.title) + '</h2>' +
      b.paras.map(p => '<p class="rv">' + p + '</p>').join('') +
    '</div></section>',

  'quote': b =>
    '<section class="b-quote' + (b.dark ? ' dark' : '') + '">' +
      (b.img ? fig(b.img, { cls: 'q-img', alt: '' }) : '') +
      '<blockquote class="rv">' + b.text + '</blockquote>' +
    '</section>',

  'gallery': b =>
    '<section class="b-gallery">' +
      '<div class="narrow"><p class="label">' + esc(b.label) + '</p><h2 class="display md">' + esc(b.title) + '</h2></div>' +
      '<div class="ed">' + b.items.map(it => it.s === 'pair'
        ? '<div class="ed-pair rv">' + it.f.map(f => fig(b.dir + f, { zoom: true })).join('') + '</div>'
        : '<div class="ed-' + it.s + ' rv">' + fig(b.dir + it.f, { zoom: true }) + '</div>').join('') + '</div>' +
    '</section>',

  'photos': b =>
    '<section class="b-photos"><div class="gal">' +
      b.items.map(n => imgTag(n.indexOf('/') > -1 ? n : PIC(n + '-sm'), { zoom: true, sizes: '(max-width:700px) 100vw, 33vw' })).join('') +
    '</div></section>',

  'film': b =>
    '<section class="b-film"><div class="wrap">' +
      '<h2 class="display md">' + esc(b.title) + '</h2>' +
      '<button class="yt-facade" data-yt="' + b.youtube + '" aria-label="Смотреть: ' + esc(b.name) + '">' +
        '<img src="' + esc(b.poster || YT(b.youtube)) + '" alt="" loading="lazy"><span class="play">▶ Play</span><span class="fname">' + esc(b.name) + '</span></button>' +
      '<div class="film-row"><p class="meta">' + esc(b.meta) + '</p>' +
      '<a class="pill-link light" href="https://www.youtube.com/watch?v=' + b.youtube + '" target="_blank" rel="noopener">' + esc(b.button) + ' →</a></div>' +
    '</div></section>',

  'player': b =>
    '<section class="b-player"><div class="wrap">' +
      '<video controls playsinline preload="' + (b.poster ? 'none' : 'metadata') + '" poster="' + esc(b.poster) + '" src="' + esc(b.src) + '"' + (b.vertical ? ' class="vert"' : '') + '></video>' +
      '<p class="caption">' + (b.caption ? esc(b.caption) + ' · ' : '') + 'Музыка сайта на время просмотра приглушится.</p>' +
    '</div></section>',

  'credits': b =>
    '<section class="b-credits' + (b.compact ? ' compact' : '') + '"><div class="narrow">' +
      '<h2 class="display md">' + esc(b.title) + '</h2><p class="label">' + esc(b.sub) + '</p>' +
      '<dl>' + b.rows.map(r => '<div><dt>' + esc(r[0]) + '</dt><dd>' + r[1].map(n => esc(n).replace(/(@[\w.]+)/g, '<span class="at">$1</span>')).join('<br>') + '</dd></div>').join('') + '</dl>' +
      (b.thanks ? '<p class="thanks">' + esc(b.thanks) + '</p>' : '') +
    '</div></section>',

  'archive': b =>
    '<section class="b-archive"><div class="narrow">' +
      '<p class="label rv">' + esc(b.label) + '</p><h2 class="display md rv">' + esc(b.title) + '</h2>' +
      b.paras.map(p => '<p class="rv">' + p + '</p>').join('') +
    '</div><blockquote class="final rv">' + b.final + '</blockquote></section>',

  'comic-cover': b =>
    '<section class="b-comic-cover">' + fig(b.img, { cls: 'comic-page', eager: true, alt: 'Обложка: Приключения Бекназара', label: 'cover.jpg — обложка комикса' }) +
      (b.label ? '<p class="label">' + esc(b.label) + '</p>' : '') + '</section>',

  'comic': b =>
    '<section class="b-comic">' + b.pages.map((p, i) =>
      '<div class="cp rv">' + fig(b.dir + p, { cls: 'comic-page', alt: 'Страница ' + (i + 1), label: p + ' — страница ' + (i + 1), zoom: true }) + '</div>').join('') +
    '</section>',

  'related': (b, s) => {
    let items = b.items ? b.items.map(story).filter(Boolean)
      : published(STORIES).filter(x => x.slug !== s.slug).sort((a, c) => shared(c, s) - shared(a, s)).slice(0, 3);
    return '<section class="b-related"><div class="wrap">' +
      '<h2 class="display md">' + esc(b.title) + '</h2>' +
      '<div class="cards cards-3">' + items.map((x, i) => card(x, { num: b.numbered ? String(i + 1).padStart(2, '0') : '' })).join('') + '</div>' +
    '</div></section>';
  },

  'travel-link': (b, s) => {
    const tr = trip(s.travel); if (!tr) return '';
    return '<section class="b-travellink"><div class="wrap">' +
      '<p class="label">Путешествия</p><h2 class="display md">Хочешь увидеть это место своими глазами?</h2>' +
      '<a class="pill-link" href="#/travel/' + tr.slug + '">Путешествия → ' + esc(tr.title) + '</a></div></section>';
  },

  'workref': b => {
    const w = work(b.work); if (!w) return '';
    return '<section class="b-travellink"><div class="wrap"><p class="label">Кейс</p>' +
      '<h2 class="display md">' + esc(w.title) + '</h2><p>' + esc(w.result || '') + '</p>' +
      '<a class="pill-link" href="#/about/works/' + w.slug + '">Страница проекта →</a></div></section>';
  },

  'photo': b => '<section class="b-photo size-' + (b.size || 'normal') + '"><figure class="wrap">' + imgTag(b.src, { zoom: true, alt: b.caption || '', sizes: '100vw' }) + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure></section>',

  'html': b => '<section class="b-text b-html"><div class="narrow rich">' + cleanHtml(b.html) + '</div></section>',

  'end': b =>
    '<section class="b-end"><p class="display sm">' + esc(b.title) + '</p>' + b.lines.map(l => '<p>' + esc(l) + '</p>').join('') +
      '<a class="pill-link" href="#/stories">← ' + t('ui.back') + '</a></section>'
};
// разрешаем только безопасные теги из редактора статей
function cleanHtml(html) {
  const tpl = document.createElement('template'); tpl.innerHTML = html || '';
  const OK = { HR: 1, P: 1, H2: 1, H3: 1, B: 1, STRONG: 1, I: 1, EM: 1, BLOCKQUOTE: 1, UL: 1, OL: 1, LI: 1, A: 1, BR: 1, FIGURE: 1, IMG: 1, FIGCAPTION: 1 };
  (function walk(n) {
    Array.from(n.children).forEach(el => {
      if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|SVG|MATH)$/i.test(el.tagName)) { el.remove(); return; }
      if (!OK[el.tagName]) { el.replaceWith(...el.childNodes); walk(n); return; }
      Array.from(el.attributes).forEach(a => { if (!((el.tagName === 'A' && a.name === 'href') || (el.tagName === 'IMG' && (a.name === 'src' || a.name === 'alt')))) el.removeAttribute(a.name); });
      if (el.tagName === 'A') { if (!/^(https?:|mailto:|#)/.test(el.getAttribute('href') || '')) el.removeAttribute('href'); el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener'); }
      if (el.tagName === 'IMG') { if (!/^(https?:|media\/)/.test(el.getAttribute('src') || '')) el.remove(); else { el.setAttribute('loading', 'lazy'); el.setAttribute('data-zoom', ''); } }
      walk(el);
    });
  })(tpl.content);
  return tpl.innerHTML;
}
const shared = (a, b) => a.cats.filter(c => b.cats.includes(c)).length;

function pageStory(s) {
  let blocks = s.blocks.map(b => (BLOCKS[b.t] ? BLOCKS[b.t](b, s) : '')).join('');
  // связь «История → Путешествие», если у истории указан маршрут и блока ещё нет
  if (s.travel && !s.blocks.some(b => b.t === 'travel-link')) blocks += BLOCKS['travel-link']({}, s);
  const soc = socialBlock('story:' + s.slug, s.title);
  const ri = s.blocks.findIndex(b => b.t === 'related');
  if (ri > -1) { const parts = s.blocks.map(b => (BLOCKS[b.t] ? BLOCKS[b.t](b, s) : '')); parts.splice(ri, 0, soc); blocks = parts.join(''); if (s.travel && !s.blocks.some(b => b.t === 'travel-link')) blocks += BLOCKS['travel-link']({}, s); }
  else blocks += soc;
  if (!s.blocks.some(b => b.t === 'end')) blocks += BLOCKS.end({ title: s.title, lines: [s.type + (s.date ? ' · ' + s.date : '')] });
  return '<article class="story t-' + (s.theme || 'default') + '">' + blocks + '</article>';
}

const payBtn = (o, label) => '<button type="button" class="pill-link pay" data-checkout="' + esc(JSON.stringify(o)) + '">' + esc(label) + '</button>';
const fmtKGS = n => Number(n).toLocaleString('ru-RU') + ' сом';

/* ====================================================================
   ПУТЕШЕСТВИЯ
   ==================================================================== */
const statusBadge = st => '<span class="status s-' + st + '">' + esc(TRAVEL_STATUS[st] || st) + '</span>';

function tripCard(x) {
  return '<a class="tcard" href="#/travel/' + x.slug + '">' + fig(x.cover, { alt: x.title }) +
    '<div class="tcap">' + statusBadge(x.status) +
      '<h3>' + esc(x.title) + '</h3><p>' + esc(x.excerpt) + '</p>' +
      '<ul class="tmeta">' + [x.duration, x.dates, x.price].filter(Boolean).map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>' +
      '<span class="pill-link">' + t('ui.more') + ' →</span>' +
    '</div>' + (x.demo ? '<span class="demo">демо</span>' : '') + '</a>';
}

function pageTravel() {
  const authors = TRAVEL.filter(x => x.kind === 'author'), exps = TRAVEL.filter(x => x.kind === 'expedition'), past = TRAVEL.filter(x => x.kind === 'past');
  return '' +
  '<section class="page-hero ph-travel tone-light">' +
    fig(PIC('yurts-sunset'), { cls: 'bg', eager: true, alt: 'Юрты в долине на закате' }) +
    '<div class="ph-txt bottom">' +
      '<h1 class="display c-yellow">Путешествия</h1>' +
      '<p class="hero-sub">Ты уже увидел Кыргызстан моими глазами.<br>Теперь можешь увидеть его своими.</p>' +
    '</div>' +
  '</section>' +

  '<section class="t-intro"><div class="narrow">' +
    '<p class="lead rv">Я хочу показывать Кыргызстан не только через истории.</p>' +
    '<p class="rv">Иногда хочется просто собрать рюкзак, сесть в машину и поехать. Увидеть место самому. Познакомиться с людьми. Пожить там несколько дней. И почувствовать страну.</p>' +
  '</div></section>' +

  '<section class="t-sec"><div class="wrap">' +
    '<div class="sec-head"><p class="label">01</p><h2 class="display md">Авторские путешествия</h2><p>Готовые маршруты, в которых можно принять участие.</p></div>' +
    '<div class="tgrid">' + authors.map(tripCard).join('') + '</div>' +
  '</div></section>' +

  '<section class="t-sec t-exp"><div class="wrap">' +
    '<div class="sec-head"><p class="label">02</p><h2 class="display md">Экспедиции</h2>' +
      '<p>Не просто туристическая поездка, а путешествие, в котором BEKNAZAURUS отправляется искать людей, места, истории, культуру — неизвестные или малоизвестные места.</p>' +
      '<p class="principle">Мы едем не просто посмотреть.<br>Мы едем искать историю.</p></div>' +
    '<div class="tgrid">' + exps.map(tripCard).join('') + '</div>' +
  '</div></section>' +

  '<section class="t-sec"><div class="wrap">' +
    '<div class="sec-head"><p class="label">03</p><h2 class="display md">Прошедшие путешествия</h2><p>Архив завершённых поездок: фотографии, видео, маршрут, участники и истории, созданные в дороге.</p></div>' +
    '<ul class="past">' + past.map(p => '<li><span class="yr">' + esc(p.year) + '</span><span class="pt">' + esc(p.title) + '</span><span class="pm">Материалы появятся позже</span>' + (p.demo ? '<span class="demo">демо</span>' : '') + '</li>').join('') + '</ul>' +
  '</div></section>' +

  '<section class="t-sec t-cycle"><div class="wrap">' +
    '<div class="sec-head"><p class="label">04</p><h2 class="display md">Путешествия рождают истории</h2><p>Путешествия не существуют отдельно от контента. Каждая поездка может стать источником новых историй.</p></div>' +
    '<ol class="cycle">' + ['Путешествие', 'Экспедиция', 'Люди · Места · Культура', 'Истории', 'Фильмы · Фото · Статьи', 'Новое путешествие'].map(x => '<li>' + x + '</li>').join('') + '</ol>' +
    '<a class="pill-link" href="#/stories">Смотреть истории →</a>' +
  '</div></section>' +

  '<section class="t-sec form-sec"><div class="wrap two">' +
    '<div><h2 class="display md">Узнать первым</h2><p>Напишите, какое место или история вас зацепили — мы сообщим, когда откроется набор.</p></div>' +
    form('travel', [['Имя', 'name', 1], ['Email или WhatsApp', 'contact', 1], ['Какое место или история интересует', 'interest']], 'Сообщить мне') +
  '</div></section>';
}

function pageTrip(x) {
  const row = (label, val) => val ? '<div class="tr-row"><h3>' + label + '</h3><div>' + val + '</div></div>' : '';
  const list = a => a && a.length ? '<ul class="dots">' + a.map(i => '<li>' + esc(i) + '</li>').join('') + '</ul>' : '';
  const rel = (x.stories || []).map(story).filter(Boolean);
  return '' +
  '<section class="page-hero ph-trip tone-light">' + fig(x.cover, { cls: 'bg', eager: true, alt: x.title }) +
    '<div class="ph-txt bottom"><p class="eyebrow">' + esc(x.region || '') + '</p><h1 class="display c-yellow">' + esc(x.title) + '</h1>' +
    '<p class="hero-sub">' + esc(x.excerpt) + '</p>' + statusBadge(x.status) + '</div></section>' +
  '<section class="trip"><div class="wrap">' +
    '<div class="trip-facts">' + [['Продолжительность', x.duration], ['Даты', x.dates], ['Стоимость', x.price], ['Мест', x.seats]]
      .filter(f => f[1]).map(f => '<div><span>' + f[0] + '</span><b>' + esc(f[1]) + '</b></div>').join('') + '</div>' +
    row('О путешествии', x.about ? '<p>' + esc(x.about) + '</p>' : '') +
    row('История', x.why ? '<p>' + esc(x.why) + '</p>' : '') +
    row('Маршрут', x.route ? '<ol class="route">' + x.route.map(r => '<li>' + esc(r) + '</li>').join('') + '</ol><p class="draft">Карта маршрута появится позже.</p>' : '') +
    row('Программа', x.program ? x.program.map(d => '<p><b>' + esc(d[0]) + '.</b> ' + esc(d[1]) + '</p>').join('') : '') +
    row('Что увидим', x.see ? '<p>' + esc(x.see) + '</p>' : '') +
    row('С кем познакомимся', x.meet ? '<p>' + esc(x.meet) + '</p>' : '') +
    row('Где будем жить', x.stay ? '<p>' + esc(x.stay) + '</p>' : '') +
    row('Что попробуем', x.taste ? '<p>' + esc(x.taste) + '</p>' : '') +
    row('Что входит', list(x.includes)) +
    row('Что не входит', list(x.excludes)) +
    row('Экспедиция', list(x.points)) +
    (x.gallery ? '<div class="gal small">' + x.gallery.map(n => imgTag(PIC(n + '-sm'), { zoom: true })).join('') + '</div>' : '') +
    (x.demo ? '<p class="draft">Это демонстрационная страница: она показывает структуру будущего путешествия. Финальные данные появятся позже.</p>' : '') +
  '</div></section>' +
  (rel.length ? '<section class="b-related"><div class="wrap"><h2 class="display md">Истории из этой поездки</h2><div class="cards cards-3">' + rel.map(s => card(s)).join('') + '</div></div></section>' : '') +
  (x.priceKGS && x.status === 'open' ? '<section class="t-sec pay-sec"><div class="wrap"><h2 class="display md">Забронировать место</h2><p>Онлайн-оплата участия в путешествии «' + esc(x.title) + '»: ' + fmtKGS(x.priceKGS) + '.</p>' +
    payBtn({ kind: 'travel', slug: x.slug, title: 'Путешествие «' + x.title + '»', amount: x.priceKGS }, 'Забронировать — ' + fmtKGS(x.priceKGS)) + '</div></section>' : '') +
  '<section class="t-sec form-sec"><div class="wrap two"><div><h2 class="display md">Поехали?</h2><p>Оставьте контакт — напишу, когда откроется набор на «' + esc(x.title) + '».</p></div>' +
    form('trip', [['Имя', 'name', 1], ['Email или WhatsApp', 'contact', 1], ['Сообщение', 'msg', 0, 1]], 'Поехали') + '</div></section>' + socialBlock('travel:' + x.slug, x.title);
}

/* ====================================================================
   О НАС — пять подразделов, у каждого свой адрес
   ==================================================================== */
const ABOUT_TABS = [['author', 'about.author'], ['project', 'about.project'], ['works', 'about.works'], ['services', 'about.services'], ['partnership', 'about.partner']];
const aboutNav = cur => '<nav class="subnav" aria-label="О нас">' + ABOUT_TABS.map((a, i) =>
  '<a href="#/about/' + a[0] + '"' + (a[0] === cur ? ' class="active" aria-current="page"' : '') + '><span>0' + (i + 1) + '</span>' + t(a[1]) + '</a>').join('') + '</nav>';
const nextAbout = (href, label) => '<section class="next-sec"><a href="' + href + '"><span class="label">' + t('ui.next') + '</span><span class="display md">' + label + ' →</span></a></section>';

function workCard(w) {
  return '<a class="wcard" href="#/about/works/' + w.slug + '">' + fig(w.cover, { alt: w.title, label: w.title }) +
    '<div><p class="meta">' + esc(w.cat) + (w.year ? ' · ' + w.year : '') + '</p><h3>' + esc(w.title) + '</h3><p>' + esc(w.excerpt) + '</p></div></a>';
}

function aboutAuthor() {
  const A = L('author');
  return '' +
  '<section class="scr scr-top bw about-hero hero-light">' + fig(PIC('author-lake'), { cls: 'bg', eager: true, alt: 'Бекназар Сейит', sizes: '100vw' }) +
    '<div class="scr-txt"><h1 class="display c-green">' + A.heroTitle + '</h1>' +
    '<p class="c-orange strong about-sub">' + A.heroSub + '</p></div></section>' +
  aboutNav('author') +
  '<section class="a-sec"><div class="narrow">' +
    '<p class="big lead-q rv">' + A.lead + '</p>' +
    A.intro.map(p => '<p class="rv">' + p + '</p>').join('') +
  '</div></section>' +
  A.stages.map((s, i) =>
    '<section class="stage' + (i % 2 ? ' alt' : '') + '"><div class="wrap stage-grid">' +
      '<div class="stage-head"><span class="stage-num">0' + (i + 1) + '</span><h2 class="display md">' + s.title + '</h2></div>' +
      '<div class="stage-text">' + s.paras.map(p => '<p>' + p + '</p>').join('') + '</div>' +
    '</div><div class="wrap">' + carousel(AUTHOR_PHOTOS[i] || [], s.title) + '</div></section>').join('') +
  '<section class="a-sec dark final-sec"><div class="narrow" style="text-align:center">' +
    '<p class="display md">' + A.final + '</p><p class="big muted">' + A.finalSub + '</p>' +
    '<div class="acc-actions" style="justify-content:center"><a class="pill-link" href="#/about/services">' + A.btnCollab + ' →</a><a class="pill-link ghost" href="#/about/partnership">' + A.btnStory + '</a></div>' +
  '</div></section>' +
  nextAbout('#/about/project', t('about.project'));
}

function aboutProject() {
  const P = L('project');
  const paras = a => a.map(p => '<p class="rv">' + p + '</p>').join('');
  return '' +
  '<section class="collage-hero">' +
    '<div class="ch-txt"><h1 class="display c-gold">BEKNAZAURUS</h1><p class="ch-lead">' + P.lead + '</p></div>' +
    collageHtml('mosaic') +
  '</section>' +
  aboutNav('project') +
  '<section class="a-sec"><div class="narrow">' + paras(P.intro) + '</div></section>' +
  '<section class="a-sec alt"><div class="wrap two"><h2 class="display md">' + P.whyTitle + '</h2><div>' + paras(P.why) + '</div></div></section>' +
  '<section class="a-sec"><div class="wrap">' +
    '<div class="sec-head"><h2 class="display md">' + P.doTitle + '</h2><p>' + P.doLead + '</p></div>' +
    '<div class="formats f5">' + P.formats.map((f, i) => '<div><span class="stage-num">0' + (i + 1) + '</span><h3>' + f[0] + '</h3><p>' + f[1] + '</p></div>').join('') + '</div>' +
  '</div></section>' +
  '<section class="a-sec alt"><div class="wrap two"><h2 class="display md">' + P.viewTitle + '</h2><div>' + paras(P.view) + '</div></div>' +
    '<div class="wrap"><p class="quote-big rv">' + P.viewQuote + '</p></div></section>' +
  '<section class="a-sec"><div class="wrap two"><h2 class="display md">' + P.futureTitle + '</h2><div>' + paras(P.future) + '</div></div></section>' +
  '<section class="a-sec dark lang-sec"><div class="wrap two"><p class="display md">' + P.langTitle + '</p><div>' + paras(P.lang) + '</div></div></section>' +
  '<section class="a-sec"><div class="wrap"><div class="row-head"><h2 class="display md">' + L('home').newStories + '</h2><a class="pill-link" href="#/stories">' + t('ui.allstories') + ' →</a></div>' +
    '<div class="cards cards-3">' + ['sezim', 'avletim', 'kaibar'].map(story).filter(Boolean).map(s => card(s)).join('') + '</div></div></section>' +
  '<section class="next-sec"><a href="#/about/partnership"><span class="label">05</span><span class="display md">' + P.supportBtn + ' →</span></a></section>';
}

/* ---------- обложка нужного формата: 'v' — вертикальная, 'h' — горизонтальная ---------- */
function coverFor(s, orient) {
  const v = s.cover && s.cover.img, h = s.coverWide || (s.cover && s.cover.wide);
  return orient === 'h' ? (h || v) : (v || h);
}

/* ---------- РАБОТЫ: фото · видео · кино · публикации, раскладка как в Pinterest ---------- */
const WTYPES = [['all', { ru: 'Все', ky: 'Баары', en: 'All' }], ['photo', { ru: 'Фото', ky: 'Сүрөт', en: 'Photo' }], ['video', { ru: 'Видео', ky: 'Видео', en: 'Video' }],
  ['film', { ru: 'Кино', ky: 'Кино', en: 'Film' }], ['article', { ru: 'Публикации', ky: 'Жарыялар', en: 'Publications' }]];
const wLabel = k => { const x = WTYPES.find(w => w[0] === k); return x ? (x[1][lang] || x[1].ru) : k; };
let workFilter = 'all';

function workItems() {
  const items = [];
  published(WORKS).forEach(w => {
    const k = w.kind || 'article';
    if (k === 'photo') return;   // фотосерии показываем отдельными снимками ниже
    items.push({ kind: k, title: w.title, sub: w.excerpt, img: w.cover, vertical: !!w.vertical, video: w.video, youtube: w.youtube,
      href: w.story && story(w.story) ? '#/stories/' + w.story : '#/about/works/' + w.slug, page: '#/about/works/' + w.slug });
  });
  PHOTO_WORKS.forEach(p => items.push({ kind: 'photo', title: p[1], sub: p[2], img: PIC(p[0] + '-sm'), name: p[0] }));
  published(STORIES).filter(s => /article|photo story/i.test(s.type)).forEach(s =>
    items.push({ kind: 'article', title: s.title, sub: s.excerpt, img: coverFor(s, 'v'), href: '#/stories/' + s.slug }));
  // перемешиваем по типам, чтобы лента выглядела живой, как в Pinterest
  const by = k => items.filter(i => i.kind === k), lists = [by('photo'), by('video'), by('film'), by('article')], out = [];
  for (let i = 0; out.length < items.length; i++) lists.forEach((l, n) => { const step = n === 0 ? 3 : 1; for (let j = 0; j < step; j++) { const x = l.shift(); if (x) out.push(x); } });
  return out;
}

function workTile(it, i) {
  const ratio = it.name && IMGDIMS[it.name] ? IMGDIMS[it.name][1] / IMGDIMS[it.name][0] : (it.kind === 'film' || it.vertical || it.kind === 'article' ? 1.4 : 0.6);
  const open = it.kind === 'photo' || it.kind === 'video';
  const attrs = open ? ' href="#" data-pop="' + i + '"' : ' href="' + it.href + '"';
  return '<a class="pin pin-' + it.kind + '"' + attrs + '>' +
    '<span class="pin-media" style="aspect-ratio:1/' + ratio.toFixed(3) + '">' + fig(it.img, { alt: it.title, label: it.title, sizes: '(max-width:600px) 50vw, 25vw' }) +
      (it.kind === 'video' ? '<span class="pin-play" aria-hidden="true">▶</span>' : '') +
      '<span class="pin-badge">' + wLabel(it.kind) + '</span></span>' +
    '<span class="pin-cap"><b>' + esc(it.title) + '</b>' + (it.sub ? '<span>' + esc(it.sub) + '</span>' : '') + '</span></a>';
}

function aboutWorks() {
  const all = workItems();
  window.__works = all.filter(i => workFilter === 'all' || i.kind === workFilter);
  const intro = { ru: 'Фото, видео, кино и публикации — всё, что уже создано. Фото и видео открываются прямо здесь, фильмы и публикации — на своей странице.',
    ky: 'Сүрөттөр, видеолор, кино жана жарыялар — буга чейин жаратылгандардын баары. Сүрөт менен видео ушул жерде ачылат, фильмдер жана жарыялар — өз баракчасында.',
    en: 'Photos, videos, films and publications — everything made so far. Photos and videos open right here; films and publications have their own pages.' };
  return '' +
  '<section class="page-hero ph-plain"><div class="ph-txt"><h1 class="display c-rust">' + t('about.works') + '</h1><p class="ph-desc">' + (intro[lang] || intro.ru) + '</p></div></section>' +
  aboutNav('works') +
  '<section class="a-sec works-sec"><div class="wrap">' +
    '<div class="chips static wchips" id="wchips">' + WTYPES.map(w => {
      const n = w[0] === 'all' ? all.length : all.filter(i => i.kind === w[0]).length;
      return '<button class="chip' + (w[0] === workFilter ? ' active' : '') + '" data-w="' + w[0] + '">' + wLabel(w[0]) + ' <span>' + n + '</span></button>'; }).join('') + '</div>' +
    '<div class="pins">' + window.__works.map(workTile).join('') + '</div>' +
  '</div></section>' +
  nextAbout('#/about/services', t('about.services'));
}

/* ---------- всплывающее окно: фото и видео ---------- */
function openPop(i) {
  const list = window.__works || [], it = list[i]; if (!it) return;
  let pop = document.getElementById('pop');
  if (!pop) { pop = document.createElement('div'); pop.id = 'pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); document.body.appendChild(pop); }
  const media = it.kind === 'photo'
    ? imgTag(PIC(it.name), { alt: it.title, sizes: '90vw', eager: true })
    : it.youtube ? '<div class="pop-yt"><iframe src="https://www.youtube-nocookie.com/embed/' + it.youtube + '?autoplay=1&rel=0&modestbranding=1&playsinline=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen title="' + esc(it.title) + '"></iframe></div>'
    : '<video controls autoplay playsinline poster="' + esc(it.img) + '" src="' + esc(it.video) + '"' + (it.vertical ? ' class="vert"' : '') + '></video>';
  const more = { ru: 'Подробнее о проекте', ky: 'Долбоор тууралуу кененирээк', en: 'About the project' };
  pop.innerHTML = '<button type="button" class="pop-x" aria-label="Закрыть">×</button>' +
    '<button type="button" class="pop-nav prev" aria-label="Назад">‹</button><button type="button" class="pop-nav next" aria-label="Вперёд">›</button>' +
    '<div class="pop-box"><div class="pop-media">' + media + '</div><div class="pop-cap"><span class="pin-badge">' + wLabel(it.kind) + '</span><b>' + esc(it.title) + '</b>' + (it.sub ? '<span>' + esc(it.sub) + '</span>' : '') +
      (it.page ? '<a class="pill-link" href="' + it.page + '">' + (more[lang] || more.ru) + ' →</a>' : '') + '</div></div>';
  pop.dataset.i = i; pop.classList.add('open'); document.body.classList.add('noscroll');
}
function closePop() { const pop = document.getElementById('pop'); if (!pop) return; pop.classList.remove('open'); pop.innerHTML = ''; document.body.classList.remove('noscroll'); }
function stepPop(d) {
  const list = window.__works || [], pop = document.getElementById('pop'); let i = +pop.dataset.i;
  for (let n = 0; n < list.length; n++) { i = (i + d + list.length) % list.length; if (list[i].kind === 'photo' || list[i].kind === 'video') break; }
  openPop(i);
}
document.addEventListener('click', e => {
  const p = e.target.closest('[data-pop]'); if (p) { e.preventDefault(); openPop(+p.dataset.pop); return; }
  if (!document.getElementById('pop') || !document.getElementById('pop').classList.contains('open')) return;
  if (e.target.closest('.pop-x') || e.target.id === 'pop') { closePop(); return; }
  if (e.target.closest('.pop-nav')) { stepPop(e.target.closest('.pop-nav').classList.contains('next') ? 1 : -1); return; }
  if (e.target.closest('.pop-cap a')) closePop();
});
document.addEventListener('keydown', e => {
  const pop = document.getElementById('pop'); if (!pop || !pop.classList.contains('open')) return;
  if (e.key === 'Escape') closePop(); if (e.key === 'ArrowRight') stepPop(1); if (e.key === 'ArrowLeft') stepPop(-1);
});
window.addEventListener('hashchange', closePop);

function pageWork(w) {
  const row = (label, val) => val ? '<div class="tr-row"><h3>' + label + '</h3><div><p>' + esc(val) + '</p></div></div>' : '';
  const st = w.story && story(w.story);
  return '' +
  '<section class="page-hero ph-work tone-light">' + fig(w.cover, { cls: 'bg', eager: true, alt: w.title, label: w.title }) +
    '<div class="ph-txt bottom"><p class="eyebrow">' + esc(w.cat) + (w.year ? ' · ' + w.year : '') + '</p><h1 class="display c-yellow">' + esc(w.title) + '</h1>' +
    (w.tagline ? '<p class="hero-sub">' + esc(w.tagline) + '</p>' : '') + '</div></section>' +
  aboutNav('works') +
  '<section class="trip"><div class="wrap">' +
    (w.stats ? '<div class="trip-facts">' + w.stats.map(s => '<div><b class="stat">' + s[0] + '</b><span>' + s[1] + '</span></div>').join('') + '</div>' : '') +
    row('Кратко', w.excerpt) + row('О проекте', w.about) + row('Задача', w.task) + row('Моя роль', w.role) +
    row('Процесс', w.process) + row('Результат', w.result) + row('Команда', w.team) +
    (w.note ? '<p class="big">' + esc(w.note) + '</p>' : '') +
    (w.youtube ? '<div class="b-film" style="background:none"><button class="yt-facade" data-yt="' + w.youtube + '" aria-label="Смотреть: ' + esc(w.title) + '"><img src="' + esc(w.cover) + '" alt="" loading="lazy"><span class="play">▶ Play</span><span class="fname">' + esc(w.title) + '</span></button></div>' : '') +
    (w.video ? '<div class="b-player"><video controls playsinline preload="metadata" poster="' + esc(w.cover) + '" src="' + esc(w.video) + '"' + (w.vertical ? ' class="vert"' : '') + '></video></div>' : '') +
    (st ? '<p style="margin-top:40px"><a class="pill-link" href="#/stories/' + st.slug + '">Открыть историю «' + esc(st.title) + '» →</a></p>' : '') +
    '<p style="margin-top:20px"><a class="pill-link ghost" href="#/about/works">← Все работы</a></p>' +
  '</div></section>' + socialBlock('work:' + w.slug, w.title);
}

function aboutServices() {
  return '' +
  '<section class="page-hero ph-plain"><div class="ph-txt"><h1 class="display c-rust">Услуги и сотрудничество</h1>' +
    '<p class="ph-desc">Я работаю с кино, культурой, туризмом и цифровыми медиа. Создаю визуальные истории, снимаю видео и фотографии, участвую в производстве фильмов и помогаю проектам рассказывать о себе через контент.</p></div></section>' +
  aboutNav('services') +
  '<section class="a-sec"><div class="wrap">' +
    '<p class="draft" style="margin-bottom:28px">Конкретные форматы сотрудничества, состав услуг и условия будут постепенно дополняться.</p>' +
    '<div class="services">' + SERVICES.map((s, i) =>
      '<details class="svc"><summary><span class="n">' + String(i + 1).padStart(2, '0') + '</span><span class="st">' + esc(s.title) + '</span><span class="ss">' + esc(s.short) + '</span><span class="plus" aria-hidden="true">+</span></summary>' +
      '<div class="svc-body">' +
        [['Для кого', s.who], ['Какую задачу решает', s.task], ['Формат сотрудничества', s.format], ['Стоимость', s.price]].filter(r => r[1]).map(r => '<p><b>' + r[0] + ':</b> ' + esc(r[1]) + '</p>').join('') +
        (s.scope.length ? '<ul class="dots">' + s.scope.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
        '<p class="draft">Описание услуги готовится.</p>' +
        (s.priceKGS ? payBtn({ kind: 'service', slug: s.slug || s.title, title: 'Услуга «' + s.title + '»', amount: s.priceKGS }, 'Оплатить — ' + fmtKGS(s.priceKGS)) + ' ' : '') +
        '<a class="pill-link" href="#/about/services" data-discuss="' + esc(s.title) + '">Обсудить проект →</a>' +
      '</div></details>').join('') + '</div>' +
  '</div></section>' +
  '<section class="t-sec form-sec" id="svcForm"><div class="wrap two"><div><h2 class="display md">Обсудить проект</h2><p>Расскажите, что хотите создать.</p></div>' +
    form('service', [['Имя', 'name', 1], ['Компания / проект', 'company'], ['Email или WhatsApp', 'contact', 1], ['Сообщение', 'msg', 1, 1]], 'Отправить') + '</div></section>' +
  nextAbout('#/about/partnership', t('about.partner'));
}

function aboutPartner() {
  const S = L('support');
  const donate = '<div class="donate">' +
    [500, 1000, 3000, 5000].map(a => payBtn({ kind: 'donation', slug: 'support', title: 'Поддержка проекта BEKNAZAURUS', amount: a }, fmtKGS(a))).join('') +
    payBtn({ kind: 'donation', slug: 'support', title: 'Поддержка проекта BEKNAZAURUS', amount: '' }, S.own) + '</div>';
  return '' +
  '<section class="scr scr-top warm beach about-hero">' + fig(PIC('beach'), { cls: 'bg', eager: true, alt: '', sizes: '100vw' }) +
    '<div class="scr-txt"><h1 class="display c-brown">' + S.title + '</h1><p class="sub-green">' + S.outroBig + '</p></div></section>' +
  aboutNav('partnership') +
  '<section class="a-sec"><div class="narrow">' + S.intro.map(p => '<p class="rv">' + p + '</p>').join('') + '</div></section>' +
  '<section class="a-sec alt" id="support"><div class="wrap">' +
    '<div class="sec-head"><h2 class="display md">' + S.waysTitle + '</h2></div>' +
    '<div class="ways">' + S.ways.map((w, i) => '<div class="way' + (i === 0 ? ' way-main' : '') + '"><span class="stage-num">0' + (i + 1) + '</span><h3>' + w[0] + '</h3><p>' + w[1] + '</p>' +
      (i === 0 ? '<p class="label" style="margin-top:18px">' + S.donateText + '</p>' + donate : '') + '</div>').join('') + '</div>' +
  '</div></section>' +
  '<section class="a-sec"><div class="narrow" style="text-align:center">' + S.outro.map(p => '<p>' + p + '</p>').join('') +
    '<p class="display md" style="margin-top:34px">' + S.outroBig + '</p></div></section>' +
  '<section class="t-sec form-sec"><div class="wrap two"><div><h2 class="display md">' + S.formTitle + '</h2></div>' +
    form('partner', [['Имя', 'name', 1], ['Организация', 'org'], ['Электронная почта или WhatsApp', 'email', 1],
      ['Чем хотите помочь', 'dir', 0, 0, 'select', S.ways.map(w => w[0])], ['Сообщение', 'msg', 1, 1]], S.formTitle) +
  '</div></section>';
}

/* ---------- формы (демо: никуда не отправляются, пока не подключены к почте/CRM) ---------- */
function form(id, fields, btn) {
  return '<form class="demoform" data-form="' + id + '">' + fields.map(f => {
    const fid = id + '-' + f[1], req = f[2] ? ' required' : '';
    let input = f[3] ? '<textarea id="' + fid + '"' + req + '></textarea>'
      : f[4] === 'select' ? '<select id="' + fid + '">' + f[5].map(o => '<option>' + esc(o) + '</option>').join('') + '</select>'
      : '<input id="' + fid + '" type="' + (f[4] || 'text') + '"' + req + '>';
    return '<div class="field"><label for="' + fid + '">' + esc(f[0]) + '</label>' + input + '</div>';
  }).join('') + '<button class="btn" type="submit">' + esc(btn) + '</button><p class="note" role="status"></p></form>';
}
document.addEventListener('submit', e => {
  const f = e.target.closest('.demoform'); if (!f) return;
  e.preventDefault();
  const note = $('.note', f);
  if (!(window.BK && BK.on)) { note.textContent = 'Спасибо! Форма заработает после подключения базы данных.'; f.reset(); return; }
  const data = {};
  $$('input, textarea, select', f).forEach(el => { const l = f.querySelector('label[for="' + el.id + '"]'); data[l ? l.textContent : el.id] = el.value; });
  note.textContent = 'Отправляем…';
  BK.sendMessage(f.dataset.form, data).then(() => { note.textContent = 'Спасибо! Сообщение отправлено — мы ответим.'; f.reset(); })
    .catch(() => { note.textContent = 'Не удалось отправить. Попробуйте ещё раз или напишите в Instagram.'; });
});

/* ====================================================================
   ПОДВАЛ — контакты на всех страницах
   ==================================================================== */
const ICONS = {
  instagram: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".9" class="f"/></svg>',
  youtube: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9 5 3-5 3z" class="f"/></svg>',
  telegram: '<svg viewBox="0 0 24 24"><path d="M21 4 3 11l6 2 2 6 3-4 5 4z"/><path d="m9 13 8-6"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8 19z"/><path d="M9 9c0 3 2.5 5.5 5.5 6l1.2-1.4-2-1-1 .8c-1-.5-2-1.5-2.5-2.5l.8-1-1-2z" class="f"/></svg>',
  email: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>'
};
function renderFooter() {
  const c = SITE.contacts, F = L('foot');
  const socials = Object.keys(ICONS).filter(k => c[k]).map(k =>
    '<a href="' + esc(k === 'email' ? 'mailto:' + c[k] : c[k]) + '" target="_blank" rel="noopener" aria-label="' + k + '">' + ICONS[k] + '</a>').join('');
  $('#foot').innerHTML =
    '<div class="ft-support">' +
      '<p class="ft-motto">' + F.motto + '</p>' +
      '<p class="ft-sup-text">' + F.supText + '</p>' +
      '<a class="pill-link pay ft-sup-btn" href="#/about/partnership">♥ ' + F.supBtn + '</a>' +
    '</div>' +
    '<div class="ft-grid">' +
      '<div class="ft-brand"><a class="logo" href="#/">BEKNAZAURUS</a><div class="socials">' + socials + '</div>' +
        (c.email ? '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>' : '') + '</div>' +
      '<nav class="ft-col" aria-label="' + esc(F.nav) + '"><p class="ft-h">' + F.nav + '</p><a href="#/">BEKNAZAURUS</a><a href="#/stories">' + t('nav.stories') + '</a><a href="#/travel">' + t('nav.travel') + '</a></nav>' +
      '<nav class="ft-col" aria-label="' + esc(F.about) + '"><p class="ft-h">' + F.about + '</p><a href="#/about/author">' + t('about.author') + '</a><a href="#/about/project">' + t('about.project') + '</a><a href="#/about/works">' + t('about.works') + '</a><a href="#/about/services">' + t('about.services') + '</a><a href="#/about/partnership">' + t('about.partner') + '</a></nav>' +
      '<div class="ft-col"><p class="ft-h">' + F.contacts + '</p><a href="' + esc(c.instagram) + '" target="_blank" rel="noopener">Instagram</a>' +
        (c.youtube ? '<a href="' + esc(c.youtube) + '" target="_blank" rel="noopener">YouTube</a>' : '') +
        (c.telegram ? '<a href="' + esc(c.telegram) + '" target="_blank" rel="noopener">Telegram</a>' : '') +
        '<a href="#/about/services">' + F.write + ' →</a></div>' +
    '</div>' +
    '<form class="ft-sub" id="subForm"><div class="ft-sub-t"><b>' + F.subTitle + '</b><span>' + F.subText + '</span></div>' +
      '<div class="ft-sub-f"><input type="email" name="email" required placeholder="email@example.com" aria-label="Email"><button class="pill-link" type="submit">' + F.subBtn + '</button></div>' +
      '<p class="ft-sub-note" role="status"></p></form>' +
    '<div class="ft-bottom"><span>© ' + SITE.year + ' BEKNAZAURUS · ' + F.rights + '</span>' +
      '<span class="ft-langs">' + ['ru', 'en', 'ky'].map(l => '<button data-lang="' + l + '"' + (l === lang ? ' class="active"' : '') + '>' + ({ ru: 'RU', en: 'ENG', ky: 'KG' })[l] + '</button>').join('') + '</span></div>';
  $$('#foot [data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  $('#subForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, note = $('.ft-sub-note', f), email = f.email.value.trim();
    try {
      if (!(window.BK && BK.on)) throw new Error('off');
      f.querySelector('button').disabled = true;
      await BK.sendMessage('subscribe', { email, lang });
      try { localStorage.setItem('bekn_sub', '1'); } catch (_) {}
      f.classList.add('done'); note.textContent = F.subDone;
    } catch (err) { note.textContent = F.subErr; f.querySelector('button').disabled = false; }
  });
  try { if (localStorage.getItem('bekn_sub')) { $('#subForm').classList.add('done'); $('#subForm .ft-sub-note').textContent = F.subDone; } } catch (_) {}
}

/* ====================================================================
   ПОИСК
   ==================================================================== */
const sBox = $('#search'), qIn = $('#q');
function openSearch() { sBox.hidden = false; document.body.classList.add('noscroll'); qIn.value = ''; runSearch(); setTimeout(() => qIn.focus(), 30); }
function closeSearch() { sBox.hidden = true; document.body.classList.remove('noscroll'); }
// маленькая версия картинки для превью (если она есть)
function smallImg(src) {
  const m = /^media\/img\/([\w-]+)\.jpg$/.exec(src || '');
  return m && IMGDIMS[m[1]] && !/-sm$/.test(m[1]) ? PIC(m[1] + '-sm') : src;
}
function runSearch() {
  const q = qIn.value.trim().toLowerCase();
  const pool = []
    .concat(STORIES.filter(s => s.status === 'published').map(s => ({ k: t('nav.stories'), img: coverFor(s, 'v'), title: s.title, sub: s.excerpt, href: '#/stories/' + s.slug, txt: [s.title, s.titleEn, s.keywords, s.excerpt, s.place, s.type].concat(s.cats.map(catName)).join(' ') })))
    .concat(TRAVEL.filter(x => x.kind !== 'past').map(x => ({ k: t('nav.travel'), img: x.cover, title: x.title, sub: x.excerpt, href: '#/travel/' + x.slug, txt: [x.title, x.excerpt, x.region].join(' ') })))
    .concat(published(WORKS).map(w => ({ k: t('about.works'), img: w.cover, title: w.title, sub: w.excerpt, href: '#/about/works/' + w.slug, txt: [w.title, w.excerpt, w.cat, w.about].join(' ') })))
    .concat(SERVICES.map(s => ({ k: t('about.services'), title: s.title, sub: s.short, href: '#/about/services', txt: s.title + ' ' + s.short })));
  const res = q ? pool.filter(p => p.txt.toLowerCase().includes(q)) : pool.slice(0, 8);
  $('#results').innerHTML = res.length ? res.map(r => '<a href="' + r.href + '" class="sr' + (r.img ? ' has-img' : '') + '">' + (r.img ? '<img src="' + esc(smallImg(r.img)) + '" alt="" loading="lazy">' : '') +
    '<span class="sr-t"><span class="k">' + esc(r.k) + '</span><b>' + esc(r.title) + '</b><span>' + esc(r.sub || '') + '</span></span></a>').join('')
    : '<p class="empty">' + t('ui.noresults') + '</p>';
}
$('#searchBtn').addEventListener('click', openSearch);
$('#searchClose').addEventListener('click', closeSearch);
qIn.addEventListener('input', runSearch);
$('#results').addEventListener('click', e => { if (e.target.closest('a')) closeSearch(); });
sBox.addEventListener('click', e => { if (e.target === sBox) closeSearch(); });

/* ====================================================================
   РОУТЕР — у каждой страницы свой адрес: #/stories/sezim, #/travel/aksy …
   ==================================================================== */
const hdr = $('#hdr');
let tone = 'dark';
function setMeta(title, desc) {
  document.title = title ? title + ' — BEKNAZAURUS' : 'BEKNAZAURUS — авторское документальное медиа о Кыргызстане';
  $('meta[name="description"]').setAttribute('content', desc || 'Исследую Кыргызстан через людей, которые его создают.');
}
function route() {
  let h = location.hash.replace(/^#\/?/, '').split('?')[0];
  // старые ссылки (#stories, #story-kaibar)
  if (h.startsWith('story-')) h = 'stories/' + h.slice(6);
  const [sec, sub, item] = h.split('/');
  let html, nav = sec, title = '', desc = '', pageTone = 'dark', cls = sec || 'home';

  if (!sec || sec === 'home') { html = pageHome(); nav = ''; cls = 'home'; }
  else if (sec === 'stories' && !sub) { html = pageStories(); title = t('nav.stories'); }
  else if (sec === 'stories' && story(sub) && story(sub).status === 'published') {
    const s = story(sub); html = pageStory(s); cls = 'story-page';
    title = (s.seo && s.seo.title) || s.title; desc = (s.seo && s.seo.description) || s.excerpt;
    pageTone = s.theme === 'cinema' || !s.theme ? 'light' : 'dark';
  }
  else if (sec === 'travel' && !sub) { html = pageTravel(); title = t('nav.travel'); }
  else if (sec === 'travel' && trip(sub) && trip(sub).kind !== 'past') { const x = trip(sub); html = pageTrip(x); title = x.title; desc = x.excerpt; }
  else if (sec === 'about') {
    const p = sub || 'author';
    if (p === 'works' && item && work(item)) { const w = work(item); html = pageWork(w); title = w.title; desc = w.excerpt; pageTone = 'light'; }
    else if (p === 'project') { html = aboutProject(); title = t('about.project'); }
    else if (p === 'works') { html = aboutWorks(); title = t('about.works'); }
    else if (p === 'services') { html = aboutServices(); title = t('about.services'); }
    else if (p === 'partnership') { html = aboutPartner(); title = t('about.partner'); }
    else { html = aboutAuthor(); title = t('about.author'); }
  }
  else if (window.BKPages && BKPages.has(sec)) { const r = BKPages.render(sec, sub); html = r.html; title = r.title; cls = 'bk-' + sec; nav = ''; }
  else { location.replace('#/'); return; }
  if (html === '') return;

  app.innerHTML = html;
  app.className = 'pg-' + cls;
  tone = pageTone;
  document.body.classList.toggle('home-light', cls === 'home');
  document.body.classList.toggle('light-top', !!$('.hero-light'));
  document.body.classList.toggle('dark-page', cls === 'story-page' && /t-cinema/.test(html.slice(0, 40)));
  setMeta(title, desc);
  $$('#mainnav a').forEach(a => a.classList.toggle('active', a.dataset.nav === nav));
  window.scrollTo(0, 0);
  if ($('#grid')) renderGrid();
  watchCards(); prepVideos(); observeReveal(); checkBroken(); updateHeader();
  if (window.mountSocial) mountSocial();
  const sn = $('.subnav'), act = sn && $('a.active', sn);
  if (act) sn.scrollLeft = act.offsetLeft - (sn.clientWidth - act.offsetWidth) / 2;
  if (window.BKPages && BKPages.has(sec)) BKPages.mount(sec, sub, item);
  if (cls === 'story-page') addReadTime();
  readBar.hidden = cls !== 'story-page'; onScrollUi();
  if (window.BK && BK.track && BK.ready) BK.track('/' + h);
}

/* ---------- время чтения и полоса прогресса в статьях ---------- */
const readBar = document.createElement('div');
readBar.id = 'readbar'; readBar.hidden = true; readBar.innerHTML = '<i></i>';
document.body.appendChild(readBar);
function addReadTime() {
  const words = (app.innerText || '').split(/\s+/).filter(Boolean).length;
  const vids = $$('video[controls], .yt-facade', app).length;
  const min = Math.max(1, Math.round(words / 180));
  const txt = { ru: min + ' мин чтения', ky: min + ' мүн окуу', en: min + ' min read' }[lang] || min + ' мин';
  const at = $('.b-hero .in, .hf-txt, .b-comic-cover, .story header', app);
  if (at && !$('.read-time', app)) at.insertAdjacentHTML('beforeend', '<p class="read-time">' + txt + (vids ? ' · ▶ ' + vids : '') + '</p>');
}

/* ---------- кнопка «наверх» ---------- */
const toTop = document.createElement('button');
toTop.id = 'totop'; toTop.type = 'button'; toTop.setAttribute('aria-label', 'Наверх'); toTop.innerHTML = '↑';
toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
document.body.appendChild(toTop);
function onScrollUi() {
  const max = document.documentElement.scrollHeight - innerHeight;
  if (!readBar.hidden) readBar.firstChild.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
  toTop.classList.toggle('show', scrollY > innerHeight * 1.5);
}
window.addEventListener('scroll', onScrollUi, { passive: true });
let lastY = 0;
function updateHeader() {
  const y = scrollY, solid = y > 40;
  hdr.classList.toggle('solid', solid);
  hdr.classList.toggle('light', !solid && tone === 'light');
  // при прокрутке вниз шапка прячется, при прокрутке вверх — появляется
  if (Math.abs(y - lastY) > 6) { hdr.classList.toggle('hide', y > lastY && y > 300 && sBox.hidden); lastY = y; }
}
window.addEventListener('scroll', updateHeader, { passive: true });
window.addEventListener('hashchange', route);

/* ---------- клики: фильтры, YouTube, лайтбокс, услуги ---------- */
const lb = $('#lb');
document.addEventListener('click', e => {
  const chip = e.target.closest('#chips .chip');
  if (chip) { filter = chip.dataset.f; $('#chips').innerHTML = chips(); renderGrid(); return; }
  const wchip = e.target.closest('#wchips .chip');
  if (wchip) { workFilter = wchip.dataset.w; const y = scrollY; route(); window.scrollTo(0, y); return; }
  const yt = e.target.closest('.yt-facade');
  if (yt) { yt.outerHTML = '<div class="yt-frame"><iframe src="' + ytEmbed(yt.dataset.yt) + '" title="Фильм" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe></div>'; return; }
  const disc = e.target.closest('[data-discuss]');
  if (disc) { e.preventDefault(); const f = $('#svcForm'); f.scrollIntoView({ behavior: 'smooth' }); const m = $('#service-msg'); if (m) m.value = 'Интересует: ' + disc.dataset.discuss + '\n'; return; }
  const img = e.target.closest('img[data-zoom]');
  if (img) { $('img', lb).src = img.dataset.full || img.currentSrc || img.src; lb.classList.add('open'); return; }
  if (e.target.closest('#lb')) lb.classList.remove('open');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { lb.classList.remove('open'); if (!sBox.hidden) closeSearch(); } });

/* ---------- появление при прокрутке ---------- */
const revealObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); } }), { threshold: .12 });
const observeReveal = () => {
  $$('.rv:not(.in)').forEach(el => revealObs.observe(el));
  // главная: секции плавно появляются при прокрутке
  $$('.pg-home .fh:not(.fh-hero), .pg-home .fh-cards').forEach(el => { if (!el.classList.contains('in')) { el.classList.add('rvs'); revealObs.observe(el); } });
  // остальные страницы: секции мягко проявляются
  $$('#app:not(.pg-home):not([class*="pg-bk-"]) > section:not(:first-child)').forEach(el => {
    if (el.classList.contains('in') || el.querySelector('#chips') || el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('rvsec'); revealObs.observe(el);
  });
  $$('.pins .pin').forEach((el, i) => { if (!el.classList.contains('in')) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; el.classList.add('rvp'); revealObs.observe(el); } });
};

/* ---------- язык ---------- */
function setLang(l) {
  lang = UI[l] ? l : 'ru';
  document.documentElement.lang = lang;
  $$('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  $$('.langsw button').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
  qIn.placeholder = lang === 'en' ? 'Search stories, journeys and works' : lang === 'ky' ? 'Окуялар, саякаттар жана иштер боюнча издөө' : 'Поиск по историям, путешествиям и работам';
  try { localStorage.setItem('bekn_lang', lang); } catch (e) {}
  if (window.BK && BK.relang) BK.relang();
  renderFooter();
  if (window.BKacct) BKacct();
  if (app.innerHTML) { const y = scrollY; route(); window.scrollTo(0, y); }
}
$$('.langsw button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

/* ---------- музыка ---------- */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sndBtn = $('#sound');
const music = new Audio('media/audio/ethno-calm.mp3');
music.loop = true; music.preload = 'auto'; music.volume = 0;
const VOL = .32;
let wantMusic = true, playing = false, ducked = false, fadeTimer = null;
try { if (localStorage.getItem('bekn_music') === 'off') wantMusic = false; } catch (e) {}
function fadeTo(v, ms) {
  clearInterval(fadeTimer);
  const start = music.volume, steps = Math.max(1, Math.round(ms / 50)); let i = 0;
  fadeTimer = setInterval(() => {
    i++; music.volume = clamp(start + (v - start) * (i / steps), 0, 1);
    if (i >= steps) { clearInterval(fadeTimer); if (v === 0 && !wantMusic) music.pause(); }
  }, 50);
}
function sndUi(state) {
  sndBtn.classList.toggle('on', state === 'on'); sndBtn.classList.toggle('wait', state === 'wait');
  sndBtn.setAttribute('aria-pressed', state === 'on' ? 'true' : 'false');
}
function startMusic() {
  if (!wantMusic || playing) return Promise.resolve();
  return music.play().then(() => { playing = true; sndUi('on'); if (!ducked) fadeTo(VOL, 3000); });
}
function stopMusic() { wantMusic = false; try { localStorage.setItem('bekn_music', 'off'); } catch (e) {} playing = false; sndUi('off'); fadeTo(0, 700); }
sndBtn.addEventListener('click', () => {
  if (sndBtn.classList.contains('on')) { stopMusic(); return; }
  wantMusic = true; try { localStorage.setItem('bekn_music', 'on'); } catch (e) {}
  startMusic().catch(() => {});
});
if (wantMusic) {
  startMusic().catch(() => {
    sndUi('wait');
    const go = () => { startMusic().catch(() => {}); ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.removeEventListener(ev, go, true)); };
    ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, go, true));
  });
} else sndUi('off');
function duck(on) { ducked = on; if (playing) fadeTo(on ? 0.04 : VOL, 900); }
document.addEventListener('play', e => { if (e.target.tagName === 'VIDEO' && !e.target.muted) duck(true); }, true);
['pause', 'ended'].forEach(ev => document.addEventListener(ev, e => { if (e.target.tagName === 'VIDEO' && !e.target.muted) duck(false); }, true));
// YouTube-фильм со звуком тоже приглушает музыку
document.addEventListener('click', e => { if (e.target.closest('.yt-facade')) duck(true); });
window.addEventListener('hashchange', () => { if (ducked) duck(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden) music.pause(); else if (playing && wantMusic) music.play().catch(() => {}); });

/* ---------- старт ---------- */
let saved = 'ru';
try { saved = localStorage.getItem('bekn_lang') || 'ru'; } catch (e) {}
lang = UI[saved] ? saved : 'ru';
setLang(lang);
if (!app.innerHTML) route();
if (window.BK && BK.on) {
  BK.init().then(() => { const y = scrollY; route(); window.scrollTo(0, y); if (window.BKacct) BKacct(); });
  BK.onChange(() => { const y = scrollY; route(); window.scrollTo(0, y); });
} else if (window.BKacct) BKacct();
