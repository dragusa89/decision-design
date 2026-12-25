/* Consent gate.
 *
 * Nothing that measures the visitor loads until they say yes. GA4 and
 * Clarity are injected only after consent; on a refusal the cookies they
 * may have set earlier are cleared. The choice is kept in localStorage,
 * and the footer's "Cookies" button brings the banner back.
 */
(function () {
  'use strict';

  var KEY = 'dd-consent';
  var GA_ID = 'G-9VHQS68PFT';
  var CLARITY_ID = 'zog15r34ov';

  var HU = (document.documentElement.lang || 'en').toLowerCase().indexOf('hu') === 0;

  var T = HU ? {
    body: 'Ez az oldal a Google Analytics és a Microsoft Clarity segítségével méri, hogyan használják &mdash; ebbe beletartozik a kattintások és a görgetés névtelen rögzítése. Enélkül is minden működik. <a href="/privacy.html">Részletek</a>.',
    accept: 'Rendben',
    decline: 'Nem kérem'
  } : {
    body: 'This site uses Google Analytics and Microsoft Clarity to see how it is used &mdash; which includes anonymous recording of clicks and scrolling. Everything works without them. <a href="/privacy.html">Details</a>.',
    accept: 'Accept',
    decline: 'Decline'
  };

  function stored() {
    try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function remember(value) {
    try { window.localStorage.setItem(KEY, value); } catch (e) { /* private mode */ }
  }

  // Analytics ---------------------------------------------------------------

  var loaded = false;

  function loadAnalytics() {
    if (loaded) return;
    loaded = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);

    var ga = document.createElement('script');
    ga.async = true;
    ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(ga);

    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CLARITY_ID);
    signalClarity('granted');
  }

  // For visits from the EEA, UK and Switzerland, Clarity sets no cookies
  // until it is told about the consent, and then counts every page view as a
  // new visitor. Ad storage stays denied: the banner only asks about usage.
  function signalClarity(analytics) {
    if (typeof window.clarity !== 'function') return;
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: analytics });
  }

  // Clearing what an earlier yes may have left behind.
  function clearCookies() {
    var host = window.location.hostname;
    var domains = ['', host, '.' + host];
    var parts = host.split('.');
    if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));

    document.cookie.split(';').forEach(function (entry) {
      var name = entry.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_clck|_clsk|CLID|MUID|ANONCHK|SM)/.test(name)) return;
      domains.forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
          + (d ? '; domain=' + d : '');
      });
    });
  }

  // Banner ------------------------------------------------------------------

  var banner = null;

  function build() {
    var el = document.createElement('div');
    el.className = 'consent';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML =
      '<div class="container consent__inner">'
      + '<p class="consent__text">' + T.body + '</p>'
      + '<div class="consent__actions">'
      + '<button type="button" class="consent__btn" data-consent="yes">' + T.accept + '</button>'
      + '<button type="button" class="consent__btn" data-consent="no">' + T.decline + '</button>'
      + '</div></div>';

    el.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-consent]');
      if (!btn) return;
      var yes = btn.getAttribute('data-consent') === 'yes';
      remember(yes ? 'granted' : 'denied');
      hide();
      if (yes) {
        if (loaded) signalClarity('granted'); else loadAnalytics();
      } else {
        signalClarity('denied');
        clearCookies();
      }
    });

    document.body.appendChild(el);
    return el;
  }

  function show() {
    if (!banner) banner = build();
    // Next frame, so the transition runs.
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { banner.classList.add('is-open'); });
    });
  }

  function hide() {
    if (banner) banner.classList.remove('is-open');
  }

  // Start -------------------------------------------------------------------

  function start() {
    var choice = stored();
    if (choice === 'granted') {
      loadAnalytics();
    } else if (choice !== 'denied') {
      show();
    }

    document.querySelectorAll('[data-consent-settings]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        show();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
