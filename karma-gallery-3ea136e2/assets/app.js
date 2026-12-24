/* Karma — Telegram Mini App front end.
   No dependencies. Reads items.json, draws the gallery, opens links inside Telegram. */

(function () {
  'use strict';

  var tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  var root = document.documentElement;
  var gallery = document.getElementById('gallery');
  var foot = document.getElementById('foot');
  var toastEl = document.getElementById('toast');
  var DARK = '#08070b';
  var toastTimer = null;

  /* ---------- Telegram chrome ---------- */

  function isDark(hex) {
    if (typeof hex !== 'string') return false;
    var m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return false;
    var n = parseInt(m[1], 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.45;
  }

  /* Take the background and text colours from Telegram, but only when its theme
     is dark: the panel look is dark on purpose and must not turn white. */
  function applyTheme(params) {
    if (!params || !isDark(params.bg_color)) return;
    root.style.setProperty('--bg', params.bg_color);
    if (params.text_color && !isDark(params.text_color)) {
      root.style.setProperty('--text', params.text_color);
    }
    if (params.hint_color) root.style.setProperty('--hint', params.hint_color);
  }

  function applySafeArea() {
    if (!tg) return;
    var a = tg.contentSafeAreaInset || tg.safeAreaInset;
    if (!a) return;
    if (typeof a.top === 'number') root.style.setProperty('--tg-safe-top', a.top + 'px');
    if (typeof a.bottom === 'number') root.style.setProperty('--tg-safe-bottom', a.bottom + 'px');
  }

  function initTelegram() {
    if (!tg) return;
    try { tg.ready(); } catch (e) {}
    try { tg.expand(); } catch (e) {}
    try { if (tg.setHeaderColor) tg.setHeaderColor(DARK); } catch (e) {}
    try { if (tg.setBackgroundColor) tg.setBackgroundColor(DARK); } catch (e) {}
    try {
      if (tg.onEvent) {
        tg.onEvent('themeChanged', function () { applyTheme(tg.themeParams); });
        tg.onEvent('safeAreaChanged', applySafeArea);
        tg.onEvent('contentSafeAreaChanged', applySafeArea);
      }
    } catch (e) {}
    applyTheme(tg.themeParams);
    applySafeArea();
  }

  /* ---------- helpers ---------- */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function initials(name) {
    var words = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '—';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
  }

  function isExternal(url) {
    return /^https?:\/\//i.test(url);
  }

  function openUrl(item, url, label) {
    if (!url || item.placeholder) {
      toast(item.placeholder
        ? 'Placeholder card — ' + label.toLowerCase() + ' is not attached yet.'
        : 'Nothing to open on this card yet.');
      return;
    }
    if (tg && isExternal(url)) {
      try {
        if (/^https?:\/\/(t\.me|telegram\.me)\//i.test(url) && tg.openTelegramLink) {
          tg.openTelegramLink(url);
          return;
        }
        tg.openLink(url, { try_instant_view: false });
        return;
      } catch (e) {}
    }
    window.open(url, '_blank', 'noopener');
  }

  /* ---------- card ---------- */

  function coverNode(item) {
    var fig = el('figure', 'cover');
    var cover = typeof item.cover === 'string' ? item.cover.trim() : '';

    function fallback() {
      fig.textContent = '';
      var box = el('div', 'cover-empty');
      box.appendChild(el('span', 'cover-initials', initials(item.name)));
      var hint = el('span', 'cover-hint', 'no cover');
      fig.appendChild(box);
      fig.appendChild(hint);
    }

    if (cover) {
      var img = el('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.src = cover;
      img.addEventListener('error', fallback);
      fig.appendChild(img);
    } else {
      fallback();
    }

    if (item.placeholder) fig.appendChild(el('span', 'badge', 'placeholder'));
    return fig;
  }

  function cardNode(item) {
    var card = el('article', 'card');
    card.appendChild(coverNode(item));

    var body = el('div', 'card-body');
    body.appendChild(el('h3', null, item.name || 'Untitled'));
    if (item.description) body.appendChild(el('p', 'desc', item.description));

    var download = typeof item.download === 'string' ? item.download.trim() : '';
    var link = typeof item.link === 'string' ? item.link.trim() : '';

    if (download || link) {
      var row = el('div', 'actions');
      if (download) {
        var b = el('button', 'btn btn-primary', 'Download');
        b.type = 'button';
        b.addEventListener('click', function () { openUrl(item, download, 'download'); });
        row.appendChild(b);
      }
      if (link) {
        var g = el('button', 'btn btn-ghost', 'Open');
        g.type = 'button';
        g.addEventListener('click', function () { openUrl(item, link, 'link'); });
        row.appendChild(g);
      }
      body.appendChild(row);
    }

    card.appendChild(body);
    return card;
  }

  function sectionNode(section, items) {
    var sec = el('section', 'sec');
    var head = el('div', 'sec-head');
    head.appendChild(el('h2', null, section.title || section.id || 'Work'));
    head.appendChild(el('span', 'count', String(items.length)));
    sec.appendChild(head);

    var cards = el('div', 'cards');
    items.forEach(function (item) { cards.appendChild(cardNode(item)); });
    sec.appendChild(cards);
    return sec;
  }

  /* ---------- paint ---------- */

  function paint(data) {
    if (data.title) {
      document.getElementById('app-title').textContent = data.title;
      document.title = data.title;
    }
    if (data.tagline) document.getElementById('app-tagline').textContent = data.tagline;

    var sections = Array.isArray(data.sections) ? data.sections : [];
    var shown = 0;
    var placeholders = 0;

    sections.forEach(function (section) {
      if (!section) return;
      var items = (Array.isArray(section.items) ? section.items : []).filter(Boolean);
      if (!items.length) return; /* an empty section is hidden until it has work */
      gallery.appendChild(sectionNode(section, items));
      shown += items.length;
      placeholders += items.filter(function (i) { return i.placeholder; }).length;
    });

    if (!shown) {
      gallery.appendChild(el('p', 'notice', 'No items yet. Add one to items.json.'));
    }

    if (placeholders) {
      foot.hidden = false;
      foot.textContent = placeholders === 1
        ? '1 placeholder item. Replace it in items.json.'
        : placeholders + ' placeholder items. Replace them in items.json.';
    }
  }

  function failed(err) {
    var msg = 'items.json could not be loaded. ';
    msg += location.protocol === 'file:'
      ? 'Open the page through a web address, not from a file on disk.'
      : 'Check that items.json sits next to index.html and is valid JSON.';
    var n = el('p', 'notice', msg);
    n.title = String(err && err.message ? err.message : err);
    gallery.appendChild(n);
  }

  /* ---------- start ---------- */

  initTelegram();

  fetch('items.json', { cache: 'no-store' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(paint)
    .catch(failed);
})();
