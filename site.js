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

  function initBookingForms() {
    // Select by class name — more reliable than [data-netlify] after Netlify's
    // build-time HTML processing, which can transform that attribute.
    document.querySelectorAll('form.booking-form').forEach(function (form) {
      // Use capture phase so this fires before any other handlers (including
      // any Netlify-injected script that would otherwise trigger a redirect).
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();

        var body = new URLSearchParams(new FormData(form)).toString();

        fetch(window.location.pathname, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body
        })
          .then(function () { form.classList.add('is-sent'); })
          .catch(function () { form.classList.add('is-sent'); });
      }, true); // true = capture phase
    });
  }

  function initNewsletterForms() {
    document.querySelectorAll('form.newsletter-form').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        var body = new URLSearchParams(new FormData(form)).toString();
        fetch(window.location.pathname, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body
        })
          .then(function () { form.classList.add('is-sent'); })
          .catch(function () { form.classList.add('is-sent'); });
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

  document.addEventListener('DOMContentLoaded', () => {
    initReveal();
    initWritingFilter();
    initMobileNav();
    initBookingForms();
    initNewsletterForms();
    initShareLinks();
    initCopyButtons();
  });
})();
