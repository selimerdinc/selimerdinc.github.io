(function () {
  'use strict';

  var reduceMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Typing Text */

  function TxtRotate(el, toRotate, period) {
    this.toRotate = toRotate;
    this.el = el;
    this.loopNum = 0;
    this.period = parseInt(period, 10) || 2000;
    this.txt = '';
    this.isDeleting = false;
    this.tick();
  }

  TxtRotate.prototype.tick = function () {
    var fullTxt = this.toRotate[this.loopNum % this.toRotate.length];

    this.txt = this.isDeleting
      ? fullTxt.substring(0, this.txt.length - 1)
      : fullTxt.substring(0, this.txt.length + 1);

    var wrap = document.createElement('span');
    wrap.className = 'wrap';
    wrap.textContent = this.txt;
    this.el.replaceChildren(wrap);

    var that = this;
    var delta = 200 - Math.random() * 100;

    if (this.isDeleting) {
      delta /= 5;
    }

    if (!this.isDeleting && this.txt === fullTxt) {
      delta = this.period;
      this.isDeleting = true;
    } else if (this.isDeleting && this.txt === '') {
      this.isDeleting = false;
      this.loopNum++;
      delta = 500;
    }

    setTimeout(function () {
      that.tick();
    }, delta);
  };

  function initTyping() {
    var element = document.getElementById('txt-rotate');
    if (!element) return;

    var toRotate;
    try {
      toRotate = JSON.parse(element.getAttribute('data-rotate'));
    } catch (e) {
      return;
    }
    if (!Array.isArray(toRotate) || toRotate.length === 0) return;

    if (reduceMotion) {
      var wrap = document.createElement('span');
      wrap.className = 'wrap';
      wrap.textContent = toRotate[0];
      element.replaceChildren(wrap);
      return;
    }

    new TxtRotate(element, toRotate, element.getAttribute('data-period'));
  }

  function initAOS() {
    if (typeof AOS === 'undefined') return;
    AOS.init({
      disable: reduceMotion ? true : 'mobile',
      offset: 120,
      duration: 600,
      easing: 'ease-in-sine',
      delay: 100,
      once: true
    });
  }

  function init() {
    document.documentElement.classList.add('js');
    initTyping();
    initAOS();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
