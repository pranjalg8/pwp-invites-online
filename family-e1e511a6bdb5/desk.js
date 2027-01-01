import { editions, guestLinks, guestName } from './links.js';

const $ = id => document.getElementById(id);
const choices = [...document.querySelectorAll('[data-card]')];
const translated = [...document.querySelectorAll('[data-hi]')];
for (const el of translated) el.dataset.en = el.textContent;
let kind = 'tilak', lang = 'en';
const t = (en, hi) => lang === 'hi' ? hi : en;
const links = () => guestLinks(kind, lang, $('guest').value);

let dismiss;
function notify(message = '') {
  clearTimeout(dismiss);
  $('notice').textContent = message;
  if (message) dismiss = setTimeout(() => notify(), 2400);
}

async function copy(key) {
  const value = links()[key];
  const manual = $('manual');
  manual.hidden = true;
  try {
    await navigator.clipboard.writeText(value);
    notify(key === 'invite' ? t('Invite link copied', 'न्योते का लिंक कॉपी हुआ') : t('RSVP link copied', 'RSVP लिंक कॉपी हुआ'));
  } catch {
    if (value !== links()[key]) return;
    manual.value = value;
    manual.hidden = false;
    manual.focus();
    manual.select();
    notify(t('Hold the selected link to copy it', 'चुने हुए लिंक को दबाकर कॉपी करें'));
  }
}

// Keep only the current standard PDF in memory. Guest names never enter a file request.
let source, request, readyFile, objectURL, sequence = 0, timer, lastKey;
function standardPDF(filename) {
  if (source?.filename === filename) return source.promise;
  request?.abort();
  request = new AbortController();
  const promise = fetch('pdf/' + filename, {signal:request.signal}).then(async r => {
    if (!r.ok) throw new Error('PDF unavailable');
    const blob = await r.blob();
    if (await blob.slice(0,5).text() !== '%PDF-') throw new Error('Invalid PDF');
    return new File([blob], filename, {type:'application/pdf'});
  });
  source = {filename, promise};
  return promise;
}

function shareable(file) {
  try { return !!navigator.share && !!navigator.canShare?.({files:[file]}); }
  catch { return false; }
}
const nativeFiles = shareable(new File(['x'], 'card.pdf', {type:'application/pdf'}));
function clearFile() {
  ++sequence;
  clearTimeout(timer);
  if (objectURL) URL.revokeObjectURL(objectURL);
  readyFile = objectURL = null;
  $('share').disabled = true;
  $('save').removeAttribute('href');
  $('save').removeAttribute('download');
  $('save').setAttribute('aria-disabled', 'true');
}

function preparePDF(name) {
  const filename = 'Pranjal-Paridhi-' + editions[kind] + '-' + lang.toUpperCase() + '.pdf';
  const key = filename + '/' + name;
  if (lastKey === key) return;
  lastKey = key;
  clearFile();
  const current = sequence;
  const save = $('save'), share = $('share'), help = $('pdf-help');
  help.textContent = '';
  share.hidden = !nativeFiles;
  if (!name) {
    // Standard downloads work immediately, even without the file-sharing API.
    save.href = 'pdf/' + filename;
    save.download = filename;
    save.removeAttribute('aria-disabled');
    if (!nativeFiles) return;
  }
  help.textContent = t('Preparing PDF…', 'PDF तैयार हो रही है…');
  timer = setTimeout(async () => {
    try {
      const [base, module] = await Promise.all([standardPDF(filename), name ? import('./personal.js') : null]);
      if (current !== sequence) return;
      const file = name ? await module.namedCard(base, kind, lang, name) : base;
      if (current !== sequence) return;
      if (name) {
        objectURL = URL.createObjectURL(file);
        save.href = objectURL;
        save.download = file.name;
        save.removeAttribute('aria-disabled');
      }
      readyFile = file;
      share.hidden = !shareable(file);
      share.disabled = false;
      help.textContent = name ? t('For ' + name, name + ' के लिए तैयार') : '';
    } catch {
      if (current !== sequence) return;
      source = null;
      lastKey = null;
      share.hidden = true;
      help.textContent = name
        ? t('Could not create this PDF. Try again or untick the name option for the standard PDF.', 'PDF नहीं बन पाई। फिर कोशिश करें या सामान्य PDF के लिए नाम का विकल्प हटाएँ।')
        : t('Download the PDF and attach it in WhatsApp.', 'PDF डाउनलोड करके WhatsApp में लगाएँ।');
    }
  }, name ? 380 : 150);
}

function update() {
  notify();
  $('manual').hidden = true;
  $('manual').value = '';
  document.documentElement.lang = lang;
  for (const el of translated) el.textContent = el.dataset[lang];
  for (const id of ['hi','en']) $(id).setAttribute('aria-pressed', String(id === lang));
  for (const btn of choices) btn.setAttribute('aria-pressed', String(btn.dataset.card === kind));
  const name = guestName($('guest').value);
  $('clear').hidden = !$('guest').value;
  $('opt').hidden = !name;
  if (!name) $('include').checked = false;
  $('hint').textContent = name
    ? t('Anyone with this link sees the name. Guests can edit it in RSVP.', 'लिंक खोलने पर नाम दिखेगा। मेहमान RSVP में नाम बदल सकते हैं।')
    : t('Add a name to greet your guest and prefill their RSVP.', 'नाम भरने से वह न्योते और RSVP में दिखेगा।');
  const title = document.querySelector('[data-card="'+kind+'"] strong').textContent;
  $('selected').textContent = title;
  $('pdf-label').textContent = t('English PDF','हिंदी PDF') + ' · ' + title.split(' · ')[1];
  $('preview').href = links().invite;
  $('whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(links().invite);
  preparePDF($('include').checked ? name : '');
}

for (const choice of choices) choice.onclick = () => { kind = choice.dataset.card; update(); };
for (const id of ['en','hi']) $(id).onclick = () => { lang = id; update(); };
$('guest').oninput = update;
$('include').onchange = update;
$('clear').onclick = () => { $('guest').value = ''; update(); $('guest').focus(); };
$('copy-invite').onclick = () => copy('invite');
$('copy-reply').onclick = () => copy('reply');
$('share').onclick = async () => {
  if (!readyFile) return;
  try { await navigator.share({files:[readyFile]}); }
  catch (e) {
    if (e.name !== 'AbortError') $('pdf-help').textContent = t('Download the PDF and attach it in WhatsApp.', 'PDF डाउनलोड करके WhatsApp में लगाएँ।');
  }
};
window.addEventListener('pageshow', update);
update();
