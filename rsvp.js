/* Отправка анкеты на опубликованный Google Apps Script без CORS-preflight.
   Ответ в режиме no-cors непрозрачен: нельзя достоверно подтвердить
   сохранение строки, поэтому не утверждаем, что запись уже в таблице. */
(()=>{'use strict';
  const container=document.querySelector('.invitation');
  const notice=document.getElementById('rsvp-notice');
  const show=(msg)=>{ if(notice){notice.textContent=msg;notice.hidden=false;} };
  const choice=document.getElementById('alcohol-toggle');
  const options=document.getElementById('alcohol-options');
  choice?.addEventListener('click',()=>{
    const open=options.hidden;
    options.hidden=!open; choice.setAttribute('aria-expanded',String(open));
  });
  document.addEventListener('click',(e)=>{
    if(options && !options.hidden && !options.contains(e.target) && !choice.contains(e.target)){
      options.hidden=true; choice.setAttribute('aria-expanded','false');
    }
  });
  document.querySelector('.submit')?.addEventListener('click',async(e)=>{
    if(new URLSearchParams(location.search).has('edit'))return;
    e.preventDefault();
    const endpoint=(window.WEDDING_RSVP_ENDPOINT||'').trim();
    if(!/^https:\/\/script\.google\.com\/macros\/s\/[^\s]+\/exec$/.test(endpoint)){
      show('Форма ещё не подключена организаторами. Пожалуйста, свяжитесь с ними напрямую.'); return;
    }
    const name=(container.querySelector('[name="name"]')?.value||'').trim();
    const attendance=container.querySelector('[name="attendance"]')?.value||'';
    const plusone=container.querySelector('[name="plusone"]')?.value||'';
    const comment=(container.querySelector('[name="comment"]')?.value||'').trim();
    const alcohol=[...container.querySelectorAll('.alcohol-options input:checked')].map(x=>x.value);
    if(!name){show('Пожалуйста, укажите ваше имя.');container.querySelector('[name="name"]')?.focus();return;}
    if(!attendance){show('Пожалуйста, выберите, будете ли вы с нами.');container.querySelector('[name="attendance"]')?.focus();return;}
    if(!plusone && attendance==='Да'){show('Укажите, придёте ли вы с +1.');container.querySelector('[name="plusone"]')?.focus();return;}
    const button=container.querySelector('.submit');
    const previous=button.textContent;
    button.disabled=true;button.textContent='ОТПРАВЛЯЕМ…';
    const data={name,attendance,plusone,alcohol,comment,website:''};
    try{
      await fetch(endpoint,{method:'POST',mode:'no-cors',redirect:'follow',
        headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data)});
      show('Ответ отправлен на обработку. Если нужно подтвердить получение, свяжитесь с организатором. Спасибо!');
      // Не очищаем поля: ответ сервера непрозрачен, поэтому гарантии записи нет.
    }catch(error){
      show('Не получилось отправить ответ. Проверьте подключение к интернету и попробуйте ещё раз.');
    }finally{button.disabled=false;button.textContent=previous;}
  });
})();
