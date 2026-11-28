(()=>{
  const config=window.INVITATION_CONFIG || {};
  const dialog=document.getElementById('rsvpDialog');
  const rsvpUrl=(config.rsvpUrl||'').trim();
  const openRsvp=()=>{
    if(rsvpUrl && /^https:\/\//i.test(rsvpUrl)) window.open(rsvpUrl,'_blank','noopener,noreferrer');
    else dialog.showModal();
  };
  document.getElementById('rsvpFields').addEventListener('click',openRsvp);
  document.getElementById('rsvpSubmit').addEventListener('click',openRsvp);
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  // Для третьей благотворительной организации можно заполнить поля в config.js.
  if(config.thirdCharityName && config.thirdCharityUrl){
    const section=document.querySelector('[aria-label="Пожелания и благотворительность"]');
    const holder=document.createElement('div');holder.className='third-charity';
    const link=document.createElement('a');link.textContent=config.thirdCharityName;
    if(/^https:\/\//i.test(config.thirdCharityUrl)) {link.href=config.thirdCharityUrl;link.target='_blank';link.rel='noopener noreferrer'}
    holder.append(link);section.append(holder);
  }
})();
