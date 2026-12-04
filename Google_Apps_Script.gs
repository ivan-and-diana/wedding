/**
 * Иван и Диана, 14.02.2027 — приём RSVP.
 * Отдельный проект Apps Script, подключается к таблице по ID.
 * Развернуть как веб-приложение: выполнять от моего имени;
 * доступ: Все (Anyone). URL /exec вставить в config.js.
 *
 * Публичный endpoint не требует Google-аккаунта от гостей.
 * Используйте выделенную для свадьбы таблицу, не храните там другие данные.
 */
const SPREADSHEET_ID = '1MueoWj4VObJ3VT2zru3-L3vqFAOrv8e6J-vYQ7nuqP0';
const TAB_NAME = 'Ответы гостей';
const COLUMNS = [
  'Дата отправки', 'Имя гостя', 'Будет на свадьбе', 'Придёт с +1',
  'Алкоголь', 'Комментарий'
];

function doGet() {
  return ContentService.createTextOutput('RSVP endpoint ready')
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 20000) throw new Error('Empty or oversized payload');
    const data = JSON.parse(raw);
    // Honey pot — не сохраняем ботов, заполненные скрытые поля.
    if (data.website) return reply_({ok:true});
    const name = safe_(data.name, 150);
    const attendance = safe_(data.attendance, 24);
    const plusone = safe_(data.plusone, 24);
    const alcohol = Array.isArray(data.alcohol)
      ? data.alcohol.map(x => safe_(x, 50)).filter(Boolean).join(', ')
      : '';
    const comment = safe_(data.comment, 2000);
    if (!name || !['Да', 'Нет'].includes(attendance))
      throw new Error('Missing required fields');
    if (plusone && !['Да', 'Нет'].includes(plusone))
      throw new Error('Invalid plusone');
    if (!lock.tryLock(20000)) throw new Error('Try again');
    try {
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      let sheet = ss.getSheetByName(TAB_NAME);
      if (!sheet) {
        sheet = ss.insertSheet(TAB_NAME);
        sheet.appendRow(COLUMNS);
        sheet.setFrozenRows(1);
      }
      sheet.appendRow([new Date(), name, attendance, plusone, alcohol, comment]);
    } finally { lock.releaseLock(); }
    return reply_({ok:true});
  } catch(err) {
    console.error(err);
    return reply_({ok:false, error:'Не удалось сохранить ответ'});
  }
}

function safe_(v, maxLength) {
  const s = String(v == null ? '' : v).trim().slice(0, maxLength);
  // Защита от выполнения формул в Google Таблицах.
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
