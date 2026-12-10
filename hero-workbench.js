(() => {
  'use strict';
  const figure = document.querySelector('[data-workbench]');
  if (!figure) return;
  const tablist = figure.querySelector('[role="tablist"]');
  const tabs = [...tablist.querySelectorAll('[data-wm-edition]')];
  const panels = [...figure.querySelectorAll('[data-wm-panel]')];
  const count = figure.querySelector('.wm-workbench-stamp span');
  if (tabs.length < 2 || tabs.length !== panels.length) return;
  for (const panel of panels) {
    const tab = tabs.find(item => item.getAttribute('aria-controls') === panel.id);
    if (!tab) return;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
  }
  function show(index, focus = false) {
    const key = tabs[index].dataset.wmEdition;
    figure.dataset.edition = key;
    count.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(tabs.length).padStart(2, '0');
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    panels.forEach(panel => { panel.hidden = panel.dataset.wmPanel !== key; });
    if (focus) tabs[index].focus();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => show(index));
    tab.addEventListener('keydown', event => {
      let next;
      switch (event.key) {
        case 'ArrowRight': next = (index + 1) % tabs.length; break;
        case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      show(next, true);
    });
  });
  show(0);
  tablist.hidden = false;
})();
