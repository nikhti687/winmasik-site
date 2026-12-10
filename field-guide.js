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
  // Keep the readable normalized name and hash the exact declared name to avoid
  // collisions between visually similar labels. Only genuinely identical labels
  // get an ordinal suffix. Version is part of the link, not inferred from filters.
  const settingIds = new WeakMap();
  const settingSlug = (label) => {
    let hash = 2166136261;
    for (const char of String(label)) hash = Math.imul(hash ^ char.codePointAt(0), 16777619) >>> 0;
    return (norm(label).replace(/ /g, '-').slice(0, 48) || 'setting') + '-' + hash.toString(36);
  };
  for (const v of versions.values()) for (const m of v.modules) {
    const seen = new Map();
    for (const s of m.settings) {
      const slug = settingSlug(s.name);
      const n = (seen.get(slug) || 0) + 1;
      seen.set(slug, n);
      settingIds.set(s, slug + (n > 1 ? '-' + n : ''));
    }
  }
  const initialState = () => ({ q: '', version: '', category: '', item: null, setting: null, limit: 36 });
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
    if (isStable) {
      hash = hash.slice(7);
      const parts = hash.split('/');
      if (parts.length === 4 && parts[1] === 'setting' && parts[0] && parts[2] && parts[3]) {
        st.setting = { version: parts[2], id: parts[3] };
        hash = parts[0];
      }
    }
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
    if (s.item) {
      u.hash = 'module/' + encodeURIComponent(all.get(s.item)?.id || s.item);
      if (s.setting) u.hash += '/setting/' + encodeURIComponent(s.setting.version) + '/' + encodeURIComponent(s.setting.id);
    }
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
    st = { ...st, item: id, setting: null };
    write('push', { fgFromList: true });
    renderCard(true);
  }
  function returnToList(event) {
    if (!normalClick(event)) return;
    event.preventDefault();
    if (history.state?.fgFromList) { history.back(); return; }
    st = { ...st, item: null, setting: null };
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
  // Match exact setting content, including defaults and descriptions. Never
  // infer equivalence from similar names or from a version that lacks data.
  function groupedSettings(entries) {
    const rows = new Map(), groups = new Map();
    for (const [version, m] of entries) {
      if (!m || m.settingsStatus === 'unknown' || ['absent', 'unverified'].includes(m.availability)) continue;
      const seen = new Map();
      for (const setting of m.settings) {
        const id = settingIds.get(setting);
        const fields = Object.keys(setting).sort().map(k => [k, setting[k]]);
        const content = JSON.stringify(fields);
        const occurrence = (seen.get(content) || 0) + 1;
        seen.set(content, occurrence);
        const identity = JSON.stringify([content, occurrence]);
        if (!rows.has(identity)) rows.set(identity, { setting, refs: [] });
        rows.get(identity).refs.push({ version, id });
      }
    }
    for (const row of rows.values()) {
      const ids = row.refs.map(ref => ref.version);
      const group = ids.join('/');
      if (!groups.has(group)) groups.set(group, { ids, rows: [] });
      groups.get(group).rows.push(row);
    }
    return [...groups.values()].sort((a, b) => b.ids.length - a.ids.length);
  }
  const matchesSetting = ref => st.setting?.version === ref.version && st.setting.id === ref.id;
  function settingsList(rows) {
    const dl = el('dl', null, 'fg-settings');
    for (const { setting: s, refs } of rows) {
      const row = el('div'), label = el('dt', s.name);
      const desc = el('dd', s.description);
      if (s.value) desc.append(el('small', s.value));
      const setting = refs.find(matchesSetting) || refs[0];
      const a = linkOut('', urlFor({ ...st, setting }), 'fg-setting-link');
      const icon = el('span', '#'); icon.setAttribute('aria-hidden', 'true');
      a.append(icon);
      a.setAttribute('aria-label', 'Прямая ссылка: ' + s.name);
      a.addEventListener('click', event => {
        if (!normalClick(event)) return;
        event.preventDefault();
        st = { ...st, setting };
        write('replace', { fgScroll: undefined });
        for (const previous of dl.closest('.fg-detail-card').querySelectorAll('[data-setting-target]')) {
          previous.removeAttribute('data-setting-target');
        }
        revealSetting(row, label);
      });
      label.tabIndex = -1;
      if (refs.some(matchesSetting)) row.dataset.settingTarget = '';
      label.append(a);
      row.append(label, desc);
      dl.append(row);
    }
    return dl;
  }
  const revealSetting = (row, label = row.querySelector('dt')) => {
    row.dataset.settingTarget = '';
    row.scrollIntoView({ block: 'center', behavior: 'instant' });
    label?.focus({ preventScroll: true });
  };
  function renderCard(focus) {
    dom.catalog.hidden = true; dom.detail.hidden = false;
    const record = all.get(st.item), selected = versions.get(st.version);
    const destination = st.setting && record?.entries.get(st.setting.version);
    const settingExists = destination && destination.settingsStatus !== 'unknown'
      && !['absent', 'unverified'].includes(destination.availability)
      && destination.settings.some(s => settingIds.get(s) === st.setting.id);
    // Keep multi-edition comparisons open unless the reader filtered by edition.
    const shownVersion = selected && settingExists ? versions.get(st.setting.version) : selected;
    const own = record && itemRecord(record, shownVersion?.id || '');
    const data = record && (own || itemRecord(record, ''));
    const nav = el('div', null, 'fg-detail-nav');
    const back = linkOut('← К результатам поиска', urlFor({ ...st, item: null }));
    back.addEventListener('click', returnToList); nav.append(back);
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
      if (shownVersion && !own) head.append(el('p', 'Описание взято из другой версии.', 'fg-meta'));
      panel.append(head, el('h3', 'В каких версиях есть'));
      const support = el('ul', null, 'fg-availability');
      for (const v of versions.values()) {
        const item = el('li'), status = statusOf(record, v);
        item.dataset.status = status;
        item.append(el('strong', v.name), el('span', statusLabels[status]));
        if (v.build) item.append(el('span', 'Сборка ' + v.build));
        if (v.id === shownVersion?.id) item.setAttribute('aria-current', 'true');
        support.append(item);
      }
      panel.append(support);
      panel.append(el('h3', 'Настройки'));
      if (st.setting && !settingExists) panel.append(el('p', 'Настройка по этой ссылке не найдена. Ниже показаны доступные настройки модуля.', 'fg-link-notice'));
      const entries = Array.from(versions.values())
        .filter(v => !shownVersion || v.id === shownVersion.id)
        .map(v => [v.id, record.entries.get(v.id)]);
      const groups = groupedSettings(entries);
      if (groups.length) panel.append(el('p', 'Значения из твоего профиля здесь не показываются.', 'fg-meta'));
      for (const group of groups) {
        const names = group.ids.map(id => versions.get(id).name);
        const heading = group.ids.length > 1 ? 'Общие настройки' : names[0];
        const section = el('section', null, 'fg-setting-group');
        if (!shownVersion) {
          section.append(el('h4', heading));
          if (group.ids.length > 1) section.append(el('p', names.join(' · '), 'fg-meta'));
        }
        section.append(settingsList(group.rows));
        panel.append(section);
      }
      for (const [id, m] of entries) {
        const v = versions.get(id), status = statusOf(record, v);
        let note;
        if (shownVersion && status === 'absent') note = 'Этого модуля нет в выбранной версии.';
        else if (shownVersion && status === 'unverified') note = 'Состав настроек для выбранной версии не подтверждён.';
        else if (m?.settingsStatus === 'unknown') note = 'Настройки не подтверждены.';
        else if (m && !m.settings.length) note = 'В каталоге нет подтверждённых отдельных настроек.';
        if (note) panel.append(el('p', shownVersion ? note : v.name + ': ' + note, 'fg-meta'));
      }
    }
    dom.detail.replaceChildren(nav, panel);
    const target = st.setting && panel.querySelector('[data-setting-target]');
    if (target) { revealSetting(target); return; }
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
    if (st.setting && dom.detail.querySelector('[data-setting-target]')) return;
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
