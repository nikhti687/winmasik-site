(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, content, className) => {
    const node = document.createElement(tag);
    if (content != null) node.textContent = content;
    if (className) node.className = className;
    return node;
  };
  const dom = { q: $('q'), version: $('version'), category: $('category'), status: $('fg-status'),
    coverage: $('fg-coverage'), empty: $('fg-empty'), results: $('fg-results'), more: $('fg-more'), clear: $('fg-clear'),
    catalog: $('fg-catalog'), detail: $('fg-detail') };
  const dataset = window.WM_FIELD_CATALOG;
  if (!dataset?.versions?.length) {
    dom.status.textContent = 'Справочник не загрузился. Обнови страницу.';
    dom.q.closest('form').hidden = true;
    return;
  }
  const versions = new Map(dataset.versions.map(v => [v.id, v]));
  const categories = new Map(dataset.categories.map(c => [c.id, c.name]));
  const ordinal = new Intl.Collator('ru');
  const norm = input => String(input ?? '').replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const key = input => String(input ?? '').toLowerCase();
  const customAliases = {
    crosshair: ['перекрестие', 'перекрестье', 'прицел', 'cross hair'],
    winmasikvoice: ['голос', 'голосовое управление', 'микрофон', 'voice', 'speech'],
    customambience: ['туман', 'fog', 'атмосфера', 'освещение'],
    zoom: ['зум', 'увеличение', 'приближение'],
    hud: ['худ', 'виджеты', 'индикаторы', 'оверлей'],
  };
  const all = new Map();
  for (const v of versions.values()) {
    dom.version.append(new Option(v.name, v.id));
    for (const m of v.modules) {
      const k = key(m.id);
      if (!all.has(k)) all.set(k, { id: m.id, entries: new Map() });
      all.get(k).entries.set(v.id, m);
    }
  }
  for (const [id, name] of categories) dom.category.append(new Option(name, id));
  const words = (...args) => args.map(norm).filter(Boolean);
  for (const item of all.values()) for (const m of item.entries.values()) {
    m.searchNames = words(m.name, m.en, m.id, ...(m.aliases || []), ...(customAliases[key(m.id)] || []));
    m.searchBody = words(m.summary, ...m.settings.flatMap(s => [s.name, s.value, s.description]));
  }
  const initialState = () => ({ q: '', version: '', category: '', item: null, limit: 36 });
  const parseURL = () => {
    const u = new URL(location.href);
    const st = initialState();
    st.q = (u.searchParams.get('q') || '').slice(0, 160);
    const v = u.searchParams.get('version'), c = u.searchParams.get('category');
    st.version = versions.has(v) ? v : '';
    st.category = categories.has(c) ? c : '';
    let hash = u.hash.slice(1);
    try { hash = decodeURIComponent(hash); } catch { /* leave malformed anchor alone */ }
    const isStable = hash.startsWith('module/');
    if (isStable) hash = hash.slice(7);
    if (!isStable && key(hash) === 'fog') {
      const target = st.version === 'visual' ? 'ambience' : 'customambience';
      if (all.has(target)) st.item = target;
      else st.q ||= 'туман';
    } else if (hash && (isStable || !['main', 'fg-catalog', 'q', 'search'].includes(hash))) st.item = key(hash);
    if (history.state?.fgLimit >= 36) st.limit = history.state.fgLimit;
    return st;
  };
  let st = parseURL(), first = true;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const currentY = () => Math.max(0, window.scrollY);
  const urlFor = s => {
    const u = new URL(location.pathname, location.href);
    for (const p of ['version', 'category', 'q']) if (s[p]) u.searchParams.set(p, s[p]);
    if (s.item) u.hash = 'module/' + encodeURIComponent(all.get(s.item)?.id || s.item);
    return u.pathname + u.search + u.hash;
  };
  const remember = update => history.replaceState({
    ...history.state, fgLimit: st.limit, fgScroll: currentY(), ...update,
  }, '');
  const write = (type, options = {}) => history[type + 'State']({
    ...(type === 'replace' ? history.state : {}), fgLimit: st.limit, ...options,
  }, '', urlFor(st));
  const top = node => window.scrollTo({ top: node.getBoundingClientRect().top + currentY(),
    behavior: 'instant' });
  const itemRecord = (record, version = st.version) => version ? record.entries.get(version) : record.entries.values().next().value;
  const clear = () => {
    st = initialState();
    write('replace', { fgScroll: 0 });
    renderList();
    dom.q.focus();
  };
  const statusOf = (record, v) => {
    const m = record.entries.get(v.id);
    if (!m) return v.complete || v.absent?.some(id => key(id) === key(record.id)) ? 'absent' : 'unverified';
    return ['partial', 'absent', 'unverified'].includes(m.availability) ? m.availability : 'available';
  };
  const statusLabels = { available: 'Есть', partial: 'Работает иначе', absent: 'Нет', unverified: 'Не подтверждено' };
  const score = (m, query) => {
    if (!query) return 1;
    const tokens = query.split(' ');
    const fields = [...m.searchNames, ...m.searchBody];
    if (!tokens.every(t => fields.some(f => f.includes(t)))) return 0;
    if (m.searchNames.includes(query)) return 4;
    if (m.searchNames.some(f => f.includes(query))) return 3;
    return 2;
  };
  const resultsAs = () => {
    const query = norm(st.q);
    const rows = [];
    for (const record of all.values()) {
      let best = null, rank = 0;
      for (const [v, m] of record.entries) {
        if (st.version && st.version !== v || st.category && st.category !== m.category) continue;
        const found = score(m, query);
        if (found > rank) { best = m; rank = found; }
      }
      if (best) rows.push({ record, best, rank });
    }
    rows.sort((a, b) => b.rank - a.rank || ordinal.compare(a.best.name, b.best.name) ||
      ordinal.compare(a.record.id, b.record.id));
    return rows;
  };
  const linkOut = (label, href, cls = 'fg-button') => {
    const a = el('a', label, cls); a.href = href; return a;
  };
  const normalClick = ev => ev.button === 0 && !ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey;
  function openCard(id) {
    remember({ fgFocus: id });
    st = { ...st, item: id };
    write('push', { fgFromList: true });
    renderCard(true);
  }
  function returnToList(event) {
    if (!normalClick(event)) return;
    event.preventDefault();
    if (history.state?.fgFromList) { history.back(); return; }
    st = { ...st, item: null };
    write('replace');
    renderList();
    top(dom.catalog);
    dom.q.focus({ preventScroll: true });
  }
  function renderList() {
    dom.catalog.hidden = false; dom.detail.hidden = true;
    dom.q.value = st.q; dom.version.value = st.version; dom.category.value = st.category;
    const active = Boolean(st.q || st.version || st.category);
    dom.clear.hidden = !active;
    const rows = resultsAs(), shown = rows.slice(0, st.limit);
    const chosen = versions.get(st.version);
    const filterNames = [chosen?.name, categories.get(st.category)].filter(Boolean);
    const count = rows.length > shown.length ? 'Показано ' + shown.length + ' из ' + rows.length : 'Найдено: ' + rows.length;
    dom.status.textContent = [...filterNames, count].join(' · ');
    dom.coverage.hidden = !chosen || Boolean(chosen.complete);
    dom.coverage.textContent = 'Для этой версии показаны подтверждённые записи. Если модуль не найден, это ещё не значит, что его нет в игре.';
    dom.empty.hidden = Boolean(rows.length);
    dom.more.hidden = rows.length <= shown.length;
    dom.results.replaceChildren(...shown.map(({ record, best }) => {
      const id = key(record.id);
      const node = el('li', null, 'fg-node');
      const a = linkOut('', urlFor({ ...st, item: id }), '');
      a.dataset.module = record.id;
      const title = el('strong', best.name || best.en || best.id);
      const meta = el('span', [best.en || best.id, categories.get(best.category)].filter(Boolean).join(' · '), 'fg-meta');
      const arrow = el('span', '→', 'fg-arrow'); arrow.setAttribute('aria-hidden', 'true');
      a.append(title, meta, arrow);
      if (best.summary) a.append(el('p', best.summary));
      a.addEventListener('click', ev => {
        if (!normalClick(ev)) return;
        ev.preventDefault(); openCard(id);
      });
      node.append(a);
      return node;
    }));
    if (!rows.length) {
      dom.empty.replaceChildren(el('h2', 'Ничего не найдено'),
        el('p', 'Проверь написание, попробуй английское название или сбрось фильтры.'));
      if (active) {
        const c = el('button', 'Сбросить фильтры', 'fg-button'); c.type = 'button';
        c.addEventListener('click', clear); dom.empty.append(c);
      }
    }
  }
  function settingsFor(m) {
    if (!m || m.settingsStatus === 'unknown') return el('p', 'Настройки для этой версии не подтверждены.', 'fg-meta');
    if (!m.settings.length) return el('p', 'В каталоге этой версии нет подтверждённых отдельных настроек.', 'fg-meta');
    const dl = el('dl', null, 'fg-settings');
    for (const s of m.settings) {
      const row = el('div'), label = el('dt', s.name);
      const desc = el('dd', s.description);
      if (s.value) desc.append(el('small', s.value));
      row.append(label);
      if (s.description || s.value) row.append(desc);
      dl.append(row);
    }
    return dl;
  }
  function renderCard(focus) {
    dom.catalog.hidden = true; dom.detail.hidden = false;
    const record = all.get(st.item), selected = versions.get(st.version);
    const own = record && itemRecord(record);
    const data = record && (own || itemRecord(record, ''));
    const nav = el('div', null, 'fg-detail-nav');
    const back = linkOut('← К результатам поиска', urlFor({ ...st, item: null }));
    back.addEventListener('click', returnToList); nav.append(back);
    if (selected) nav.append(linkOut('Установка выбранной версии', 'install.html?version=' + encodeURIComponent(selected.id)));
    const panel = el('article', null, 'fg-detail-card');
    const head = el('header', null, 'fg-detail-header');
    const title = el('h2', data?.name || 'Модуль не найден', 'fg-detail-title');
    title.tabIndex = -1;
    title.setAttribute('id', 'fg-module-title');
    panel.setAttribute('aria-labelledby', title.id);
    head.append(title);
    if (!record) {
      head.append(el('p', 'Возможно, название изменилось или карточка ещё не добавлена. Попробуй найти модуль в справочнике.'));
      panel.append(head);
    } else {
      head.append(el('p', [data.en || data.id, categories.get(data.category)].filter(Boolean).join(' · '), 'fg-meta'));
      if (data.summary) head.append(el('p', data.summary));
      if (selected && !own) head.append(el('p', 'Описание взято из другой версии.', 'fg-meta'));
      panel.append(head, el('h3', 'В каких версиях есть'));
      const support = el('ul', null, 'fg-availability');
      for (const v of versions.values()) {
        const item = el('li'), status = statusOf(record, v);
        item.dataset.status = status;
        item.append(el('strong', v.name), el('span', statusLabels[status]));
        if (v.build) item.append(el('span', 'Сборка ' + v.build));
        if (v.id === st.version) item.setAttribute('aria-current', 'true');
        support.append(item);
      }
      panel.append(support);
      if (!selected) {
        panel.append(el('p', 'Выбери инструкцию для своей версии:', 'fg-meta'));
        const install = el('nav', null, 'fg-detail-nav');
        install.setAttribute('aria-label', 'Инструкции по установке');
        for (const v of versions.values()) install.append(linkOut(v.name, 'install.html?version=' + encodeURIComponent(v.id)));
        panel.append(install);
      }
      panel.append(el('h3', 'Настройки'), el('p', 'Здесь указаны настройки, подтверждённые для версии. Значения из твоего профиля здесь не показываются.', 'fg-meta'));
      if (selected) {
        const avail = statusOf(record, selected);
        panel.append(avail === 'absent' ? el('p', 'Этого модуля нет в выбранной версии.', 'fg-meta') :
          avail === 'unverified' ? el('p', 'Состав настроек для выбранной версии не подтверждён.', 'fg-meta') :
          settingsFor(record.entries.get(selected.id)));
      } else {
        for (const v of versions.values()) {
          if (!record.entries.has(v.id)) continue;
          const folder = el('details', null, 'fg-setting-version');
          if (v.id === record.entries.keys().next().value) folder.open = true;
          folder.append(el('summary', v.name), settingsFor(record.entries.get(v.id))); panel.append(folder);
        }
      }
    }
    dom.detail.replaceChildren(nav, panel);
    if (focus) {
      top(nav); title.focus({ preventScroll: true });
    }
  }
  const rerender = () => { if (st.item) renderCard(first && !history.state?.fgScroll); else renderList(); first = false; };
  const filtersChanged = () => {
    st = { ...initialState(), q: dom.q.value, version: dom.version.value, category: dom.category.value };
    write('replace', { fgScroll: currentY() });
    renderList();
  };
  dom.q.addEventListener('input', filtersChanged);
  dom.category.addEventListener('change', filtersChanged);
  dom.version.addEventListener('change', filtersChanged);
  dom.q.closest('form').addEventListener('submit', event => { event.preventDefault(); filtersChanged(); });
  dom.clear.addEventListener('click', clear);
  dom.more.addEventListener('click', () => {
    const firstNew = st.limit;
    st.limit += 36;
    remember(); renderList();
    dom.results.children[firstNew]?.querySelector('a')?.focus({ preventScroll: false });
  });
  const restore = () => {
    st = parseURL();
    rerender();
    if (history.state?.fgFocus && !st.item) {
      [...dom.results.querySelectorAll('a')].find(a => key(a.dataset.module) === history.state.fgFocus)
        ?.focus({ preventScroll: true });
    }
    if (Number.isFinite(history.state?.fgScroll)) window.scrollTo(0, history.state.fgScroll);
    else if (st.item) top(dom.detail);
    else if (['#q', '#search'].includes(location.hash)) dom.q.focus();
  };
  // Chromium applies native fragment focus after deferred scripts on navigation.
  // Wait until that settles before focusing the search target from the homepage.
  const focusSearchAnchor = () => {
    if (!['#q', '#search'].includes(location.hash) || history.state?.fgFocus) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!['#q', '#search'].includes(location.hash) || history.state?.fgFocus) return;
      const active = document.activeElement;
      if (active === document.body || active === document.documentElement ||
          active === dom.q || active === dom.q.closest('form')) dom.q.focus();
    }));
  };
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', focusSearchAnchor);
  window.addEventListener('pageshow', focusSearchAnchor);
  focusSearchAnchor();
  window.addEventListener('pagehide', () => remember());
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  rerender();
  if (Number.isFinite(history.state?.fgScroll)) window.scrollTo(0, history.state.fgScroll);
  else if (['#q', '#search'].includes(location.hash)) dom.q.focus();
})();
