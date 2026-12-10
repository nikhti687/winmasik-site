(() => {
    'use strict';
    const demo = document.querySelector('[data-interface-demo]');
    if (!demo) return;

    const tabs = [...demo.querySelectorAll('[role="tab"]')];
    const widgets = [...demo.querySelectorAll('button[data-widget]')];
    const status = demo.querySelector('#hud-status');
    const paletteLabel = demo.querySelector('[data-palette-label]');
    const palettes = {amber: 'Янтарь', jade: 'Нефрит', plum: 'Слива'};

    function selectTab(index, focus = false) {
        tabs.forEach((tab, current) => {
            const active = index === current;
            tab.setAttribute('aria-selected', String(active));
            tab.tabIndex = active ? 0 : -1;
            document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
        });
        if (focus) tabs[index].focus();
    }
    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => selectTab(index));
        tab.addEventListener('keydown', event => {
            const next = {
                ArrowLeft: (index + tabs.length - 1) % tabs.length,
                ArrowRight: (index + 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1
            }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            selectTab(next, true);
        });
    });

    for (const button of widgets) {
        const card = demo.querySelector('[data-preview-widget="' + button.dataset.widget + '"]');
        if (!card) continue;
        button.addEventListener('click', () => {
            const active = button.getAttribute('aria-pressed') !== 'true';
            button.setAttribute('aria-pressed', String(active));
            card.hidden = !active;
            const count = widgets.filter(item => item.getAttribute('aria-pressed') === 'true').length;
            status.textContent = 'В макете: ' + count + ' из ' + widgets.length + ' виджетов.';
        });
    }

    function renderPalette() {
        const active = demo.querySelector('input[name="interface-palette"]:checked');
        if (!active || !Object.hasOwn(palettes, active.value)) return;
        demo.dataset.palette = active.value;
        paletteLabel.textContent = palettes[active.value];
    }
    const group = demo.querySelector('.palette-group');
    group.addEventListener('change', renderPalette);
    // Keep controls and illustration in sync when a browser restores radio form state.
    window.addEventListener('pageshow', renderPalette);
    renderPalette();
})();
