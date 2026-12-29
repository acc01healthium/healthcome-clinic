const newsUploads = new Map();

function newsImageUrl(url) { try { const u=new URL(url,location.href);return ['http:','https:','blob:'].includes(u.protocol)?u.href:'';} catch{return '';} }
function newsDraftItems(){return (contentValue.items||[]).map((item,i)=>({...item,id:item.id||crypto.randomUUID(),title:item.title||'',body:item.body||'',image:item.image||'',date:item.date||'',category:item.category||'',excerpt:item.excerpt||'',is_published:item.is_published!==false}));}
function renderNewsEditor(){
 const activePhotos = new Set((contentValue.items || []).flatMap(newsPhotos));
 for (const url of newsUploads.keys()) if (!activePhotos.has(url)) releaseNewsPhoto(url);
 contentValue.items=newsDraftItems().sort((a,b)=>{const x=Number.isFinite(a.sort_order)?a.sort_order:Infinity,y=Number.isFinite(b.sort_order)?b.sort_order:Infinity;return x===y?String(b.date||'').localeCompare(String(a.date||'')):x-y;});const container=document.getElementById('contentFields');container.replaceChildren();
 const note=document.createElement('p');note.textContent='按「新增一篇消息」逐則建立，填寫分類、標題、摘要、內文及圖片，可用「上移／下移」調整顯示順序，再按下方儲存。已發布的消息會顯示在獨立的最新消息頁；草稿不會公開。文章末尾自動顯示診所聯絡資訊，可按預覽確認。可分次加入多張圖片，第一張為封面。限 JPG、PNG、WebP，每張最大 5 MB。';container.append(note);
 contentValue.items.forEach((item,i)=>{
 const fieldset=document.createElement('fieldset');fieldset.dataset.newsId=item.id;
 fieldset.innerHTML='<legend>文章 '+(i+1)+'</legend>'+field('文章標題','newsTitle'+i,item.title)+field('發布日期（可不填）','newsDate'+i,item.date)+field('摘要（可不填）','newsExcerpt'+i,item.excerpt,true)+field('文章內文','newsBody'+i,item.body,true)+'<label for="newsImage'+i+'">文章圖片（可多選）</label><input id="newsImage'+i+'" type="file" multiple accept="image/jpeg,image/png,image/webp"><div class="news-image-preview"></div><div class="news-editor-actions"><button type="button" data-remove-article>移除文章</button></div>';
 if(typeof clinicLinks !== 'undefined') fieldset.querySelectorAll('textarea').forEach(addNewsLinkTools);
 fieldset.querySelector('#newsDate'+i).type='date';
 const categoryLabel=document.createElement('label');categoryLabel.htmlFor='newsCategory'+i;categoryLabel.textContent='消息分類';const category=document.createElement('input');category.type='text';category.id='newsCategory'+i;category.placeholder='自行輸入消息分類';category.value=item.category;fieldset.insertBefore(categoryLabel,fieldset.querySelector('label'));fieldset.insertBefore(category,categoryLabel.nextSibling);
 const publishLabel=document.createElement('label');publishLabel.className='check-label';const publish=document.createElement('input');publish.type='checkbox';publish.id='newsPublished'+i;publish.checked=item.is_published;publishLabel.append(publish,document.createTextNode('發布到網站（取消勾選則儲存為草稿）'));fieldset.append(publishLabel);
 const view=document.createElement('a');view.href='news.html';view.target='_blank';view.rel='noopener';view.textContent='查看最新消息頁 ↗';fieldset.append(view);

 setupNewsPhotos(fieldset,item);
 fieldset.querySelector('[data-remove-article]').addEventListener('click',()=>{if(!confirm('移除這篇文章？按下儲存後才會更新網站。'))return;contentValue=readNewsEditor();contentValue.items.splice(i,1);newsPhotos(item).forEach(releaseNewsPhoto);contentDirty=true;renderNewsEditor();});
 const orderActions=document.createElement('div');orderActions.className='news-editor-actions news-order-actions';
 for(const [step,label] of [[-1,'↑ 上移'],[1,'↓ 下移']]){
 const move=document.createElement('button');move.type='button';move.textContent=label;move.dataset.move=String(step);move.setAttribute('aria-label',(step<0?'上移文章：':'下移文章：')+(item.title||'未命名文章'));
 const boundary=i+step<0||i+step>=contentValue.items.length;move.disabled=boundary;move.dataset.newsBoundary=String(boundary);
 move.addEventListener('click',()=>{const target=i+step;if(target<0||target>=contentValue.items.length)return;contentValue=readNewsEditor();const [moved]=contentValue.items.splice(i,1);contentValue.items.splice(target,0,moved);contentValue.items.forEach((entry,index)=>entry.sort_order=index);contentDirty=true;renderNewsEditor();const next=[...container.querySelectorAll('fieldset')].find(el=>el.dataset.newsId===moved.id);const focus=next?.querySelector('[data-move="'+step+'"]:not(:disabled)')||next?.querySelector('[data-move]:not(:disabled)');focus?.focus();document.getElementById('contentStatus').textContent='文章順序已調整，請按儲存後更新網站。';});
 orderActions.append(move);
 }
 fieldset.insertBefore(orderActions,fieldset.querySelector('label'));
 container.append(fieldset);
 });
 const add=document.createElement('button');add.type='button';add.className='add-news';add.textContent='＋ 新增一篇消息';add.addEventListener('click',()=>{contentValue=readNewsEditor();contentValue.items.unshift({id:crypto.randomUUID(),title:'',body:'',image:'',date:'',category:'',excerpt:'',is_published:true});contentValue.items.forEach((entry,index)=>entry.sort_order=index);contentDirty=true;renderNewsEditor();container.querySelector('#newsTitle0').focus();});
 const toolbar=document.createElement('div');
 toolbar.className='news-toolbar';
 const save=document.createElement('button');
 save.type='submit';
 save.textContent=document.getElementById('saveContentButton').textContent;
 const feedback=document.createElement('span');
 feedback.className='news-save-feedback';
 feedback.setAttribute('aria-hidden','true');
 toolbar.append(add,save,feedback);
 note.after(toolbar);
 syncNewsToolbar();
}
function readNewsEditor(){return {items:(contentValue.items||[]).map((item,i)=>({...item,sort_order:i,title:document.getElementById('newsTitle'+i).value.trim(),body:document.getElementById('newsBody'+i).value.trim(),date:document.getElementById('newsDate'+i).value,category:document.getElementById('newsCategory'+i).value.trim(),excerpt:document.getElementById('newsExcerpt'+i).value.trim(),is_published:document.getElementById('newsPublished'+i).checked,image:item.image||''}))};}
function newsPhotos(item) {
  return Array.isArray(item.images) ? item.images : (item.image ? [item.image] : []);
}
function releaseNewsPhoto(url) {
  if (newsUploads.delete(url)) URL.revokeObjectURL(url);
}
function setupNewsPhotos(fieldset, item) {
  const input = fieldset.querySelector('input[type=file]');
  const preview = fieldset.querySelector('.news-image-preview');
  const photos = item.images = newsPhotos(item);
  const status = document.getElementById('contentStatus');
  function changed() {
    item.image = photos[0] || '';
    contentDirty = true;
    status.textContent = '圖片已調整，請儲存以更新網站。';
    draw();
  }
  function draw() {
    preview.replaceChildren();
    photos.forEach((url,index) => {
      const card = document.createElement('div');
      const label = index === 0 ? '第 1 張 · 封面' : '第 ' + (index+1) + ' 張';
      const img = document.createElement('img');
      img.src = newsImageUrl(url);
      img.alt = label;
      const actions = document.createElement('div');
      actions.className = 'news-editor-actions';
      for (const [step,name] of [[-1,'前移'],[1,'後移'],[0,'移除圖片']]) {
        const next = index + step;
        if (next < 0 || next >= photos.length) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = name;
        button.setAttribute('aria-label',name+' · '+label);
        button.onclick = () => {
          photos.splice(index,1);
          if (step) photos.splice(next,0,url);
          else releaseNewsPhoto(url);
          changed();
        };
        actions.append(button);
      }
      card.append(label,img,actions);
      preview.append(card);
    });
  }
  input.onchange = () => {
    const files = Array.from(input.files);
    input.value = '';
    if (!files.length) return;
    const bad = files.find(f => !['image/jpeg','image/png','image/webp'].includes(f.type) || f.size > 5*1024*1024);
    if (bad) {
      status.textContent = bad.name+' 不符合格式或大小限制，這批未加入。請選擇每張 5 MB 以內的 JPG、PNG 或 WebP。';
      return;
    }
    for (const file of files) {
      const url = URL.createObjectURL(file);
      newsUploads.set(url,{file});
      photos.push(url);
    }
    changed();
  };
  draw();
}
async function uploadNewsImages(value) {
  for (const item of value.items) {
    const photos = [...newsPhotos(item)];
    for (const [index,url] of photos.entries()) {
      const pending = newsUploads.get(url);
      if (!pending) {
        if (url.startsWith('blob:')) throw new Error('請重新加入第 '+(index+1)+' 張圖片');
        continue;
      }
      document.getElementById('contentStatus').textContent = '正在上傳「'+item.title+'」圖片 '+(index+1)+' / '+photos.length;
      if (!pending.saved) pending.saved = await uploadDoctorImage(pending.file,'news');
      photos[index] = pending.saved;
    }
    item.images = photos;
    item.image = photos[0] || '';
  }
}
const newsStyle=document.createElement('style');newsStyle.textContent='.news-image-preview img{display:block;max-width:100%;max-height:260px;object-fit:contain;margin:14px 0;border-radius:12px}.news-editor-actions{display:flex;gap:12px;flex-wrap:wrap;margin:12px 0}.news-editor-actions button,.add-news{background:white;border:1px solid #b9ccc5;border-radius:8px;padding:10px 16px;color:#2f786b;cursor:pointer}.news-editor-actions:not(.news-order-actions) button:last-child{color:#a44040}.news-order-actions button:disabled{opacity:.4;cursor:not-allowed}.add-news{margin-top:12px}#contentFields fieldset[data-news-id]{padding:8px 10px;margin:8px 0}#contentFields fieldset[data-news-id]>label{margin:4px 0 2px;font-size:14px;line-height:1.3}#contentFields fieldset[data-news-id] input:not([type=checkbox]),#contentFields fieldset[data-news-id] textarea,#contentFields fieldset[data-news-id] select{padding:4px 8px;min-height:0;font-size:15px;line-height:1.35}#contentFields fieldset[data-news-id] select{border:1px solid #ccdcd6;border-radius:8px;max-width:100%;font:inherit}#contentFields fieldset[data-news-id] textarea[id^=newsExcerpt]{height:44px}#contentFields fieldset[data-news-id] textarea[id^=newsBody]{height:128px}#contentFields .news-editor-actions{gap:4px;margin:3px 0}#contentFields .news-editor-actions button,#contentFields .add-news{padding:4px 8px;font-size:14px;line-height:1.3}#contentFields .news-image-preview img{max-height:120px;margin:4px 0}#contentFields .add-news{margin-top:4px}#contentFields fieldset[data-news-id]>.check-label{gap:4px;margin:5px 0}#contentFields:has(fieldset[data-news-id])>p{margin:2px 0 6px;font-size:14px;line-height:1.4}#contentFields fieldset[data-news-id] input:not([type=checkbox]){height:32px;margin:0}#contentFields fieldset[data-news-id] textarea{min-height:32px;margin:0;line-height:1.35}#contentFields fieldset[data-news-id] select{height:30px}#contentFields fieldset[data-news-id] legend{font-size:15px;padding:0 4px}#contentFields fieldset[data-news-id]>a{font-size:14px;line-height:1.3}#contentFields fieldset[data-news-id]{position:relative;border:2px solid #99bcae;border-left:6px solid #358f7f;background:#f1f8f4;box-shadow:0 2px 5px rgba(36,69,61,.08);margin:12px 0;padding:8px 12px 10px}#contentFields fieldset[data-news-id]:nth-of-type(even){background:#fffaf0;border-color:#c9b98d;border-left-color:#a28a48}#contentFields fieldset[data-news-id]>legend{background:#2f786b;color:#fff;font-size:15px;font-weight:700;border-radius:5px;padding:4px 12px;line-height:1.35}#contentFields fieldset[data-news-id]:nth-of-type(even)>legend{background:#806c39}#contentFields fieldset[data-news-id] input:not([type=checkbox]),#contentFields fieldset[data-news-id] textarea,#contentFields fieldset[data-news-id] select{background:#fff}';document.head.append(newsStyle);
function syncNewsToolbar(){
 const save=document.querySelector('.news-toolbar button[type="submit"]');
 if(!save)return;
 save.disabled=document.getElementById('saveContentButton').disabled;
 document.querySelector('.news-save-feedback').textContent=document.getElementById('contentStatus').textContent;
}
const newsSaveObserver=new MutationObserver(syncNewsToolbar);
newsSaveObserver.observe(document.getElementById('saveContentButton'),{attributes:true,attributeFilter:['disabled']});
newsSaveObserver.observe(document.getElementById('contentStatus'),{childList:true});
newsStyle.textContent+=`
#contentFields .news-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}
#contentFields .news-toolbar button{width:auto;margin:0;padding:8px 10px;font-size:14px;line-height:1.4;border-radius:8px;cursor:pointer}
.news-toolbar button[type="submit"]{background:#287969;color:white;border:1px solid #287969}
.news-toolbar button:disabled{opacity:.55;cursor:wait}
.news-save-feedback{font-size:14px;overflow-wrap:anywhere}
`;

function addNewsLinkTools(area) {
  const tools = document.createElement('div');
  tools.className = 'news-editor-actions';
  tools.innerHTML = '<button type="button">插入超連結</button><button type="button" aria-expanded="false">預覽</button>';
  const [insert, toggle] = tools.children;
  const preview = document.createElement('div');
  preview.hidden = true;
  preview.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;background:white;padding:10px;border-left:3px solid #358f7f';
  area.after(tools,preview);
  function refresh() {
    if (!preview.hidden) {
      const copy = area.id.startsWith('newsBody') && clinicLinks.articleBody ? clinicLinks.articleBody(area.value) : area.value;
      clinicLinks.render(preview, copy || '尚未輸入內容');
    }
  }
  area.addEventListener('input',refresh);
  toggle.onclick = () => {
    preview.hidden = !preview.hidden;
    toggle.textContent = preview.hidden ? '預覽' : '收合預覽';
    toggle.setAttribute('aria-expanded',String(!preview.hidden));
    refresh();
  };
  insert.onclick = () => {
    const from = area.selectionStart, to = area.selectionEnd;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label','插入超連結');
    dialog.style.cssText = 'width:min(420px,90vw);border:none;border-radius:16px;padding:24px;color:#193f39;box-sizing:border-box';
    dialog.innerHTML = '<form style="display:grid;gap:12px"><strong>插入超連結</strong><label>顯示文字<input name="caption" placeholder="例如：線上預約" required></label><label>連結網址<input name="destination" placeholder="https://…" inputmode="url" required></label><span role="alert" style="color:#a22"></span><div class="news-editor-actions"><button type="submit" style="background:#287969;color:white">插入連結</button><button type="button">取消</button></div></form>';
    const form = dialog.querySelector('form');
    const [caption,destination] = form.querySelectorAll('input');
    for (const input of [caption,destination]) input.style.cssText='display:block;width:100%;box-sizing:border-box;padding:10px;border:1px solid #9abbb5;border-radius:6px;margin-top:5px';
    caption.value = area.value.slice(from,to).replace(/\s+/g,' ').trim();
    form.querySelector('button[type="button"]').onclick = () => dialog.close();
    dialog.onclose = () => { dialog.remove(); area.focus(); };
    form.onsubmit = event => {
      event.preventDefault();
      const label = caption.value.trim(), href = clinicLinks.address(destination.value);
      const error = form.querySelector('[role="alert"]');
      if (!label || /[\[\]]/.test(label)) {
        error.textContent='請輸入顯示文字，請勿包含半形方括號。';
        caption.focus(); return;
      }
      if (!href) {
        error.textContent='請輸入以 https:// 或 http:// 開頭的完整網址。';
        destination.focus(); return;
      }
      area.setRangeText('['+label+']('+href+')',from,to,'end');
      area.dispatchEvent(new Event('input',{bubbles:true}));
      if (preview.hidden) toggle.click();
      dialog.close();
    };
    document.body.append(dialog);
    dialog.showModal();
    (caption.value ? destination : caption).focus();
  };
}

newsStyle.textContent += '.news-image-preview{display:flex;flex-wrap:wrap;gap:12px}.news-image-preview>div{padding:8px;border:1px solid #cadbd3;border-radius:10px;background:white;font-size:14px;max-width:100%}#contentFields .news-image-preview img{width:180px;height:120px;object-fit:contain}';
