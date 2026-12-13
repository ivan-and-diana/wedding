(()=>{'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];const editor=$('#editor'), trigger=$('#open-editor');
// Public guests cannot see editor controls; the ?edit=1 URL enables them.
const EDITOR_ALLOWED=new URLSearchParams(location.search).get('edit')==='1';
if(EDITOR_ALLOWED)document.body.classList.add('editor-access');
const LS='ivan-diana-v9-time-type-and-spacing';let state={elements:{},background:{scale:100,x:0,y:0,show:true},textLayer:{x:0,y:0}};let selected=null, editing=false, drag=null, bgObjectUrl=null;
const all=$$('.editable[data-id]');
const DEFAULT_LAYOUT={"elements":{"names":{"x":0,"y":38},"cover-caption":{"x":3,"y":-8},"city":{"x":-2,"y":88},"date":{"x":2,"y":71},"invitation-phrase":{"fontSize":29,"x":0,"y":0},"h1":{"width":70,"x":0,"y":0},"h2":{"width":70,"x":0,"y":-54},"schedule":{"x":6,"y":-78,"fontSize":29},"h3":{"x":7,"y":-225,"width":50},"dress-copy":{"x":-2,"y":-265,"fontSize":29},"shoes-copy":{"x":3,"y":-288,"fontSize":29},"signoff":{"x":-1,"y":0,"fontSize":61},"h6":{"width":53,"x":2,"y":41},"wishes-copy":{"fontSize":29},"charity-copy":{"fontSize":29},"h5":{"width":80,"x":2,"y":36},"venue-name":{"x":0,"y":0,"fontSize":29},"venue-address":{"fontSize":29},"h4":{"width":59},"swatches":{"x":-1,"y":-26},"deadline-copy":{"fontSize":29},"h7":{"width":68,"x":-1,"y":11},"chat-intro":{"x":1,"y":0,"fontSize":25},"chat-note":{"x":-1,"y":-22,"fontSize":22},"organizer":{"x":0,"y":0,"fontSize":25}},"background":{"scale":100,"x":0,"y":0,"show":true},"textLayer":{"x":0,"y":0}};
function applyElement(el){const v=state.elements[el.dataset.id]||{};el.style.setProperty('--x',(v.x||0)+'px');el.style.setProperty('--y',(v.y||0)+'px');if(v.fontSize&& !el.dataset.image)el.style.fontSize=v.fontSize+'px';else el.style.removeProperty('font-size');if(v.width&&el.dataset.image)el.style.width=v.width+'%';else if(el.dataset.image)el.style.removeProperty('width');if(typeof v.text==='string' && el.dataset.text)el.textContent=v.text;}
function applyBG(){const b=state.background||{};const l=$('#background-image');l.style.setProperty('--bgx',(b.x||0)+'px');l.style.setProperty('--bgy',(b.y||0)+'px');l.style.setProperty('--bgs',(b.scale||100)/100);l.style.display=b.show===false?'none':'';$('.lower-background').style.cssText=l.style.cssText;$('.hands-background').style.cssText=l.style.cssText;$('#bg-scale').value=b.scale||100;$('#bg-x').value=b.x||0;$('#bg-y').value=b.y||0;$('#bg-show').checked=b.show!==false;}
function applyAll(){all.forEach(applyElement);applyBG();applyTextLayer()}
function applyTextLayer(){const v=state.textLayer||{x:0,y:0};$('#text-layer').style.setProperty('--layerx',(v.x||0)+'px');$('#text-layer').style.setProperty('--layery',(v.y||0)+'px');$('#layer-x').value=v.x||0;$('#layer-y').value=v.y||0}
function updateScale(){const s=Math.min(1,document.querySelector('#invitation').getBoundingClientRect().width/682);document.querySelector('#invitation').style.setProperty('--scale',s)}
window.addEventListener('resize',updateScale);updateScale();
function persist(){try{localStorage.setItem(LS,JSON.stringify(state))}catch(e){}}
function merge(saved){if(!saved||typeof saved!=='object')return;state={elements:typeof saved.elements==='object'&&saved.elements||{},background:{scale:100,x:0,y:0,show:true,...(saved.background||{})},textLayer:{x:0,y:0,...(saved.textLayer||{})}};applyAll();persist()}

// Изменяем ТОЛЬКО текст. Изображение и его размеры/координаты не трогаем.
// Сначала равномерно распределяем ШЕСТЬ основных разделов; чат и организатор
// являются дополнительной информацией и не входят в интервалы между разделами.
const MAIN_REGIONS=[
 {container:'#program',items:['#program .headline','#program .schedule']},
 {container:'#dress',items:['#dress .headline','#dress [data-id="dress-copy"]','#dress [data-id="shoes-copy"]']},
 {container:'#palette',items:['#palette .headline','#palette .swatches']},
 {container:'#venue',items:['#venue .headline','#venue [data-id="venue-name"]','#venue [data-id="venue-address"]','#venue .action']},
 {container:'#wishes',items:['#wishes .headline','#wishes [data-id="wishes-copy"]','#wishes [data-id="charity-copy"]','#wishes .actions']},
 {container:'#confirm',items:['#confirm .headline','#confirm [data-id="deadline-copy"]','#confirm .rsvp']}
];
function bbox(selectors){
 const rects=selectors.map(s=>$(s)).filter(Boolean).map(e=>e.getBoundingClientRect());
 const canvas=$('#invitation').getBoundingClientRect(),scale=canvas.width/682;
 return {start:(Math.min(...rects.map(r=>r.top))-canvas.top)/scale,
         end:(Math.max(...rects.map(r=>r.bottom))-canvas.top)/scale};
}
function placeOrnaments(){
 const box=$('.ornaments').getBoundingClientRect(), k=box.width/682;
 const pairs=[['#greeting p','#program .headline'],['#program .schedule','#dress .headline'],['#wishes .actions .action:last-child','#confirm .headline']];
 $$('.divider').forEach((line,i)=>{
   const [upper,lower]=pairs[i].map(sel=>$(sel).getBoundingClientRect());
   line.style.top=((upper.bottom+lower.top)/2-box.top)/k+'px';
   line.style.visibility='visible';
 });
}
function arrangeTextOnly(){
 $('#confirm').style.top='3380.42px';
 const regions=[{container:'#greeting',items:['#greeting .headline','#greeting p']},...MAIN_REGIONS.slice(0,5)];
 const measure=r=>bbox(r.items);
 const bounds=regions.map(measure);
 const heights=bounds.map(r=>r.end-r.start);
 const envelope=bbox(['.envelope-art img']);
 const top=envelope.start+(envelope.end-envelope.start)*.977;
 const rows=$$('#program .schedule>div');
 const scaleY=$('#invitation').getBoundingClientRect().width/682;
 const base=$('#invitation').getBoundingClientRect().top;
 const middle=(rows[1].getBoundingClientRect().bottom+rows[2].getBoundingClientRect().top)/2;
 const programTop=1530-((middle-base)/scaleY-bounds[1].start);
 const available=3318-top-heights.reduce((sum,v)=>sum+v,0);
 const gap=Math.min((programTop-top-heights[0])/2,(available-32)/regions.length);
 let y=top+gap;
 regions.forEach((region,i)=>{
   const el=$(region.container);
   el.style.top=(parseFloat(getComputedStyle(el).top)+y-bounds[i].start)+'px';
   y+=heights[i]+gap;
 });
 const chat=$('.chat-block'), organizer=$('.organizer-block'), signoff=$('.signoff');
 const chatTop=4762;chat.style.top=chatTop+'px';
 const scale=$('#invitation').getBoundingClientRect().width/682;
 const chatHeight=chat.getBoundingClientRect().height/scale;
 organizer.style.top=(chatTop+chatHeight+17)+'px';
 signoff.style.top='4950px';
}

async function init(){merge(DEFAULT_LAYOUT);try{const response=await fetch('layout.json?v=14',{cache:'no-store'});if(response.ok)merge(await response.json())}catch(e){}try{const v=JSON.parse(localStorage.getItem(LS)||'null');if(v)merge(v)}catch(e){}applyAll();await Promise.all([document.fonts.ready,...$$('#text-layer img').map(im=>im.decode().catch(()=>{}))]);arrangeTextOnly();
 placeOrnaments();
 const observer=new ResizeObserver(placeOrnaments);
 $$('.section,.section .editable,.actions').forEach(el=>observer.observe(el));
 const movement=new MutationObserver(placeOrnaments);
 $$('.section,.section .editable').forEach(el=>movement.observe(el,{attributes:true,attributeFilter:['style']}));
 window.addEventListener('resize',placeOrnaments);
 const image=$('#background-image');image.onerror=()=>{if(!bgObjectUrl)image.style.visibility='hidden'};image.onload=()=>{image.style.visibility='visible'};}
function editMode(on){editing=on;document.body.classList.toggle('editing',on);editor.hidden=!on;trigger.hidden=on;if(!on){all.forEach(n=>{n.classList.remove('selected','content-edit');n.contentEditable='false'});selected=null} }
trigger.onclick=()=>editMode(true);$('#close-editor').onclick=()=>editMode(false);
$$('.tab').forEach(t=>t.onclick=()=>{$$('.tab').forEach(x=>x.classList.toggle('active',x===t));$$('.editor-pane').forEach(x=>x.hidden=x.dataset.pane!==t.dataset.tab)});
function pick(el){if(selected)selected.classList.remove('selected');selected=el;el.classList.add('selected');const v=state.elements[el.dataset.id]||{};$('#selected-name').textContent=el.dataset.label||el.dataset.id;$('#edit-size').disabled=!!el.dataset.image;$('#edit-width').disabled=!el.dataset.image;$('#edit-size').value=v.fontSize||Math.round(parseFloat(getComputedStyle(el).fontSize))||20;$('#edit-width').value=v.width||parseFloat(getComputedStyle(el).width)/parseFloat(getComputedStyle(el.parentElement).width)*100||90;$('#edit-x').value=v.x||0;$('#edit-y').value=v.y||0;}
all.forEach(el=>{el.addEventListener('pointerdown',e=>{if(!editing||e.target.closest('input,textarea,select')||el.isContentEditable)return;e.preventDefault();pick(el);const v=state.elements[el.dataset.id]||{};drag={el,pointerId:e.pointerId,x:e.clientX,y:e.clientY,oldX:v.x||0,oldY:v.y||0};el.setPointerCapture(e.pointerId)});
el.addEventListener('pointermove',e=>{if(!editing||!drag||drag.el!==el)return;const v=state.elements[el.dataset.id]||{};v.x=Math.round(drag.oldX+(e.clientX-drag.x)/(Math.min(1,$('#invitation').getBoundingClientRect().width/682)));v.y=Math.round(drag.oldY+(e.clientY-drag.y)/(Math.min(1,$('#invitation').getBoundingClientRect().width/682)));state.elements[el.dataset.id]=v;applyElement(el);$('#edit-x').value=v.x;$('#edit-y').value=v.y});
el.addEventListener('pointerup',()=>{if(drag?.el===el){drag=null;persist()}});el.addEventListener('pointercancel',()=>{drag=null;persist()});
el.addEventListener('dblclick',e=>{if(editing&&el.dataset.text){e.stopPropagation();pick(el);el.classList.add('content-edit');el.contentEditable='true';el.focus()}});
el.addEventListener('blur',()=>{if(el.isContentEditable){const v=state.elements[el.dataset.id]||{};v.text=el.textContent.trim();state.elements[el.dataset.id]=v;el.contentEditable='false';el.classList.remove('content-edit');persist()}});
});
[['edit-size','fontSize'],['edit-width','width'],['edit-x','x'],['edit-y','y']].forEach(([id,k])=>{$('#'+id).oninput=e=>{if(!selected)return;const v=state.elements[selected.dataset.id]||{};v[k]=Number(e.target.value)||0;state.elements[selected.dataset.id]=v;applyElement(selected);persist()}});
[['layer-x','x'],['layer-y','y']].forEach(([id,k])=>{$('#'+id).oninput=e=>{state.textLayer=state.textLayer||{x:0,y:0};state.textLayer[k]=Number(e.target.value)||0;applyTextLayer();persist()}});
// Four-way precise nudging and controlled resizing, for every selectable element.
const adjustSelection=(dx,dy)=>{if(!selected)return;const id=selected.dataset.id;const v=state.elements[id]||{};v.x=Math.round((Number(v.x)||0)+dx);v.y=Math.round((Number(v.y)||0)+dy);state.elements[id]=v;applyElement(selected);pick(selected);persist()};
$$('.move-step').forEach(button=>button.addEventListener('click',()=>{const step=Number($('#move-step-size').value)||10;adjustSelection(Number(button.dataset.dx)/10*step,Number(button.dataset.dy)/10*step)}));
function resizeSelected(amount){if(!selected)return;const id=selected.dataset.id,v=state.elements[id]||{};
 if(selected.dataset.image){const parentWidth=selected.parentElement?.getBoundingClientRect().width||510;const current=v.width||parseFloat(getComputedStyle(selected).width)/parentWidth*100||90;v.width=Math.max(15,Math.min(130,Math.round(current+amount*2)));}
 else {const current=v.fontSize||parseFloat(getComputedStyle(selected).fontSize)||28;v.fontSize=Math.max(10,Math.min(180,Math.round(current+amount)));}
 state.elements[id]=v;applyElement(selected);pick(selected);persist()}
$('#size-smaller').onclick=()=>resizeSelected(-2);$('#size-bigger').onclick=()=>resizeSelected(2);
document.addEventListener('keydown',e=>{if(!editing||!selected||e.target.closest('input,textarea,select,[contenteditable=true]'))return;const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(dirs[e.key]){e.preventDefault();const step=e.shiftKey?10:1;adjustSelection(dirs[e.key][0]*step,dirs[e.key][1]*step)} });
$('#reset-one').onclick=()=>{if(!selected)return;delete state.elements[selected.dataset.id];selected.contentEditable='false';selected.classList.remove('content-edit');applyElement(selected);pick(selected);persist()};
$('#bg-upload').onchange=e=>{const f=e.target.files?.[0];if(!f)return;if(bgObjectUrl)URL.revokeObjectURL(bgObjectUrl);bgObjectUrl=URL.createObjectURL(f);$('.hands-background').src=$('.lower-background').src=$('#background-image').src=bgObjectUrl;$('#background-image').style.visibility='visible'};
[['bg-scale','scale'],['bg-x','x'],['bg-y','y']].forEach(([id,k])=>{$('#'+id).oninput=e=>{state.background[k]=Number(e.target.value);applyBG();persist()}});$('#bg-show').onchange=e=>{state.background.show=e.target.checked;applyBG();persist()};
$('#export-json').onclick=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
$('#import-json').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{merge(JSON.parse(await file.text()));alert('Настройки загружены')}catch(err){alert('Не удалось прочитать JSON')}};
$('#reset-all').onclick=()=>{if(!confirm('Сбросить все правки текста и фона?'))return;localStorage.removeItem(LS);location.reload()};
// Chat link is disabled until 2027-02-05 in Moscow local civil time.
function moscowDay(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
const chat=$('#chat-link');function updateChat(){const active=moscowDay()>='2027-02-05';chat.setAttribute('aria-disabled',active?'false':'true');chat.tabIndex=active?0:-1;chat.style.opacity=active?'1':'.55';chat.style.cursor=active?'pointer':'not-allowed'}updateChat();chat.addEventListener('click',e=>{if(chat.getAttribute('aria-disabled')==='true'){e.preventDefault();alert('Ссылка на чат станет активна 05.02.2027 года.')}});
// Connected endpoint supplied in wedding project; no-cors cannot confirm sheet writes.
const ENDPOINT='https://script.google.com/macros/s/AKfycbyETdIXpo21bucIwwg5WQiDKGCOibobPcGZ0NiF_FNeajg4Pk35_yFvbDqMW-Ey9PM/exec';
$('#rsvp-form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,msg=$('#rsvp-status'),btn=form.querySelector('button[type=submit]');if(editing){msg.textContent='Выключи редактор перед отправкой анкеты.';return;}const fd=new FormData(form),name=(fd.get('name')||'').trim(),attendance=fd.get('attendance')||'',plusone=fd.get('plusone')||'';if(!name||!attendance){msg.textContent='Укажите имя и присутствие.';return}if(attendance==='Да'&&!plusone){msg.textContent='Укажите, придёте ли вы с парой.';return}btn.disabled=true;msg.textContent='Отправляем ответ…';const payload={name,attendance,plusone,alcohol:fd.getAll('alcohol'),comment:fd.get('comment')||'',website:''};try{await fetch(ENDPOINT,{method:'POST',mode:'no-cors',redirect:'follow',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});msg.textContent=attendance==='Да'?'Спасибо за ваш ответ! Будем счастливы разделить этот день с вами! 🤍':'Спасибо, что сообщили! Нам будет вас не хватать! 🤍'}catch(err){msg.textContent='Не удалось отправить. Проверьте подключение к интернету и попробуйте снова.'}finally{btn.disabled=false}};
for(const patch of $$('.patch'))patch.style.backgroundImage='url("'+$('#background-image').src+'")';
$('.sprig').style.backgroundImage='url("'+$('.envelope-art img').src+'")';
init();})();