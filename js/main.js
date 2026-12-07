/* «Платформа 9 и 3/4» — поведение по эталону «ЭМАЛЬ» (порт sites/luckyfox), ванильный JS. */
(function () {
  'use strict';
  var clamp = function (v, min, max) { min = min == null ? 0 : min; max = max == null ? 1 : max; return Math.max(min, Math.min(max, v)); };
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = mq.matches;
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ---------- HERO: прогресс p только для pinned-секции ---------- */
  var hero = document.getElementById('top');
  var title = document.getElementById('heroTitle');
  var tag = document.getElementById('heroTag');
  var prog = document.getElementById('heroProgress');
  var cap = document.getElementById('capText');
  var objs = Array.prototype.slice.call(document.querySelectorAll('.obj-move'));
  // порядок: ножницы, фото-карточки 1–3
  var OBJ = [
    { x: -1, y: -.35, rot: -10, op: 1 },
    { x: 1, y: -.25, rot: 8, op: 1 },
    { x: -.8, y: .9, rot: -8, op: 1 },
    { x: .9, y: .85, rot: 10, op: 1 }
  ];
  var ticking = false;

  function render() {
    ticking = false;
    var p = 0;
    if (!reduced) {
      var r = hero.getBoundingClientRect();
      p = clamp(-r.top / Math.max(1, r.height - window.innerHeight));
    }
    if (!reduced) title.style.transform = 'translateY(calc(-50% - ' + (p * 30) + 'svh)) scale(' + (1 - p * .34) + ')';
    var fade = 1 - clamp((p - .45) / .35);
    objs.forEach(function (el, i) {
      var o = OBJ[i];
      el.style.transform = 'translate3d(' + (o.x * p * 130) + 'vw,' + (o.y * p * 75) + 'vh,0) scale(' + (1 + p * 3.5) + ') rotate(' + (o.rot + p * 12) + 'deg)';
      el.style.opacity = String(o.op * fade);
    });
    if (!reduced) {
      var rv = clamp((p - .4) / .35);
      tag.style.opacity = String(rv);
      tag.style.transform = 'translateY(' + ((1 - rv) * 40) + 'px)';
      tag.style.visibility = rv === 0 ? 'hidden' : 'visible';
      prog.style.transform = 'scaleX(' + p + ')';
    }
    cap.textContent = p >= .5 ? 'К меню' : 'Листайте вниз';
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(render); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  var onMq = function (e) { reduced = e.matches; render(); if (reduced) { title.style.transform = ''; tag.style.cssText = ''; } };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  render();

  /* ---------- КАТАЛОГ ---------- */
  var data = JSON.parse(document.getElementById('catalog').textContent).categories;
  var tabsEl = document.getElementById('tabs');
  var stage = document.getElementById('stage');
  var wheel = document.getElementById('wheel');
  var optsEl = document.getElementById('opts');
  var dialRot = document.getElementById('dialRot');
  var card = document.getElementById('card');
  var wUp = document.getElementById('wUp'), wDown = document.getElementById('wDown');
  var wCnt = document.getElementById('wCnt'), hint = document.getElementById('wheelHint');
  var cat = 0, sel = 0;

  // 72 деления через 5°, каждое третье длинное
  var tickHtml = '';
  for (var t = 0; t < 72; t++) tickHtml += '<span class="tick' + (t % 3 === 0 ? ' long' : '') + '" style="transform:rotate(' + (t * 5) + 'deg)"><i></i></span>';
  dialRot.innerHTML = tickHtml;

  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  data.forEach(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tab'; b.setAttribute('role', 'tab'); b.id = 'tab-' + c.id;
    b.setAttribute('aria-controls', 'stage');
    b.innerHTML = '<span class="n">' + pad2(i + 1) + '</span>' + esc(c.name) + '<sup>' + c.services.length + '</sup>';
    b.addEventListener('click', function () { setCat(i, false); });
    tabsEl.appendChild(b);
  });
  var tabs = Array.prototype.slice.call(tabsEl.children);
  tabsEl.addEventListener('keydown', function (e) {
    var k = e.key, n = data.length, to = null;
    if (k === 'ArrowRight') to = (cat + 1) % n; else if (k === 'ArrowLeft') to = (cat - 1 + n) % n;
    else if (k === 'Home') to = 0; else if (k === 'End') to = n - 1;
    if (to !== null) { e.preventDefault(); setCat(to, true); }
  });

  function setCat(i, focus) {
    cat = i; sel = 0;
    tabs.forEach(function (b, j) { var on = j === i; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    stage.setAttribute('aria-labelledby', tabs[i].id);
    if (focus) { tabs[i].focus(); }
    // прокручиваем только ленту вкладок по горизонтали, страницу не трогаем
    var tb = tabs[i], left = tb.offsetLeft - tabsEl.offsetLeft, right = left + tb.offsetWidth;
    if (left < tabsEl.scrollLeft || right > tabsEl.scrollLeft + tabsEl.clientWidth) {
      tabsEl.scrollTo({ left: Math.max(0, left - 24), behavior: reduced ? 'auto' : 'smooth' });
    }
    var c = data[i];
    optsEl.innerHTML = c.services.map(function (s, j) {
      return '<li class="opt" role="option" id="opt-' + c.id + '-' + j + '" data-i="' + j + '"><span class="n">' + pad2(j + 1) + '</span><span class="t">' + esc(s.short || s.name) + '</span>' +
        '<svg class="ic arr" aria-hidden="true"><use href="#i-aur"/></svg></li>';
    }).join('');
    hint.textContent = c.services.length > 1 ? 'Прокрутите, чтобы выбрать позицию' : 'Одна позиция в разделе';
    update();
  }

  function media(s) {
    if (/\.(jpg|webp)$/.test(s.img)) {
      return '<img class="photo' + (s.wide ? ' wide' : '') + '" src="img/' + s.img + '" alt="' + esc(s.alt || 'Фото кофейни «Платформа 9 и 3/4» из 2ГИС') + '" loading="lazy" decoding="async">';
    }
    return '<img class="objimg" src="img/hero/' + s.img + '.svg" alt="" loading="lazy" decoding="async">';
  }

  function update() {
    var c = data[cat], n = c.services.length, s = c.services[sel];
    Array.prototype.forEach.call(optsEl.children, function (li, j) {
      var off = j - sel, a = Math.abs(off);
      li.style.transform = 'translate3d(' + (-a * 28) + 'px, calc(' + (off * 92) + 'px - 50%), 0) rotate(' + (off * 4) + 'deg)';
      li.style.opacity = a > 2 ? '0' : (a === 2 ? '.38' : '1');
      li.style.visibility = a > 2 ? 'hidden' : 'visible';
      li.classList.toggle('on', off === 0);
      li.setAttribute('aria-selected', off === 0 ? 'true' : 'false');
    });
    optsEl.setAttribute('aria-activedescendant', 'opt-' + c.id + '-' + sel);
    wheel.setAttribute('aria-activedescendant', 'opt-' + c.id + '-' + sel);
    dialRot.style.transform = 'rotate(' + (-sel * 24) + 'deg)';
    wUp.disabled = sel === 0; wDown.disabled = sel === n - 1;
    wCnt.innerHTML = pad2(sel + 1) + ' <span class="m">/ ' + pad2(n) + '</span>';
    var priceHtml = s.price
      ? '<span class="price">' + esc(s.price) + '</span><span class="price-unit">' + esc(s.src || 'по фото меню в 2ГИС') + '<br><a href="tel:+79270308105">точнее — по телефону</a></span>'
      : '<span class="price ask">Стоимость уточняйте<br>по телефону</span><span class="price-unit"><a href="tel:+79270308105">+7 927 030-81-05</a></span>';
    card.innerHTML = '<div class="card-in">' +
      '<div class="card-media"><div class="float">' + media(s) + '</div><span class="cap">9 и 3/4 /' + pad2(cat + 1) + '.' + pad2(sel + 1) + (/\.(jpg|webp)$/.test(s.img) ? ' · фото из 2ГИС' : ' · иллюстрация') + '</span></div>' +
      '<div class="card-meta"><span>' + esc(c.title) + '</span><span>' + pad2(sel + 1) + ' — ' + pad2(n) + '</span></div>' +
      '<h3>' + esc(s.name) + '</h3><p class="desc">' + esc(s.desc) + '</p><div class="card-spacer"></div>' +
      '<div class="price-row">' + priceHtml + '</div></div>';
  }

  function step(d) {
    var n = data[cat].services.length, to = clamp(sel + d, 0, n - 1);
    if (to === sel) return false;
    sel = to; update(); return true;
  }
  wUp.addEventListener('click', function () { step(-1); });
  wDown.addEventListener('click', function () { step(1); });

  // клик по строке
  var suppressClick = false;
  optsEl.addEventListener('click', function (e) {
    if (suppressClick) { suppressClick = false; return; }
    var li = e.target.closest('.opt'); if (!li) return;
    sel = +li.getAttribute('data-i'); update();
  });

  // колёсико: накопить |deltaY| > 36, один шаг, пауза 320ms; на краях — отдать скролл странице
  var acc = 0, lock = 0;
  wheel.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    var dir = e.deltaY > 0 ? 1 : -1, n = data[cat].services.length;
    if ((dir < 0 && sel === 0) || (dir > 0 && sel === n - 1)) { acc = 0; return; }
    e.preventDefault();
    var now = Date.now();
    if (now < lock) return;
    acc += e.deltaY;
    if (Math.abs(acc) > 36) { step(acc > 0 ? 1 : -1); acc = 0; lock = now + 320; }
  }, { passive: false });

  // свайп: вертикальная разница > 32px = один шаг, подавить случайный click
  var py = null, pid = null;
  wheel.addEventListener('pointerdown', function (e) { if (e.button !== 0 && e.pointerType === 'mouse') return; py = e.clientY; pid = e.pointerId; });
  wheel.addEventListener('pointerup', function (e) {
    if (py === null || e.pointerId !== pid) return;
    var dy = py - e.clientY; py = null;
    if (Math.abs(dy) > 32) { step(dy > 0 ? 1 : -1); suppressClick = true; setTimeout(function () { suppressClick = false; }, 350); }
  });
  wheel.addEventListener('pointercancel', function () { py = null; });
  // на тач-экранах вертикальный свайп по барабану не должен прокручивать страницу
  wheel.addEventListener('touchmove', function (e) { if (py !== null) e.preventDefault(); }, { passive: false });

  wheel.addEventListener('keydown', function (e) {
    var n = data[cat].services.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    else if (e.key === 'Home') { e.preventDefault(); sel = 0; update(); }
    else if (e.key === 'End') { e.preventDefault(); sel = n - 1; update(); }
  });

  setCat(0, false);

  /* ---------- ФОРМА: собрать текст, без сервера ---------- */
  var form = document.getElementById('form');
  var fName = document.getElementById('f-name'), fPhone = document.getElementById('f-phone');
  var fWhat = document.getElementById('f-what'), fCom = document.getElementById('f-comment');
  var preview = document.getElementById('preview'), status = document.getElementById('status');
  data.forEach(function (c) {
    if (c.id !== 'events') return;
    var g = document.createElement('optgroup'); g.label = c.title;
    c.services.forEach(function (s) { var o = document.createElement('option'); o.textContent = c.name + ': ' + s.name; o.value = o.textContent; g.appendChild(o); });
    fWhat.appendChild(g);
  });
  function normPhone(v) { var d = String(v).replace(/\D/g, ''); return (d.length === 11 && /^[78]/.test(d)) ? '+7' + d.slice(1) : null; }
  function text() {
    var lines = ['Здравствуйте! Пишу в кофейню «Платформа 9 и 3/4» (с демо-сайта).'];
    if (fName.value.trim()) lines.push('Меня зовут ' + fName.value.trim() + '.');
    if (fPhone.value.trim()) lines.push('Телефон: ' + (normPhone(fPhone.value) || fPhone.value.trim()));
    lines.push('Тема: ' + (fWhat.value || 'вопрос по кофейне'));
    if (fCom.value.trim()) lines.push('Комментарий: ' + fCom.value.trim());
    return lines.join('\n');
  }
  function refresh() { preview.textContent = text(); }
  [fName, fPhone, fWhat, fCom].forEach(function (el) { el.addEventListener('input', refresh); el.addEventListener('change', refresh); });
  refresh();

  function setErr(el, id, msg) { document.getElementById(id).textContent = msg || ''; el.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
  function validate() {
    var bad = null;
    if (fName.value.trim().length < 2) { setErr(fName, 'e-name', 'Укажите имя — не меньше двух букв'); bad = bad || fName; } else setErr(fName, 'e-name');
    if (!normPhone(fPhone.value)) { setErr(fPhone, 'e-phone', 'Введите телефон в формате +7 (999) 123-45-67'); bad = bad || fPhone; } else setErr(fPhone, 'e-phone');
    if (bad) bad.focus();
    return !bad;
  }
  function copy(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return legacyCopy(t); });
    return Promise.resolve(legacyCopy(t));
  }
  function legacyCopy(t) {
    var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); return ok;
  }
  function act(kind) {
    status.textContent = '';
    if (kind !== 'copy' && !validate()) return;
    var t = text();
    if (kind === 'wa') { window.open('https://wa.me/79270308105?text=' + encodeURIComponent(t), '_blank', 'noopener'); status.textContent = 'Открываем WhatsApp с готовым текстом.'; return; }
    copy(t).then(function (ok) {
      if (kind === 'tg') {
        status.textContent = ok ? 'Текст скопирован — вставьте его в чат Telegram.' : 'Не удалось скопировать — выделите текст выше вручную.';
        window.open('https://t.me/+79270308105', '_blank', 'noopener');
      } else {
        status.textContent = ok ? 'Текст скопирован.' : 'Не удалось скопировать — выделите текст выше вручную.';
      }
    });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); act('wa'); });
  Array.prototype.forEach.call(form.querySelectorAll('button[data-act]:not([type=submit])'), function (b) {
    b.addEventListener('click', function () { act(b.getAttribute('data-act')); });
  });

  /* ---------- Отзывы: счётчик ленты на телефоне ---------- */
  var rvList = document.getElementById('rvList'), rvCnt = document.getElementById('rvCnt');
  if (rvList && rvCnt) {
    var rvItems = rvList.children, rvTick = false;
    rvList.addEventListener('scroll', function () {
      if (rvTick) return; rvTick = true;
      requestAnimationFrame(function () {
        rvTick = false;
        var w = rvItems[0].getBoundingClientRect().width + 16;
        var i = Math.min(rvItems.length - 1, Math.round(rvList.scrollLeft / w));
        rvCnt.textContent = pad2(i + 1) + ' / ' + pad2(rvItems.length);
      });
    }, { passive: true });
  }

  /* ---------- FAQ: открыт один, первый по умолчанию ---------- */
  var qs = Array.prototype.slice.call(document.querySelectorAll('#faqList .q button'));
  qs.forEach(function (b) {
    b.addEventListener('click', function () {
      var wasOpen = b.getAttribute('aria-expanded') === 'true';
      qs.forEach(function (o) { o.setAttribute('aria-expanded', 'false'); document.getElementById(o.getAttribute('aria-controls')).hidden = true; });
      if (!wasOpen) { b.setAttribute('aria-expanded', 'true'); document.getElementById(b.getAttribute('aria-controls')).hidden = false; }
    });
  });
})();
