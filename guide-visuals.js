(function(){
'use strict';
const known=new Set(['CustomAmbience','Fog','Zoom','Crosshair','FullBright','Shaders','Hud','HudEditor','Waypoints','Particles','DamageParticles','JumpEffect','HitFX','Aspect','GraphicsPresets','Palette']);
const scenes={
  AntiBlind:['blind','Ослабление экранного эффекта показано затемнением; игровой статус не снимается.'],
  LogoffSpot:['logoff','Пример отметки последнего наблюдаемого места.'],
  AutoF5:['perspective','Пример локальной смены перспективы при открытии окна.'],
  Rotations:['rotation','Схематичное направление модели показано стрелкой на экране.'],
  Trajectories:['trajectory','Пунктирная линия показывает примерный прогноз видимого снаряда, не гарантируя результат.'],
  CrystalView:['crystal','Цвет и оформление модели показаны условно; свойства кристалла не меняются.'],
  ProtectionZones:['zone','Линии иллюстрируют сведения, показанные клиентом. Фактические права определяет сервер.'],
  Notebot:['music','Ноты показывают пример музыкального события; звука в справке нет.'],
  SkinDerp:['skin','Изменённый внешний слой показан в одном статичном кадре.'],
  ElytraSwap:['elytra','Показана смена предмета между двумя доступными предметами в одном слоте.'],
  Replenish:['replenish','На схеме меняется число предметов в панели, не общий запас.'],
  ItemScroller:['items','Отмечены два слота одного инвентаря, между которыми перемещается предмет.'],
  Animations:['hands','Анимация меняет движение руки, но не результат действия.'],
  BetterInventory:['inventory','Меняется оформление окна, а не содержимое ячеек.'],
  BlockOutline:['outline','Контур выделяет границу блока под прицелом.'],
  Breadcrumbs:['trail','На земле появляется уже пройденный след.'],
  ClickGui:['menu','В игровом меню можно найти модуль и открыть его карточку.'],
  FreeCam:['camera','Пунктирная линия показывает смещение обзора отдельно от игрока.'],
  SmoothCamera:['smooth','Условные точки показывают, как выглядит сглаживание движения камеры.'],
  FreeLook:['look','Направление взгляда меняется независимо от движения.'],
  Hats:['hat','Аксессуар рисуется поверх головы персонажа.'],
  ItemTags:['tags','Названия появляются рядом с видимыми предметами.'],
  MobOwners:['owner','У приручённого существа показывается подпись владельца, когда данные доступны.'],
  Nametags:['names','Оформление имени меняется над видимым персонажем.'],
  CombineMobs:['stack','Одинаковые существа представлены объединённой подписью.'],
  QuickPerspectiveSwap:['perspective','Сравнение первого и третьего лица в одной сцене.'],
  NoBob:['bob','Схематичное движение кадра при ходьбе: покачивание и стабилизация.'],
  NoFov:['fov','Игровое поле зрения больше не меняется вместе с движением.'],
  NoHurtCam:['hurt','Кадр остаётся ровнее во время получения урона.'],
  NoSwing:['swing','Скрывается движение руки, а не само действие.'],
  TNTTimer:['tnt','Пример локальной подписи для видимого динамита; числа условные.'],
  Debug:['debug','Дополнительные показатели показаны на условной панели.'],
  SkinChanger:['skin','Пример локального изменения облика; это не подтверждает, что его увидят другие.'],
  BetterChat:['chat','Меняется локальное оформление чата.'],
  BetterTab:['tab','Меняется представление списка игроков.'],
  NameProtect:['privacy','На иллюстрации открытое имя заменено нейтральной подписью.'],
  TextFieldProtect:['redact','Пример скрытия точного текста в поле на экране.'],
  Notifier:['notice','Уведомление показано условно: его текст зависит от выбранного события.'],
  WinMasikVoice:['voice','Показано ожидание и распознавание команды; микрофон сайта не используется.'],
  Profiles:['profiles','Предпросмотр разных раскладок интерфейса.'],
  Keybinds:['keys','Пример назначенной клавиши; конкретное сочетание задаётся в игре.'],
  MenuMotion:['motion','Наложение показывает два момента появления меню; это не видео.'],
};
const quiet=new Set(['AntiBot','AntiCheatDetect','AntiExploit','AntiStaff','PacketLogger','FlagCheck','DebugRecorder','TargetLock','NoClip','Scaffold','PacketMine','NameCollector','AutoAccount','ESP','BlockESP','HoleESP','ItemESP','StorageESP','ProphuntESP','VoidESP','XRay','TrueSight','Chams','ItemChams','Tracers','Radar','BedPlates','SilentHotbar']);
const family={
 Render:{label:'Изображение и экран',tone:'#89dcbd',icon:'M3 12c4-7 14-7 18 0-4 7-14 7-18 0Zm9-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'},
 Tools:{label:'Инструменты интерфейса',tone:'#a9e3d8',icon:'M4 5h16M4 12h16M4 19h16M9 2v6m6 1v6m-5 1v6'},
 Movement:{label:'Движение персонажа',tone:'#8dbdf2',icon:'M2 16h9l-3 5m5-16h7l-4 6m-11 0h8l6 7h3'},
 Player:{label:'Действия игрока',tone:'#c7afe8',icon:'M8 8a4 4 0 1 0 8 0 4 4 0 0 0-8 0Zm-5 13c0-7 18-7 18 0'},
 World:{label:'Взаимодействие с миром',tone:'#efc981',icon:'m3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10'},
 Misc:{label:'Прочие функции',tone:'#97d1e4',icon:'M3 4h18v13H9l-6 4Zm4 5h10m-10 4h7'},
 Fun:{label:'Игровые эффекты',tone:'#e8a9c2',icon:'m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z'},
 Combat:{label:'Боевые механики',tone:'#e1b5b4',icon:'m12 3 8 4v5c0 4-4 8-8 9-4-1-8-5-8-9V7Z'},
 Exploit:{label:'Особые механики',tone:'#c0b9da',icon:'M12 3 2 21h20ZM12 10v5m0 2v1'}
};
const kind=r=>quiet.has(r[0])||r[2]==='Exploit'||r[2]==='Combat'?'neutral':known.has(r[0])||Object.hasOwn(scenes,r[0])?'scene':'diagram';
window.WM_GUIDE_VISUAL_KIND=kind;
window.WM_GUIDE_VISUAL_HINT=r=>kind(r)==='neutral'?'Схема состояния. Игровое поведение этой функции не воспроизводится.':scenes[r[0]]?.[1]||'';
function el(tag,cl,txt){const n=document.createElement(tag);if(cl)n.className=cl;if(txt!==undefined)n.textContent=txt;return n}
function box(cl,title,...lines){const d=el('div','wmv-box '+cl);if(title)d.append(el('strong','',title));for(const l of lines)d.append(el('span','',l));return d}
function drawn(svg,cls,shape,showBox='0 0 100 56'){
 const e=document.createElementNS('http://www.w3.org/2000/svg','svg');
 e.setAttribute('class',cls);e.setAttribute('viewBox',showBox);
 e.setAttribute('aria-hidden','true');
 e.innerHTML=shape;svg.append(e);return e;
}
const player=(x,y,jacket='#6cd6af')=>`<g transform="translate(${x} ${y})"><path fill="#876d64" d="M-4-11h8v8h-8z"/><path fill="${jacket}" d="M-6-3h12v10H-6z"/><path fill="#344c66" d="M-5 7h4v8h-4zm6 0h4v8H1z"/></g>`;
const hand=(rotation=0)=>`<path transform="rotate(${rotation} 73 47)" d="M64 46 73 35 81 39 85 48 93 55H70Z" fill="#896978" stroke="#e0b298" stroke-width=".6"/><path d="M78 48h11v8h-11Z" fill="#517a75"/>`;
function drawScene(layer,k,a){
 const svg=(path,cl='wmv-symbol')=>drawn(layer,cl,path);
 switch(k){
 case 'outline':svg('<path d="m39 24 11-5 11 5v11l-11 5-11-5Z" fill="#66846b" stroke="#224746"/><path d="m39 24 11 5 11-5m-11 5v11" fill="none" stroke="#324f51"/>'+(a?'<path d="m39 24 11-5 11 5v11l-11 5-11-5Zm0 0 11 5 11-5m-11 5v11" fill="none" stroke="#ffdf91" stroke-width=".7"/>':''));break;
 case 'trail':svg((a?'<path d="M22 51c18-1 35-6 40-12 5-5 1-7-10-10" fill="none" stroke="#fcdc8a" stroke-dasharray="1.2 1.65" stroke-width=".75"/>':'')+player(52,26));break;
 case 'hat':case 'skin':case 'perspective':case 'tags':case 'owner':case 'names':case 'stack':case 'tnt':{
  if(k==='tnt'){svg('<path d="m55 29 9-4 9 4v8l-9 4-9-4Z" fill="#d2695f" stroke="#583f51"/><path d="m55 29 9 4 9-4m-9 4v8" fill="none" stroke="#fde19c"/>');}
  else if(k==='tags'){svg('<path d="m58 37 6-5 4 4-6 6Z" fill="#87e2bc" stroke="#223b45"/>');}
  else if(k==='owner'){svg('<path d="M58 34h10v5h-10zm8-4h5v5h-5zM58 38h2v4h-2zm7 0h2v4h-2z" fill="#c6a792"/><path d="M66 33h4v1h-4" stroke="#df735a"/>');}
  else{svg((k==='perspective'&&!a?hand(0):player(61,30,k==='skin'&&a?'#e8b279':'#6cd6af'))+(k==='hat'&&a?'<path d="M55 19h12v1.8H55zm2-3h8v4h-8z" fill="#f3bd72"/>':'')+(k==='stack'&&!a?player(46,27)+player(73,28):''));}
  const text={tags:'Предмет',owner:'Владелец: Алекс',names:'Алекс',stack:'Одинаковые ×3',tnt:'До взрыва: 3,2 с'};
  if(a&&text[k])layer.append(box('wmv-tag','',text[k]));break;
 }
 case 'blind':{
  if(!a)svg('<path d="M0 0h100v56H0Z" fill="#121822" opacity=".8"/>');
  break;
 }
 case 'logoff':if(a)layer.append(box('wmv-tag','','◆ Последнее место'));break;
 case 'rotation':if(a)svg(player(57,30)+'<path d="M57 28 70 21l-6-1m6 1-3 5" fill="none" stroke="#96ecbb" stroke-width=".8"/>');else svg(player(57,30));break;
 case 'trajectory':if(a)svg('<path d="M17 49Q52 4 82 40" fill="none" stroke="#9df2c5" stroke-width=".72" stroke-dasharray="1.3 1"/><circle cx="82" cy="40" r="2" fill="none" stroke="#f8cb6a"/>');break;
 case 'crystal':svg(`<path d="m60 19 8 10-8 9-8-9z" fill="${a?'#8be2c4':'#c6a9dc'}" opacity=".84"/><path d="m60 19 4 10-4 9-4-9zm-8 10h16" fill="none" stroke="#efefe9" stroke-width=".48"/>`);break;
 case 'zone':svg((a?'<path d="m37 39 20-10 24 11-22 12Z" fill="#63d2b236" stroke="#8dedc3" stroke-width=".65" stroke-dasharray="1.5 1"/>':'')+'<path d="m54 36 4-2 4 2v3l-4 2-4-2Z" fill="#cfaa6c" stroke="#64483d"/>');break;
 case 'music':svg('<path d="M56 34h12v10H56Z" fill="#916c51" stroke="#cead83"/>'+(a?'<path d="M61 25v6m0-6 7-2v6m-7 2c-4-2-5 3 0 1m7-3c-4-2-5 3 0 1" fill="none" stroke="#ffe096" stroke-width=".8"/>':''));break;
 case 'elytra':case 'replenish':case 'items':{
  const labels={elytra:['Нагрудный слот: броня','Нагрудный слот: элитры'],replenish:['Быстрый слот: 2 шт.','Быстрый слот: 32 шт.'],items:['Группа слотов А','Группа слотов Б']};
  const b=box('wmv-tool',a?labels[k][1]:labels[k][0]);
  const slots=el('div','wmv-inventory');
  for(let i=0;i<4;i++)slots.append(el('i','',i===(a&&k==='items'?3:1)?(k==='elytra'?(a?'◇':'▣'):'◆'):''));
  b.append(slots);layer.append(b);break;
 }
 case 'hands':case 'swing':svg(hand(k==='hands'?(a?-19:0):(a?0:-17)));break;
 case 'camera':case 'look':case 'fov':case 'smooth':case 'bob':case 'hurt':{
  const path={
   camera:a?'M24 37Q37 17 68 18':'M24 37h30',
   look:a?'M24 37Q49 39 70 21':'M24 37h30',
   fov:a?'M33 17 25 29l8 13m34-25 8 12-8 13':'M39 17 31 29l8 13m22-25 8 12-8 13',
   smooth:a?'M20 33 C32 12 56 41 80 20':'M20 33 37 19 53 33 80 20',
   bob:a?'M20 32H80':'M20 32q7-12 15 0t15 0 15 0 15 0',
   hurt:a?'M25 14h50v30H25z':'M23 18 72 10l5 30-49 8Z'
  }[k];
  svg(`<path d="${path}" fill="none" stroke="${a?'#92edc3':'#f0ca82'}" stroke-width=".75" stroke-linecap="round" stroke-dasharray="1.3 1"/>`);
  if(k==='look'||k==='camera')svg(player(24,37),'wmv-symbol');
  break;
 }
 case 'inventory': {
  const panel=box('wmv-panel',a?'Снаряжение':'Инвентарь');
  const grid=el('div','wmv-inventory');
  for(let i=0;i<12;i++)grid.append(el('i','',({1:'◆',4:'◇',8:'▤',10:'◈'})[i]||''));
  panel.append(grid);layer.append(panel);break;
 }
 default:{
  const lines={
   menu:a?['▦ Категории','⌕ Поиск','◇ Карточка модуля']:[],
   motion:['Настройки','▦ Модули','⌕ Быстрый поиск'],
   debug:a?['FPS · 120','Координаты · 129 / 64 / −72']:[],
   chat:a?['◈ Локальные сообщения','Алекс: привет!']:['Алекс: привет!'],
   tab:a?['◈ Игроки мира','● Алекс     ● Стив']:['Алекс     Стив'],
   privacy:[a?'Игрок: [скрыто]':'Игрок: Алекс'],
   redact:[a?'Поле: ••••••••':'Поле: пример'],
   notice:a?['✓ Уведомление на экране']:[],
   voice:[a?'◉ Распознавание команды':'○ Микрофон не активен',a?'Команда: «Открой меню»':'Удержание F8'],
   profiles:[a?'Янтарный профиль':'Оформление по умолчанию',a?'Виджеты справа':'Виджеты слева'],
   keys:[a?'Открыть меню: Shift':'Открыть меню: не назначено']
  }[k];
  if(lines?.length){
   const b=box('wmv-panel '+(!a&&k==='motion'?'wmv-motion-old':'')+(a&&k==='profiles'?' wmv-panel-gold':''),'',...lines);
   layer.append(b);
  }
 }
 }
}
function diagram(layer,r,after,mode){
 const g=family[r[2]]||family.Misc;
 layer.classList.add('wmv-schema');layer.dataset.side=after?'after':'before';layer.style.setProperty('--wmv-tone',g.tone);
 const track=el('div','wmv-tracks');drawn(track,'wmv-track','<path d="M0 39h21l8-10h17l8 10h46M0 48h100M50 0v7m30 7v9m-61-9v9" fill="none" stroke="currentColor" stroke-width=".45" stroke-dasharray="2 1"/><circle cx="21" cy="39" r="2" fill="currentColor"/><circle cx="80" cy="39" r="2" fill="currentColor"/>');layer.append(track);
 const badge=el('div','wmv-emblem');
 drawn(badge,'wmv-icon',`<path d="${g.icon}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`,'0 0 24 24');
 const caption=el('div','wmv-schema-label');
 caption.append(el('small','',g.label),el('b','',r[1]),el('span','wmv-status',after?(mode==='neutral'?'Включён · схема':'Функция включена'):'Функция выключена'));
 layer.append(badge,caption);
}
function enrichExisting(layer,id,a){
 if(id==='Hud'||id==='HudEditor'){
  if(a){layer.append(box('wmv-hud-left','FPS','120 кадров/с'),box('wmv-hud-right','Координаты','X 128 · Y 64 · Z −96'));}
 }else if(id==='Waypoints'){
  if(a)layer.append(box('wmv-tag','','◆ Дом · 64 м'));
 }else if(id==='Palette'){
  layer.append(box('wmv-panel '+(a?'wmv-panel-gold':''),a?'Тема «Янтарь»':'Нейтральная тема','◇ Настройки','▦ Виджеты'));
 }else if(id==='GraphicsPresets'){
  layer.append(box('wmv-tool',a?'Пресет графики':'Исходные настройки',a?'Дальность: пример':'Графика по умолчанию'));
 }
}
window.WM_GUIDE_VISUALS=(art,row,shot,after)=>{
 const overlay=shot.querySelector('.overlay');
 if(!overlay)return false;
 const mode=kind(row);
 shot.dataset.art=art;
 shot.dataset.wmv=mode;
 shot.classList.remove('diagram');
 overlay.replaceChildren();
 const layer=el('div','wmv-layer');overlay.append(layer);
 if(mode!=='scene'){diagram(layer,row,after,mode);return true;}
 if(known.has(row[0]))enrichExisting(layer,row[0],after);
 else drawScene(layer,scenes[row[0]][0],after);
 return true;
};
}());
