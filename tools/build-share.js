/* Генерирует страницы-превью для соцсетей: s/<раздел>-<slug>.html
   Telegram, WhatsApp, Facebook не запускают JavaScript, поэтому для каждой
   истории, путешествия и работы нужна отдельная маленькая страница с
   названием, описанием и обложкой. Человек, открывший ссылку, сразу
   попадает на нужную страницу сайта.
   Запуск: node tools/build-share.js  (GitHub Actions делает это сам) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://alizhajloobekov-cmd.github.io/beknazaurus/';

// данные сайта из content.js
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8') + '\nthis.D = { STORIES, TRAVEL, WORKS };', ctx);
const D = ctx.D;

// записи из базы (админка)
async function dbItems() {
  const cfgTxt = fs.readFileSync(path.join(ROOT, 'supabase-config.js'), 'utf8');
  const url = (cfgTxt.match(/url:\s*'([^']+)'/) || [])[1], key = (cfgTxt.match(/anonKey:\s*'([^']+)'/) || [])[1];
  if (!url || !key) return [];
  try {
    const r = await fetch(url + '/rest/v1/items?select=collection,slug,status,data&status=eq.published', { headers: { apikey: key, Authorization: 'Bearer ' + key } });
    if (!r.ok) { console.warn('items:', r.status); return []; }
    return await r.json();
  } catch (e) { console.warn('items:', e.message); return []; }
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function absImg(src) {
  if (!src) return SITE + 'media/og-default.jpg';
  if (/^https?:/.test(src)) return src;
  const m = /^media\/img\/([\w-]+)\.jpg$/.exec(src);
  if (m && fs.existsSync(path.join(ROOT, 'media/img', m[1] + '-sm.jpg'))) return SITE + 'media/img/' + m[1] + '-sm.jpg';
  return SITE + src;
}

function page(o) {
  const target = SITE + '#/' + o.route, img = absImg(o.img);
  return '<!DOCTYPE html>\n<html lang="ru"><head><meta charset="UTF-8">\n' +
    '<title>' + esc(o.title) + ' — BEKNAZAURUS</title>\n' +
    '<meta name="description" content="' + esc(o.desc) + '">\n' +
    '<meta property="og:type" content="article">\n<meta property="og:site_name" content="BEKNAZAURUS">\n' +
    '<meta property="og:title" content="' + esc(o.title) + '">\n<meta property="og:description" content="' + esc(o.desc) + '">\n' +
    '<meta property="og:image" content="' + esc(img) + '">\n<meta property="og:url" content="' + esc(SITE + 's/' + o.file) + '">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<link rel="canonical" href="' + esc(target) + '">\n<link rel="icon" href="../favicon.svg" type="image/svg+xml">\n' +
    '<meta http-equiv="refresh" content="0; url=' + esc(target) + '">\n' +
    '<script>location.replace(' + JSON.stringify(target) + ')</script>\n' +
    '<style>body{background:#0D0D0F;color:#F3F1EE;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}a{color:#D6AA5B}</style>\n' +
    '</head><body><p><a href="' + esc(target) + '">' + esc(o.title) + ' →</a></p></body></html>\n';
}

(async () => {
  const pub = x => x.status === 'published' || x.status === 'open' || x.status === 'soon' || x.status === 'closed';
  const all = new Map();
  const put = (kind, x) => {
    if (!x || !x.slug || !x.title) return;
    const route = kind === 'story' ? 'stories/' + x.slug : kind === 'travel' ? 'travel/' + x.slug : 'about/works/' + x.slug;
    const img = kind === 'story' ? (x.coverWide || (x.cover && x.cover.img)) : (typeof x.cover === 'string' ? x.cover : x.cover && x.cover.img);
    all.set(kind + '-' + x.slug, { file: kind + '-' + x.slug + '.html', route, title: x.title, desc: x.excerpt || x.tagline || '', img });
  };
  D.STORIES.filter(s => s.status === 'published').forEach(s => put('story', s));
  D.TRAVEL.filter(t => t.kind !== 'past').forEach(t => put('travel', t));
  D.WORKS.filter(pub).forEach(w => put('work', w));
  const now = Date.now();
  (await dbItems()).forEach(it => {
    if (it.data && it.data.publishAt && new Date(it.data.publishAt).getTime() > now) return;
    const kind = { stories: 'story', travel: 'travel', works: 'work' }[it.collection]; if (!kind) return;
    put(kind, Object.assign({}, it.data, { slug: it.slug }));
  });

  const dir = path.join(ROOT, 's');
  fs.mkdirSync(dir, { recursive: true });
  const keep = new Set();
  for (const o of all.values()) {
    const f = path.join(dir, o.file), html = page(o); keep.add(o.file);
    if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== html) fs.writeFileSync(f, html);
  }
  fs.readdirSync(dir).filter(f => f.endsWith('.html') && !keep.has(f)).forEach(f => fs.unlinkSync(path.join(dir, f)));
  console.log('share pages:', keep.size);
})();
