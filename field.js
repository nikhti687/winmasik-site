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
})();
