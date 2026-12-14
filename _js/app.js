(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Profil test koşusu animasyonu landing-page.html içindeki satır içi betikle başlar.
  root.classList.add('js');

  var motion = !reduceMotion && 'IntersectionObserver' in window;

  function inView(el) {
    var r = el.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0;
  }

  /* Kaydırınca bir kez belirme. Gizleme sınıfı (html.motion) ancak burada eklenir; JS yoksa
     ya da hareket azaltıldıysa içerik hep görünür. Yüklenişte görünen öğeler hemen işaretlenir. */
  function initReveal() {
    var els = document.querySelectorAll('.reveal, .section-title, .stats');
    els.forEach(function (el) { if (inView(el)) el.classList.add('is-in'); });
    // Gizli başlangıç durumuna geçiş animasyonsuz olsun (yoksa öğeler 1→0 solarak kaybolur).
    root.classList.add('motion', 'motion-init');
    void root.offsetHeight;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.remove('motion-init'); });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
        if (e.target.classList.contains('stats')) countUp(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    els.forEach(function (el) { if (!el.classList.contains('is-in')) io.observe(el); });
  }

  /* Hakkımda sayıları 0'dan son değere sayar; son metin data-final'dan gelir. */
  function countUp(stats) {
    stats.querySelectorAll('.stat-value[data-final]').forEach(function (el) {
      var final = el.getAttribute('data-final');
      var m = final.match(/^(\d+)(.*)$/);
      if (!m) return;
      var target = parseInt(m[1], 10);
      var suffix = m[2];
      var start = null;
      var dur = 1200;
      function step(t) {
        if (start === null) start = t;
        var k = Math.min((t - start) / dur, 1);
        var eased = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (k < 1) requestAnimationFrame(step);
        else el.textContent = final;
      }
      el.textContent = '0' + suffix;
      requestAnimationFrame(step);
    });
  }

  /* Üst menü, ilerleme çubuğu ve deneyim çizgisi: kaydırmaya bağlı. */
  function initScroll() {
    var nav = document.querySelector('.topnav');
    var landing = document.getElementById('landing');
    var expList = document.querySelector('.exp-list');
    var links = nav ? Array.prototype.slice.call(nav.querySelectorAll('.topnav-links a')) : [];
    var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (nav) {
        nav.classList.toggle('is-visible', y > landing.offsetHeight - 80);
        nav.style.setProperty('--progress', max > 0 ? (y / max).toFixed(4) : '0');
        var current = -1;
        sections.forEach(function (s, i) {
          if (s && s.getBoundingClientRect().top <= window.innerHeight * 0.35) current = i;
        });
        links.forEach(function (a, i) {
          if (i === current) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      }
      if (expList) {
        var r = expList.getBoundingClientRect();
        var mid = window.innerHeight * 0.6;
        var p = Math.min(Math.max((mid - r.top) / r.height, 0), 1);
        expList.style.setProperty('--p', p.toFixed(4));
      }
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* Proje satırlarında fareyi izleyen ışık. */
  function initSpotlight() {
    document.querySelectorAll('.project-row').forEach(function (row) {
      row.addEventListener('mousemove', function (e) {
        var r = row.getBoundingClientRect();
        row.style.setProperty('--mx', (e.clientX - r.left).toFixed(1) + 'px');
        row.style.setProperty('--my', (e.clientY - r.top).toFixed(1) + 'px');
      });
    });
  }

  /* E-postayı kopyala (pano API'si varsa görünür). */
  function initCopy() {
    var btn = document.querySelector('.copy-email');
    if (!btn || !navigator.clipboard) return;
    btn.hidden = false;
    btn.addEventListener('click', function () {
      navigator.clipboard.writeText(btn.getAttribute('data-email')).then(function () {
        btn.textContent = 'Kopyalandı';
        btn.classList.add('is-done');
        setTimeout(function () { btn.textContent = 'Kopyala'; btn.classList.remove('is-done'); }, 2000);
      });
    });
  }

  /* Karşılama: terminal fareyle eğilir, ızgara imleci izler, düğmeler mıknatıs gibi çeker,
     kaydırınca metin ve terminal farklı hızda kayar. Yalnız hareket serbestken. */
  function initLanding() {
    var landing = document.getElementById('landing');
    var terminal = landing && landing.querySelector('.terminal');
    if (!landing || !terminal) return;
    var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

    if (fine) {
      landing.addEventListener('mousemove', function (e) {
        var r = landing.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        landing.style.setProperty('--sx', x.toFixed(0) + 'px');
        landing.style.setProperty('--sy', y.toFixed(0) + 'px');
        var nx = x / r.width - 0.5;
        var ny = y / r.height - 0.5;
        terminal.style.setProperty('--ry', (nx * 10).toFixed(2) + 'deg');
        terminal.style.setProperty('--rx', (-ny * 8).toFixed(2) + 'deg');
      });
      landing.addEventListener('mouseleave', function () {
        terminal.style.setProperty('--rx', '0deg');
        terminal.style.setProperty('--ry', '0deg');
        landing.style.setProperty('--sx', '-500px');
      });

      landing.querySelectorAll('.landing-actions .btn').forEach(function (btn) {
        btn.addEventListener('mousemove', function (e) {
          var r = btn.getBoundingClientRect();
          var dx = e.clientX - (r.left + r.width / 2);
          var dy = e.clientY - (r.top + r.height / 2);
          btn.style.transform = 'translate(' + (dx * 0.22).toFixed(1) + 'px,' + (dy * 0.3).toFixed(1) + 'px)';
        });
        btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
      });
    }

    var ticking = false;
    function depth() {
      ticking = false;
      var y = Math.min(window.scrollY, landing.offsetHeight);
      landing.style.setProperty('--scroll', y.toFixed(0));
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(depth); }
    }, { passive: true });
    depth();
  }

  function init() {
    if (!reduceMotion) initLanding();
    if (motion) initReveal();
    initScroll();
    initSpotlight();
    initCopy();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
