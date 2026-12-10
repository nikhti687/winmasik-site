(() => {
  'use strict';
  const page = document.body.dataset.page;
  const items = [...document.querySelectorAll('.field-nav [data-nav]')];
  for (const link of items) {
    if (link.dataset.nav === page) link.setAttribute('aria-current', 'page');
  }
  // Seasonal presentation only; keep it removable and avoid external requests.
  const winter = document.querySelector('[data-winter-toggle]');
  const starts = Date.parse('2026-12-10T00:00:00+05:00');
  const expires = Date.parse('2027-01-16T00:00:00+05:00');
  const now = Date.now();
  if (winter && now >= starts && now < expires) {
    const key = 'winmasik-field-winter-2026';
    let enabled = true;
    try { enabled = localStorage.getItem(key) !== 'off'; } catch { /* storage unavailable */ }
    const renderWinter = () => {
      document.documentElement.toggleAttribute('data-winter', enabled);
      winter.setAttribute('aria-pressed', String(enabled));
    };
    winter.hidden = false;
    renderWinter();
    winter.addEventListener('click', () => {
      enabled = !enabled; renderWinter();
      try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* storage unavailable */ }
    });
  }
  const install = [...document.querySelectorAll('[data-install-version]')];
  if (install.length) {
    const versions = install.map(section => section.dataset.installVersion);
    const requested = new URLSearchParams(location.search).get('version');
    const preferred = [requested, location.hash.slice(1)].find(value => versions.includes(value)) || 'full';
    for (const panel of install) panel.hidden = panel.dataset.installVersion !== preferred;
    document.querySelector(`[data-install-link="${preferred}"]`)?.setAttribute('aria-current','page');
    // Keep contextual links from the installation page on the selected version.
    const guideNav = items.find(item => item.dataset.nav === 'guide');
    if (guideNav) guideNav.href = 'guide.html?version=' + preferred;
    const hint = document.getElementById('voice-check');
    if (hint && location.hash === '#voice-check') hint.open = true;
  }
  const range = document.getElementById('field-range');
  const scene = document.querySelector('[data-comparison]');
  if (!range || !scene) return;
  range.closest('.field-range').hidden = false;
  function cut(value) {
    const pos = Math.max(0, Math.min(100, Math.round(Number(value))));
    range.value = String(pos);
    range.setAttribute('aria-valuetext', `Было: ${pos}%, стало: ${100 - pos}%`);
    scene.style.setProperty('--cut', pos + '%');
    scene.querySelector('.field-before-label').hidden = pos < 18;
    scene.querySelector('.field-after-label').hidden = pos > 82;
    scene.querySelector('.field-divider').hidden = pos === 0 || pos === 100;
  }
  range.addEventListener('input', () => cut(range.value));
  for (const button of document.querySelectorAll('[data-cut]')) button.addEventListener('click', () => cut(button.dataset.cut));
  let start;
  function position(event) {
    const rect = scene.getBoundingClientRect();
    cut((event.clientX - rect.left) / rect.width * 100);
  }
  scene.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    start={id:event.pointerId,x:event.clientX,y:event.clientY,dragging:false};
  });
  scene.addEventListener('pointermove', event => {
    if (!start || start.id !== event.pointerId) return;
    const dx=Math.abs(event.clientX-start.x),dy=Math.abs(event.clientY-start.y);
    if (!start.dragging && Math.max(dx,dy)<6) return;
    if (!start.dragging && dy>dx) { start=null; return; }
    if (!start.dragging) { start.dragging=true; scene.setPointerCapture(event.pointerId); }
    position(event);
  });
  scene.addEventListener('pointerup', event => {
    if (start?.id === event.pointerId) { position(event); start=null; }
  });
  scene.addEventListener('pointercancel', () => {start=null;});
  scene.addEventListener('pointerleave', () => {if (!start?.dragging) start=null;});
  cut(50);
})();
