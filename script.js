// Start at the top on load, unless the URL points to a section
if (!location.hash) window.scrollTo(0, 0);

// ── Nav scroll behavior ───────────────────────────────────────────────────────
var nav = document.getElementById('nav');
function handleScroll() {
  nav.classList.toggle('scrolled', window.pageYOffset > 80);
}
window.addEventListener('scroll', handleScroll);
handleScroll();

// ── Countdown → Apr 16, 2027, 5:00 PM BRT (20:00 UTC) ─────────────────────────
(function () {
  var eventDate = new Date('April 16, 2027 17:00:00 GMT-0300').getTime();
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function tick() {
    var diff = Math.max(0, eventDate - Date.now());
    document.getElementById('cd-days').textContent  = pad(Math.floor(diff / 86400000));
    document.getElementById('cd-hours').textContent = pad(Math.floor((diff % 86400000) / 3600000));
    document.getElementById('cd-mins').textContent  = pad(Math.floor((diff % 3600000) / 60000));
    document.getElementById('cd-secs').textContent  = pad(Math.floor((diff % 60000) / 1000));
  }
  tick();
  setInterval(tick, 1000);
})();

// ── i18n (dictionary lives in i18n.js; missing keys fall back to EN) ──────────
window.__lang = 'en';
var HTML_LANG = { en: 'en', pt: 'pt-BR', es: 'es-419' };

function applyLang(l) {
  var T = I18N[l] || I18N.en, E = I18N.en;
  function t(k) { return T[k] !== undefined ? T[k] : E[k]; }
  window.__lang = l;
  window.__i18n = t;
  document.documentElement.lang = HTML_LANG[l] || l;
  document.getElementById('langCurrent').textContent = l.toUpperCase();

  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    var v = t(el.getAttribute('data-i18n'));
    if (v !== undefined) el.innerHTML = v;
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
    var v = t(el.getAttribute('data-i18n-ph'));
    if (v !== undefined) el.placeholder = v;
  });
  document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
    var v = t(el.getAttribute('data-i18n-aria'));
    if (v !== undefined) el.setAttribute('aria-label', v);
  });

  var legMine = document.getElementById('tz-status-city');
  if (legMine && window.__tzCity) legMine.textContent = t('tzMineIn').replace('{city}', window.__tzCity);
  if (window.__tzRefresh) window.__tzRefresh();
  if (window.__fsRender) window.__fsRender();
}

var langBtn = document.getElementById('langBtn');
var langDropdown = document.getElementById('langDropdown');

langBtn.addEventListener('click', function (e) {
  e.stopPropagation();
  langDropdown.classList.toggle('open');
  langBtn.setAttribute('aria-expanded', langDropdown.classList.contains('open'));
});
langDropdown.querySelectorAll('button[data-lang]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    applyLang(btn.getAttribute('data-lang'));
    langDropdown.classList.remove('open');
    langBtn.setAttribute('aria-expanded', 'false');
  });
});

(function () {
  var want = new URLSearchParams(location.search).get('lang');
  if (want && I18N[want] && want !== 'en') applyLang(want);
})();

// ── Mobile menu ───────────────────────────────────────────────────────────────
var hamburger  = document.getElementById('hamburger');
var mobileMenu = document.getElementById('mobileMenu');

function setMenu(open) {
  mobileMenu.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', open);
  mobileMenu.setAttribute('aria-hidden', !open);
}
hamburger.addEventListener('click', function (e) {
  e.stopPropagation();
  setMenu(!mobileMenu.classList.contains('open'));
});
mobileMenu.querySelectorAll('a').forEach(function (link) {
  link.addEventListener('click', function () { setMenu(false); });
});

// Close any open menu on outside click
document.addEventListener('click', function () {
  setMenu(false);
  langDropdown.classList.remove('open');
  langBtn.setAttribute('aria-expanded', 'false');
});

/* ===== Timezone picker: autocomplete over all IANA timezones (timeanddate.com style) ===== */
/* Uses Intl.supportedValuesOf('timeZone') to list every IANA zone the browser knows (~430).
 * The user types a city, we filter by the city name inside the zone id, and on pick we
 * recompute each stop's UTC window to the viewer's local clock + weekday. */
(function setupTzPicker(){
  var input = document.getElementById('tz-input');
  var list  = document.getElementById('tz-suggest');
  var clear = document.getElementById('tz-clear');
  var toggle = document.getElementById('tz-toggle');
  var panel  = document.getElementById('tz-panel');
  var status = document.getElementById('tz-status');
  var statusCity = document.getElementById('tz-status-city');
  var reset  = document.getElementById('tz-reset');
  var currentCity = '', currentTz = '';
  function I(k, fb){ return (window.__i18n && window.__i18n(k)) || fb; }
  function LOC(){ return ({pt:'pt-BR', es:'es-419'})[window.__lang] || 'en-US'; }
  function fold(s){ return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); }
  window.__tzRefresh = function(){ if (currentTz){ window.__tzCity = currentCity; applyTz(currentTz); } };
  if (!input || !list) return;
  if (toggle && panel){
    toggle.addEventListener('click', function(){
      var open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) setTimeout(function(){ input.focus(); }, 50);
    });
  }

  // Build list: [{tz:'America/Sao_Paulo', city:'Sao Paulo', region:'America'}]
  var zones = [];
  try { zones = Intl.supportedValuesOf('timeZone'); } catch(e){ zones = []; }
  var CITIES = zones.map(function(z){
    var parts = z.split('/');
    var city = parts[parts.length-1].replace(/_/g,' ');
    return { tz: z, city: city, region: parts[0] };
  }).sort(function(a,b){ return a.city.localeCompare(b.city); });

  // Localized / common city names that are not IANA zone names (accent-insensitive search)
  var ALIASES = [
    ['São Paulo','America/Sao_Paulo'],['Rio de Janeiro','America/Sao_Paulo'],['Brasília','America/Sao_Paulo'],['Belo Horizonte','America/Sao_Paulo'],
    ['Curitiba','America/Sao_Paulo'],['Porto Alegre','America/Sao_Paulo'],['Salvador','America/Bahia'],['Belém','America/Belem'],
    ['Nova York','America/New_York'],['Nueva York','America/New_York'],['San Francisco','America/Los_Angeles'],['Seattle','America/Los_Angeles'],
    ['Cidade do México','America/Mexico_City'],['Ciudad de México','America/Mexico_City'],['Guadalajara','America/Mexico_City'],['Monterrey','America/Monterrey'],
    ['Medellín','America/Bogota'],['Cali','America/Bogota'],['Quito','America/Guayaquil'],['San José','America/Costa_Rica'],
    ['Londres','Europe/London'],['Lisboa','Europe/Lisbon'],['Berlim','Europe/Berlin'],['Berlín','Europe/Berlin'],['Barcelona','Europe/Madrid'],
    ['Joanesburgo','Africa/Johannesburg'],['Johannesburgo','Africa/Johannesburg'],['Cidade do Cabo','Africa/Johannesburg'],['Ciudad del Cabo','Africa/Johannesburg'],
    ['Bengaluru','Asia/Kolkata'],['Bangalore','Asia/Kolkata'],['Mumbai','Asia/Kolkata'],['Delhi','Asia/Kolkata'],
    ['Tóquio','Asia/Tokyo'],['Tokio','Asia/Tokyo'],['Pequim','Asia/Shanghai'],['Pekín','Asia/Shanghai'],['Beijing','Asia/Shanghai'],['Seul','Asia/Seoul'],['Seúl','Asia/Seoul'],
    ['Cingapura','Asia/Singapore'],['Singapur','Asia/Singapore'],['Melbourne','Australia/Melbourne']
  ];
  ALIASES.slice().reverse().forEach(function(a){ CITIES.unshift({tz:a[1], city:a[0], region:a[1].split('/')[0]}); });

  // Reference date for the opening: April 16, 2027 at 20:00 UTC
  var refDate = new Date(Date.UTC(2027, 3, 16, 20, 0, 0));
  function parseHHMM(s){ var p = s.split(':'); return [parseInt(p[0],10), parseInt(p[1]||'0',10)]; }
  function utcDateFor(startStr, endStr){
    var sh = parseHHMM(startStr), eh = parseHHMM(endStr);
    var startOffsetH = (sh[0] - 20 + 24) % 24;
    var endOffsetH;
    if (eh[0] < sh[0]) endOffsetH = startOffsetH + (24 - sh[0] + eh[0]);
    else endOffsetH = startOffsetH + (eh[0] - sh[0]);
    var start = new Date(refDate.getTime() + startOffsetH*3600000 + sh[1]*60000);
    var end   = new Date(refDate.getTime() + endOffsetH  *3600000 + eh[1]*60000);
    return [start, end];
  }
  function fmt(d, tz){
    try {
      return new Intl.DateTimeFormat('en-US', {
        hour:'numeric', minute:'2-digit', weekday:'short',
        timeZone: tz, timeZoneName:'short'
      }).format(d);
    } catch(e){ return ''; }
  }
  function fmtShort(d, tz){
    try { return new Intl.DateTimeFormat(LOC(),{weekday:'short',hour:'numeric',minute:'2-digit',hourCycle:(window.__lang==='pt'||window.__lang==='es')?'h23':'h12',timeZone:tz}).format(d).replace(',', ''); }
    catch(e){ return ''; }
  }
  function tzAbbr(d, tz){
    try {
      var p = new Intl.DateTimeFormat('en-US',{timeZone:tz,timeZoneName:'short'}).formatToParts(d);
      var n = p.filter(function(x){ return x.type==='timeZoneName'; })[0];
      return n ? n.value : '';
    } catch(e){ return ''; }
  }
  function applyTz(tz){
    document.querySelectorAll('.stop .your-time').forEach(function(n){ n.remove(); });
    if (!tz){ if (status) status.hidden = true; return; }
    if (status){ status.hidden = false; statusCity.textContent = I('tzMineIn','Your time in {city}').replace('{city}', currentCity); }
    document.querySelectorAll('.stop .local-time').forEach(function(el){
      var s = el.getAttribute('data-utc-start');
      var e = el.getAttribute('data-utc-end');
      if (!s || !e) return;
      var se = utcDateFor(s, e);
      var chip = document.createElement('span');
      chip.className = 'your-time';
      var city = document.createElement('span');
      city.className = 'yt-city';
      city.textContent = I('tzChip','Your time · {city}').replace('{city}', currentCity) + (tzAbbr(se[0], tz) ? ' (' + tzAbbr(se[0], tz) + ')' : '');
      chip.appendChild(city);
      chip.appendChild(document.createTextNode(fmtShort(se[0], tz) + ' → ' + fmtShort(se[1], tz)));
      el.parentNode.appendChild(chip);
    });
  }
  function renderSuggest(matches){
    list.innerHTML = '';
    if (!matches.length){ list.hidden = true; return; }
    matches.slice(0, 20).forEach(function(c, i){
      var li = document.createElement('li');
      li.setAttribute('role','option');
      li.setAttribute('data-tz', c.tz);
      li.innerHTML = c.city + ' <span class="tz-hint">' + c.region + ' · ' + c.tz + '</span>';
      if (i === 0) li.classList.add('active');
      list.appendChild(li);
    });
    list.hidden = false;
  }
  function filter(q){
    q = q.toLowerCase().trim();
    if (q.length < 2) return [];
    var fq = fold(q), seen = {};
    return CITIES.filter(function(c){
      if (fold(c.city).indexOf(fq) === -1) return false;
      var k = fold(c.city) + '|' + c.tz; if (seen[k]) return false; seen[k] = 1; return true;
    });
  }
  input.addEventListener('input', function(){
    renderSuggest(filter(input.value));
    clear.hidden = !input.value;
  });
  input.addEventListener('keydown', function(e){
    var items = list.querySelectorAll('li');
    if (!items.length) return;
    var active = list.querySelector('li.active');
    var idx = Array.from(items).indexOf(active);
    if (e.key === 'ArrowDown'){ e.preventDefault(); if (active) active.classList.remove('active'); items[(idx+1)%items.length].classList.add('active'); }
    else if (e.key === 'ArrowUp'){ e.preventDefault(); if (active) active.classList.remove('active'); items[(idx-1+items.length)%items.length].classList.add('active'); }
    else if (e.key === 'Enter'){ e.preventDefault(); if (active) active.click(); }
    else if (e.key === 'Escape'){ list.hidden = true; }
  });
  list.addEventListener('click', function(e){
    var li = e.target.closest('li'); if (!li) return;
    var tz = li.getAttribute('data-tz');
    var cityName = li.firstChild.textContent.trim();
    currentCity = cityName; currentTz = tz; window.__tzCity = cityName;
    input.value = cityName;
    list.hidden = true;
    clear.hidden = false;
    applyTz(tz);
    // Pre-fill the form's City and Country field (user can still edit).
    // Only pre-fill if the field is empty, to avoid overwriting what the user already typed.
    var regionInput = document.getElementById('if-region');
    if (regionInput && !regionInput.value){
      // Try to add country from the IANA tz region prefix when available
      var region = tz.split('/')[0];
      var hint = cityName;
      // Common region-to-country hints (best effort, user can always correct)
      var guessMap = {'America/Bahia':'BR','America/Belem':'BR','America/Monterrey':'MX','America/Guayaquil':'EC','America/Costa_Rica':'CR','Australia/Melbourne':'AU','Africa/Accra':'GH',
        'America/Sao_Paulo':'BR','America/Argentina/Buenos_Aires':'AR','America/Lima':'PE',
        'America/Bogota':'CO','America/Mexico_City':'MX','America/New_York':'US',
        'America/Chicago':'US','America/Los_Angeles':'US','America/Toronto':'CA',
        'Europe/London':'GB','Europe/Lisbon':'PT','Europe/Berlin':'DE',
        'Europe/Paris':'FR','Europe/Madrid':'ES','Europe/Rome':'IT','Europe/Amsterdam':'NL',
        'Africa/Lagos':'NG','Africa/Johannesburg':'ZA','Africa/Nairobi':'KE','Africa/Cairo':'EG',
        'Asia/Dubai':'AE','Asia/Kolkata':'IN','Asia/Shanghai':'CN',
        'Asia/Tokyo':'JP','Asia/Seoul':'KR','Asia/Singapore':'SG',
        'Australia/Sydney':'AU'
      };
      var cc = guessMap[tz] || '', country = '';
      try { if (cc) country = new Intl.DisplayNames([LOC()], {type:'region'}).of(cc); } catch(e){ country = ''; }
      regionInput.value = country ? (cityName + ', ' + country) : cityName;
    }
  });
  clear.addEventListener('click', function(){
    input.value = ''; list.hidden = true; clear.hidden = true; currentCity = ''; currentTz = ''; applyTz('');
    input.focus();
  });
  if (reset){
    reset.addEventListener('click', function(){
      input.value = ''; list.hidden = true; clear.hidden = true; currentCity = ''; currentTz = ''; applyTz('');
      if (panel) panel.hidden = true;
      if (toggle) toggle.setAttribute('aria-expanded','false');
    });
  }
  document.addEventListener('click', function(e){
    if (!e.target.closest('.tz-picker')) list.hidden = true;
  });
  // If browser lacks Intl.supportedValuesOf: fall back to a small curated list
  if (CITIES.length === 0){
    input.placeholder = 'Type: São Paulo, New York, Berlin, Tokyo…';
    CITIES.push(
      {tz:'America/Sao_Paulo',city:'Sao Paulo',region:'America'},
      {tz:'America/New_York',city:'New York',region:'America'},
      {tz:'America/Los_Angeles',city:'Los Angeles',region:'America'},
      {tz:'Europe/London',city:'London',region:'Europe'},
      {tz:'Europe/Berlin',city:'Berlin',region:'Europe'},
      {tz:'Europe/Lisbon',city:'Lisbon',region:'Europe'},
      {tz:'Africa/Lagos',city:'Lagos',region:'Africa'},
      {tz:'Africa/Johannesburg',city:'Johannesburg',region:'Africa'},
      {tz:'Asia/Dubai',city:'Dubai',region:'Asia'},
      {tz:'Asia/Kolkata',city:'Kolkata',region:'Asia'},
      {tz:'Asia/Tokyo',city:'Tokyo',region:'Asia'},
      {tz:'Australia/Sydney',city:'Sydney',region:'Australia'}
    );
  }
})();

/* ===== Interest form handler ===== */
/* Flow:
 *   1. POST JSON to the AWS API Gateway endpoint in the <form action>.
 *   2. The backend saves the signup and emails a confirmation, with a copy of
 *      the answers, to the address the person typed. No email app needed.
 *   3. On any failure, show a localized error and keep the answers in the form
 *      so the person can simply try again.
 */
const FALLBACK_INBOX = 'awscommunitydaybrasil@gmail.com'; // TEMPORARY: back to hello@followthesunsummit.com once the domain MX is live in Route 53
const THANKS = {
  en: { title: 'Thank you, you’re in!',
        body: ['We just sent a confirmation with a copy of your answers to ', '. If it isn’t in your inbox in a few minutes, check your spam folder.'] },
  pt: { title: 'Obrigada, cadastro feito!',
        body: ['Enviamos uma confirmação com a cópia das suas respostas para ', '. Se não aparecer na caixa de entrada em alguns minutos, confira o spam.'] },
  es: { title: '¡Gracias, ya estás dentro!',
        body: ['Te enviamos una confirmación con la copia de tus respuestas a ', '. Si no la ves en tu bandeja de entrada en unos minutos, revisa la carpeta de spam.'] }
};
let SENT_TO = '';
/* Renders the thank-you panel in the current language (re-run when the language changes). */
function renderSuccess(){
  const box = document.getElementById('if-success');
  if (!box || box.hidden) return;
  const T = THANKS[currentLang()] || THANKS.en;
  document.getElementById('if-success-title').textContent = T.title;
  const body = document.getElementById('if-success-body');
  body.textContent = '';
  const b = document.createElement('b'); b.textContent = SENT_TO;
  body.append(T.body[0], b, T.body[1]);
}
window.__fsRender = renderSuccess;
const SENDING = { en: 'Sending…', pt: 'Enviando…', es: 'Enviando…' };
/* TEMPORARY bridge, only while the form action is still the placeholder (backend not deployed yet):
   open a prefilled email so no signup is lost. Once action holds the real API URL this path never runs. */
const THANKS_MAILTO = {
  en: 'Almost there! Your email app opened with your answers ready. Hit send to finish signing up.',
  pt: 'Quase lá! Seu app de e-mail abriu com as suas respostas prontas. É só enviar para concluir o cadastro.',
  es: '¡Casi listo! Se abrió tu app de correo con tus respuestas. Solo presiona enviar para terminar tu registro.'
};
function openMailBridge(payload){
  const langStr = [].concat(payload.languages, payload.languages_other).join(', ') || '(none specified)';
  const subject = encodeURIComponent('Follow the Sun, interest: ' + (payload.roles.join(', ') || 'general'));
  const body = encodeURIComponent(
    'Name: ' + payload.name + '\n' +
    'Email: ' + payload.email + '\n' +
    'Roles: ' + (payload.roles.join(', ') || '(none specified)') + '\n' +
    'Languages: ' + langStr + '\n' +
    (payload.topic ? 'Draft title or theme: ' + payload.topic + '\n' : '') +
    (payload.session_duration ? 'Session duration: ' + payload.session_duration + '\n' : '') +
    (payload.session_type ? 'Session type: ' + payload.session_type + '\n' : '') +
    'City and Country: ' + payload.region + '\n' +
    'Note: ' + payload.note + '\n\n' +
    'Please keep me posted on Follow the Sun.'
  );
  window.location.href = 'mailto:' + FALLBACK_INBOX + '?subject=' + subject + '&body=' + body;
}
const ERRORS = {
  en: 'We couldn’t save your signup right now. Please try again in a moment, or write to ' + FALLBACK_INBOX + '.',
  pt: 'Não conseguimos salvar seu cadastro agora. Tente de novo em instantes ou escreva para ' + FALLBACK_INBOX + '.',
  es: 'No pudimos guardar tu registro en este momento. Inténtalo de nuevo en unos instantes o escríbenos a ' + FALLBACK_INBOX + '.'
};
function currentLang(){ return (document.documentElement.lang || 'en').slice(0,2); }
async function handleInterest(e){
  e.preventDefault();
  const f = e.target;
  const status = document.getElementById('if-status');
  const btn = f.querySelector('button[type="submit"]');
  const firstRole = f.querySelector('input[name="roles"]');
  if (firstRole) firstRole.setCustomValidity(f.querySelector('input[name="roles"]:checked') ? '' : ((I18N[currentLang()]||I18N.en).fRoleRequired || I18N.en.fRoleRequired));
  if (!f.checkValidity()) { f.reportValidity(); return false; }
  const lang = currentLang();
  const roles = Array.from(f.querySelectorAll('input[name="roles"]:checked')).map(x=>x.value);
  const langsPicked = Array.from(f.querySelectorAll('input[name="languages"]:checked')).map(x=>x.value);
  const langsOtherRaw = (f.languages_other && f.languages_other.value || '').trim();
  const langsOther = langsOtherRaw ? langsOtherRaw.split(/,\s*/).filter(Boolean) : [];
  const payload = {
    name: f.name.value.trim(),
    email: f.email.value.trim(),
    roles: roles,
    languages: langsPicked,
    languages_other: langsOther,
    topic: (f.topic && f.topic.value || '').trim(),
    session_duration: ((f.session_duration && f.session_duration.value) || '').trim(),
    session_type: ((f.session_type && f.session_type.value) || '').trim(),
    region: f.region.value.trim(),
    note: f.note.value.trim(),
    website: (f.website && f.website.value) || '',
    lang: lang,
    source: 'followthesunsummit.com',
    submitted_at: new Date().toISOString()
  };
  const endpoint = f.getAttribute('action') || '';
  if (!/^https?:\/\//.test(endpoint)) {
    if (payload.website) return false; // bot
    openMailBridge(payload);
    status.className = 'form-status';
    status.textContent = THANKS_MAILTO[lang] || THANKS_MAILTO.en;
    return false;
  }
  status.className = 'form-status';
  status.textContent = SENDING[lang] || SENDING.en;
  if (btn) btn.disabled = true;
  let ok = false;
  if (/^https?:\/\//.test(endpoint)) {  // placeholder or empty action: skip straight to the error
    try {
      const r = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(payload)
      });
      ok = r.ok;
    } catch (err) { ok = false; }
  }
  if (btn) btn.disabled = false;
  if (ok) {
    SENT_TO = payload.email;
    status.textContent = '';
    f.reset();
    var spk = f.querySelector('input[name="roles"][value="speaker-interest"]');
    if (spk) spk.dispatchEvent(new Event('change',{bubbles:true})); // hide speaker block after reset
    // Swap the filled form for the thank-you panel
    f.hidden = true;
    const intro = document.querySelector('#join .join__intro'); if (intro) intro.hidden = true; // "mark as many as fit you" no longer applies
    const box = document.getElementById('if-success');
    box.hidden = false;
    renderSuccess();
    try { box.scrollIntoView({behavior:'smooth', block:'center'}); } catch (err) { box.scrollIntoView(); }
    const ttl = document.getElementById('if-success-title');
    setTimeout(function(){ try { ttl.focus({preventScroll:true}); } catch (err) {} }, 400);
  } else {
    status.className = 'form-status error';
    status.textContent = ERRORS[lang] || ERRORS.en;
  }
  return false;
}

/* Every link to the form (#join) lands at the START of the form, on the Name field,
   even when a role is pre-selected further down. The role is ticked silently. */
function goToForm(role){
  if (role){
    const cb = document.querySelector('input[name="roles"][value="'+role+'"]');
    if (cb && !cb.checked){ cb.checked = true; cb.dispatchEvent(new Event('change',{bubbles:true})); }
  }
  const form = document.getElementById('interest-form');
  const name = document.getElementById('if-name');
  if (!form) return;
  try { form.scrollIntoView({behavior:'smooth', block:'start'}); } catch (err) { form.scrollIntoView(); }
  if (name) setTimeout(function(){ try { name.focus({preventScroll:true}); } catch (err) { name.focus(); } }, 450);
  try { if (history.replaceState && location.protocol.indexOf('http') === 0) history.replaceState(null, '', '#join'); } catch (err) { /* previews and sandboxes block history: the scroll already happened */ }
}
document.querySelectorAll('a[href="#join"]').forEach(el => {
  el.addEventListener('click', e => { e.preventDefault(); goToForm(el.getAttribute('data-role')); });
});

/* "Other" languages text field shows only when the Other checkbox is checked */
const otherCheck = document.getElementById('if-lang-other-check');
const otherText = document.getElementById('if-lang-other-text');
if (otherCheck && otherText) {
  otherCheck.addEventListener('change', e => {
    otherText.style.display = e.target.checked ? 'block' : 'none';
    if (e.target.checked) setTimeout(()=>otherText.focus(), 100);
    else otherText.value = '';
  });
}

/* Clear the 'pick at least one role' message as soon as a role is ticked */
document.querySelectorAll('input[name="roles"]').forEach(function(cb){ cb.addEventListener('change', function(){ var f=document.querySelector('input[name="roles"]'); if(f) f.setCustomValidity(''); }); });

/* Speaker-only block (topic + duration + session type) shows only when Speaker interest is checked.
   When shown, topic + one duration + one type are REQUIRED (native HTML5 validation). */
(function(){
  var speakerCb = document.querySelector('input[name="roles"][value="speaker-interest"]');
  var block = document.getElementById('if-speaker-block');
  if (!speakerCb || !block) return;
  var topicEl = document.getElementById('if-topic');
  var durationRadios = block.querySelectorAll('input[name="session_duration"]');
  var typeRadios     = block.querySelectorAll('input[name="session_type"]');
  function sync(){
    var on = speakerCb.checked;
    block.style.display = on ? 'block' : 'none';
    if (topicEl){ if (on) topicEl.setAttribute('required','required'); else { topicEl.removeAttribute('required'); topicEl.value=''; } }
    // For radios: HTML validates "required" on radio groups by checking if ANY radio in the group has required
    durationRadios.forEach(function(r){ if (on) r.setAttribute('required','required'); else { r.removeAttribute('required'); r.checked=false; } });
    typeRadios.forEach(function(r){ if (on) r.setAttribute('required','required'); else { r.removeAttribute('required'); r.checked=false; } });
  }
  speakerCb.addEventListener('change', sync);
  sync();
})();
