'use strict';
(() => {
  const {entries, toolFields, labels, types, options} = window.WM_BUILD;
  const local = key => labels[key] ?? key;
  function showValue(value) {
    if (value === undefined) return '';
    if (value === null) return 'не выбран';
    if (typeof value === 'boolean') return value ? 'Вкл' : 'Выкл';
    if (Array.isArray(value)) return value.length ? value.map(showValue).join(', ') : 'пустой список';
    if (typeof value === 'object') {
      if ('from' in value && 'to' in value) return showValue(value.from)+' … '+showValue(value.to);
      return Object.entries(value).map(([k,v])=>k+' = '+showValue(v)).join(', ');
    }
    if (typeof value === 'string') return options[value] && options[value]!==value ? options[value]+' ('+value+')' : value || 'пустая строка';
    return String(value);
  }
  function field(row) {
    const key=row.p.at(-1), title=row.ru===key ? key : row.ru+' ('+key+')';
    const detail=[types[row.t]];
    if(row.help)detail.push(row.help);
    if(row.range)detail.push('Границы '+showValue(row.range));
    if(row.step!==undefined)detail.push('Шаг редактора '+row.step);
    if(row.unit)detail.push('Единица '+row.unit);
    if(row.choices)detail.push('Варианты '+row.choices.map(showValue).join(', '));
    if(row.when)detail.push('Ветка режима: '+row.when.join(', '));
    if(!row.edit)detail.push('В этой версии инспектор показывает ветку только для чтения');
    const group=row.p.slice(0,-1).map(local).join(' → ');
    return [title,detail.join('. '),showValue(row.v),group];
  }
  const settings=Object.fromEntries(Object.entries(entries).filter(([,e])=>e.settings).map(([k,e])=>[k,e.settings.map(field)]));
  Object.assign(settings,toolFields);
  settings.Fog=entries.CustomAmbience.settings.filter(r=>r.p[0]==='Fog').map(field);
  window.WM_GUIDE_SETTINGS=settings;
})();
