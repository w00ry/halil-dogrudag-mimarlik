/* ==========================================================================
   HALİL DOĞRUDAĞ MİMARLIK — main.js (Vanilla JS, bağımlılık yok)
   1 Header + mobil menü   2 Sayfa geçişi (perde)   3 Scroll-reveal
   4 Hero (video, ses, scroll-driven sahne, canvas fallback)
   5 Proje filtre + modal  6 Formlar               7 Sayaçlar / yukarı çık
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var body = document.body;

  /* ------------------------------------------------------------------ 1 */
  function initHeader() {
    var header = $('.site-header');
    var burger = $('.burger');
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    function setMenu(open) {
      body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    }
    burger.addEventListener('click', function () { setMenu(!body.classList.contains('menu-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1080) setMenu(false); });
    window.__closeMenu = function () { setMenu(false); };
  }

  /* ------------------------------------------------------------------ 2 */
  var PAGE_LABELS = {
    'index.html': 'Ana Sayfa', '': 'Ana Sayfa', 'hizmetler.html': 'Hizmetler', 'projeler.html': 'Projeler',
    'hakkimizda.html': 'Biz Kimiz', 'ekibimiz.html': 'Ekibimiz', 'iletisim.html': 'İletişim'
  };
  function fileOf(pathname) { return decodeURIComponent(pathname.split('/').pop()); }

  function initTransitions() {
    var pt = $('.pt');
    if (!pt) return;

    // 6 dikey kanat (etiketten önce eklenir; HTML'e dokunmaya gerek yok)
    if (!$('.pt-bl', pt)) {
      var label = $('.pt-label', pt);
      for (var i = 0; i < 6; i++) {
        var bl = document.createElement('div');
        bl.className = 'pt-bl';
        bl.style.setProperty('--i', i);
        pt.insertBefore(bl, label);
      }
    }

    // Bu sayfa bir geçişle açıldıysa: kanatlar kapalı başlar, şimdi sırayla yukarı çekilir.
    if (root.classList.contains('pt-in')) {
      var go = function () {
        setTimeout(function () {
          pt.classList.add('pt-exit');
          setTimeout(function () { body.classList.add('is-ready'); }, 300);
          setTimeout(function () {
            root.classList.remove('pt-in');
            pt.classList.remove('pt-exit');
          }, 1050); // son kanat 0,65 sn + 5×45 ms ≈ 0,88 sn'de biter
        }, 250);
      };
      if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
      setTimeout(go, 2500);
    } else {
      body.classList.add('is-ready');
    }

    // bfcache: geri tuşuyla dönüldüğünde perdeyi sıfırla
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) {
        pt.classList.remove('run-in', 'pt-exit');
        root.classList.remove('pt-in');
        body.classList.add('is-ready');
      }
    });

    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      var href = a.getAttribute('href');
      if (!href) return;
      if (href === '#') { e.preventDefault(); return; }
      if (/^(mailto:|tel:)/i.test(href)) return;
      var url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin) return;

      var samePage = url.pathname === location.pathname;
      if (samePage) {
        if (url.hash) return;                       // aynı sayfa içi çapa: tarayıcı kaydırsın
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (window.__closeMenu) window.__closeMenu();
        return;
      }
      e.preventDefault();
      var label = a.getAttribute('data-pt') || PAGE_LABELS[fileOf(url.pathname)] || '';
      try { sessionStorage.setItem('pt', label); } catch (err) {}
      root.style.setProperty('--pt-label', '"' + label.replace(/"/g, '') + '"');
      pt.classList.add('run-in');
      if (reduce) { location.href = url.href; return; }
      setTimeout(function () { location.href = url.href; }, 820); // son kanat 0,55 sn + 5×45 ms ≈ 0,78 sn'de kapanır
      setTimeout(function () { pt.classList.remove('run-in'); }, 4000); // gezinti iptal olursa
    });
  }

  /* ------------------------------------------------------------------ 3 */
  function initReveal() {
    var items = $$('[data-reveal]');
    if (!items.length) return;
    var start = function () {
      if (!('IntersectionObserver' in window)) { items.forEach(function (el) { el.classList.add('is-in'); }); return; }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      items.forEach(function (el) {
        var d = el.getAttribute('data-reveal');
        if (d && !isNaN(+d)) el.style.setProperty('--d', d + 'ms');
        io.observe(el);
      });
    };
    if (body.classList.contains('is-ready')) start();
    else new MutationObserver(function (m, ob) { if (body.classList.contains('is-ready')) { ob.disconnect(); start(); } })
      .observe(body, { attributes: true, attributeFilter: ['class'] });
  }

  /* ------------------------------------------------------------------ 4 */
  function initHero() {
    var hero = $('#hero');
    if (!hero) return;
    var sticky = $('.hero-sticky', hero);
    var stage = $('.hero-stage', hero);
    var main = $('#heroVideo');
    var amb = $('#heroAmbient');
    var fbMain = $('#heroFallback');
    var fbAmb = $('#heroFallbackAmb');
    var veil = $('.hero-veil', hero);
    var white = $('.hero-white', hero);
    var title = $('.hero-title', hero);
    var cue = $('.scroll-cue', hero);
    var soundBtn = $('.sound-btn', hero);
    var titleParts = $$('[data-part]', title);

    /* ---- video: oynat, senkron tut, gerekirse canvas'a düş ---- */
    var fallbackOn = false;
    var fbRaf = 0;
    function drawFallback(t) {
      var c = fbMain, g = c.getContext('2d'), w = c.width, h = c.height;
      var ph = (t / 10000) % 1;
      var grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#2b2b2b'); grad.addColorStop(1, '#0a0a0a');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      var sp = w / 6, off = ph * sp * 2;
      for (var x = -sp * 2; x < w + sp * 2; x += sp) {                // arka kanatlar
        g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x - off * .5, 0, sp * .3, h);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - off * .5 + sp * .3, 0, sp * .16, h);
      }
      var sf = w / 2.2, offf = ph * sf;
      for (var k = -1; k < 4; k++) {                                   // ön kolonlar
        var fx = k * sf - offf, gr = g.createLinearGradient(fx, 0, fx + sf * .36, 0);
        gr.addColorStop(0, 'rgba(235,232,226,0.78)'); gr.addColorStop(1, 'rgba(40,40,40,0.9)');
        g.fillStyle = gr; g.fillRect(fx, 0, sf * .36, h);
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(fx + sf * .36, 0, sf * .22, h);
      }
      var sl = h / 3, ys = (ph * sl);
      for (var j = -1; j < 5; j++) {                                   // yatay döşemeler
        var y = j * sl + ys;
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, y + 14, w, 26);
        g.fillStyle = 'rgba(225,222,216,0.82)'; g.fillRect(0, y, w, 14);
      }
      var bx = ((ph * 2) % 1) * (w + h) - h * .3;                     // ışık huzmesi
      var bg = g.createLinearGradient(bx - 80, 0, bx + 80, h * .6);
      bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(.5, 'rgba(255,255,255,0.14)'); bg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      if (fbAmb) { var ag = fbAmb.getContext('2d'); ag.drawImage(c, 0, 0, fbAmb.width, fbAmb.height); }
    }
    function fbLoop(t) { drawFallback(t); fbRaf = requestAnimationFrame(fbLoop); }
    function setFallback(on) {
      if (on === fallbackOn) return;
      fallbackOn = on;
      stage.classList.toggle('use-fallback', on);
      sticky.classList.toggle('use-fallback-amb', on);
      if (on) { fbRaf = requestAnimationFrame(fbLoop); }
      else { cancelAnimationFrame(fbRaf); }
    }

    function tryPlay() {
      [main, amb].forEach(function (v) { v.muted = (v === amb) ? true : v.muted; });
      var p1 = main.play(), p2 = amb.play();
      [p1, p2].forEach(function (p) { if (p && p.catch) p.catch(function () { setFallback(true); }); });
    }
    main.addEventListener('error', function () { setFallback(true); }, true);
    $$('source', main).forEach(function (s) { s.addEventListener('error', function () { setFallback(true); }); });
    main.addEventListener('playing', function () { setFallback(false); });
    main.addEventListener('canplay', function () { if (!main.paused) setFallback(false); });
    setTimeout(function () { if (main.readyState < 2 || main.paused) setFallback(true); }, 4000);
    tryPlay();

    // ambient'i ana videoyla senkron tut
    setInterval(function () {
      if (!amb.paused && Math.abs(amb.currentTime - main.currentTime) > 0.25) {
        try { amb.currentTime = main.currentTime; } catch (e) {}
      }
    }, 800);

    // hero ekrandan çıkınca videoyu duraklat (performans)
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis) { if (main.paused) main.play().catch(function () {}); if (amb.paused) amb.play().catch(function () {}); }
        else { main.pause(); amb.pause(); }
      }, { threshold: 0 }).observe(hero);
    }

    /* ---- ses butonu: yalnızca ana video; ambient hep sessiz ---- */
    var soundLabel = $('span', soundBtn);
    function paintSound() {
      var on = !main.muted;
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      soundLabel.textContent = on ? 'Sesi Kapat' : 'Sesi Aç';
    }
    soundBtn.addEventListener('click', function () {
      main.muted = !main.muted;
      if (!main.muted) { main.volume = 1; if (main.paused) main.play().catch(function () {}); }
      amb.muted = true;
      paintSound();
    });
    paintSound();

    /* ---- scroll-driven sahne (rAF + yumuşatma, yalnızca transform/opacity) ---- */
    var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var seg = function (p, a, b) { return clamp((p - a) / (b - a)); };
    var target = 0, cur = 0, running = false;

    function readTarget() {
      var r = hero.getBoundingClientRect();
      var max = hero.offsetHeight - window.innerHeight;
      target = clamp(-r.top / max);
    }
    function render(p) {
      var e1 = ease(seg(p, 0, .45));        // 0.00 → 0.45  derinlik + ölçek
      var e2 = ease(seg(p, .45, .80));      // 0.45 → 0.80  karartma + tipografi
      var e3 = ease(seg(p, .80, 1));        // 0.80 → 1.00  beyaza çözülme
      var scale = 1 + .10 * e1 + .12 * e2 + .10 * e3;
      stage.style.setProperty('--ss', scale.toFixed(4));
      stage.style.setProperty('--sr', (e1 * 28).toFixed(1) + 'px');
      var ao = (1 - .55 * e1 - .45 * e2).toFixed(3);   // ambient kararır
      amb.style.opacity = ao;
      fbAmb.style.opacity = ao;
      veil.style.opacity = (.78 * e2).toFixed(3);
      white.style.opacity = e3.toFixed(3);
      title.style.opacity = (clamp(e2 * 1.6) * (1 - e3)).toFixed(3);
      titleParts.forEach(function (el, i) {
        var local = clamp((e2 - i * .16) / (1 - .32));
        var y = (1 - ease(local)) * 70 - e3 * 70;
        el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
        el.style.opacity = local.toFixed(3);
      });
      cue.style.opacity = '';
      cue.style.visibility = p > .06 ? 'hidden' : 'visible';
      soundBtn.style.opacity = (1 - seg(p, .5, .75)).toFixed(3);
      soundBtn.style.pointerEvents = p > .72 ? 'none' : 'auto';
    }
    function loop() {
      cur += (target - cur) * (reduce ? 1 : 0.14);
      if (Math.abs(target - cur) < 0.0004) cur = target;
      render(cur);
      if (cur !== target) requestAnimationFrame(loop); else running = false;
    }
    function kick() { readTarget(); if (!running) { running = true; requestAnimationFrame(loop); } }
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    readTarget(); cur = target; render(cur);
  }

  /* ------------------------------------------------------------------ 5 */
  function initProjects() {
    var grid = $('#projectGrid');
    if (!grid) return;
    var cards = $$('.pcard', grid);
    var buttons = $$('.filters button');
    var count = $('.filters .count');

    function apply(cat) {
      var n = 0;
      cards.forEach(function (c) {
        var show = cat === 'all' || (c.dataset.cat || '').split(' ').indexOf(cat) > -1;
        if (show) n++;
        if (show && c.classList.contains('is-gone')) {
          c.classList.remove('is-gone'); void c.offsetWidth; c.classList.remove('is-out');
        } else if (!show && !c.classList.contains('is-gone')) {
          c.classList.add('is-out');
          setTimeout(function () { if (c.classList.contains('is-out')) c.classList.add('is-gone'); }, 300);
        }
      });
      if (count) count.textContent = n + ' proje';
    }
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        buttons.forEach(function (x) { x.classList.toggle('is-active', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        apply(b.dataset.filter);
      });
    });
    apply('all');

    // Modal
    var modal = $('#projectModal');
    var lastFocus = null;
    var mImg = $('#mImg', modal), mTitle = $('#mTitle', modal), mCat = $('#mCat', modal),
        mLoc = $('#mLoc', modal), mYear = $('#mYear', modal), mArea = $('#mArea', modal), mDesc = $('#mDesc', modal);
    var CAT = { 'mimari': 'Mimari', 'ic-mimari': 'İç Mimari', 'konut': 'Konut', 'ticari': 'Ticari' };

    function open(card) {
      lastFocus = card;
      var d = card.dataset;
      mImg.src = d.img; mImg.alt = d.title;
      var parts = d.title.split(' ');
      mTitle.innerHTML = '<strong>' + parts.slice(0, 2).join(' ') + '</strong> ' + parts.slice(2).join(' ');
      mCat.textContent = (d.cat || '').split(' ').map(function (c) { return CAT[c] || c; }).join(' · ');
      mLoc.textContent = d.loc; mYear.textContent = d.year; mArea.textContent = d.area;
      modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false');
      body.style.overflow = 'hidden';
      setTimeout(function () { $('.modal-close', modal).focus(); }, 60);
    }
    function close() {
      modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true');
      body.style.overflow = '';
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }
    cards.forEach(function (c) { c.addEventListener('click', function () { open(c); }); });
    modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('.modal-close')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('is-open')) close(); });
  }

  /* ------------------------------------------------------------------ 6 */
  function initForms() {
    $$('form[data-form]').forEach(function (form) {
      var rules = {
        name: function (v) { return v.trim().length >= 2 ? '' : 'Lütfen adınızı yazın.'; },
        phone: function (v) { return v.trim() === '' || /^[+()\d\s-]{10,}$/.test(v.trim()) ? '' : 'Geçerli bir telefon numarası girin.'; },
        email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Geçerli bir e-posta adresi girin.'; },
        message: function (v) { return v.trim().length >= 10 ? '' : 'Mesajınız en az 10 karakter olmalı.'; }
      };
      var note = $('.form-note', form), btn = $('button[type=submit]', form);

      function check(input) {
        var f = input.closest('.field'), msg = rules[input.name] ? rules[input.name](input.value) : '';
        f.classList.toggle('has-error', !!msg);
        $('.err', f).textContent = msg;
        input.setAttribute('aria-invalid', msg ? 'true' : 'false');
        return !msg;
      }
      $$('input, textarea', form).forEach(function (i) {
        i.addEventListener('blur', function () { if (i.value !== '' || i.closest('.field').classList.contains('has-error')) check(i); });
        i.addEventListener('input', function () { if (i.closest('.field').classList.contains('has-error')) check(i); });
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var ok = true, first = null;
        $$('input, textarea', form).forEach(function (i) { if (!check(i)) { ok = false; first = first || i; } });
        if (!ok) { first.focus(); return; }
        // Gerçek gönderim için: burada fetch('/api/iletisim', {method:'POST', body:new FormData(form)}) kullanın.
        btn.disabled = true; btn.textContent = 'Gönderiliyor…';
        setTimeout(function () {
          btn.textContent = 'Gönderildi';
          note.classList.add('is-on');
          form.reset();
          setTimeout(function () { btn.disabled = false; btn.textContent = 'Gönder'; note.classList.remove('is-on'); }, 5000);
        }, 900);
      });
    });
  }

  /* ------------------------------------------------------------------ 7 */
  function initMisc() {
    $$('.to-top').forEach(function (b) { b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); }); });

    var counters = $$('[data-count]');
    if (counters.length && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          if (!x.isIntersecting) return;
          io.unobserve(x.target);
          var el = x.target, end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now(), dur = 1600;
          (function tick(now) {
            var t = clamp((now - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - t, 4)));
            el.textContent = v + suf;
            if (t < 1) requestAnimationFrame(tick);
          })(t0);
        });
      }, { threshold: 0.5 });
      counters.forEach(function (c) { io.observe(c); });
    }
  }

  /* ---------------------------------------------------------------- start */
  initHeader();
  initTransitions();
  initReveal();
  initHero();
  initProjects();
  initForms();
  initMisc();
})();
