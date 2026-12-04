(() => {
  'use strict';
  const editorRequested = new URLSearchParams(location.search).has('edit');
  const page = document.querySelector('.invitation');
  const bg = document.querySelector('.background');
  const layers = [...document.querySelectorAll('.text[data-layer-id]')];
  const original = Object.fromEntries(layers.map(el => [el.dataset.layerId, { html: el.innerHTML, style: el.getAttribute('style') || '' }]));
  const initialBG = bg.getAttribute('style') || '';
  const STORE_KEY = 'ivan-diana-wedding-editor-v1';
  let selected = null, moving = false, dragging = false, start = null;

  function clamp(n, min, max){ return Math.max(min, Math.min(max,n)); }
  function readNumber(el, key, fallback) { const n = parseFloat(el.style[key]); return Number.isFinite(n) ? n : fallback; }
  function elementById(id) { return layers.find(el => el.dataset.layerId === id); }
  function parseText(el) { return el.innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); }
  function writeText(el, value) { el.replaceChildren(...value.split('\n').flatMap((line,i) => i ? [document.createElement('br'), document.createTextNode(line)] : [document.createTextNode(line)])); }
  function state() {
    return {
      items: Object.fromEntries(layers.map(el => [el.dataset.layerId,{html:el.innerHTML,style:el.getAttribute('style')||''}])),
      bg: bg.getAttribute('style') || '',
      width: page.style.width || '',
      maxWidth: page.style.maxWidth || ''
    };
  }
  function applyState(s) {
    if (!s || typeof s !== 'object') return;
    if (s.items && typeof s.items === 'object') for(const [id,rec] of Object.entries(s.items)) {
      const el = elementById(id);
      if (!el || !rec || typeof rec !== 'object') continue;
      if (typeof rec.html === 'string') el.innerHTML = rec.html;
      if (typeof rec.style === 'string') el.setAttribute('style',rec.style);
    }
    if (typeof s.bg === 'string') bg.setAttribute('style',s.bg);
    if (typeof s.width === 'string') page.style.width=s.width;
    if (typeof s.maxWidth === 'string') page.style.maxWidth=s.maxWidth;
    syncFields();
  }
  function storeLocal() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state())); setStatus('Черновик сохранён в этом браузере. Для GitHub скачай обновлённый index.html.'); }
    catch(e){ setStatus('Браузер запретил локальное сохранение. Используй «Скачать index.html».'); }
  }
  function loadLocal() {
    try { const s=localStorage.getItem(STORE_KEY); if(s) applyState(JSON.parse(s)); }
    catch(e) { /* private browsing can disallow storage */ }
  }
  function setStatus(s){const o=document.getElementById('editor-status'); if(o) o.textContent=s;}
  function selectLayer(el){
    if(selected) selected.classList.remove('editor-selected','editor-move');
    selected=el;
    if(selected) selected.classList.add('editor-selected');
    syncFields();
  }
  function syncFields(){
    const panel=document.querySelector('.editor-panel'); if (!panel) return;
    const disabled=!selected;
    panel.querySelectorAll('[data-need-select]').forEach(x=>x.disabled=disabled);
    const textBox=panel.querySelector('#edit-text');
    if(disabled){textBox.value='';panel.querySelector('#selected-name').textContent='Нажми на любую надпись на приглашении';return;}
    panel.querySelector('#selected-name').textContent='Выбран: '+selected.dataset.layerId;
    textBox.value=parseText(selected);
    const fs=selected.style.fontSize||getComputedStyle(selected).fontSize;
    panel.querySelector('#edit-size').value=readNumber(selected,'fontSize',3.0);
    panel.querySelector('#edit-left').value=readNumber(selected,'left',0).toFixed(2);
    panel.querySelector('#edit-top').value=readNumber(selected,'top',0).toFixed(2);
    panel.querySelector('#edit-width').value=readNumber(selected,'width',40).toFixed(2);
    panel.querySelector('#edit-spacing').value=readNumber(selected,'letterSpacing',0);
    panel.querySelector('#edit-line').value=readNumber(selected,'lineHeight',1.05);
    panel.querySelector('#edit-color').value=toHex(getComputedStyle(selected).color);
    panel.querySelector('#edit-align').value=selected.style.textAlign||'center';
    panel.querySelector('#edit-font').value=selected.style.fontFamily||'initial';
    panel.querySelector('#edit-drag').checked=moving;
  }
  function toHex(col){
    const m=col.match(/\d+/g); if (!m || m.length<3) return '#2b251e';
    return '#'+m.slice(0,3).map(v=>Number(v).toString(16).padStart(2,'0')).join('');
  }
  function update(prop,value){if(!selected)return; selected.style[prop]=value; setStatus('Есть несохранённые изменения.');}
  function createPanel(){
    const el=document.createElement('aside'); el.className='editor-panel';
    el.setAttribute('aria-label','Визуальный редактор свадебного приглашения');
    el.innerHTML=`
      <h2>Редактор приглашения</h2>
      <div class="hint">Нажми на текст слева. Меняй шрифты, размер и положение без изменения фона.</div>
      <div class="small-title" id="selected-name">Выбери текст на приглашении</div>
      <label>Текст (перенос строки = Enter)<textarea id="edit-text" data-need-select></textarea></label>
      <label>Шрифт<select id="edit-font" data-need-select>
        <option value="initial">Исходный для надписи</option>
        <option value="Arial, sans-serif">Arial</option>
        <option value="'Times New Roman', serif">Times New Roman</option>
        <option value="Georgia, serif">Georgia</option>
        <option value="'Cormorant Garamond', Georgia, serif">Cormorant Garamond</option>
        <option value="'Playfair Display', Georgia, serif">Playfair Display</option>
        <option value="'Great Vibes', cursive">Great Vibes (каллиграфия)</option>
        <option value="'Marck Script', cursive">Marck Script (рукописный)</option>
      </select></label>
      <div class="two-col">
        <label>Размер (% ширины)<input id="edit-size" data-need-select type="number" step="0.1" min="0.5" max="20"></label>
        <label>Цвет<input id="edit-color" data-need-select type="color"></label>
        <label>Слева (%)<input id="edit-left" data-need-select type="number" step="0.2" min="-40" max="100"></label>
        <label>Сверху (%)<input id="edit-top" data-need-select type="number" step="0.05" min="-20" max="120"></label>
        <label>Ширина текста (%)<input id="edit-width" data-need-select type="number" step="0.2" min="5" max="140"></label>
        <label>Интервал букв (px)<input id="edit-spacing" data-need-select type="number" step="0.1" min="-4" max="15"></label>
        <label>Межстрочный<input id="edit-line" data-need-select type="number" step="0.05" min="0.6" max="3"></label>
        <label>Выравнивание<select id="edit-align" data-need-select><option value="center">По центру</option><option value="left">Слева</option><option value="right">Справа</option></select></label>
      </div>
      <div class="checkrow"><input type="checkbox" id="edit-drag"><label for="edit-drag">Перетаскивать выделенный текст мышью</label></div>
      <div class="divider"></div>
      <div class="small-title">Изображение и ширина</div>
      <div class="two-col">
        <label>Масштаб фона (%)<input id="edit-bg-zoom" type="number" min="70" max="180" step="1" value="100"></label>
        <label>Ширина ленты (px)<input id="edit-page-width" type="number" min="280" max="700" step="1" value="431"></label>
      </div>
      <div class="hint">На телефоне приглашение автоматически вписывается в экран. Ширина фона и текстов изменяется вместе, без растяжения.</div>
      <div class="divider"></div>
      <button class="wide" id="edit-save">Сохранить черновик в браузере</button>
      <button class="wide" id="edit-download">Скачать обновлённый index.html</button>
      <div class="button-grid"><button class="secondary" id="edit-reset">Вернуть исходный вид</button><button class="secondary" id="edit-close">Закрыть редактор</button></div>
      <div class="status" id="editor-status" role="status">Правки видны только тебе, пока не загрузишь обновлённый файл на GitHub.</div>
      <div class="footer-note">Важно: поля анкеты пока демонстрационные — отправка ответов не подключена. Не публикуй сайт для гостей как рабочую форму до подключения сбора ответов.</div>`;
    document.body.append(el);
  }
  function exportHtml(){
    // Export the entire site with all current text and styles already applied.
    const doc=document.documentElement.cloneNode(true);
    const body=doc.querySelector('body'); body.classList.remove('editor-on');
    doc.querySelector('.editor-panel')?.remove();
    doc.querySelectorAll('.editor-selected,.editor-move').forEach(x=>x.classList.remove('editor-selected','editor-move'));
    doc.querySelectorAll('[contenteditable]').forEach(x=>x.setAttribute('contenteditable','false'));
    doc.querySelector('.background')?.setAttribute('draggable','false');
    const html='<!doctype html>\n'+doc.outerHTML;
    const a=document.createElement('a'); const url=URL.createObjectURL(new Blob([html], {type:'text/html;charset=utf-8'}));
    a.href=url; a.download='index.html'; document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
    setStatus('Файл index.html скачан. Замени им прежний index.html в GitHub; остальные файлы не меняй.');
  }
  function wire(){
    const get=(id)=>document.getElementById(id);
    layers.forEach(el => {
      el.addEventListener('click',e=>{ e.preventDefault(); e.stopPropagation(); selectLayer(el); });
      el.addEventListener('pointerdown',e=>{
        if(!moving || selected !== el || e.button !== 0) return;
        e.preventDefault(); dragging=true; el.setPointerCapture?.(e.pointerId);
        start={x:e.clientX,y:e.clientY,left:readNumber(el,'left',0),top:readNumber(el,'top',0)};
        el.classList.add('editor-move');
      });
      el.addEventListener('pointermove',e=>{
        if(!dragging || selected!==el || !start) return;
        const rect=page.getBoundingClientRect();
        el.style.left=clamp(start.left+(e.clientX-start.x)/rect.width*100,-40,100).toFixed(3)+'%';
        el.style.top=clamp(start.top+(e.clientY-start.y)/rect.height*100,-20,120).toFixed(3)+'%';
        syncFields();
      });
      el.addEventListener('pointerup',()=>{ if(dragging){dragging=false;start=null;setStatus('Положение изменено — не забудь скачать index.html.');} });
    });
    get('edit-text').addEventListener('input',e=>{if(selected){writeText(selected,e.target.value); setStatus('Текст изменён — не забудь скачать index.html.');}});
    get('edit-font').addEventListener('change',e=>update('fontFamily',e.target.value==='initial'?'':e.target.value));
    get('edit-size').addEventListener('input',e=>update('fontSize',clamp(+e.target.value,.5,20)+'cqw'));
    get('edit-color').addEventListener('input',e=>update('color',e.target.value));
    get('edit-left').addEventListener('input',e=>update('left',e.target.value+'%'));
    get('edit-top').addEventListener('input',e=>update('top',e.target.value+'%'));
    get('edit-width').addEventListener('input',e=>update('width',e.target.value+'%'));
    get('edit-spacing').addEventListener('input',e=>update('letterSpacing',e.target.value+'px'));
    get('edit-line').addEventListener('input',e=>update('lineHeight',e.target.value));
    get('edit-align').addEventListener('change',e=>update('textAlign',e.target.value));
    get('edit-drag').addEventListener('change',e=>{ moving=e.target.checked; if(selected)selected.classList.toggle('editor-move',moving); });
    get('edit-bg-zoom').addEventListener('input',e=>{bg.style.transform='scale('+clamp(+e.target.value,70,180)/100+')';setStatus('Масштаб фона изменён — не забудь скачать index.html.');});
    get('edit-page-width').addEventListener('input',e=>{page.style.width='min('+clamp(+e.target.value,280,700)+'px,100vw)';setStatus('Ширина ленты изменена — не забудь скачать index.html.');});
    get('edit-save').addEventListener('click',storeLocal);
    get('edit-download').addEventListener('click',exportHtml);
    get('edit-reset').addEventListener('click',()=>{
      if(!confirm('Сбросить все локальные изменения и вернуть первоначальную версию?'))return;
      try{localStorage.removeItem(STORE_KEY);}catch(e){}
      for(const el of layers){const rec=original[el.dataset.layerId];el.innerHTML=rec.html;el.setAttribute('style',rec.style);}
      bg.setAttribute('style',initialBG);page.style.width='';page.style.maxWidth='';
      get('edit-bg-zoom').value='100';get('edit-page-width').value='431';selectLayer(null);
      setStatus('Исходные настройки восстановлены.');
    });
    get('edit-close').addEventListener('click',()=>{ location.href=location.pathname; });
    const v=parseFloat((bg.style.transform||'').match(/scale\(([^)]+)\)/)?.[1]||'1');
    get('edit-bg-zoom').value=Math.round(v*100);
    get('edit-page-width').value=parseFloat(page.style.width.match(/\d+/)?.[0]||'431');
  }
  // The actual RSVP delivery is not wired yet: do not claim submissions were sent.
  document.querySelector('.submit')?.addEventListener('click',e=>{
    if(editorRequested){e.preventDefault();return;}
    alert('Анкета пока не подключена к сервису сбора ответов.');
  });
  if(editorRequested){
    document.body.classList.add('editor-on');
    createPanel(); loadLocal(); wire(); syncFields();
  }
})();
