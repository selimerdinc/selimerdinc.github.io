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

  /* Karşılama arka planı: QA terimleri yıldız gibi farklı derinliklerde akar ve parıldar;
     fare yaklaşınca kırmızı parlar. Hareket azaltıldıysa durağan çizilir. Karşılama
     görünmüyorsa ya da sekme arkadaysa çizim durur. */
  var QA_TERMS = ['PASS', 'FAIL', '200 OK', '201', '404', '500', 'assert', 'expect()', 'XPath',
    "//button[@id='login']", '@Test', 'E2E', 'Appium', 'Playwright', 'Robot', 'pytest', 'CI/CD',
    'regression', 'smoke', 'flaky', 'locator', 'API', 'JSON', 'BUG', 'QA', 'Selenium', 'Given',
    'When', 'Then', 'mock', 'retry', 'coverage', 'timeout', '✓', '✗', 'GET /api', 'POST', 'Jira',
    'Testmo', 'Locust', 'XCUITest', 'UiAutomator2', 'snapshot', 'fixture', 'teardown', 'setUp'];

  function initQaSky() {
    var landing = document.getElementById('landing');
    var host = landing && landing.querySelector('.landing-bg');
    if (!host || !document.createElement('canvas').getContext) return;
    var canvas = document.createElement('canvas');
    canvas.className = 'qa-sky';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, stars = [], mouse = null, last = 0, running = false, visible = true;
    var count = window.innerWidth < 600 ? 22 : 44;
    var LANE = 30, GAP = 28;
    canvas.dataset.terms = String(count);

    function fontFor(size) {
      return '600 ' + size.toFixed(1) + 'px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    }
    // Her terim yatay bir şeride oturur. Şeritteki herkes aynı hızla akar, şeritler de yazı
    // boyundan geniş aralıklı; böylece terimler hiçbir an üst üste binmez. Derinlik (boyut,
    // parlaklık, hız) şeritten gelir.
    function build() {
      stars = [];
      var n = Math.max(1, Math.floor((h - 10) / LANE));
      var lanes = [];
      for (var l = 0; l < n; l++) {
        var z = 0.25 + Math.random() * 0.75;
        lanes.push({ y: 22 + l * LANE + Math.random() * 4, z: z, size: 9 + z * 6, v: -(5 + z * 12), items: [] });
      }
      for (var i = 0; i < count; i++) {
        var t = QA_TERMS[i % QA_TERMS.length];
        for (var tries = 0; tries < 30; tries++) {
          var lane = lanes[Math.floor(Math.random() * n)];
          ctx.font = fontFor(lane.size);
          var wd = ctx.measureText(t).width;
          var x = Math.random() * w;
          var free = lane.items.every(function (o) { return x + wd + GAP < o.x || o.x + o.wd + GAP < x; });
          if (!free) continue;
          var s = { t: t, x: x, y: lane.y, z: lane.z, size: lane.size, wd: wd, lane: lane,
            ph: Math.random() * Math.PI * 2, hot: 0 };
          lane.items.push(s); stars.push(s);
          break;
        }
      }
      canvas.qaStars = stars;
    }
    function size() {
      var nw = landing.clientWidth, nh = landing.clientHeight;
      var rebuild = !stars.length || nw !== w || Math.abs(nh - h) > 120; // mobil adres çubuğu yüzünden sıfırlanmasın
      w = nw; h = nh;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (rebuild) build();
    }
    function draw(t, dt) {
      ctx.clearRect(0, 0, w, h);
      var hot = 0;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        s.x += s.lane.v * dt;
        if (s.x + s.wd < -20) {
          // Soldan çıkan terim, şeridindeki en sağdaki terimin arkasından yeniden girer.
          var right = w + 20 + Math.random() * 160;
          s.lane.items.forEach(function (o) { if (o !== s) right = Math.max(right, o.x + o.wd + GAP); });
          s.x = right;
        }
        var twinkle = 0.65 + 0.35 * Math.sin(t / 900 + s.ph);
        var near = 0;
        if (mouse) {
          var d = Math.hypot(s.x + s.wd / 2 - mouse.x, s.y - s.size / 3 - mouse.y);
          near = Math.max(0, 1 - d / 170);
        }
        s.hot += (near - s.hot) * Math.min(1, dt * 8);
        if (s.hot > 0.15) hot++;
        var a = (0.07 + s.z * 0.16) * twinkle + s.hot * 0.7;
        ctx.font = fontFor(s.size);
        var r = Math.round(236 + (255 - 236) * s.hot), g = Math.round(235 - 160 * s.hot), b = Math.round(232 - 140 * s.hot);
        ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + a.toFixed(3) + ')';
        if (s.hot > 0.3) { ctx.shadowColor = 'rgba(255,7,58,' + (s.hot * 0.8).toFixed(2) + ')'; ctx.shadowBlur = 12 * s.hot; }
        else ctx.shadowBlur = 0;
        ctx.fillText(s.t, s.x, s.y);
      }
      ctx.shadowBlur = 0;
      canvas.dataset.hot = String(hot);
    }
    function frame(t) {
      if (!running) return;
      var dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
      last = t;
      draw(t, dt);
      requestAnimationFrame(frame);
    }
    function setRunning(on) {
      on = on && visible && !document.hidden;
      if (on === running) return;
      running = on; last = 0;
      canvas.dataset.running = String(on);
      if (on) requestAnimationFrame(frame);
    }

    size();
    window.addEventListener('resize', function () { size(); if (reduceMotion) draw(0, 0); });
    if (reduceMotion) { draw(0, 0); canvas.dataset.running = 'false'; return; }

    landing.addEventListener('mousemove', function (e) {
      var r = landing.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
    });
    landing.addEventListener('mouseleave', function () { mouse = null; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting; setRunning(true);
      }).observe(landing);
    }
    document.addEventListener('visibilitychange', function () { setRunning(true); });
    setRunning(true);
  }

  function init() {
    initQaSky();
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
