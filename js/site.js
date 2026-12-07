/* Платформа 9 и 3/4 — v3. Собственный код, без внешних библиотек. */
(function () {
  'use strict';
  var root = document.documentElement;
  var RM = root.classList.contains('rm');
  var FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- разбивка текста на слова (reveal по строкам) ---------- */
  function splitEl(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var s = document.createElement('span'); s.textContent = p; s.style.setProperty('--i', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    })(el);
    el.classList.add('split');
  }
  if (!RM) $$('[data-split]').forEach(splitEl);

  /* ---------- появление при скролле ---------- */
  var revealEls = $$('[data-split],[data-reveal],[data-clip]').filter(function (el) { return !el.closest('.hero'); });
  if (!RM && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); if (e.target.querySelector('[data-count]')) countUp(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }
  // hero — сразу после загрузки
  var heroSplits = $$('.hero [data-split]');
  requestAnimationFrame(function () {
    heroSplits.forEach(function (el, k) { setTimeout(function () { el.classList.add('in'); }, 250 + k * 260); });
  });

  /* ---------- счётчики ---------- */
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function countUp(li) {
    var el = li.querySelector('[data-count]'); if (!el || RM) return;
    var to = +el.getAttribute('data-count'), t0 = null, dur = 2200;
    function step(t) {
      if (!t0) t0 = t;
      var p = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(to);
    }
    el.textContent = '0';
    requestAnimationFrame(step);
  }

  /* ---------- шапка, параллакс hero, кнопка брони ---------- */
  var hdr = $('#hdr'), heroMedia = $('#heroMedia'), heroIn = $('#heroIn'), sticky = $('#stickyBook'), visit = $('#visit');
  function onScrollUI() {
    var y = window.pageYOffset, vh = window.innerHeight;
    hdr.classList.toggle('solid', y > 40);
    if (!RM && y < vh * 1.2) {
      heroMedia.style.transform = 'translate3d(0,' + (y * 0.28).toFixed(1) + 'px,0)';
      heroIn.style.opacity = String(clamp(1 - y / (vh * 0.75), 0, 1));
      heroIn.style.transform = 'translate3d(0,' + (y * -0.08).toFixed(1) + 'px,0)';
    }
    var vTop = visit.getBoundingClientRect().top;
    sticky.classList.toggle('show', y > vh * 0.8 && vTop > vh * 0.6);
  }

  /* ---------- плавный скролл колесом (только мышь) ---------- */
  var sTarget = window.pageYOffset, sCur = sTarget, sRun = false;
  function maxY() { return document.documentElement.scrollHeight - window.innerHeight; }
  function sLoop() {
    sCur += (sTarget - sCur) * 0.095;
    if (Math.abs(sTarget - sCur) < 0.5) { sCur = sTarget; sRun = false; }
    window.scrollTo(0, sCur);
    if (sRun) requestAnimationFrame(sLoop);
  }
  function scrollToY(y) {
    sTarget = clamp(y, 0, maxY());
    if (RM || !FINE) { window.scrollTo(0, sTarget); return; }
    if (!sRun) { sCur = window.pageYOffset; sRun = true; requestAnimationFrame(sLoop); }
  }
  if (FINE && !RM) {
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.target.closest && e.target.closest('textarea')) return;
      e.preventDefault();
      if (!sRun) sTarget = window.pageYOffset;
      var d = e.deltaY * (e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? window.innerHeight : 1);
      scrollToY(sTarget + d);
    }, { passive: false });
  }
  // якоря — плавно
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var t = document.getElementById(id.slice(1)); if (!t) return;
      e.preventDefault();
      var off = hdr.offsetHeight + (id === '#book' ? 16 : 0);
      var y = t.getBoundingClientRect().top + window.pageYOffset - (id === '#top' ? 0 : off);
      if (RM || !FINE) window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' }); else scrollToY(y);
      if (id === '#book') setTimeout(function () { $('#f-name').focus({ preventScroll: true }); }, RM ? 0 : 900);
    });
  });

  /* ---------- галерея: закреплённая горизонтальная лента ---------- */
  var gal = $('#interior'), pin = $('#galPin'), gTrack = $('#galTrack'), frames = $$('.fr', gTrack);
  var gDist = 0, gW = 0, gStableH = 0, pinned = false;
  function galLayout() {
    if (RM) return;
    pinned = true; gal.classList.add('pinned');
    gTrack.style.transform = '';
    gW = window.innerWidth;
    if (!gStableH || Math.abs(window.innerWidth - (galLayout._w || 0)) > 2) gStableH = document.documentElement.clientHeight;
    galLayout._w = window.innerWidth;
    gDist = Math.max(0, gTrack.scrollWidth - gW);
    pin.style.height = (gDist + gStableH) + 'px';
  }
  function galScroll() {
    if (!pinned) return;
    var r = pin.getBoundingClientRect();
    var p = clamp(-r.top / Math.max(1, (pin.offsetHeight - gStableH)), 0, 1);
    var x = -p * gDist;
    gTrack.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
    var vw = gW;
    frames.forEach(function (f) {
      var fr = f.getBoundingClientRect();
      if (fr.left < vw * 0.92 && fr.right > 0) f.classList.add('in');
      var c = (fr.left + fr.width / 2 - vw / 2) / vw; // -1..1
      var img = f.__img || (f.__img = f.querySelector('img'));
      img.style.transform = 'translate3d(' + (c * -6).toFixed(2) + '%,0,0)';
    });
  }
  galLayout();

  /* ---------- меню: слайдер с инерцией ---------- */
  var track = $('#track'), prog = $('#prog'), cards = $$('.card', track);
  function upProg() {
    var max = track.scrollWidth - track.clientWidth;
    var vis = track.clientWidth / track.scrollWidth;
    var p = max > 0 ? track.scrollLeft / max : 0;
    prog.style.width = (vis * 100).toFixed(2) + '%';
    prog.style.transform = 'translateX(' + (p * (1 / vis - 1) * 100).toFixed(2) + '%)';
  }
  track.addEventListener('scroll', upProg, { passive: true });
  function step(dir) {
    var w = cards[0].getBoundingClientRect().width + 14;
    var n = Math.max(1, Math.floor(track.clientWidth / w) - 0);
    track.scrollBy({ left: dir * w * n, behavior: RM ? 'auto' : 'smooth' });
  }
  $('#prev').addEventListener('click', function () { step(-1); });
  $('#next').addEventListener('click', function () { step(1); });
  // перетаскивание мышью + инерция
  var drag = null, moved = false, vel = 0, inertiaId = 0;
  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    cancelAnimationFrame(inertiaId);
    drag = { x: e.clientX, sl: track.scrollLeft, t: performance.now(), lx: e.clientX }; moved = false; vel = 0;
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('drag'); }
    if (!moved) return;
    var now = performance.now(), dt = Math.max(1, now - drag.t);
    vel = 0.8 * ((e.clientX - drag.lx) / dt) + 0.2 * vel;
    drag.lx = e.clientX; drag.t = now;
    track.scrollLeft = drag.sl - dx;
  });
  window.addEventListener('pointerup', function () {
    if (!drag) return;
    drag = null;
    if (!moved) return;
    var v = vel * 16;
    (function glide() {
      v *= 0.94;
      track.scrollLeft -= v;
      if (Math.abs(v) > 0.4 && !RM) inertiaId = requestAnimationFrame(glide);
      else track.classList.remove('drag');
    })();
  });
  track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  track.addEventListener('dragstart', function (e) { e.preventDefault(); });
  // раскрытие состава
  cards.forEach(function (c) {
    var b = $('.card-tg', c);
    c.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      var open = !c.classList.contains('open');
      c.classList.toggle('open', open);
      b.setAttribute('aria-expanded', String(open));
    });
  });
  upProg();

  /* ---------- табы ---------- */
  var tabs = $$('.tabs [role=tab]');
  function selectTab(t) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        selectTab(n); n.focus(); e.preventDefault();
      }
    });
  });

  /* ---------- отзывы ---------- */
  var qs = $$('.q'), qi = 0, qTimer = 0, qCount = $('#qCount'), qBox = $('#quotes');
  function showQ(n) {
    qs[qi].classList.remove('is-on');
    qi = (n + qs.length) % qs.length;
    qs[qi].classList.add('is-on');
    qCount.textContent = ('0' + (qi + 1)).slice(-2) + ' / ' + ('0' + qs.length).slice(-2);
  }
  function qAuto() { clearInterval(qTimer); if (!RM) qTimer = setInterval(function () { showQ(qi + 1); }, 7500); }
  $('#qPrev').addEventListener('click', function () { showQ(qi - 1); qAuto(); });
  $('#qNext').addEventListener('click', function () { showQ(qi + 1); qAuto(); });
  qBox.addEventListener('mouseenter', function () { clearInterval(qTimer); });
  qBox.addEventListener('mouseleave', qAuto);
  qBox.addEventListener('focusin', function () { clearInterval(qTimer); });
  var tx = null;
  qBox.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  qBox.addEventListener('touchend', function (e) {
    if (tx === null) return;
    var d = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(d) > 40) { showQ(qi + (d < 0 ? 1 : -1)); qAuto(); }
  });
  qAuto();

  /* ---------- форма брони ---------- */
  var f = $('#book'), prev = $('#preview'), status = $('#status');
  var fName = $('#f-name'), fWhen = $('#f-when'), fG = $('#f-guests'), fC = $('#f-comment');
  function msg() {
    var lines = ['Здравствуйте! Хочу забронировать столик в кофейне «Платформа 9 и 3/4».'];
    if (fName.value.trim()) lines.push('Имя: ' + fName.value.trim());
    if (fWhen.value.trim()) lines.push('Когда: ' + fWhen.value.trim());
    if (fG.value.trim()) lines.push('Гостей: ' + fG.value.trim());
    if (fC.value.trim()) lines.push('Комментарий: ' + fC.value.trim());
    return lines.join('\n');
  }
  function upPrev() { prev.textContent = msg(); }
  [fName, fWhen, fG, fC].forEach(function (i) { i.addEventListener('input', upPrev); });
  upPrev();
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    window.open('https://wa.me/79270308105?text=' + encodeURIComponent(msg()), '_blank', 'noopener');
    status.textContent = 'Открываем WhatsApp — останется нажать «Отправить».';
  });
  $('#f-tg').addEventListener('click', function () {
    var t = msg();
    var done = function () { status.textContent = 'Текст скопирован — вставьте его в чат Telegram.'; window.open('https://t.me/+79270308105', '_blank', 'noopener'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { status.textContent = 'Скопируйте текст из превью выше.'; });
    else status.textContent = 'Скопируйте текст из превью выше.';
  });

  /* ---------- курсор ---------- */
  if (FINE && !RM) {
    var cur = $('#cursor'), mx = -100, my = -100, cx = -100, cy = -100, cOn = false;
    window.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!cOn) { cOn = true; cx = mx; cy = my; cur.classList.add('on'); requestAnimationFrame(cLoop); }
      var t = e.target.closest && e.target.closest('a,button,.card,.fr,summary,input,textarea');
      cur.classList.toggle('big', !!t);
    });
    document.addEventListener('mouseleave', function () { cur.classList.remove('on'); });
    document.addEventListener('mouseenter', function () { cur.classList.add('on'); });
    function cLoop() {
      cx += (mx - cx) * 0.18; cy += (my - cy) * 0.18;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      requestAnimationFrame(cLoop);
    }
  }

  /* ---------- общий цикл ---------- */
  var ticking = false;
  function onScroll() {
    if (!sRun) sTarget = window.pageYOffset;
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; onScrollUI(); galScroll(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  var rT = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () { galLayout(); galScroll(); upProg(); onScrollUI(); }, 120);
  });
  window.addEventListener('load', function () { galLayout(); galScroll(); upProg(); });
  onScrollUI(); galScroll();
})();
