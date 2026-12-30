// Decision Design — scroll reveal + mobile nav

(function () {
  function initReveal() {
    const els = document.querySelectorAll('.reveal');
    // Progressive enhancement: content is visible by default. We only add the
    // pending state to elements that are below the fold, then animate them in
    // as they enter the viewport. This guarantees nothing is ever stuck hidden.
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const vh = window.innerHeight || document.documentElement.clientHeight;
    els.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top > vh * 0.9) {
        el.classList.add('is-pending');
      }
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.remove('is-pending');
          en.target.classList.add('is-visible');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });
    els.forEach(el => {
      if (el.classList.contains('is-pending')) io.observe(el);
    });
  }

  function initMobileNav() {
    const toggle = document.querySelector('.nav__menu-toggle');
    const overlay = document.querySelector('.mobile-nav');
    if (!toggle || !overlay) return;
    toggle.addEventListener('click', () => overlay.classList.add('is-open'));
    overlay.querySelectorAll('[data-close]').forEach(b => {
      b.addEventListener('click', () => overlay.classList.remove('is-open'));
    });
    overlay.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => overlay.classList.remove('is-open'));
    });
  }

  // On phones the footer pushes the fixed top bar off the screen as it arrives,
  // so the logo and the menu are not shown twice. Same breakpoint as the CSS.
  function initNavPush() {
    const nav = document.querySelector('.nav');
    const footer = document.querySelector('.footer');
    if (!nav || !footer) return;
    const mobile = window.matchMedia('(max-width: 880px)');
    let queued = false;
    function update() {
      queued = false;
      const over = mobile.matches ? nav.offsetHeight - footer.getBoundingClientRect().top : 0;
      const y = Math.min(Math.max(over, 0), nav.offsetHeight);
      nav.style.transform = y ? 'translateY(' + -y + 'px)' : '';
      // Off-screen links must not take keyboard focus
      nav.style.visibility = y === nav.offsetHeight ? 'hidden' : '';
    }
    function queue() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);
    update();
  }

  // Thank the visitor only once the host has accepted the submission; otherwise
  // say so and leave the form open, so a lost sign-up is not mistaken for a sent one.
  function sendForm(form) {
    var error = form.querySelector('.ff-error');
    if (error) error.remove();
    fetch(window.location.pathname, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString()
    })
      .then(function (res) {
        if (!res.ok) throw new Error('Form submission failed: ' + res.status);
        form.classList.add('is-sent');
      })
      .catch(function () {
        var hu = (document.documentElement.lang || 'en').indexOf('hu') === 0;
        error = document.createElement('p');
        error.className = 'ff-error';
        error.setAttribute('role', 'alert');
        error.textContent = hu
          ? 'Nem sikerült elküldeni. Próbáld újra, vagy írj az adam@dragusdesign.com címre.'
          : 'That did not go through. Please try again, or write to adam@dragusdesign.com.';
        form.appendChild(error);
      });
  }

  function initBookingForms() {
    // Select by class name — more reliable than [data-netlify] after Netlify's
    // build-time HTML processing, which can transform that attribute.
    document.querySelectorAll('form.booking-form').forEach(function (form) {
      // Use capture phase so this fires before any other handlers (including
      // any Netlify-injected script that would otherwise trigger a redirect).
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();

        sendForm(form);
      }, true); // true = capture phase
    });
  }

  function initNewsletterForms() {
    document.querySelectorAll('form.newsletter-form').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        sendForm(form);
      }, true);
    });
  }

  function initCopyButtons() {
    document.querySelectorAll('[data-copy]').forEach(function (el) {
      var isLink = el.tagName === 'A';
      el.addEventListener('click', function (e) {
        var text = el.getAttribute('data-copy');
        // The address itself copies too, so stop the mailto from opening.
        if (isLink) e.preventDefault();

        // Feedback always lands on the Copy label beside the address.
        var badge = el.classList.contains('copy-btn')
          ? el
          : (el.parentNode && el.parentNode.querySelector('.copy-btn'));

        var flash = function () {
          if (!badge) return;
          var orig = badge.dataset.label || badge.textContent;
          badge.dataset.label = orig;
          badge.textContent = 'Copied';
          badge.classList.add('is-copied');
          setTimeout(function () {
            badge.textContent = orig;
            badge.classList.remove('is-copied');
          }, 2000);
        };

        // No clipboard (old browser, or not served over HTTPS): open mail.
        var fallback = function () {
          window.location.href = isLink ? el.getAttribute('href') : 'mailto:' + text;
        };

        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(flash).catch(fallback);
        } else {
          fallback();
        }
      });
    });
  }

  function initShareLinks() {
    document.querySelectorAll('.share-copy').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = btn.dataset.url || window.location.href;
        navigator.clipboard.writeText(url).then(function () {
          var orig = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(function () { btn.textContent = orig; }, 2000);
        });
      });
    });
  }


  // The writing index filters down to one of the four questions.
  function initWritingFilter() {
    const list = document.getElementById('writing-list');
    const bar = document.querySelector('.filter');
    if (!list || !bar) return;
    const rows = Array.from(list.querySelectorAll('.entry'));
    const empty = document.createElement('p');
    empty.className = 'filter__empty';
    empty.hidden = true;
    empty.textContent = 'Nothing filed under that question yet.';
    list.after(empty);

    function apply(value) {
      let shown = 0;
      rows.forEach((row) => {
        const hit = value === 'all' || row.dataset.topic === value;
        row.hidden = !hit;
        if (hit) shown++;
      });
      empty.hidden = shown > 0;
      bar.querySelectorAll('.filter__btn').forEach((b) => {
        const on = b.dataset.filter === value;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      const url = new URL(window.location);
      if (value === 'all') url.searchParams.delete('q');
      else url.searchParams.set('q', value);
      history.replaceState(null, '', url);
    }

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter__btn');
      if (btn) apply(btn.dataset.filter);
    });

    // so /writing?q=03 can be linked to from a question page
    const q = new URLSearchParams(window.location.search).get('q');
    if (q && bar.querySelector('[data-filter="' + q + '"]')) apply(q);
  }

  // Article images: click or tap opens a lightbox with zoom
  function initLightbox() {
    const svgs = document.querySelectorAll('.article-prose .chart svg, .article-hero-figure svg');
    if (!svgs.length) return;

    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML =
      '<div class="lightbox__bar">' +
        '<button type="button" class="lightbox__btn" data-z="-1" aria-label="Zoom out">&minus;</button>' +
        '<button type="button" class="lightbox__btn" data-z="1" aria-label="Zoom in">+</button>' +
        '<button type="button" class="lightbox__btn" data-close aria-label="Close">Close</button>' +
      '</div>' +
      '<div class="lightbox__stage"></div>';
    document.body.appendChild(box);
    const stage = box.querySelector('.lightbox__stage');
    const closeBtn = box.querySelector('[data-close]');
    const levels = [1, 1.5, 2, 3, 4];
    let level = 0, current = null, opener = null;

    function fitWidth() {
      const vb = current.viewBox.baseVal;
      const ratio = vb && vb.width ? vb.height / vb.width : 0.5;
      const w = stage.clientWidth - 32, h = stage.clientHeight - 32;
      return Math.max(200, Math.min(w, h / ratio));
    }
    function setLevel(i, cx, cy) {
      const prev = levels[level];
      level = Math.max(0, Math.min(levels.length - 1, i));
      const z = levels[level];
      // keep the point under the pointer (or the centre) in place
      const px = cx == null ? stage.clientWidth / 2 : cx;
      const py = cy == null ? stage.clientHeight / 2 : cy;
      const sx = (stage.scrollLeft + px) / prev, sy = (stage.scrollTop + py) / prev;
      current.style.width = Math.round(fitWidth() * z) + 'px';
      stage.scrollLeft = sx * z - px;
      stage.scrollTop = sy * z - py;
      box.classList.toggle('is-zoomed', level > 0);
    }
    function open(svg) {
      opener = svg;
      current = svg.cloneNode(true);
      current.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
      current.removeAttribute('aria-labelledby');
      current.setAttribute('aria-hidden', 'true');
      current.style.width = '';
      stage.innerHTML = '';
      stage.appendChild(current);
      const t = svg.querySelector('title');
      box.setAttribute('aria-label', (t && t.textContent) || svg.getAttribute('aria-label') || 'Image');
      box.classList.add('is-open');
      document.body.classList.add('lightbox-lock');
      level = 0;
      setLevel(0);
      closeBtn.focus();
    }
    function close() {
      box.classList.remove('is-open');
      document.body.classList.remove('lightbox-lock');
      stage.innerHTML = '';
      current = null;
      if (opener) opener.focus();
    }

    svgs.forEach(svg => {
      svg.setAttribute('tabindex', '0');
      svg.addEventListener('click', () => open(svg));
      svg.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(svg); }
      });
      const fig = svg.closest('figure');
      if (fig && !fig.querySelector('.zoom-hint')) {
        const hint = document.createElement('span');
        hint.className = 'zoom-hint';
        hint.textContent = 'Tap to enlarge';
        const cap = fig.querySelector('figcaption');
        fig.insertBefore(hint, cap ? cap.nextSibling : null);
      }
    });

    box.addEventListener('click', e => {
      const b = e.target.closest('.lightbox__btn');
      if (b) {
        if (b.hasAttribute('data-close')) close();
        else setLevel(level + Number(b.dataset.z));
        return;
      }
      if (current && current.contains(e.target)) {
        const r = stage.getBoundingClientRect();
        setLevel(level > 0 ? 0 : 2, e.clientX - r.left, e.clientY - r.top);
      } else if (e.target === stage) {
        close();
      }
    });
    document.addEventListener('keydown', e => {
      if (!box.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === '+' || e.key === '=') setLevel(level + 1);
      else if (e.key === '-') setLevel(level - 1);
      else if (e.key === 'Tab') {
        const btns = Array.from(box.querySelectorAll('.lightbox__btn'));
        const i = btns.indexOf(document.activeElement);
        e.preventDefault();
        btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
      }
    });
    window.addEventListener('resize', () => { if (current) setLevel(level); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initReveal();
    initWritingFilter();
    initMobileNav();
    initNavPush();
    initBookingForms();
    initNewsletterForms();
    initShareLinks();
    initCopyButtons();
    initLightbox();
  });
})();

// Diagnostic page: the from-to block, one panel per audience. Without JS all panels show.
(function initGapTabs() {
  function start() {
    const root = document.querySelector('[data-gap-tabs]');
    if (!root) return;
    const list = root.querySelector('[role="tablist"]');
    const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    }
    list.hidden = false;
    root.classList.add('is-tabbed');
    select(tabs[0]);
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        select(tabs[(i + step + tabs.length) % tabs.length], true);
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

// Diagnostic page: one number, one slider, one result. The first stop is today;
// each further stop turns one present state into its ideal state.
// Nothing typed here is stored or sent.
(function initGapCalc() {
  const num = (n) => Math.round(n).toLocaleString('en-US');
  const one = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US');
  const people = (n) => one(n) + (one(n) === '1' ? ' client' : ' clients');
  // v: the visitor's number, g: the growth at the stop (0.05 = 5%)
  const modes = {
    clients: (v, g) => [people(v), people(v * (1 + g)), one(v * g) + (one(v * g) === '1' ? ' more client a year.' : ' more clients a year.')],
    profit: (v, g) => [num(v * 0.13) + ' EUR', num(v * 0.13 * (1 + g)) + ' EUR', 'of profit a year. ' + num(v * 0.13 * g) + ' EUR more.'],
    team: (v, g) => [one(v * 2.4) + ' months', one(v * 2.4 * (1 - g)) + ' months',
      'of work overruled late each year. ' + one(v * 2.4 * g) + ' months back.']
  };
  const todays = { clients: 'a year.', profit: 'of profit a year.', team: 'of work overruled late each year.' };
  function setup(panel) {
    const field = panel.querySelector('input[type="number"]');
    const range = panel.querySelector('input[type="range"]');
    const stops = Array.from(panel.querySelectorAll('.gap-stops li'));
    const topics = Array.from(panel.querySelectorAll('.gap-topics li'));
    const part = (name) => panel.querySelector('[data-gap="' + name + '"]');
    function update() {
      const at = Number(range.value);
      const pct = Number(stops[at].dataset.pct);
      const v = Math.min(Math.max(Number(field.value) || 0, 0), Number(field.max));
      const out = v ? modes[panel.dataset.gapMode](v, pct / 100) : ['\u2013', '\u2013', 'Type in your number.'];
      const today = at === 0;
      part('now').textContent = today ? 'Today' : out[0];
      panel.querySelector('.gap-result__arrow').hidden = today;
      part('then').textContent = out[1];
      part('more').textContent = today && v ? todays[panel.dataset.gapMode] + ' Pull the slider.' : out[2];
      part('tag').hidden = today && panel.dataset.gapMode === 'clients';
      stops.forEach((li, i) => li.classList.toggle('is-on', i <= at));
      topics.forEach((li, i) => li.classList.toggle('is-on', i < at));
      range.setAttribute('aria-valuetext', today ? 'Today' : pct + '%, ' + topics[at - 1].querySelector('.gap-state--then h3').textContent);
      range.style.setProperty('--fill', at / 4 * 100 + '%');
    }
    range.hidden = false;
    field.addEventListener('input', update);
    range.addEventListener('input', update);
    stops.forEach((li, i) => li.addEventListener('click', () => { range.value = i; update(); }));
    update();
  }
  function start() { document.querySelectorAll('[data-gap-mode]').forEach(setup); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
