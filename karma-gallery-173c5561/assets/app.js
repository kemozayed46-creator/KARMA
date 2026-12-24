/* Karma — Telegram Mini App front end.
   No dependencies. Reads items.json, draws the gallery, filters it by anime,
   opens an item in a sheet, and opens links inside Telegram. */

(function () {
  'use strict';

  var tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  var root = document.documentElement;
  var sectionsEl = document.getElementById('sections');
  var tabsEl = document.getElementById('tabs');
  var tabsInner = document.getElementById('tabs-inner');
  var filtersEl = document.getElementById('filters');
  var statsEl = document.getElementById('stats');
  var footEl = document.getElementById('foot');
  var toastEl = document.getElementById('toast');
  var sheetEl = document.getElementById('sheet');
  var sheetBody = document.getElementById('sheet-body');
  var sheetClose = document.getElementById('sheet-close');
  var DARK = '#07060a';
  var toastTimer = null;
  var lastFocus = null;

  var data = null;
  var animeList = [];
  var activeAnime = null;
  var scrollBound = false;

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
     is dark: the Karma look is dark on purpose and must not turn white. */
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

  function icon(paths, size) {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('width', String(size || 15));
    s.setAttribute('height', String(size || 15));
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    paths.forEach(function (d) {
      var path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      s.appendChild(path);
    });
    return s;
  }

  var ICON_DOWNLOAD = ['M12 4v11', 'M7 11l5 5 5-5', 'M5 20h14'];
  var ICON_OPEN = ['M9 15l6-6', 'M10 9h5v5'];

  function initials(name) {
    var words = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  function animeOf(item) {
    var a = item && typeof item.anime === 'string' ? item.anime.trim() : '';
    return a;
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
  }

  function openUrl(item, url, label) {
    if (!url || item.placeholder) {
      toast(item.placeholder
        ? 'Placeholder card — ' + label.toLowerCase() + ' is not attached yet.'
        : 'Nothing to open on this card yet.');
      return;
    }
    if (tg && /^https?:\/\//i.test(url)) {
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

  function actionsRow(item) {
    var download = typeof item.download === 'string' ? item.download.trim() : '';
    var link = typeof item.link === 'string' ? item.link.trim() : '';
    if (!download && !link) return null;

    var row = el('div', 'actions');
    if (download) {
      var b = el('button', 'btn btn-primary');
      b.type = 'button';
      b.appendChild(icon(ICON_DOWNLOAD));
      b.appendChild(document.createTextNode('Download'));
      b.addEventListener('click', function () { openUrl(item, download, 'download'); });
      row.appendChild(b);
    }
    if (link) {
      var g = el('button', 'btn btn-ghost');
      g.type = 'button';
      g.appendChild(document.createTextNode('Open'));
      g.appendChild(icon(ICON_OPEN));
      g.addEventListener('click', function () { openUrl(item, link, 'link'); });
      row.appendChild(g);
    }
    return row;
  }

  /* ---------- cover ---------- */

  function coverNode(item) {
    var fig = el('figure', 'cover');
    var cover = typeof item.cover === 'string' ? item.cover.trim() : '';
    var title = item.name || 'Untitled';

    function tile() {
      fig.textContent = '';
      var box = el('div', 'cover-empty');
      box.appendChild(el('span', 'k', 'K'));
      if (initials(title)) box.appendChild(el('span', 'initials', initials(title)));
      fig.appendChild(box);
    }

    if (cover) {
      var img = el('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', tile);
      img.src = cover;
      fig.appendChild(img);
    } else {
      tile();
    }

    fig.appendChild(el('div', 'scrim'));

    var hit = el('button', 'cover-hit');
    hit.type = 'button';
    hit.setAttribute('aria-label', 'Open details for ' + title);
    fig.appendChild(hit);

    var cap = el('figcaption', 'cover-cap');
    cap.appendChild(el('h3', null, title));
    fig.appendChild(cap);

    if (item.placeholder) fig.appendChild(el('span', 'badge', 'placeholder'));
    return fig;
  }

  function cardNode(item, sectionTitle) {
    var card = el('article', 'card');
    card.appendChild(coverNode(item));

    var body = el('div', 'card-body');
    if (item.description) body.appendChild(el('p', 'desc', item.description));

    var row = actionsRow(item);
    if (row) body.appendChild(row);
    card.appendChild(body);

    /* the whole card opens the item, but never steals a tap from a button */
    card.addEventListener('click', function (event) {
      if (event.target.closest('button, a')) return;
      openDetail(item, sectionTitle);
    });

    var hit = card.querySelector('.cover-hit');
    if (hit) hit.addEventListener('click', function () { openDetail(item, sectionTitle); });

    return card;
  }

  /* ---------- item sheet ---------- */

  /* the frame rate is a measured value: it comes from the media file at publish
     time, never typed by hand, so it is rendered from `fps` and not from info */
  function fpsText(value) {
    var n = typeof value === 'number' ? value : parseFloat(String(value == null ? '' : value).replace(',', '.'));
    if (!isFinite(n) || n <= 0) return '';
    var rounded = Math.round(n * 1000) / 1000;
    return rounded + ' fps';
  }

  function infoRow(label, text) {
    var row = el('div', 'info-row');
    row.appendChild(el('dt', null, label));
    row.appendChild(el('dd', null, text));
    return row;
  }

  function infoBlock(item) {
    var dl = el('dl', 'info');
    var shown = 0;

    var fps = fpsText(item.fps);
    if (fps) {
      dl.appendChild(infoRow('Frame rate', fps));
      shown += 1;
    }

    var info = item.info;
    if (info && typeof info === 'object' && !Array.isArray(info)) {
      Object.keys(info).forEach(function (key) {
        var value = info[key];
        if (value == null) return;
        var text = String(value).trim();
        if (!text) return;
        dl.appendChild(infoRow(key, text));
        shown += 1;
      });
    }

    return shown ? dl : null;
  }

  function openDetail(item, sectionTitle) {
    var title = item.name || 'Untitled';
    sheetBody.textContent = '';

    var fig = el('figure', 'sheet-cover');
    var cover = typeof item.cover === 'string' ? item.cover.trim() : '';
    if (cover) {
      var img = el('img');
      img.alt = '';
      img.decoding = 'async';
      img.addEventListener('error', function () {
        fig.textContent = '';
        var box = el('div', 'cover-empty');
        box.appendChild(el('span', 'k', 'K'));
        if (initials(title)) box.appendChild(el('span', 'initials', initials(title)));
        fig.appendChild(box);
      });
      img.src = cover;
      fig.appendChild(img);
    } else {
      var box = el('div', 'cover-empty');
      box.appendChild(el('span', 'k', 'K'));
      if (initials(title)) box.appendChild(el('span', 'initials', initials(title)));
      fig.appendChild(box);
    }
    if (item.placeholder) fig.appendChild(el('span', 'badge', 'placeholder'));
    sheetBody.appendChild(fig);

    var content = el('div', 'sheet-content');
    var kicker = sectionTitle || '';
    if (animeOf(item)) kicker = kicker ? kicker + ' · ' + animeOf(item) : animeOf(item);
    if (kicker) content.appendChild(el('p', 'sheet-kicker', kicker));

    var h2 = el('h2', null, title);
    h2.id = 'sheet-title';
    content.appendChild(h2);
    if (item.description) content.appendChild(el('p', 'sheet-desc', item.description));

    var rows = infoBlock(item);
    if (rows) content.appendChild(rows);

    var row = actionsRow(item);
    if (row) content.appendChild(row);

    sheetBody.appendChild(content);

    lastFocus = document.activeElement;
    sheetEl.hidden = false;
    /* let the element paint once before the transition, so it slides */
    window.requestAnimationFrame(function () { sheetEl.classList.add('is-open'); });
    document.body.classList.add('is-locked');
    try { sheetClose.focus({ preventScroll: true }); } catch (e) {}

    if (tg && tg.BackButton) {
      try {
        tg.BackButton.onClick(closeDetail);
        tg.BackButton.show();
      } catch (e) {}
    }
  }

  function closeDetail() {
    if (sheetEl.hidden) return;
    sheetEl.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    if (tg && tg.BackButton) {
      try {
        tg.BackButton.offClick(closeDetail);
        tg.BackButton.hide();
      } catch (e) {}
    }
    setTimeout(function () {
      sheetEl.hidden = true;
      sheetBody.textContent = '';
      if (lastFocus && lastFocus.focus) {
        try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
      }
    }, 220);
  }

  sheetClose.addEventListener('click', closeDetail);
  sheetEl.addEventListener('click', function (event) {
    if (event.target.getAttribute('data-close')) closeDetail();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeDetail();
  });

  /* ---------- sections + cards ---------- */

  function visibleItems(section) {
    var items = (Array.isArray(section.items) ? section.items : []).filter(Boolean);
    if (!activeAnime) return items;
    return items.filter(function (item) { return animeOf(item) === activeAnime; });
  }

  function sectionNode(section, items, sectionTotal) {
    var id = 'sec-' + (section.id || section.title || 'work');
    var title = section.title || section.id || 'Work';
    var sec = el('section', 'sec');
    sec.id = id;
    sec.setAttribute('aria-label', title);

    /* the sticky tab carries the name; a hairline and the count mark the break */
    var head = el('div', 'sec-head');
    head.appendChild(el('span', 'sec-count', items.length + (items.length === 1 ? ' item' : ' items')));
    sec.appendChild(head);

    if (items.length) {
      var cards = el('div', 'cards');
      items.forEach(function (item) { cards.appendChild(cardNode(item, title)); });
      sec.appendChild(cards);
    } else {
      var empty = el('div', 'empty');
      if (activeAnime) {
        empty.appendChild(el('p', 'empty-title', 'No ' + title.toLowerCase() + ' in ' + activeAnime + ' yet'));
        empty.appendChild(el('p', 'empty-note', sectionTotal
          ? 'This section has ' + sectionTotal + ', but none of them are ' + activeAnime + '. Pick All to see everything.'
          : 'Nothing here yet.'));
      } else {
        empty.appendChild(el('p', 'empty-title', 'No ' + title.toLowerCase() + ' yet'));
        empty.appendChild(el('p', 'empty-note', 'New work lands here.'));
      }
      sec.appendChild(empty);
    }

    return sec;
  }

  function tabNode(section, count) {
    var a = el('a', 'tab');
    a.href = '#sec-' + (section.id || section.title || 'work');
    a.appendChild(document.createTextNode(section.title || section.id || 'Work'));
    a.appendChild(el('span', 'tab-num', String(count)));
    a.addEventListener('click', function () {
      setActive(a.getAttribute('href').slice(1));
    });
    return a;
  }

  function setActive(id) {
    var tabs = tabsInner.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('href') === '#' + id;
      tabs[i].setAttribute('aria-current', on ? 'true' : 'false');
    }
  }

  function currentSectionId() {
    var on = tabsInner.querySelector('.tab[aria-current="true"]');
    return on ? on.getAttribute('href').slice(1) : '';
  }

  /* ---------- anime filter ---------- */

  function buildAnimeList() {
    var seen = [];
    var sections = (data && Array.isArray(data.sections)) ? data.sections : [];
    sections.forEach(function (section) {
      (Array.isArray(section.items) ? section.items : []).forEach(function (item) {
        if (!item) return;
        var a = animeOf(item);
        if (a && seen.indexOf(a) === -1) seen.push(a);
      });
    });
    animeList = seen;
  }

  function animeCount(name) {
    var n = 0;
    var sections = (data && Array.isArray(data.sections)) ? data.sections : [];
    sections.forEach(function (section) {
      (Array.isArray(section.items) ? section.items : []).forEach(function (item) {
        if (item && animeOf(item) === name) n += 1;
      });
    });
    return n;
  }

  function chip(label, count, selected, onClick) {
    var b = el('button', 'chip');
    b.type = 'button';
    b.setAttribute('aria-pressed', selected ? 'true' : 'false');
    b.appendChild(document.createTextNode(label));
    b.appendChild(el('span', 'chip-num', String(count)));
    b.addEventListener('click', onClick);
    return b;
  }

  function paintFilters() {
    if (animeList.length < 2) {
      filtersEl.hidden = true;
      filtersEl.textContent = '';
      return;
    }

    filtersEl.textContent = '';
    var inner = el('div', 'filters-inner');
    inner.setAttribute('role', 'group');
    inner.setAttribute('aria-label', 'Filter by anime');

    var total = 0;
    var sections = (Array.isArray(data.sections) ? data.sections : []);
    sections.forEach(function (section) {
      total += (Array.isArray(section.items) ? section.items : []).filter(Boolean).length;
    });

    inner.appendChild(chip('All', total, !activeAnime, function () { setAnime(null); }));

    animeList.forEach(function (name) {
      inner.appendChild(chip(name, animeCount(name), activeAnime === name, function () { setAnime(name); }));
    });

    filtersEl.appendChild(inner);
    filtersEl.hidden = false;
  }

  function setAnime(name) {
    if (activeAnime === name) return;
    var keep = currentSectionId();
    activeAnime = name;
    render();
    if (keep) {
      var target = document.getElementById(keep);
      if (target && target.scrollIntoView) {
        try { target.scrollIntoView({ block: 'start' }); } catch (e) {}
      }
      setActive(keep);
    }
  }

  /* ---------- render ---------- */

  function render() {
    sectionsEl.textContent = '';
    tabsInner.textContent = '';

    var sections = (data && Array.isArray(data.sections)) ? data.sections.filter(Boolean) : [];
    var visibleTotal = 0;
    var visiblePlaceholders = 0;
    var visibleSections = 0;

    sections.forEach(function (section) {
      var all = (Array.isArray(section.items) ? section.items : []).filter(Boolean);
      var items = visibleItems(section);

      visibleTotal += items.length;
      if (items.length) visibleSections += 1;
      visiblePlaceholders += items.filter(function (i) { return i.placeholder; }).length;

      sectionsEl.appendChild(sectionNode(section, items, all.length));
      tabsInner.appendChild(tabNode(section, items.length));
    });

    /* counts are read from what is on screen, never from a fixed total */
    var stats = [];
    stats.push(['Items', String(visibleTotal)]);
    stats.push(['Sections', String(visibleSections)]);
    if (visiblePlaceholders) stats.push(['Placeholders', String(visiblePlaceholders)]);

    statsEl.textContent = '';
    stats.forEach(function (pair) {
      var box = el('div', 'stat');
      box.appendChild(el('span', 'stat-num', pair[1]));
      box.appendChild(el('span', 'stat-lbl', pair[0]));
      statsEl.appendChild(box);
    });
    statsEl.hidden = false;

    tabsEl.hidden = sections.length === 0;
    paintFilters();

    if (visiblePlaceholders) {
      footEl.hidden = false;
      footEl.textContent = visiblePlaceholders === 1
        ? '1 placeholder item, waiting for real work.'
        : visiblePlaceholders + ' placeholder items, waiting for real work.';
    } else {
      footEl.hidden = true;
      footEl.textContent = '';
    }

    updateActive();
  }

  /* ---------- scroll position of the active tab ---------- */

  function updateActive() {
    var secs = sectionsEl.querySelectorAll('.sec');
    if (!secs.length) return;
    var line = tabsEl.getBoundingClientRect().bottom + 24;
    var de = document.scrollingElement || document.documentElement;
    var scrollable = de.scrollHeight > window.innerHeight + 8;
    var atBottom = scrollable && (window.pageYOffset + window.innerHeight >= de.scrollHeight - 8);
    var current = secs[0].id;

    if (atBottom) {
      current = secs[secs.length - 1].id;
    } else {
      for (var i = 0; i < secs.length; i++) {
        if (secs[i].getBoundingClientRect().top <= line) current = secs[i].id;
      }
    }
    setActive(current);
  }

  function bindScroll() {
    if (scrollBound) return;
    scrollBound = true;
    var pending = false;

    function onScroll() {
      if (pending) return;
      pending = true;
      /* a short timer rather than requestAnimationFrame: it still fires when the
         page is not drawing frames, and 80ms is below what anyone can notice. */
      setTimeout(function () { pending = false; updateActive(); }, 80);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }

  /* ---------- skeleton ---------- */

  function skeleton() {
    var box = el('div', 'sec');
    var head = el('div', 'sec-head');
    var bar = el('div', 'sk-line short');
    bar.style.margin = '0';
    bar.style.width = '84px';
    head.appendChild(bar);
    box.appendChild(head);

    var cards = el('div', 'cards');
    for (var i = 0; i < 2; i++) {
      var sk = el('div', 'sk');
      sk.appendChild(el('div', 'sk-cover'));
      sk.appendChild(el('div', 'sk-line'));
      sk.appendChild(el('div', 'sk-line short'));
      cards.appendChild(sk);
    }
    box.appendChild(cards);
    sectionsEl.appendChild(box);
  }

  /* ---------- start ---------- */

  function paint(incoming) {
    data = incoming || {};

    if (data.title) {
      document.getElementById('app-title').textContent = data.title;
      document.title = data.title;
    }
    if (data.tagline) document.getElementById('app-tagline').textContent = data.tagline;

    buildAnimeList();
    activeAnime = null;
    bindScroll();
    render();
  }

  function failed(err) {
    sectionsEl.textContent = '';
    var msg = 'This gallery could not load its list right now. Try again in a moment.';
    var n = el('p', 'notice', msg);
    n.title = String(err && err.message ? err.message : err);
    sectionsEl.appendChild(n);
  }

  initTelegram();
  skeleton();

  fetch('items.json', { cache: 'no-store' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(paint)
    .catch(failed);
})();
