const demo = document.querySelector('[data-demo]');
if (demo) {
  const tabs = [...demo.querySelectorAll('[role=tab]')];
  const widgets = [...demo.querySelectorAll('button[data-widget]')];
  const tones = [...demo.querySelectorAll('button[data-tone]')];

  function select(index, focus = false) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = i !== index;
    });
    if (focus) tabs[index].focus();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      const next = {ArrowLeft:(index-1+tabs.length)%tabs.length, ArrowRight:(index+1)%tabs.length,
        ArrowUp:(index-1+tabs.length)%tabs.length, ArrowDown:(index+1)%tabs.length, Home:0, End:tabs.length-1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next,true);
    });
  });
  if (['#hud-preview','#demo-hud'].includes(location.hash)) select(tabs.findIndex(tab => tab.id === 'tab-hud'));
  for (const button of tones) button.addEventListener('click', () => {
    demo.dataset.tone = button.dataset.tone;
    for (const other of tones) other.setAttribute('aria-pressed',String(other === button));
  });
  for (const button of widgets) button.addEventListener('click', () => {
    const enabled = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(enabled));
    document.querySelector('[data-preview-widget="' + button.dataset.widget + '"]').hidden = !enabled;
    const number = widgets.filter(item => item.getAttribute('aria-pressed') === 'true').length;
    document.getElementById('hud-status').textContent = 'В макете: ' + number + ' из 6 виджетов.';
  });
}
for (const button of document.querySelectorAll('button[data-speech]')) button.addEventListener('click', () => {
  const box = document.getElementById('voice-result');
  switch(button.dataset.speech) {
    case 'open':
      document.getElementById('speech-view').textContent = 'Меню WinMasikDLC';
      box.textContent = 'В макете открыто меню WinMasikDLC.';
      break;
    case 'coords':
      document.getElementById('voice-coords').hidden = false;
      box.textContent = 'Координаты показаны на игровом макете.';
      break;
    default:
      box.textContent = 'Команда не распознана. Настройки не изменились.';
  }
});

/* Only horizontal gestures move the divider. Native vertical scrolling stays available. */
function enableComparisonSurface(surface, setValue) {
  let start;
  const position = event => {
    const rect = surface.getBoundingClientRect();
    setValue(Math.max(0, Math.min(100, Math.round((event.clientX - rect.left) / rect.width * 100))));
  };
  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    start = {id:event.pointerId, x:event.clientX, y:event.clientY, dragging:false};
  });
  surface.addEventListener('pointermove', event => {
    if (!start || start.id !== event.pointerId) return;
    const dx = Math.abs(event.clientX - start.x), dy = Math.abs(event.clientY - start.y);
    if (!start.dragging && Math.max(dx,dy) < 6) return;
    if (!start.dragging && dy > dx) { start = null; return; }
    start.dragging = true;
    surface.setPointerCapture(event.pointerId);
    position(event);
  });
  surface.addEventListener('pointerup', event => {
    if (start?.id === event.pointerId) position(event);
    start = null;
  });
  surface.addEventListener('pointercancel', () => { start = null; });
  surface.addEventListener('pointerleave', () => { if (!start?.dragging) start = null; });
}
const heroRange = document.querySelector('#home-range');
if (heroRange) {
  const view = document.querySelector('.panorama');
  function cut(value) {
    heroRange.value = value;
    heroRange.setAttribute('aria-valuetext', 'До ' + value + '%, после ' + (100-value) + '%');
    view.style.setProperty('--cut', value + '%');
    view.querySelector('.left').hidden=Number(value)===0;
    view.querySelector('.right').hidden=Number(value)===100;
  }
  heroRange.addEventListener('input', () => cut(heroRange.value));
  for (const button of document.querySelectorAll('[data-cut]')) button.addEventListener('click', () => cut(button.dataset.cut));
  enableComparisonSurface(view,cut);
  cut(50);
}
if (location.hash === '#voice-check') {
  const trouble = document.querySelector('details#voice-check');
  if (trouble) trouble.open = true;
}
