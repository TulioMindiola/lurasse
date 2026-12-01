/* Lurasse — movimiento, mapa del cabello y rutina → WhatsApp. Sin dependencias salvo GSAP opcional. */
(function () {
  'use strict';
  var WA = '573243316875';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function wa(text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); }

  /* enlaces de WhatsApp con mensaje escrito */
  document.querySelectorAll('[data-wa]').forEach(function (a) {
    a.href = wa(a.getAttribute('data-wa'));
    a.target = '_blank';
    a.rel = 'noopener';
  });

  /* largo de los trazos del isotipo para dibujarlo */
  var isoPath = document.querySelector('#iso path');
  if (isoPath && isoPath.getTotalLength) doc.style.setProperty('--len', Math.ceil(isoPath.getTotalLength()) + 4);

  /* entradas: una vez, al entrar */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 }) : null;
  document.querySelectorAll('.rise, .shutter, .line-in, .iso-draw').forEach(function (el) {
    if (io && !reduce) io.observe(el); else el.classList.add('is-in');
  });
  /* el héroe entra apenas carga */
  requestAnimationFrame(function () {
    document.querySelectorAll('.hero .shutter, .hero .line-in, .hero .iso-draw, .hero .rise').forEach(function (el) { el.classList.add('is-in'); });
  });

  /* menú del teléfono */
  var mb = document.querySelector('.menu-btn');
  var sheet = document.getElementById('menu');
  if (mb && sheet) {
    var close = sheet.querySelector('.menu-close');
    function setOpen(o) {
      sheet.hidden = !o; mb.setAttribute('aria-expanded', o ? 'true' : 'false');
      document.body.style.overflow = o ? 'hidden' : '';
      if (o) close.focus(); else mb.focus();
    }
    mb.addEventListener('click', function () { setOpen(true); });
    close.addEventListener('click', function () { setOpen(false); });
    sheet.addEventListener('click', function (e) { if (e.target.tagName === 'A') { sheet.hidden = true; mb.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) setOpen(false); });
  }

  /* ---------- ¿dónde va cada producto? ---------- */
  var mapa = document.querySelector('.mapa');
  if (mapa) {
    var STEPS = {
      raiz: { img: 'assets/img/frasco-shampoo.webp', w: 248, h: 920, name: 'Shampoo Control Plus', min: '1 a 2 minutos',
        txt: 'Solo en el cuero cabelludo húmedo. Masajea suave con las yemas, sin rascar con las uñas, y enjuaga completamente.' },
      medios: { img: 'assets/img/frasco-tratamiento.webp', w: 211, h: 920, name: 'Tratamiento Capilar Nutritivo', min: '6 a 9 minutos',
        txt: 'De medios a puntas, nunca en la raíz. Déjalo actuar el tiempo completo: si lo retiras enseguida no le das tiempo suficiente. Luego enjuaga.' },
      largo: { img: 'assets/img/frasco-termoprotector.webp', w: 299, h: 901, name: 'Desenredante Termoprotector', min: 'Antes de cada calor',
        txt: 'Sobre el cabello húmedo, en todo el largo, antes del secador, la plancha o la pinza. Es el antisolar del cabello: úsalo todos los días.' }
    };
    var tabs = mapa.querySelectorAll('.mapa__tab');
    var step = mapa.querySelector('.mapa__step');
    function show(z) {
      var s = STEPS[z]; if (!s) return;
      mapa.setAttribute('data-zone', z);
      tabs.forEach(function (t) { t.setAttribute('aria-pressed', t.getAttribute('data-z') === z ? 'true' : 'false'); });
      var img = step.querySelector('img');
      img.src = s.img; img.width = s.w; img.height = s.h; img.alt = s.name + ' Lurasse';
      step.querySelector('h3').textContent = s.name;
      step.querySelector('.min').textContent = s.min;
      step.querySelector('.txt').textContent = s.txt;
      if (!reduce && window.gsap) gsap.fromTo(step, { y: 10, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-z')); }); });
    show('raiz');
  }

  /* ---------- arma tu rutina → RUTINA por WhatsApp ---------- */
  var quiz = document.querySelector('.quiz');
  if (quiz) {
    var out = quiz.querySelector('.quiz__out');
    var send = quiz.querySelector('.quiz__send');
    var TIPS = {
      caida: 'Revisa los cabellos de tu cepillo: no todo lo que se cae es caída, a veces es quiebre.',
      reseco: 'No te saltes el tratamiento: de 6 a 9 minutos, de medios a puntas.',
      frizz: 'Termina con agua fría: sella la cutícula y ahí aparece el brillo.',
      enredos: 'Desenreda con el termoprotector desenredante sobre el cabello húmedo, de puntas hacia arriba.',
      puntas: 'El tratamiento va de medios a puntas, que es donde más se nota el daño.',
      brillo: 'Termina con agua fría: sella la cutícula y ahí aparece el brillo.'
    };
    function read() {
      var feel = [].map.call(quiz.querySelectorAll('input[name="siente"]:checked'), function (i) { return i.value; });
      var calor = (quiz.querySelector('input[name="calor"]:checked') || {}).value || '';
      var quim = (quiz.querySelector('input[name="quimicos"]:checked') || {}).value || '';
      return { feel: feel, calor: calor, quim: quim };
    }
    function label(name, v) {
      var el = quiz.querySelector('input[name="' + name + '"][value="' + v + '"]');
      return el ? el.getAttribute('data-label') : v;
    }
    function update() {
      var r = read();
      var lines = ['Shampoo solo en la raíz, de 1 a 2 minutos.', 'Tratamiento de medios a puntas, de 6 a 9 minutos.', 'Termoprotector en todo el largo antes del calor.'];
      var extra = [];
      r.feel.forEach(function (f) { if (TIPS[f] && extra.indexOf(TIPS[f]) < 0) extra.push(TIPS[f]); });
      if (r.calor === 'diario') extra.push('Si usas plancha o secador a diario, el termoprotector no es opcional: todos los días.');
      if (r.quim === 'pensando') extra.push('Antes de cualquier químico tu cabello tiene que estar hidratado y fuerte: escríbenos y te guiamos primero.');
      if (r.quim === 'reciente') extra.push('Después de un químico, el tratamiento completo cada lavado ayuda a recuperar suavidad y manejabilidad.');
      out.innerHTML = '';
      var p = document.createElement('p');
      p.innerHTML = '<strong>Tu rutina:</strong> ' + lines.join(' ');
      out.appendChild(p);
      if (extra.length) { var p2 = document.createElement('p'); p2.textContent = extra.slice(0, 2).join(' '); p2.style.marginTop = '8px'; out.appendChild(p2); }
      var msg = 'RUTINA\n';
      if (r.feel.length) msg += 'Siento mi cabello: ' + r.feel.map(function (f) { return label('siente', f); }).join(', ') + '.\n';
      if (r.calor) msg += 'Calor: ' + label('calor', r.calor) + '.\n';
      if (r.quim) msg += 'Químicos: ' + label('quimicos', r.quim) + '.\n';
      msg += '¿Me ayudan con mi rutina Lurasse?';
      send.href = wa(msg);
    }
    quiz.addEventListener('change', update);
    update();
  }

  /* ---------- preguntas: una ficha abierta a la vez ---------- */
  var cardTabs = document.querySelectorAll('.card__tab');
  cardTabs.forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') === 'true';
      cardTabs.forEach(function (o) { o.setAttribute('aria-expanded', 'false'); document.getElementById(o.getAttribute('aria-controls')).hidden = true; });
      if (!open) {
        b.setAttribute('aria-expanded', 'true');
        var a = document.getElementById(b.getAttribute('aria-controls')); a.hidden = false;
        if (!reduce && window.gsap) gsap.fromTo(a, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' });
      }
    });
  });

  /* ---------- testimonios en video: reproducir con un toque ---------- */
  document.querySelectorAll('.voz').forEach(function (v) {
    var vid = v.querySelector('video'); var b = v.querySelector('.play');
    if (!vid || !b) return;
    b.addEventListener('click', function () {
      if (vid.paused) { document.querySelectorAll('.voz video').forEach(function (o) { if (o !== vid) { o.pause(); } }); vid.muted = false; vid.controls = true; vid.play(); b.hidden = true; }
    });
  });

  /* ---------- videos de fondo: solo cuando se ven, tres vueltas como máximo ---------- */
  var loops = document.querySelectorAll('video[data-loop]');
  if (loops.length && 'IntersectionObserver' in window) {
    var vo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !reduce) { if ((v.__plays || 0) < 3) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } }
        else v.pause();
      });
    }, { threshold: 0.2 });
    loops.forEach(function (v) {
      v.addEventListener('ended', function () { v.__plays = (v.__plays || 0) + 1; if (v.__plays < 3) { v.currentTime = 0; v.play(); } });
      vo.observe(v);
    });
  }

  /* ---------- GSAP: el kit gira con el scroll, verbos y palabras ---------- */
  if (!reduce && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    var mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', function () {
      gsap.fromTo('.versus__pair figure:last-child .versus__word', { yPercent: 40 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.versus', start: 'top 70%', end: 'center center', scrub: true } });
      gsap.to('.hero__object', { yPercent: -8, rotate: -6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.utils.toArray('.verb__photo').forEach(function (ph) {
        gsap.fromTo(ph, { y: 90 }, { y: -90, ease: 'none', scrollTrigger: { trigger: ph.closest('.verb'), start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      gsap.utils.toArray('.verb__bottle').forEach(function (b) {
        gsap.fromTo(b, { y: 140, rotate: '-=6' }, { y: -60, rotate: '+=10', ease: 'none', scrollTrigger: { trigger: b.closest('.verb'), start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      gsap.utils.toArray('.person figure').forEach(function (f, i) {
        gsap.fromTo(f, { rotate: i % 2 ? 3 : -3 }, { rotate: i % 2 ? -2 : 2, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    });
    var isoLen = parseFloat(getComputedStyle(doc).getPropertyValue('--len')) || 1400;
    gsap.fromTo('.iso-scroll', { strokeDashoffset: isoLen }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.raices', start: 'top 75%', end: 'bottom 70%', scrub: 0.6 } });
    gsap.fromTo('.cta__word', { xPercent: 6 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }
})();
