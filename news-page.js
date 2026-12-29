'use strict';
const newsList = document.getElementById('newsList');
const newsStatus = document.getElementById('newsStatus');
const retryNews = document.getElementById('retryNews');
const newsLightbox = document.getElementById('newsLightbox');
let lightboxTrigger;
function safeNewsImage(value) {
  if (!value) return '';
  try { const url = new URL(value, location.href); return ['http:', 'https:'].includes(url.protocol) ? url.href : ''; } catch { return ''; }
}
function newsCopy(text) {
  const wrapper = document.createElement('div');
  const p = document.createElement('p'); p.className = 'news-copy'; if (typeof clinicLinks === 'undefined') p.textContent = text;
  else clinicLinks.render(p, text); wrapper.append(p);
  if (p.textContent.length > 200 || text.split('\n').length > 4) {
    p.classList.add('collapsed');
    const button = document.createElement('button'); button.type = 'button'; button.className = 'expand-copy'; button.textContent = '查看更多 ▼'; button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => { const collapsed = p.classList.toggle('collapsed'); button.textContent = collapsed ? '查看更多 ▼' : '收合 ▲'; button.setAttribute('aria-expanded', String(!collapsed)); });
    wrapper.append(button);
  }
  return wrapper;
}
function photoControls(move) {
  const row = document.createElement('div');
  row.className = 'photo-nav';
  row.innerHTML = '<button type="button" aria-label="上一張圖片">‹</button><span aria-live="polite" aria-atomic="true"></span><button type="button" aria-label="下一張圖片">›</button>';
  row.firstElementChild.onclick = () => move(-1);
  row.lastElementChild.onclick = () => move(1);
  return row;
}
function enablePhotoKeys(node,move) {
  node.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    move(e.key === 'ArrowLeft' ? -1 : 1);
  });
}
function enableSwipe(node,move) {
  let origin, suppress = false;
  node.addEventListener('touchstart', e => {
    suppress = false;
    origin = e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  node.addEventListener('touchcancel', () => { origin = null; });
  node.addEventListener('touchend', e => {
    if (!origin || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - origin.clientX;
    const dy = e.changedTouches[0].clientY - origin.clientY;
    origin = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)*1.4) return;
    suppress = true;
    setTimeout(()=>{suppress=false;},450);
    move(dx < 0 ? 1 : -1);
  },{passive:true});
  node.addEventListener('click', e => {
    if (suppress && e.detail) { e.stopImmediatePropagation(); e.preventDefault(); }
    suppress = false;
  },true);
}
const largePhoto = document.getElementById('lightboxImage');
let moveLarge = null;
const modalNav = photoControls(step => moveLarge?.(step));
modalNav.hidden = true;
newsLightbox.append(modalNav);
enablePhotoKeys(newsLightbox,step => moveLarge?.(step));
enableSwipe(largePhoto,step => moveLarge?.(step));
newsLightbox.addEventListener('close',()=>{moveLarge=null;modalNav.hidden=true;});
function appendNewsGallery(article,item) {
  const urls = (Array.isArray(item.images) ? item.images : [item.image]).map(safeNewsImage).filter(Boolean);
  const total = urls.length;
  if (!total) return;
  const gallery = document.createElement('div');
  gallery.className = 'news-gallery';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'news-picture';
  const image = document.createElement('img');
  image.loading = 'lazy';
  button.append(image);
  let current = 0;
  const move = step => show(current+step);
  const nav = photoControls(move);
  const thumbs = document.createElement('div');
  thumbs.className = 'news-thumbs';
  function show(index) {
    current = (index + total) % total;
    const label = item.title + (total>1 ? '，第 '+(current+1)+' 張，共 '+total+' 張' : '');
    button.setAttribute('aria-label','放大檢視：'+label);
    image.alt = label;
    image.src = urls[current];
    const count = (current+1)+' / '+total;
    nav.querySelector('span').textContent = count;
    Array.from(thumbs.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===current)));
    if (moveLarge === move) {
      largePhoto.src = urls[current];
      largePhoto.alt = label;
      modalNav.querySelector('span').textContent = count;
    }
  }
  button.onclick = () => {
    lightboxTrigger = button;
    moveLarge = move;
    modalNav.hidden = total === 1;
    show(current);
    newsLightbox.showModal();
    document.body.style.overflow = 'hidden';
    document.getElementById('closeLightbox').focus();
  };
  if (total > 1) {
    urls.forEach((url,i)=>{
      const thumb = document.createElement('button');
      thumb.type = 'button';
      thumb.className = 'news-thumbnail';
      thumb.setAttribute('aria-label','放大第 '+(i+1)+' 張圖片');
      const small = document.createElement('img');
      small.alt = '';
      small.loading = 'lazy';
      small.src = url;
      thumb.append(small);
      thumb.onclick = () => {show(i);button.click();lightboxTrigger=thumb;};
      thumbs.append(thumb);
    });
    enablePhotoKeys(gallery,move);
    enableSwipe(button,move);
    gallery.append(button,nav,thumbs);
    article.append(gallery);
  } else article.append(button);
  show(0);
}
function renderNewsPage(items) {
  const articles = (Array.isArray(items) ? items : []).filter(item => item && item.title && item.is_published !== false).sort((a,b)=>{const x=Number.isFinite(a.sort_order)?a.sort_order:Infinity,y=Number.isFinite(b.sort_order)?b.sort_order:Infinity;return x===y?String(b.date||'').localeCompare(String(a.date||'')):x-y;});
  newsList.replaceChildren();
  newsStatus.hidden = articles.length > 0; newsStatus.textContent = '目前尚無最新消息。';
  for (const item of articles) {
    const article = document.createElement('article'); article.className = 'news-item';
    if (item.id) article.id = 'news-' + item.id;
    appendNewsGallery(article,item);
    const text = document.createElement('div'); text.className = 'news-text';
    const meta = document.createElement('div'); meta.className = 'news-meta';
    const category = document.createElement('span'); category.className = 'news-category'; category.textContent = item.category || '公告'; meta.append(category);
    if (item.date) { const date = document.createElement('time'); date.dateTime = item.date; date.textContent = item.date; meta.append(date); }
    const title = document.createElement('h2'); title.textContent = item.title; text.append(meta, title);
    if (item.excerpt) text.append(newsCopy(String(item.excerpt)));
    const body = typeof clinicLinks !== 'undefined' && clinicLinks.articleBody ? clinicLinks.articleBody(item.body) : item.body;
    if (body) text.append(newsCopy(String(body)));
    article.append(text); newsList.append(article);
  }
}
async function loadNewsPage() {
  retryNews.hidden = true; newsStatus.hidden = false; newsStatus.textContent = '正在載入最新消息…';
  try {
    if (!window.supabase) throw new Error('消息服務未載入');
    const db = window.supabase.createClient('https://utwhtjtgwryeljgwlwzm.supabase.co', 'sb_publishable_207N7AlFmADOQAdTxcahEg_iVAdw4KU');
    const { data, error } = await db.from('healthcome_site_content').select('value').eq('key', 'news').maybeSingle();
    if (error) throw error;
    renderNewsPage(data?.value?.items || []);
  } catch (error) { newsList.replaceChildren(); newsStatus.textContent = '最新消息暫時無法載入，請稍後再試。'; newsStatus.hidden = false; retryNews.hidden = false; }
}
document.getElementById('closeLightbox').addEventListener('click', () => newsLightbox.close());
newsLightbox.addEventListener('click', event => { if (event.target === newsLightbox) { const r = newsLightbox.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) newsLightbox.close(); } });
newsLightbox.addEventListener('close', () => { document.body.style.overflow = ''; lightboxTrigger?.focus(); });
retryNews.addEventListener('click', loadNewsPage);
loadNewsPage();