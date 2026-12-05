/* BEKNAZAURUS — вход, регистрация, личный кабинет, оплата и админ-панель.
   Страницы: #/login  #/register  #/account  #/admin/<раздел>/<slug> */
(function () {
  const h = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const app = () => document.getElementById('app');
  const money = n => Number(n).toLocaleString('ru-RU') + ' сом';
  const date = d => d ? new Date(d).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  const STATUS = { pending: 'Ожидает оплаты', paid: 'Оплачен', failed: 'Не прошла', cancelled: 'Отменён', refunded: 'Возврат' };
  const KIND = { travel: 'Путешествие', service: 'Услуга', donation: 'Поддержка проекта' };
  const translit = s => s.toLowerCase().replace(/[а-яёөүң]/g, c => ({ а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', ө: 'o', ү: 'u', ң: 'n' }[c] || '')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

  const notConnected = () =>
    '<section class="auth"><div class="auth-box"><h1 class="display md">База данных не подключена</h1>' +
    '<p class="muted">Чтобы работали вход, регистрация, оплата и админ-панель, заполните supabase-config.js (адрес проекта и ключ anon public). Инструкция — в README.txt.</p>' +
    '<a class="pill-link" href="#/">На главную</a></div></section>';

  /* ============ ВХОД / РЕГИСТРАЦИЯ ============ */
  function authPage(mode) {
    if (!BK.on) return notConnected();
    if (!BK.ready) return '<section class="auth"><div class="auth-box"><p class="muted">Загрузка…</p></div></section>';
    if (BK.user) { const nx = new URLSearchParams(location.hash.split('?')[1] || '').get('next'); location.replace(nx || '#/account'); return ''; }
    const reg = mode === 'register';
    return '<section class="auth"><form class="auth-box" id="authForm" data-mode="' + mode + '">' +
      '<p class="label">BEKNAZAURUS</p><h1 class="display md">' + (reg ? 'Регистрация' : 'Вход') + '</h1>' +
      (reg ? '<div class="field"><label for="a-name">Имя</label><input id="a-name" autocomplete="name" required></div>' : '') +
      '<div class="field"><label for="a-email">Email</label><input id="a-email" type="email" autocomplete="email" required></div>' +
      '<div class="field"><label for="a-pass">Пароль</label><input id="a-pass" type="password" minlength="6" autocomplete="' + (reg ? 'new-password' : 'current-password') + '" required></div>' +
      '<button class="btn" type="submit">' + (reg ? 'Создать аккаунт' : 'Войти') + '</button>' +
      '<p class="note" role="status"></p>' +
      '<p class="auth-alt">' + (reg ? 'Уже есть аккаунт? <a href="#/login">Войти</a>' : 'Нет аккаунта? <a href="#/register">Зарегистрироваться</a> · <a href="#" id="forgot">Забыли пароль?</a>') + '</p>' +
      '</form></section>';
  }
  function mountAuth() {
    const f = q('#authForm'); if (!f) return;
    const note = q('.note', f);
    const next = new URLSearchParams(location.hash.split('?')[1] || '').get('next');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const email = q('#a-email').value.trim(), pass = q('#a-pass').value;
      note.textContent = '…'; note.className = 'note';
      try {
        if (f.dataset.mode === 'register') {
          const r = await BK.signUp(email, pass, q('#a-name').value.trim());
          if (!r.session) { note.textContent = 'Готово! Мы отправили письмо на ' + email + ' — подтвердите адрес и войдите.'; return; }
        } else await BK.signIn(email, pass);
        location.hash = next || '#/account';
      } catch (err) { note.className = 'note err'; note.textContent = humanError(err); }
    });
    const fg = q('#forgot');
    if (fg) fg.addEventListener('click', async e => {
      e.preventDefault();
      const email = q('#a-email').value.trim();
      if (!email) { note.className = 'note err'; note.textContent = 'Введите email, затем нажмите «Забыли пароль?»'; return; }
      try { await BK.resetPassword(email); note.className = 'note'; note.textContent = 'Письмо для восстановления пароля отправлено.'; }
      catch (err) { note.className = 'note err'; note.textContent = humanError(err); }
    });
  }
  function humanError(e) {
    const m = (e && e.message) || String(e);
    if (/Invalid login/i.test(m)) return 'Неверный email или пароль.';
    if (/already registered/i.test(m)) return 'Этот email уже зарегистрирован.';
    if (/Email not confirmed/i.test(m)) return 'Подтвердите email по ссылке из письма.';
    if (/at least 6/i.test(m)) return 'Пароль — минимум 6 символов.';
    return m;
  }

  /* ============ ЛИЧНЫЙ КАБИНЕТ ============ */
  function accountPage() {
    if (!BK.on) return notConnected();
    if (!BK.ready) return '<section class="auth"><div class="auth-box"><p class="muted">Загрузка…</p></div></section>';
    if (!BK.user) { location.replace('#/login?next=' + encodeURIComponent('#/account')); return ''; }
    const p = new URLSearchParams(location.hash.split('?')[1] || '');
    return '<section class="auth acc"><div class="acc-box">' +
      '<p class="label">Личный кабинет</p><h1 class="display md">' + h((BK.profile && BK.profile.name) || BK.user.email) + '</h1>' +
      '<p class="muted">' + h(BK.user.email) + (BK.isAdmin ? ' · <b class="c-yellow">администратор</b>' : '') + '</p>' +
      (p.get('paid') ? '<p class="ok-msg">Спасибо! Оплата прошла. Статус заказа обновится через несколько секунд.</p>' : '') +
      (p.get('failed') ? '<p class="err-msg">Оплата не прошла. Можно попробовать ещё раз.</p>' : '') +
      '<div class="acc-actions">' + (BK.isAdmin ? '<a class="pill-link" href="#/admin">Админ-панель →</a>' : '') +
      '<button class="pill-link ghost" id="logout">Выйти</button></div>' +
      '<h2 class="display sm" style="margin:44px 0 16px">Мои заказы</h2><div id="myOrders" class="muted">Загрузка…</div>' +
      '</div></section>';
  }
  async function mountAccount() {
    const lo = q('#logout'); if (lo) lo.onclick = async () => { await BK.signOut(); location.hash = '#/'; };
    const box = q('#myOrders'); if (!box) return;
    try {
      const list = await BK.myOrders();
      box.innerHTML = list.length ? '<div class="tbl">' + list.map(o =>
        '<div class="tr"><span>' + date(o.created_at) + '</span><b>' + h(o.title) + '</b><span>' + money(o.amount) + '</span>' +
        '<span class="st st-' + o.status + '">' + STATUS[o.status] + '</span>' +
        '<span>' + (o.status === 'pending' ? '<button class="mini" data-pay="' + o.id + '">Оплатить</button> <button class="mini ghost" data-cancel="' + o.id + '">Отменить</button>' : '') + '</span></div>').join('') + '</div>'
        : '<p>Заказов пока нет.</p>';
    } catch (e) { box.textContent = humanError(e); }
  }

  /* ============ ОПЛАТА ============ */
  function checkout(o) {
    if (!BK.on) { alertBox('Онлайн-оплата появится после подключения базы данных. Пока оставьте заявку в форме ниже.'); return; }
    if (!BK.user) { location.hash = '#/login?next=' + encodeURIComponent(location.hash || '#/'); return; }
    const free = o.kind === 'donation';
    const m = document.createElement('div');
    m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<form class="modal-box" id="payForm"><button type="button" class="x" aria-label="Закрыть">×</button>' +
      '<p class="label">' + KIND[o.kind] + '</p><h2 class="display sm">' + h(o.title) + '</h2>' +
      '<div class="field"><label for="p-amount">Сумма, сом</label><input id="p-amount" type="number" min="1" step="1" value="' + (o.amount || '') + '"' + (free ? '' : ' readonly') + ' required></div>' +
      '<div class="field"><label for="p-name">Имя</label><input id="p-name" required value="' + h((BK.profile && BK.profile.name) || '') + '"></div>' +
      '<div class="field"><label for="p-contact">Телефон или WhatsApp</label><input id="p-contact" required></div>' +
      '<div class="field"><label for="p-note">Комментарий</label><textarea id="p-note"></textarea></div>' +
      '<button class="btn" type="submit">Перейти к оплате</button><p class="note" role="status"></p>' +
      '<p class="muted small">Оплата проходит на защищённой странице FreedomPay: Visa, Mastercard, Элкарт.</p></form>';
    document.body.appendChild(m);
    const close = () => m.remove();
    q('.x', m).onclick = close; m.onclick = e => { if (e.target === m) close(); };
    q('#payForm', m).addEventListener('submit', async e => {
      e.preventDefault();
      const note = q('.note', m); note.className = 'note'; note.textContent = 'Создаём заказ…';
      try {
        const order = await BK.createOrder({ kind: o.kind, slug: o.slug, title: o.title, amount: +q('#p-amount', m).value, name: q('#p-name', m).value, contact: q('#p-contact', m).value, note: q('#p-note', m).value });
        note.textContent = 'Переходим к оплате…';
        location.href = await BK.pay(order.id);
      } catch (err) { note.className = 'note err'; note.textContent = humanError(err); }
    });
  }
  function alertBox(text) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="modal-box"><button type="button" class="x" aria-label="Закрыть">×</button><p>' + h(text) + '</p></div>';
    document.body.appendChild(m); m.onclick = e => { if (e.target === m || e.target.classList.contains('x')) m.remove(); };
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-checkout]');
    if (b) { e.preventDefault(); checkout(JSON.parse(b.dataset.checkout)); return; }
    const pay = e.target.closest('[data-pay]');
    if (pay) { pay.disabled = true; try { location.href = await BK.pay(pay.dataset.pay); } catch (err) { alertBox(humanError(err)); pay.disabled = false; } return; }
    const cancel = e.target.closest('[data-cancel]');
    if (cancel) { await BK.cancelOrder(cancel.dataset.cancel); mountAccount(); }
  });

  /* ============ АДМИН-ПАНЕЛЬ ============ */
  const IC = {
    dashboard: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
    stories: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5z"/><path d="M8 10h8M8 14h8M8 18h5"/></svg>',
    travel: '<svg viewBox="0 0 24 24"><path d="M3 20l6-12 4 7 3-4 5 9z"/><circle cx="17" cy="6" r="2"/></svg>',
    works: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/></svg>',
    services: '<svg viewBox="0 0 24 24"><path d="M4 7h16v12H4z"/><path d="M9 7V5h6v2"/></svg>',
    orders: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/></svg>',
    messages: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    comments: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3.3-6 6.5-6s6 2 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14c3 0 5 1.6 5.5 5"/></svg>'
  };
  const TABS = [['dashboard', 'Обзор'], ['stories', 'Статьи и истории'], ['travel', 'Путешествия'], ['works', 'Работы'], ['services', 'Услуги'], ['orders', 'Заказы'], ['messages', 'Сообщения'], ['comments', 'Комментарии'], ['users', 'Пользователи'], ['settings', 'Настройки']];
  const ST = { draft: 'Черновик', published: 'Опубликовано', soon: 'Скоро', hidden: 'Скрыто' };

  // поля редакторов (type: text | area | lines | number | select | checks | image | images | parts)
  const FIELDS = {
    stories: [
      ['title', 'Название', 'text', 1], ['excerpt', 'Короткое описание для карточки (1–2 строки)', 'area', 1],
      ['type', 'Тип материала', 'select', 0, ['Article', 'Photo story', 'Video', 'Film', 'Photo', 'Comic', 'Другой']],
      ['cats', 'Категории', 'checks', 0, [['people', 'Люди'], ['places', 'Места'], ['culture', 'Культура'], ['journey', 'Путешествия']]],
      ['place', 'Место', 'text'], ['date', 'Дата / год', 'text'],
      ['publishAt', 'Опубликовать автоматически (дата и время, необязательно)', 'datetime'],
      ['cover.img', 'Обложка вертикальная — для карточек (2:3)', 'image'], ['coverWide', 'Обложка горизонтальная — для широких блоков (16:9)', 'image'],
      ['cover.video', 'Видео-превью для карточки (.mp4, необязательно)', 'text'],
      ['parts', 'Содержание статьи', 'parts'],
      ['travel', 'Связанное путешествие (slug)', 'text'], ['seo.title', 'SEO title', 'text'], ['seo.description', 'SEO description', 'area']],
    travel: [
      ['title', 'Название', 'text', 1], ['kind', 'Тип', 'select', 0, [['author', 'Авторское'], ['expedition', 'Экспедиция'], ['past', 'Прошедшее']]],
      ['status', 'Статус набора', 'select', 0, Object.entries(TRAVEL_STATUS)], ['region', 'Регион', 'text'], ['excerpt', 'Краткое описание', 'area'],
      ['duration', 'Продолжительность', 'text'], ['dates', 'Даты', 'text'], ['price', 'Стоимость (текст)', 'text'],
      ['priceKGS', 'Цена для онлайн-оплаты, сом (пусто — без оплаты)', 'number'], ['seats', 'Количество мест', 'text'], ['year', 'Год (для архива)', 'text'],
      ['cover', 'Обложка', 'image'], ['gallery', 'Галерея', 'images'], ['about', 'О путешествии', 'area'], ['why', 'История маршрута', 'area'],
      ['route', 'Маршрут (по строке на точку)', 'lines'], ['program', 'Программа (строка: «День 1 | описание»)', 'lines'],
      ['see', 'Что увидим', 'area'], ['meet', 'С кем познакомимся', 'area'], ['stay', 'Где будем жить', 'area'], ['taste', 'Что попробуем', 'area'],
      ['includes', 'Что входит (по строке)', 'lines'], ['excludes', 'Что не входит (по строке)', 'lines'], ['stories', 'Связанные истории (slug по строке)', 'lines']],
    works: [
      ['title', 'Название', 'text', 1], ['kind', 'Тип в разделе «Работы»', 'select', 0, [['video', 'Видео'], ['film', 'Кино'], ['photo', 'Фото'], ['article', 'Публикация']]],
      ['cat', 'Категория', 'select', 0, WORK_CATS], ['year', 'Год', 'text'], ['cover', 'Обложка', 'image'],
      ['tagline', 'Слоган', 'text'], ['excerpt', 'Кратко', 'area'], ['about', 'О проекте', 'area'], ['task', 'Задача', 'area'], ['role', 'Моя роль', 'area'],
      ['process', 'Процесс', 'area'], ['result', 'Результат', 'area'], ['team', 'Команда', 'area'], ['video', 'Видео (.mp4)', 'text'], ['youtube', 'YouTube ID', 'text'], ['story', 'Связанная история (slug)', 'text']],
    services: [
      ['title', 'Название', 'text', 1], ['short', 'Кратко', 'text'], ['who', 'Для кого', 'text'], ['task', 'Какую задачу решает', 'area'],
      ['scope', 'Состав работ (по строке)', 'lines'], ['format', 'Формат сотрудничества', 'text'], ['price', 'Стоимость (текст)', 'text'],
      ['priceKGS', 'Цена для онлайн-оплаты, сом (пусто — только «Обсудить»)', 'number']]
  };
  const getP = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const setP = (o, path, v) => { const ks = path.split('.'); let c = o; ks.slice(0, -1).forEach(k => { c = c[k] = c[k] && typeof c[k] === 'object' ? c[k] : {}; }); c[ks[ks.length - 1]] = v; };
  const thumb = u => !u ? '' : /^(https?:|media\/)/.test(u) ? u : 'media/img/' + u + '-sm.jpg';

  function adminPage(sub) {
    if (!BK.on) return notConnected();
    if (!BK.ready) return '<section class="auth"><div class="auth-box"><p class="muted">Загрузка…</p></div></section>';
    if (!BK.user) { location.replace('#/login?next=' + encodeURIComponent('#/admin')); return ''; }
    if (!BK.isAdmin) return '<section class="auth"><div class="auth-box"><h1 class="display md">Нет доступа</h1><p class="muted">Админ-панель доступна только администратору.</p><a class="pill-link" href="#/account">Личный кабинет</a></div></section>';
    const tab = sub || 'dashboard';
    return '<section class="adm"><aside class="adm-nav"><div class="adm-brand"><b>BEKNAZAURUS</b><span>Панель управления</span></div>' +
      TABS.map(t => '<a href="#/admin/' + t[0] + '"' + (t[0] === tab ? ' class="active"' : '') + '>' + IC[t[0]] + '<span>' + t[1] + '</span></a>').join('') +
      '<div class="adm-nav-foot"><a href="#/" target="_blank">↗ Открыть сайт</a><a href="#/account">Мой кабинет</a></div></aside>' +
      '<div class="adm-main" id="admMain"><p class="muted">Загрузка…</p></div></section>';
  }

  /* ---------- Обзор ---------- */
  async function dashboard(main) {
    const db = BK.db;
    const [orders, msgs, coms, users, stats] = await Promise.all([BK.admin.orders(), BK.admin.messages(),
      db.from('comments').select('id,author_name,body,target,created_at').order('created_at', { ascending: false }).limit(5), BK.admin.users(), BK.admin.stats(30)]);
    const subs = msgs.filter(m => m.form === 'subscribe'), forms = msgs.filter(m => m.form !== 'subscribe');
    const count = c => { const d = (BK.items || []).filter(i => i.collection === c); const s = new Set(d.map(i => i.slug)); return d.length + BK.statics[c].filter(x => !s.has(x.slug)).length; };
    const drafts = (BK.items || []).filter(i => i.status === 'draft').length;
    const paid = orders.filter(o => o.status === 'paid').reduce((a, o) => a + Number(o.amount), 0);
    const tile = (n, l, href, accent) => '<a class="dash-tile' + (accent ? ' accent' : '') + '" href="' + href + '"><b>' + n + '</b><span>' + l + '</span></a>';
    const comList = (coms.data || []);
    main.innerHTML = '<div class="adm-head"><div><p class="label">Добро пожаловать</p><h1 class="display md">' + h((BK.profile && BK.profile.name) || 'Обзор') + '</h1></div>' +
      '<div class="dash-actions"><a class="pill-link" href="#/admin/stories/new">+ Новая статья</a><a class="pill-link ghost" href="#/admin/travel/new">+ Путешествие</a><a class="pill-link ghost" href="#/admin/works/new">+ Работа</a></div></div>' +
      '<div class="dash-grid">' +
        tile(count('stories'), 'статей и историй', '#/admin/stories') + tile(drafts, 'черновиков', '#/admin/stories') +
        tile(count('travel'), 'путешествий', '#/admin/travel') + tile(count('works'), 'работ', '#/admin/works') +
        tile(money(paid), 'оплачено', '#/admin/orders', 1) + tile(orders.filter(o => o.status === 'pending').length, 'ждут оплаты', '#/admin/orders') +
        tile(forms.filter(m => !m.is_read).length, 'новых сообщений', '#/admin/messages', forms.some(m => !m.is_read)) + tile(users.length, 'пользователей', '#/admin/users') +
      '</div>' + statsCard(stats) +
      '<div class="dash-cols"><div class="dash-card"><div class="dash-card-h"><h3>Последние комментарии</h3><a href="#/admin/comments">Все →</a></div>' +
        (comList.length ? comList.map(c => '<p class="dash-li"><b>' + h(c.author_name || '—') + '</b> ' + h(c.body.slice(0, 90)) + '<small>' + date(c.created_at) + ' · ' + h(c.target) + '</small></p>').join('') : '<p class="muted small">Пока нет.</p>') + '</div>' +
      '<div class="dash-card"><div class="dash-card-h"><h3>Сообщения из форм</h3><a href="#/admin/messages">Все →</a></div>' +
        (forms.length ? forms.slice(0, 5).map(m => '<p class="dash-li' + (m.is_read ? '' : ' new') + '"><b>' + h(m.form) + '</b> ' + h(Object.values(m.data || {}).join(' · ').slice(0, 90)) + '<small>' + date(m.created_at) + '</small></p>').join('') : '<p class="muted small">Пока нет.</p>') + '</div></div>' +
      '<div class="dash-cols"><div class="dash-card"><div class="dash-card-h"><h3>Подписчики · ' + subs.length + '</h3>' + (subs.length ? '<button type="button" class="mini" id="subsCsv">Скачать список (CSV)</button>' : '') + '</div>' +
        '<p class="muted small">Люди, которые оставили почту в подвале сайта, чтобы получать новые истории.</p></div>' +
      '<div class="dash-card"><div class="dash-card-h"><h3>Резервная копия</h3><button type="button" class="mini" id="backupBtn">Скачать всё (JSON)</button></div>' +
        '<p class="muted small">Статьи, заказы, сообщения, комментарии, лайки и пользователи одним файлом. Делайте раз в неделю и храните на диске.</p></div></div>';
    const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    const bb = q('#backupBtn', main);
    bb.onclick = async () => { bb.textContent = 'Собираю…'; const data = await BK.admin.backup(); dl('beknazaurus-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(data, null, 2), 'application/json'); bb.textContent = 'Скачать всё (JSON)'; };
    const sc = q('#subsCsv', main);
    if (sc) sc.onclick = () => dl('subscribers.csv', '\ufeffemail,язык,дата\n' + subs.map(m => [m.data.email, m.data.lang || '', m.created_at.slice(0, 10)].join(',')).join('\n'), 'text/csv');
  }

  function statsCard(st) {
    if (!st) return '<div class="dash-card dash-stats"><div class="dash-card-h"><h3>Посещаемость</h3></div><p class="muted small">Статистика появится после обновления базы (файл supabase/extras.sql).</p></div>';
    const days = [], map = Object.fromEntries((st.daily || []).map(d => [d.d, d.n]));
    for (let i = 29; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); const k = d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Bishkek' }); days.push([k, map[k] || 0]); }
    const max = Math.max(1, ...days.map(d => d[1]));
    const name = p => { const m = p.match(/^\/(stories|travel|about\/works)\/([\w-]+)/); if (m) { const x = (m[1] === 'stories' ? STORIES : m[1] === 'travel' ? TRAVEL : WORKS).find(i => i.slug === m[2]); if (x) return x.title; } return ({ '/': 'Главная', '/stories': 'Истории', '/travel': 'Путешествия', '/about/author': 'Об авторе', '/about/project': 'О проекте', '/about/works': 'Работы', '/about/services': 'Услуги', '/about/partnership': 'Партнёрство' })[p] || p; };
    return '<div class="dash-card dash-stats"><div class="dash-card-h"><h3>Посещаемость · 30 дней</h3><span class="muted small">сегодня: <b>' + st.today + '</b> · за месяц: <b>' + st.total + '</b></span></div>' +
      '<div class="spark">' + days.map(d => '<i style="height:' + Math.max(3, Math.round(d[1] / max * 100)) + '%" title="' + d[0] + ': ' + d[1] + '"></i>').join('') + '</div>' +
      '<div class="dash-cols"><div><p class="label">Популярные страницы</p>' + ((st.top || []).map(x => '<p class="dash-li"><b>' + x.n + '</b> ' + h(name(x.path)) + '</p>').join('') || '<p class="muted small">Пока нет данных.</p>') + '</div>' +
      '<div><p class="label">Откуда приходят</p>' + ((st.refs || []).map(x => '<p class="dash-li"><b>' + x.n + '</b> ' + h(x.ref) + '</p>').join('') || '<p class="muted small">Пока нет данных.</p>') + '</div></div></div>';
  }

  /* ---------- Списки ---------- */
  function listCollection(coll) {
    const db = (BK.items || []).filter(i => i.collection === coll);
    const dbSlugs = new Set(db.map(i => i.slug));
    const rows = db.map(i => ({ slug: i.slug, title: i.data.title, st: i.status === 'published' && i.data.publishAt && new Date(i.data.publishAt) > new Date() ? 'scheduled' : i.status, when: i.data.publishAt, src: 'db', at: i.updated_at, img: (i.data.cover && i.data.cover.img) || i.data.coverWide || (typeof i.data.cover === 'string' ? i.data.cover : '') }))
      .concat(BK.statics[coll].filter(x => !dbSlugs.has(x.slug)).map(x => ({ slug: x.slug, title: x.title, st: x.status || 'published', src: 'file', img: (x.cover && x.cover.img) || x.coverWide || (typeof x.cover === 'string' ? x.cover : '') })));
    return '<div class="adm-head"><h1 class="display md">' + TABS.find(t => t[0] === coll)[1] + '</h1>' +
      '<a class="pill-link" href="#/admin/' + coll + '/new">+ Создать</a></div>' +
      '<div class="adm-tools"><input type="search" id="admSearch" placeholder="Поиск по названию…"><span class="muted small">«из файла» — запись из content.js: после сохранения она переедет в базу.</span></div>' +
      '<div class="adm-list">' + rows.map(r => '<a class="adm-row" href="#/admin/' + coll + '/' + encodeURIComponent(r.slug) + '" data-s="' + h((r.title + ' ' + r.slug).toLowerCase()) + '">' +
        '<span class="adm-th">' + (r.img ? '<img src="' + h(thumb(r.img)) + '" alt="" loading="lazy">' : '') + '</span>' +
        '<span class="adm-row-t"><b>' + h(r.title) + '</b><small>' + h(r.slug) + (r.at ? ' · ' + date(r.at) : '') + '</small></span>' +
        '<span class="chip-st st-' + h(r.st) + '">' + (r.st === 'scheduled' ? '⏱ ' + new Date(r.when).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : h(ST[r.st] || TRAVEL_STATUS[r.st] || r.st)) + '</span>' +
        '<span class="src src-' + r.src + '">' + (r.src === 'db' ? 'в базе' : 'из файла') + '</span></a>').join('') + '</div>';
  }

  /* ---------- Конструктор статьи ---------- */
  const PT = { h2: 'Заголовок', text: 'Текст', quote: 'Цитата', photo: 'Фото', gallery: 'Галерея', video: 'Видео', youtube: 'YouTube', divider: 'Разделитель' };
  const TEMPLATES = {
    article: [{ t: 'text', html: '<p>Вступление: о ком или о чём эта история и почему она важна.</p>' }, { t: 'photo', src: '', size: 'wide' }, { t: 'h2', text: 'Подзаголовок' }, { t: 'text', html: '<p>Основной текст.</p>' }, { t: 'quote', text: 'Яркая цитата героя' }, { t: 'gallery', items: [] }],
    photo: [{ t: 'text', html: '<p>Пара строк о серии.</p>' }, { t: 'photo', src: '', size: 'full' }, { t: 'gallery', items: [] }, { t: 'photo', src: '', size: 'wide' }, { t: 'text', html: '<p>Финальная мысль.</p>' }],
    video: [{ t: 'youtube', id: '', title: 'Смотреть' }, { t: 'text', html: '<p>О чём это видео и кто в нём.</p>' }, { t: 'quote', text: '' }, { t: 'gallery', items: [] }]
  };
  function imgPick(f, val, ph) {
    return '<div class="bk-img" data-f="' + f + '"><input value="' + h(val || '') + '" placeholder="' + (ph || 'Ссылка на фото или загрузите') + '"><label class="mini up">Загрузить<input type="file" accept="image/*" hidden></label>' + (val ? '<img src="' + h(thumb(val)) + '" alt="">' : '') + '</div>';
  }
  function partHtml(p) {
    let body = '';
    if (p.t === 'h2') body = '<input class="bk-in bk-h2" data-f="text" value="' + h(p.text) + '" placeholder="Подзаголовок">';
    if (p.t === 'text') body = '<div class="bk-bar"><button type="button" data-cmd="bold"><b>Ж</b></button><button type="button" data-cmd="italic"><i>К</i></button><button type="button" data-cmd="insertUnorderedList">• Список</button><button type="button" data-cmd="link">Ссылка</button></div><div class="bk-rich" contenteditable="true" data-f="html">' + (p.html || '<p></p>') + '</div>';
    if (p.t === 'quote') body = '<textarea class="bk-in" data-f="text" placeholder="Текст цитаты">' + h(p.text) + '</textarea><input class="bk-in" data-f="author" value="' + h(p.author) + '" placeholder="Автор (необязательно)">';
    if (p.t === 'photo') body = imgPick('src', p.src) + '<div class="bk-row"><input class="bk-in" data-f="caption" value="' + h(p.caption) + '" placeholder="Подпись к фото"><select data-f="size">' + [['normal', 'Обычное'], ['wide', 'Широкое'], ['full', 'На всю ширину']].map(o => '<option value="' + o[0] + '"' + (p.size === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>';
    if (p.t === 'gallery') body = '<div class="imgs bk-gal" data-f="items">' + (p.items || []).map(u => '<span class="th"><img src="' + h(thumb(u)) + '" alt="" data-v="' + h(u) + '"><button type="button" class="rm" aria-label="Убрать">×</button></span>').join('') + '<label class="mini up">+ Фото<input type="file" accept="image/*" multiple hidden></label></div>';
    if (p.t === 'video') body = '<div class="bk-img" data-f="src"><input value="' + h(p.src) + '" placeholder="Ссылка на .mp4 или загрузите (до 50 МБ)"><label class="mini up">Загрузить<input type="file" accept="video/mp4" hidden></label></div>' + imgPick('poster', p.poster, 'Кадр-обложка (необязательно)') + '<div class="bk-row"><input class="bk-in" data-f="caption" value="' + h(p.caption) + '" placeholder="Подпись"><label class="bk-chk"><input type="checkbox" data-f="vertical"' + (p.vertical ? ' checked' : '') + '> Вертикальное</label></div>';
    if (p.t === 'youtube') body = '<div class="bk-row"><input class="bk-in" data-f="id" value="' + h(p.id) + '" placeholder="Ссылка на YouTube"><input class="bk-in" data-f="title" value="' + h(p.title) + '" placeholder="Заголовок блока, например «Смотреть фильм»"></div>';
    if (p.t === 'divider') body = '<p class="muted small" style="text-align:center">— разделитель —</p>';
    return '<div class="bk" data-t="' + p.t + '"><div class="bk-head"><span class="bk-drag" title="Перетащите, чтобы поменять порядок" aria-hidden="true">⠿</span><span class="bk-type">' + PT[p.t] + '</span><span class="bk-tools"><button type="button" data-a="up" title="Выше">↑</button><button type="button" data-a="down" title="Ниже">↓</button><button type="button" data-a="dup" title="Копировать">⧉</button><button type="button" data-a="del" title="Удалить">✕</button></span></div><div class="bk-body">' + body + '</div></div>';
  }
  function partsField(parts, key, label) {
    return '<div class="field bld-field"><label>' + (label || 'Содержание статьи') + '</label><div class="bld" data-k="' + (key || 'parts') + '" data-t="parts">' +
      (key && key !== 'parts' ? '<div class="bld-copy"><button type="button" class="mini" data-copyru="1">⧉ Скопировать блоки из русской версии</button><span class="muted small">фото и видео перенесутся, останется перевести текст</span></div>' : '') +
      '<div class="bld-tpl"' + (parts.length ? ' hidden' : '') + '><span class="muted small">Начните с шаблона:</span><button type="button" class="mini" data-tpl="article">Статья</button><button type="button" class="mini" data-tpl="photo">Фотоистория</button><button type="button" class="mini" data-tpl="video">Видео / фильм</button></div>' +
      '<div class="bld-list">' + parts.map(partHtml).join('') + '</div>' +
      '<div class="bld-add"><span class="muted small">Добавить блок:</span>' + Object.entries(PT).map(([k, v]) => '<button type="button" class="mini" data-add="' + k + '">+ ' + v + '</button>').join('') + '</div></div></div>';
  }
  function readParts(bld) {
    return qa('.bk', bld).map(b => {
      const p = { t: b.dataset.t };
      qa('[data-f]', b).forEach(el => {
        const f = el.dataset.f;
        if (el.classList.contains('bk-img')) p[f] = q('input:not([type=file])', el).value.trim();
        else if (el.classList.contains('bk-gal')) p[f] = qa('img[data-v]', el).map(i => i.dataset.v);
        else if (el.classList.contains('bk-rich')) p[f] = el.innerHTML.trim();
        else if (el.type === 'checkbox') p[f] = el.checked;
        else if (el.tagName !== 'LABEL') p[f] = el.value.trim();
      });
      return p;
    });
  }

  function fieldHtml(f, val) {
    const [key, label, type, req, opts] = f, id = 'f-' + key.replace(/\./g, '-');
    const L = '<label for="' + id + '">' + h(label) + (req ? ' *' : '') + '</label>';
    if (type === 'parts') return partsField(val || [], key, label);
    if (type === 'area') return '<div class="field">' + L + '<textarea id="' + id + '" data-k="' + key + '"' + (req ? ' required' : '') + '>' + h(val) + '</textarea></div>';
    if (type === 'lines') return '<div class="field">' + L + '<textarea id="' + id + '" data-k="' + key + '" data-t="lines">' + h((val || []).map(x => Array.isArray(x) ? x.join(' | ') : x).join('\n')) + '</textarea></div>';
    if (type === 'datetime') {
      const loc = val ? new Date(new Date(val).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
      return '<div class="field">' + L + '<input id="' + id + '" type="datetime-local" data-k="' + key + '" data-t="datetime" value="' + loc + '"><small class="muted small">Статус «Опубликовано» + дата в будущем — статья появится сама в это время.</small></div>';
    }
    if (type === 'number') return '<div class="field">' + L + '<input id="' + id + '" type="number" min="0" step="1" data-k="' + key + '" data-t="number" value="' + h(val) + '"></div>';
    if (type === 'select') return '<div class="field">' + L + '<select id="' + id + '" data-k="' + key + '">' + opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return '<option value="' + h(v) + '"' + (v === val ? ' selected' : '') + '>' + h(t) + '</option>'; }).join('') + '</select></div>';
    if (type === 'checks') return '<div class="field"><label>' + h(label) + '</label><div class="checks" data-k="' + key + '" data-t="checks">' + opts.map(o => '<label><input type="checkbox" value="' + o[0] + '"' + ((val || []).includes(o[0]) ? ' checked' : '') + '> ' + o[1] + '</label>').join('') + '</div></div>';
    if (type === 'image') return '<div class="field">' + L + '<div class="imgf" data-k="' + key + '" data-t="image"><input id="' + id + '" value="' + h(val) + '" placeholder="Ссылка на фото или загрузите файл"><label class="mini up">Загрузить<input type="file" accept="image/*" hidden></label>' + (val ? '<img src="' + h(thumb(val)) + '" alt="">' : '') + '</div></div>';
    if (type === 'images') return '<div class="field"><label>' + h(label) + '</label><div class="imgs" data-k="' + key + '" data-t="images">' + (val || []).map(u => '<span class="th"><img src="' + h(thumb(u)) + '" alt="" data-v="' + h(u) + '"><button type="button" class="rm" aria-label="Убрать">×</button></span>').join('') + '<label class="mini up">+ Добавить фото<input type="file" accept="image/*" multiple hidden></label></div></div>';
    return '<div class="field">' + L + '<input id="' + id + '" data-k="' + key + '" value="' + h(val) + '"' + (req ? ' required' : '') + '></div>';
  }

  function editor(coll, slug, draft) {
    const isNew = slug === 'new';
    const it = (BK.items || []).find(i => i.collection === coll && i.slug === slug);
    const stat = BK.statics[coll].find(x => x.slug === slug);
    const data = draft ? JSON.parse(JSON.stringify(draft.data)) : it ? JSON.parse(JSON.stringify(it.data)) : (stat ? JSON.parse(JSON.stringify(stat)) : { cats: ['people'], type: 'Article' });
    const status = draft ? draft.status : it ? it.status : (stat ? (['draft', 'published', 'soon', 'hidden'].includes(stat.status) ? stat.status : 'published') : 'draft');
    if (coll === 'travel' && data.program) data.program = data.program.map(p => Array.isArray(p) ? p.join(' | ') : p);
    const special = coll === 'stories' && data.blocks && !data.parts;   // особая вёрстка (фильм, комикс)
    if (coll === 'stories' && !special && !data.parts) {                 // старый формат → блоки
      data.parts = [];
      if (data.body) data.parts.push({ t: 'text', html: data.body });
      if (data.youtube) data.parts.push({ t: 'youtube', id: data.youtube, title: 'Смотреть' });
      if (data.gallery && data.gallery.length) data.parts.push({ t: 'gallery', items: data.gallery });
      if (data.quote) data.parts.push({ t: 'quote', text: data.quote });
    }
    const fields = FIELDS[coll].filter(f => !(special && f[2] === 'parts'));
    const main = fields.filter(f => ['parts', 'area', 'images', 'lines'].includes(f[2]) || f[0] === 'title');
    const side = fields.filter(f => !main.includes(f));
    return '<form class="adm-form" id="admForm" data-coll="' + coll + '" data-slug="' + h(isNew ? '' : slug) + '">' +
      '<div class="adm-head"><div><p class="label"><a href="#/admin/' + coll + '">' + TABS.find(t => t[0] === coll)[1] + '</a> /</p><h1 class="display md">' + (isNew ? 'Новая запись' : h(data.title || slug)) + '</h1></div>' +
        '<div class="dash-actions">' + (coll === 'stories' ? '<button type="button" class="pill-link ghost" id="admPreview">👁 Предпросмотр</button>' : '') + '<button class="pill-link" type="submit">Сохранить</button></div></div>' +
      (stat && !it ? '<p class="adm-hint">Эта запись сейчас берётся из content.js. После сохранения она будет храниться в базе.</p>' : '') +
      (special ? '<p class="adm-hint">У этой истории особая вёрстка (фильм, комикс). Здесь меняются название, описание, обложки, категории и статус — вёрстка сохранится.</p>' : '') +
      '<div class="ed-cols"><div class="ed-main">' +
        (coll === 'stories' ? '<div class="ed-lang" role="tablist"><button type="button" class="active" data-lt="ru">RU · основной</button><button type="button" data-lt="ky">KG · перевод</button><button type="button" data-lt="en">EN · перевод</button></div>' : '') +
        '<div class="ed-lp" data-lp="ru">' + main.map(f => fieldHtml(f, getP(data, f[0]))).join('') + '</div>' +
        (coll === 'stories' ? ['ky', 'en'].map(l => '<div class="ed-lp" data-lp="' + l + '" hidden><p class="adm-hint">' + (l === 'ky' ? 'Кыргызская' : 'Английская') + ' версия. Пустые поля берутся из русской версии — можно перевести только название и описание.</p>' +
          fieldHtml(['i18n.' + l + '.title', 'Название', 'text'], getP(data, 'i18n.' + l + '.title')) +
          fieldHtml(['i18n.' + l + '.excerpt', 'Короткое описание', 'area'], getP(data, 'i18n.' + l + '.excerpt')) +
          (special ? '' : fieldHtml(['i18n.' + l + '.parts', 'Текст статьи (' + l.toUpperCase() + ')', 'parts'], getP(data, 'i18n.' + l + '.parts'))) + '</div>').join('') : '') +
      '</div>' +
      '<aside class="ed-side"><div class="ed-card"><div class="field"><label for="f-status">Публикация</label><select id="f-status">' + Object.entries(ST).map(([v, t]) => '<option value="' + v + '"' + (v === status ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="f-slug">Адрес страницы (slug) *</label><input id="f-slug" value="' + h(isNew ? '' : slug) + '" pattern="[a-z0-9-]+" required ' + (isNew ? '' : 'readonly') + '></div></div>' +
        '<div class="ed-card">' + side.map(f => fieldHtml(f, getP(data, f[0]))).join('') + '</div>' +
        '<div class="ed-card ed-actions"><button class="btn" type="submit">Сохранить</button>' +
          (!isNew && coll === 'stories' ? '<a class="pill-link ghost" href="#/stories/' + h(slug) + '" target="_blank">Открыть на сайте ↗</a>' : '') +
          (it ? '<button type="button" class="mini danger" id="admDel">Удалить из базы</button>' : '') + '<p class="note" role="status"></p><p class="ed-auto muted small"></p></div>' +
      '</aside></div></form>';
  }

  async function uploadInto(box, file, isImage) {
    const inp = q('input:not([type=file])', box);
    inp.value = 'Загрузка…';
    try {
      const url = await BK.upload(file);
      inp.value = url;
      if (isImage) { let im = q('img', box); if (!im) { im = document.createElement('img'); box.appendChild(im); } im.src = url; }
      return url;
    } catch (err) { inp.value = ''; alert(humanError(err)); }
  }
  // вертикальное фото → вертикальная обложка, горизонтальное → горизонтальная
  function sortCover(f, box, url) {
    const k = box.dataset.k; if (k !== 'cover.img' && k !== 'coverWide') return;
    const im = new Image(); im.onload = () => {
      const wide = im.width > im.height, want = wide ? 'coverWide' : 'cover.img';
      if (want === k) return;
      const other = q('.imgf[data-k="' + want + '"]', f), oi = other && q('input:not([type=file])', other);
      if (oi && !oi.value) {
        oi.value = url; let p = q('img', other); if (!p) { p = document.createElement('img'); other.appendChild(p); } p.src = url;
        q('input:not([type=file])', box).value = ''; const pi = q('img', box); if (pi) pi.remove();
        const n = q('.ed-actions .note', f); if (n) { n.className = 'note'; n.textContent = 'Фото ' + (wide ? 'горизонтальное' : 'вертикальное') + ' — поставил его в ' + (wide ? 'горизонтальную' : 'вертикальную') + ' обложку.'; }
      }
    }; im.src = url;
  }

  function serialize(f) {
    const coll = f.dataset.coll, slug = q('#f-slug', f).value.trim();
    const it = (BK.items || []).find(i => i.collection === coll && i.slug === slug);
    const stat = BK.statics[coll].find(x => x.slug === slug);
    const data = it ? JSON.parse(JSON.stringify(it.data)) : (stat ? JSON.parse(JSON.stringify(stat)) : {});
    delete data.slug; delete data._db;
    qa('[data-k]', f).forEach(el => {
      const k = el.dataset.k, t = el.dataset.t; let v;
      if (t === 'parts') { v = readParts(el); if (k === 'parts') { delete data.body; delete data.gallery; delete data.youtube; delete data.quote; } }
      else if (t === 'lines') v = el.value.split('\n').map(s => s.trim()).filter(Boolean).map(s => coll === 'travel' && k === 'program' && s.includes('|') ? s.split('|').map(x => x.trim()) : s);
      else if (t === 'number') v = el.value === '' ? null : +el.value;
      else if (t === 'datetime') v = el.value ? new Date(el.value).toISOString() : '';
      else if (t === 'checks') v = qa('input:checked', el).map(c => c.value);
      else if (t === 'image') v = q('input:not([type=file])', el).value.trim();
      else if (t === 'images') v = qa('img[data-v]', el).map(i => i.dataset.v);
      else v = el.value.trim();
      setP(data, k, v);
    });
    return { coll, slug, it, data };
  }

  function bindEditor() {
    const f = q('#admForm'); if (!f) return;
    const coll = f.dataset.coll;
    const title = q('[data-k="title"]', f), slugIn = q('#f-slug', f);
    if (!f.dataset.slug && title) title.addEventListener('input', () => { slugIn.value = translit(title.value); });
    // загрузка обложек и фото
    f.addEventListener('change', async e => {
      const inp = e.target; if (inp.type !== 'file' || !inp.files.length) return;
      const imgf = inp.closest('.imgf'), bkimg = inp.closest('.bk-img'), gal = inp.closest('.imgs');
      if (imgf) { const u = await uploadInto(imgf, inp.files[0], true); if (u) sortCover(f, imgf, u); }
      else if (bkimg) await uploadInto(bkimg, inp.files[0], inp.accept.startsWith('image'));
      else if (gal) {
        for (const file of inp.files) {
          const sp = document.createElement('span'); sp.className = 'th loading'; gal.insertBefore(sp, q('.up', gal));
          try { const u = await BK.upload(file); sp.className = 'th'; sp.innerHTML = '<img src="' + h(u) + '" alt="" data-v="' + h(u) + '"><button type="button" class="rm" aria-label="Убрать">×</button>'; }
          catch (err) { sp.remove(); alert(humanError(err)); }
        }
      }
      inp.value = '';
    });
    // вкладки языков
    f.addEventListener('click', e => {
      const lt = e.target.closest('[data-lt]'); if (!lt) return;
      qa('[data-lt]', f).forEach(b => b.classList.toggle('active', b === lt));
      qa('.ed-lp', f).forEach(d => { d.hidden = d.dataset.lp !== lt.dataset.lt; });
    });
    // перетаскивание блоков мышкой
    let dragEl = null;
    f.addEventListener('mousedown', e => { const hd = e.target.closest('.bk-drag'); if (hd) hd.closest('.bk').draggable = true; });
    f.addEventListener('dragstart', e => { dragEl = e.target.closest && e.target.closest('.bk'); if (!dragEl) return; dragEl.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', ''); } catch (_) {} });
    f.addEventListener('dragover', e => {
      if (!dragEl) return; const list = e.target.closest('.bld-list'); if (!list || list !== dragEl.parentNode) return;
      e.preventDefault();
      const over = e.target.closest('.bk'); if (!over || over === dragEl) return;
      const r = over.getBoundingClientRect();
      list.insertBefore(dragEl, e.clientY > r.top + r.height / 2 ? over.nextSibling : over);
    });
    f.addEventListener('dragend', () => { if (dragEl) { dragEl.classList.remove('dragging'); dragEl.draggable = false; dragEl = null; } });
    // конструктор
    f.addEventListener('click', e => {
      const rm = e.target.closest('.rm'); if (rm) { rm.parentNode.remove(); return; }
      const cp = e.target.closest('[data-copyru]');
      if (cp) {
        const src = q('.bld[data-k="parts"]', f), dst = cp.closest('.bld');
        if (!src) return;
        if (qa('.bk', dst).length && !confirm('Заменить блоки перевода блоками из русской версии?')) return;
        q('.bld-list', dst).innerHTML = readParts(src).map(partHtml).join(''); q('.bld-tpl', dst).hidden = true; return;
      }
      const bld = e.target.closest('.bld'); if (!bld) return;
      const list = q('.bld-list', bld);
      const add = e.target.closest('[data-add]');
      if (add) { list.insertAdjacentHTML('beforeend', partHtml({ t: add.dataset.add })); q('.bld-tpl', bld).hidden = true; list.lastElementChild.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      const tpl = e.target.closest('[data-tpl]');
      if (tpl) { list.innerHTML = TEMPLATES[tpl.dataset.tpl].map(partHtml).join(''); q('.bld-tpl', bld).hidden = true; return; }
      const a = e.target.closest('[data-a]');
      if (a) {
        const bk = a.closest('.bk');
        if (a.dataset.a === 'up' && bk.previousElementSibling) bk.parentNode.insertBefore(bk, bk.previousElementSibling);
        if (a.dataset.a === 'down' && bk.nextElementSibling) bk.parentNode.insertBefore(bk.nextElementSibling, bk);
        if (a.dataset.a === 'dup') bk.insertAdjacentHTML('afterend', partHtml(readParts({ querySelectorAll: () => [bk] })[0] || { t: bk.dataset.t }));
        if (a.dataset.a === 'del' && confirm('Удалить этот блок?')) bk.remove();
        return;
      }
      const cmd = e.target.closest('.bk-bar [data-cmd]');
      if (cmd) {
        const area = q('.bk-rich', cmd.closest('.bk')); area.focus();
        if (cmd.dataset.cmd === 'link') { const u = prompt('Ссылка:'); if (u) document.execCommand('createLink', false, u); }
        else document.execCommand(cmd.dataset.cmd, false, null);
      }
    });
    // предпросмотр
    const pv = q('#admPreview');
    if (pv) pv.onclick = () => {
      const { slug, data } = serialize(f);
      if (!data.title) { alert('Добавьте название'); return; }
      const s = BK.toStory({ slug: slug || 'preview', status: 'published', data });
      const m = document.createElement('div'); m.className = 'prev-modal';
      m.innerHTML = '<div class="prev-bar"><b>Предпросмотр</b><span class="muted small">так статья будет выглядеть на сайте</span><button type="button" class="pill-link">Закрыть</button></div><div class="prev-body">' + pageStory(s) + '</div>';
      document.body.appendChild(m); document.body.classList.add('noscroll');
      q('.prev-bar button', m).onclick = () => { m.remove(); document.body.classList.remove('noscroll'); };
    };
    // автосохранение черновика в браузере (на случай, если вкладка закроется)
    const dKey = 'bk-draft:' + coll + ':' + (f.dataset.slug || 'new');
    const snap = () => { try { const x = serialize(f); return JSON.stringify({ status: q('#f-status', f).value, data: x.data }); } catch (_) { return ''; } };
    let base = snap();
    const tick = setInterval(() => {
      if (!document.body.contains(f)) { clearInterval(tick); return; }
      const now = snap(); if (!now || now === base) return;
      try { localStorage.setItem(dKey, JSON.stringify(Object.assign(JSON.parse(now), { at: Date.now() }))); } catch (_) {}
      const n = q('.ed-auto', f); if (n) n.textContent = 'Черновик сохранён в браузере · ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    }, 4000);
    f.dataset.draftKey = dKey;
    f.addEventListener('bk-saved', () => { base = snap(); try { localStorage.removeItem(dKey); } catch (_) {} const n = q('.ed-auto', f); if (n) n.textContent = ''; });
    const del = q('#admDel');
    if (del) del.onclick = async () => {
      if (!confirm('Удалить запись из базы? Если она есть в content.js, вернётся исходная версия.')) return;
      await BK.deleteItem(coll, f.dataset.slug); location.hash = '#/admin/' + coll;
    };
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const note = q('.ed-actions .note', f); note.className = 'note'; note.textContent = 'Сохраняем…';
      const { slug, it, data } = serialize(f);
      if (coll === 'stories' && data.youtube) data.youtube = String(data.youtube).replace(/.*(?:youtu\.be\/|v=|embed\/)([\w-]{11}).*/, '$1');
      try {
        await BK.saveItem(coll, slug, q('#f-status', f).value, data, it ? undefined : Date.now() % 2147483647);
        note.textContent = 'Сохранено ✓'; f.dispatchEvent(new Event('bk-saved'));
        if (!f.dataset.slug) location.hash = '#/admin/' + coll + '/' + slug;
      } catch (err) { note.className = 'note err'; note.textContent = humanError(err); }
    });
  }

  async function adminTab(tab, slug) {
    const main = q('#admMain'); if (!main) return;
    try {
      if (tab === 'dashboard') { await dashboard(main); return; }
      if (FIELDS[tab]) {
        main.innerHTML = slug ? editor(tab, decodeURIComponent(slug)) : listCollection(tab); bindEditor();
        const f = q('#admForm');
        if (f) {
          let d = null; try { d = JSON.parse(localStorage.getItem(f.dataset.draftKey) || 'null'); } catch (_) {}
          if (d && d.data) {
            const bar = document.createElement('div'); bar.className = 'adm-hint draft-bar';
            bar.innerHTML = 'Найден несохранённый черновик от ' + new Date(d.at).toLocaleString('ru-RU') + '. <button type="button" class="mini" data-restore>Восстановить</button> <button type="button" class="mini ghost" data-drop>Удалить черновик</button>';
            q('.ed-cols', f).before(bar);
            bar.onclick = e => {
              if (e.target.closest('[data-restore]')) { main.innerHTML = editor(tab, decodeURIComponent(slug), d); bindEditor(); }
              if (e.target.closest('[data-drop]')) { try { localStorage.removeItem(f.dataset.draftKey); } catch (_) {} bar.remove(); }
            };
          }
        }
        const sIn = q('#admSearch'); if (sIn) sIn.oninput = () => qa('.adm-row', main).forEach(r => { r.hidden = !r.dataset.s.includes(sIn.value.toLowerCase().trim()); });
        return;
      }
      if (tab === 'orders') {
        const [list, users] = await Promise.all([BK.admin.orders(), BK.admin.users()]);
        const em = Object.fromEntries(users.map(u => [u.id, u.email]));
        const sum = list.filter(o => o.status === 'paid').reduce((a, o) => a + Number(o.amount), 0);
        main.innerHTML = '<div class="adm-head"><h1 class="display md">Заказы</h1><p class="muted">Оплачено: <b>' + money(sum) + '</b></p></div>' +
          (list.length ? '<div class="adm-list">' + list.map(o => '<div class="adm-row"><span class="adm-row-t"><b>' + h(o.title) + '</b><small>' + date(o.created_at) + ' · ' + KIND[o.kind] + ' · ' + h(em[o.user_id] || '') + ' · ' + h(o.contact_name || '') + ' ' + h(o.contact || '') + '</small></span>' +
            '<span class="adm-sum">' + money(o.amount) + '</span><select data-order="' + o.id + '">' + Object.entries(STATUS).map(([v, t]) => '<option value="' + v + '"' + (v === o.status ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>').join('') + '</div>' : '<p class="muted">Заказов пока нет.</p>');
        qa('[data-order]', main).forEach(s => s.onchange = async () => { try { await BK.admin.setOrder(s.dataset.order, s.value); } catch (e) { alert(humanError(e)); } });
        return;
      }
      if (tab === 'messages') {
        const list = (await BK.admin.messages()).filter(m => m.form !== 'subscribe');
        main.innerHTML = '<div class="adm-head"><h1 class="display md">Сообщения</h1></div>' + (list.length ? list.map(m =>
          '<div class="msg' + (m.is_read ? '' : ' unread') + '"><p class="muted small">' + date(m.created_at) + ' · ' + h(m.form) + '</p>' +
          Object.entries(m.data || {}).map(([k, v]) => '<p><b>' + h(k) + ':</b> ' + h(v) + '</p>').join('') +
          '<p>' + (m.is_read ? '' : '<button class="mini" data-read="' + m.id + '">Прочитано</button> ') + '<button class="mini danger" data-delmsg="' + m.id + '">Удалить</button></p></div>').join('') : '<p class="muted">Сообщений пока нет.</p>');
        main.onclick = async e => {
          const r = e.target.closest('[data-read]'), d = e.target.closest('[data-delmsg]');
          if (r) { await BK.admin.readMessage(r.dataset.read); adminTab('messages'); }
          if (d && confirm('Удалить сообщение?')) { await BK.admin.deleteMessage(d.dataset.delmsg); adminTab('messages'); }
        };
        return;
      }
      if (tab === 'comments') {
        const list = (await BK.db.from('comments').select('*').order('created_at', { ascending: false }).limit(300)).data || [];
        main.innerHTML = '<div class="adm-head"><h1 class="display md">Комментарии</h1><p class="muted">' + list.length + '</p></div>' + (list.length ? list.map(c =>
          '<div class="msg' + (c.hidden ? '' : ' unread') + '"><p class="muted small">' + date(c.created_at) + ' · ' + h(c.author_name || '—') + ' · <a href="#/' + h(c.target.replace('story:', 'stories/').replace('travel:', 'travel/').replace('work:', 'about/works/')) + '">' + h(c.target) + '</a>' + (c.hidden ? ' · скрыт' : '') + '</p>' +
          '<p>' + h(c.body) + '</p><p><button class="mini" data-hide="' + c.id + '" data-v="' + (!c.hidden) + '">' + (c.hidden ? 'Показать' : 'Скрыть') + '</button> <button class="mini danger" data-delc="' + c.id + '">Удалить</button></p></div>').join('') : '<p class="muted">Комментариев пока нет.</p>');
        main.onclick = async e => {
          const hd = e.target.closest('[data-hide]'), d = e.target.closest('[data-delc]');
          if (hd) { await BK.db.from('comments').update({ hidden: hd.dataset.v === 'true' }).eq('id', hd.dataset.hide); adminTab('comments'); }
          if (d && confirm('Удалить комментарий?')) { await BK.db.from('comments').delete().eq('id', d.dataset.delc); adminTab('comments'); }
        };
        return;
      }
      if (tab === 'settings') {
        const cfg = await BK.admin.getSettings();
        main.innerHTML = '<div class="adm-head"><h1 class="display md">Настройки</h1></div>' +
          '<div class="dash-card set-card"><h3>Уведомления в Telegram</h3>' +
          '<p class="muted small">Бот пришлёт сообщение, когда кто-то оформит заказ, оплатит, напишет через форму или подпишется на рассылку.</p>' +
          '<ol class="set-steps"><li>В Telegram откройте <b>@BotFather</b> → /newbot → придумайте имя. Он пришлёт <b>токен</b> вида <code>123456:ABC-DEF…</code></li>' +
          '<li>Напишите своему новому боту любое сообщение (например, «привет»).</li>' +
          '<li>Откройте <b>@userinfobot</b> — он покажет ваш <b>ID</b> (число). Это и есть Chat ID.</li>' +
          '<li>Вставьте оба значения ниже, сохраните и нажмите «Проверить».</li></ol>' +
          '<form id="tgForm"><div class="field"><label for="tgTok">Токен бота</label><input id="tgTok" autocomplete="off" value="' + h(cfg.tg_token || '') + '" placeholder="123456789:AA…"></div>' +
          '<div class="field"><label for="tgChat">Chat ID</label><input id="tgChat" autocomplete="off" value="' + h(cfg.tg_chat || '') + '" placeholder="123456789"></div>' +
          '<div class="dash-actions"><button class="pill-link" type="submit">Сохранить</button><button type="button" class="pill-link ghost" id="tgTest">Проверить</button></div><p class="note" role="status"></p></form></div>';
        const tf = q('#tgForm'), note = q('.note', tf);
        tf.onsubmit = async e => { e.preventDefault(); try { await BK.admin.setSetting('tg_token', q('#tgTok').value.trim()); await BK.admin.setSetting('tg_chat', q('#tgChat').value.trim()); note.className = 'note'; note.textContent = 'Сохранено ✓'; } catch (err) { note.className = 'note err'; note.textContent = humanError(err); } };
        q('#tgTest').onclick = async () => { try { await BK.admin.tgTest(); note.className = 'note'; note.textContent = 'Отправлено — проверьте Telegram.'; } catch (err) { note.className = 'note err'; note.textContent = humanError(err); } };
        return;
      }
      if (tab === 'users') {
        const list = await BK.admin.users();
        main.innerHTML = '<div class="adm-head"><h1 class="display md">Пользователи</h1><p class="muted">' + list.length + '</p></div><div class="adm-list">' + list.map(u =>
          '<div class="adm-row"><span class="adm-av">' + h((u.name || u.email || '?').charAt(0).toUpperCase()) + '</span><span class="adm-row-t"><b>' + h(u.name || '—') + '</b><small>' + h(u.email) + ' · ' + date(u.created_at) + '</small></span>' +
          '<select data-role="' + u.id + '"' + (u.id === BK.user.id ? ' disabled' : '') + '><option value="user"' + (u.role === 'user' ? ' selected' : '') + '>Пользователь</option><option value="admin"' + (u.role === 'admin' ? ' selected' : '') + '>Администратор</option></select></div>').join('') + '</div>';
        qa('[data-role]', main).forEach(s => s.onchange = async () => {
          if (s.value === 'admin' && !confirm('Дать этому пользователю полный доступ к админ-панели?')) { s.value = 'user'; return; }
          try { await BK.admin.setRole(s.dataset.role, s.value); } catch (e) { alert(humanError(e)); }
        });
      }
    } catch (e) { main.textContent = humanError(e); }
  }

  /* ============ подключение к роутеру сайта ============ */
  window.BKPages = {
    has: sec => ['login', 'register', 'account', 'admin'].includes(sec),
    render(sec, sub) {
      if (sec === 'login') return { html: authPage('login'), title: 'Вход' };
      if (sec === 'register') return { html: authPage('register'), title: 'Регистрация' };
      if (sec === 'account') return { html: accountPage(), title: 'Личный кабинет' };
      return { html: adminPage(sub), title: 'Админ-панель' };
    },
    mount(sec, sub, item) {
      if (sec === 'login' || sec === 'register') mountAuth();
      if (sec === 'account') mountAccount();
      if (sec === 'admin' && BK.isAdmin) adminTab(sub || 'dashboard', item);
    },
    checkout
  };

  // кнопка «Войти / Кабинет» в шапке
  function acct() {
    const a = document.getElementById('acctBtn'); if (!a) return;
    if (!BK.on) { a.hidden = true; return; }
    a.hidden = false;
    a.href = BK.user ? (BK.isAdmin ? '#/admin' : '#/account') : '#/login';
    a.textContent = t(BK.user ? (BK.isAdmin ? 'acct.admin' : 'acct.account') : 'acct.login');
  }
  BK.onChange(acct);
  window.BKacct = acct;
})();
