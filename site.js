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
      box.textContent = 'Меню открыто: выбрана вкладка «Графика».';
      break;
    case 'coords':
      document.getElementById('voice-coords').hidden = false;
      box.textContent = 'Координаты показаны на игровом макете.';
      break;
    default:
      box.textContent = 'Команда не распознана. Настройки не изменились.';
  }
});
