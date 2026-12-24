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
function appendNewsGallery(article,item) {
  const urls = (Array.isArray(item.images) ? item.images : [item.image]).map(safeNewsImage).filter(Boolean);
  if (!urls.length) return;
  const gallery = document.createElement('div');
  gallery.className = 'news-gallery';
  const thumbs = document.createElement('div');
  thumbs.className = 'news-thumbs';
  urls.forEach((url,index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = index ? 'news-thumbnail' : 'news-picture';
    const label = item.title + (urls.length > 1 ? '，第 '+(index+1)+' 張，共 '+urls.length+' 張' : '');
    button.setAttribute('aria-label','放大檢視：'+label);
    const image = document.createElement('img');
    image.alt = label;
    image.loading = 'lazy';
    image.src = url;
    button.append(image);
    button.onclick = () => {
      lightboxTrigger = button;
      const large = document.getElementById('lightboxImage');
      large.src = url;
      large.alt = label;
      newsLightbox.showModal();
      document.body.style.overflow = 'hidden';
      document.getElementById('closeLightbox').focus();
    };
    if (!index && urls.length === 1) article.append(button);
    else (index ? thumbs : gallery).append(button);
  });
  if (urls.length > 1) {
    gallery.append(thumbs);
    article.append(gallery);
  }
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
    if (item.body) text.append(newsCopy(String(item.body)));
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