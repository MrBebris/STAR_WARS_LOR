/* ============================================================
   ЗВУКОВОЙ ДВИЖОК (Web Audio API)
   ============================================================ */
const SoundEngine = (() => {
  let ctx = null;
  function getCtx() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  function noiseBuffer(duration) {
    const c = getCtx(); if (!c) return null;
    const buffer = c.createBuffer(1, c.sampleRate * duration, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  };
  const sounds = {
    hover() {
      const c = getCtx(); if (!c) return;
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'triangle'; o.frequency.value = 1200;
      g.gain.setValueAtTime(0.05, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.06);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.06);
    },
    click() {
      const c = getCtx(); if (!c) return;
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(600, c.currentTime); o.frequency.exponentialRampToValueAtTime(200, c.currentTime + 0.08);
      g.gain.setValueAtTime(0.08, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.09);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.09);
    },
    lightsaber() {
      const c = getCtx(); if (!c) return;
      const t = c.currentTime; const o = c.createOscillator(); const g = c.createGain(); const filter = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(400, t); o.frequency.exponentialRampToValueAtTime(80, t + 0.4);
      filter.type = 'lowpass'; filter.frequency.value = 800;
      g.gain.setValueAtTime(0.12, t); g.gain.linearRampToValueAtTime(0.15, t + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(filter); filter.connect(g); g.connect(c.destination); o.start(); o.stop(t + 0.5);
    },
    blaster() {
      const c = getCtx(); if (!c) return;
      const t = c.currentTime; const src = c.createBufferSource(); src.buffer = noiseBuffer(0.2);
      const filter = c.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.setValueAtTime(2000, t); filter.frequency.exponentialRampToValueAtTime(200, t + 0.15); filter.Q.value = 5;
      const g = c.createGain(); g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      src.connect(filter); filter.connect(g); g.connect(c.destination); src.start(t); src.stop(t + 0.2);
    },
    force() {
      const c = getCtx(); if (!c) return;
      const t = c.currentTime; const o = c.createOscillator(); const g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(60, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.6);
      g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(t + 0.7);
    },
    hyperdrive() {
      const c = getCtx(); if (!c) return;
      const t = c.currentTime; const o = c.createOscillator(); const g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(80, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.5);
      g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(t + 0.55);
    },
    error() {
      const c = getCtx(); if (!c) return;
      const t = c.currentTime; const o = c.createOscillator(); const g = c.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(300, t); o.frequency.setValueAtTime(150, t + 0.1);
      g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(t + 0.2);
    }
  };
  return { play(name) { try { if (sounds[name]) sounds[name](); } catch (e) {} }, unlock() { getCtx(); } };
})();

  document.addEventListener('click', () => SoundEngine.unlock(), { once: true });

/* ============================================================
   БАЗА ДАННЫХ
   ============================================================ */

 const CATEGORIES = {
  lore: {
    title: 'ОСНОВНОЙ ЛОР', icon: 'fa-book-open', desc: 'Эпохи, войны, ордена и ключевые события.',
    subs: ['Эпохи', 'Войны', 'Ордена', 'События'],
    entries: [
      { n: 'До Республики', b: 'legends', d: 'Древнейший период, эра Раката и становление цивилизаций.', r: ['Эра Раката'] },
      { n: 'Эра Раката', b: 'legends', d: 'Правление расы Раката, использовавшей тёмную сторону.', r: ['Звёздная кузница', 'Раката'] },
      { n: 'Старая Республика', b: 'legends', d: 'Эпоха до возвышения Галактической Республики (KOTOR).', r: ['Дарт Реван', 'Дарт Малак'] },
      { n: 'Высокая Республика', b: 'canon', d: 'Золотой век джедаев, за 200 лет до «Скрытой угрозы».', r: ['Орден джедаев'] },
      { n: 'Падение джедаев', b: 'canon', d: 'Период Войн клонов и Великого истребления.', r: ['Приказ 66'] },
      { n: 'Правление Империи', b: 'canon', d: 'Эра Галактической Империи от провозглашения до Эндора.', r: ['Палпатин', 'Галактическая Империя'] },
      { n: 'Эра Восстания', b: 'canon', d: 'Галактическая гражданская война.', r: ['Альянс повстанцев', 'Битва при Явине'] },
      { n: 'Новая Республика', b: 'canon', d: 'Период после Эндора.', r: ['Мон Мотма'] },
      { n: 'Возвышение Первого Ордена', b: 'canon', d: 'Эра сиквелов.', r: ['Первый Орден', 'Кайло Рен'] },
      { n: 'Войны клонов', b: 'canon', d: 'Конфликт Республики и КНС (22–19 BBY).', r: ['Битва при Джеонезисе', 'КНС'] },
      { n: 'Галактическая гражданская война', b: 'canon', d: 'Противостояние Альянса и Империи (0–5 ABY).', r: ['Битва при Эндоре'] },
      { n: 'Великая война гиперпространства', b: 'legends', d: 'Древний конфликт (~5000 BBY).', r: ['Нага Садоу'] },
      { n: 'Мандалорские войны', b: 'legends', d: 'Серия конфликтов с Мандалором.', r: ['Мандалор'] },
      { n: 'Война ситхов', b: 'legends', d: 'Конфликт Братства Тьмы и Республики.', r: ['Дарт Реван'] },
      { n: 'Юужань-вонгская война', b: 'legends', d: 'Вторжение чужаков (25–29 ABY).', r: ['Юужань-вонги'] },
      { n: 'Орден джедаев', b: 'canon', d: 'Хранители мира, владеющие Силой.', r: ['Йода', 'Храм джедаев на Корусанте'] },
      { n: 'Орден ситхов', b: 'canon', d: 'Тёмный орден, использующий Силу для власти.', r: ['Дарт Бэйн', 'Правило двух'] },
      { n: 'Правило двух', b: 'canon', d: 'Всегда только учитель и ученик.', r: ['Дарт Бэйн'] },
      { n: 'Приказ 66', b: 'canon', d: 'Секретный приказ о ликвидации джедаев.', r: ['Палпатин'] },
      { n: 'Битва при Явине', b: 'canon', d: 'Уничтожение первой Звезды Смерти (0 BBY).', r: ['Звезда Смерти', 'Люк Скайуокер'] },
      { n: 'Битва при Эндоре', b: 'canon', d: 'Гибель Императора (4 ABY).', r: ['Звезда Смерти II', 'Палпатин'] },
      { n: 'Уничтожение Альдераана', b: 'canon', d: 'Демонстрация силы Звезды Смерти.', r: ['Альдераан'] },
      { n: 'Дуэль на Мустафаре', b: 'canon', d: 'Энакин против Оби-Вана.', r: ['Мустафар', 'Дарт Вейдер'] },
      { n: 'Дуэль на Набу', b: 'canon', d: 'Квай-Гон и Оби-Ван против Мола.', r: ['Набу', 'Дарт Мол'] },
      { n: 'Резня в Храме', b: 'canon', d: 'Атака Энакина на Храм джедаев.', r: ['Дарт Вейдер'] },
      { n: 'Битва при Скарифе', b: 'canon', d: 'Кража чертежей Звезды Смерти.', r: ['Скариф'] },
      { n: 'Битва при Хоте', b: 'canon', d: 'Поражение повстанцев.', r: ['Хот'] },
      { n: 'Битва при Джеонезисе', b: 'canon', d: 'Первое сражение Войн клонов.', r: ['Джеонозис'] }
    ]
  },
   characters: {
    title: 'ПЕРСОНАЖИ', icon: 'fa-users', desc: 'Джедаи, ситхи, охотники, дроиды.',
    subs: ['Джедаи', 'Ситхи', 'Охотники', 'Дроиды', 'Клоны', 'Легенды'],
    entries: [
      { n: 'Люк Скайуокер', t: 'people', i: '1', b: 'canon', d: 'Сын Энакина, восстановил Орден.', r: ['Татуин', 'Оби-Ван Кеноби'] },
      { n: 'Оби-Ван Кеноби', t: 'people', i: '10', b: 'canon', d: 'Наставник Энакина и Люка.', r: ['Дуэль на Мустафаре'] },
      { n: 'Йода', t: 'people', i: '20', b: 'canon', d: 'Гранд-мастер Ордена.', r: ['Дагоба', 'Орден джедаев'] },
      { n: 'Мейс Винду', t: 'people', i: '24', b: 'canon', d: 'Мастер Вейлока.', r: ['Палпатин'] },
      { n: 'Квай-Гон Джинн', t: 'people', i: '32', b: 'canon', d: 'Нашёл Энакина на Татуине.', r: ['Татуин', 'Дарт Мол'] },
      { n: 'Асока Тано', b: 'canon', d: 'Падаван Энакина.', r: ['Войны клонов', 'Капитан Рекс'] },
      { n: 'Эзра Бриджер', b: 'canon', d: 'Джедай с Лотала.', r: ['Лотал', 'Храм на Лотале'] },
      { n: 'Кэнан Джаррус', b: 'canon', d: 'Выживший джедай.', r: ['Приказ 66'] },
      { n: 'Энакин Скайуокер', t: 'people', i: '11', b: 'canon', d: 'Избранный.', r: ['Дарт Вейдер'] },
      { n: 'Дарт Вейдер', t: 'people', i: '4', b: 'canon', d: 'Тёмный лорд ситхов.', r: ['Дуэль на Мустафаре', 'Палпатин'] },
      { n: 'Палпатин', t: 'people', i: '21', b: 'canon', d: 'Дарт Сидиус, Император.', r: ['Приказ 66', 'Галактическая Империя'] },
      { n: 'Дарт Мол', t: 'people', i: '44', b: 'canon', d: 'Забрак-ситх.', r: ['Квай-Гон Джинн', 'Мандалор'] },
      { n: 'Дарт Тиранус', t: 'people', i: '45', b: 'canon', d: 'Граф Дуку.', r: ['Джеонозис', 'КНС'] },
      { n: 'Дарт Плэгас', b: 'canon', d: 'Учитель Палпатина.', r: ['Палпатин'] },
      { n: 'Дарт Бэйн', b: 'canon', d: 'Создатель Правила двух.', r: ['Правило двух'] },
      { n: 'Кайло Рен', t: 'people', i: '52', b: 'canon', d: 'Бен Соло.', r: ['Хан Соло', 'Первый Орден'] },
      { n: 'Сноук', b: 'canon', d: 'Верховный лидер.', r: ['Первый Орден'] },
      { n: 'Дарт Реван', b: 'legends', d: 'Герой KOTOR.', r: ['Старая Республика', 'Звёздная кузница'] },
      { n: 'Дарт Малак', b: 'legends', d: 'Ситх, вторгшийся в Республику.', r: ['Дарт Реван'] },
      { n: 'Дарт Нихилус', b: 'legends', d: 'Пожиратель миров.', r: ['Дарт Трейя'] },
      { n: 'Дарт Трейя', b: 'legends', d: 'Ситх-леди, наставница Изгнанницы.', r: ['Дарт Нихилус'] },
      { n: 'Нага Садоу', b: 'legends', d: 'Первый великий ситх.', r: ['Великая война гиперпространства'] },
      { n: 'Вишейт', b: 'legends', d: 'Император ситхов.', r: ['Холодная война'] },
      { n: 'Боба Фетт', t: 'people', i: '22', b: 'canon', d: 'Клон Джанго.', r: ['Джанго Фетт', 'Камино'] },
      { n: 'Джанго Фетт', t: 'people', i: '46', b: 'canon', d: 'Донор клонов.', r: ['Камино'] },
      { n: 'Дин Джарин', b: 'canon', d: 'Мандалорец.', r: ['Мандалор', 'Грогу'] },
      { n: 'Грогу', b: 'canon', d: 'Малыш-джедай.', r: ['Дин Джарин'] },
      { n: 'Хан Соло', t: 'people', i: '14', b: 'canon', d: 'Контрабандист.', r: ['Тысячелетний сокол', 'Кореллия'] },
      { n: 'Лея Органа', t: 'people', i: '5', b: 'canon', d: 'Принцесса Альдераана.', r: ['Альдераан', 'Хан Соло'] },
      { n: 'Падме Амидала', t: 'people', i: '35', b: 'canon', d: 'Королева Набу.', r: ['Набу'] },
      { n: 'Мон Мотма', t: 'people', i: '47', b: 'canon', d: 'Канцлер Новой Республики.', r: ['Новая Республика'] },
      { n: 'Адмирал Акбар', t: 'people', i: '48', b: 'canon', d: 'Адмирал Альянса.', r: ['Мон-Кала'] },
      { n: 'Гранд-адмирал Траун', b: 'legends', d: 'Гениальный стратег.', r: ['Галактическая Империя'] },
      { n: 'Рей', t: 'people', i: '51', b: 'canon', d: 'Последняя джедай.', r: ['Палпатин'] },
      { n: 'Финн', t: 'people', i: '53', b: 'canon', d: 'Бывший штурмовик.', r: ['Первый Орден'] },
      { n: 'По Дэмерон', t: 'people', i: '50', b: 'canon', d: 'Пилот Сопротивления.', r: ['Сопротивление'] },
      { n: 'Джабба Хатт', t: 'people', i: '16', b: 'canon', d: 'Криминальный лорд.', r: ['Татуин'] },
      { n: 'R2-D2', t: 'people', i: '3', b: 'canon', d: 'Астромех.', r: ['C-3PO'] },
      { n: 'C-3PO', t: 'people', i: '2', b: 'canon', d: 'Протокольный дроид.', r: ['R2-D2'] },
      { n: 'BB-8', t: 'people', i: '49', b: 'canon', d: 'Астромех По.', r: ['По Дэмерон'] },
      { n: 'IG-11', b: 'canon', d: 'Дроид-охотник.', r: ['Дин Джарин'] },
      { n: 'HK-47', b: 'legends', d: 'Дроид-убийца.', r: ['Дарт Реван'] },
      { n: 'Капитан Рекс', b: 'canon', d: 'Клон-капитан.', r: ['Войны клонов'] },
      { n: 'Генерал Гривус', t: 'people', i: '102', b: 'canon', d: 'Киборг-генерал.', r: ['Войны клонов'] },
      { n: 'Джа-Джа Бинкс', t: 'people', i: '106', b: 'canon', d: 'Гунган.', r: ['Набу'] },
      { n: 'Бо-Катан Крайз', b: 'canon', d: 'Мандалорская правительница.', r: ['Мандалор'] },
      { n: 'Чубакка', t: 'people', i: '15', b: 'canon', d: 'Вуки, верный друг Хана.', r: ['Кашиик', 'Хан Соло'] }
    ]
  },
  tech: {
    title: 'ТЕХНОЛОГИИ', icon: 'fa-microchip', desc: 'Оружие, корабли, супероружие.',
    subs: ['Оружие', 'Корабли', 'Супероружие', 'Дроиды'],
    entries: [
      { n: 'Световой меч', b: 'canon', d: 'Оружие джедаев.', r: ['Илум'] },
      { n: 'Дарксабер', b: 'canon', d: 'Тёмный меч мандалорцев.', r: ['Мандалор'] },
      { n: 'Бластер', b: 'canon', d: 'Плазменное оружие.', r: ['Хан Соло'] },
      { n: 'Тысячелетний сокол', t: 'starships', i: '10', b: 'canon', d: 'YT-1300 Хана.', r: ['Хан Соло'] },
      { n: 'X-wing', t: 'starships', i: '12', b: 'canon', d: 'Истребитель Альянса.', r: ['Битва при Явине'] },
      { n: 'TIE fighter', t: 'starships', i: '13', b: 'canon', d: 'Имперский истребитель.', r: ['Галактическая Империя'] },
      { n: 'Звёздный разрушитель', b: 'canon', d: 'Корабль Империи.', r: ['Галактическая Империя'] },
      { n: 'Slave I', t: 'starships', i: '14', b: 'canon', d: 'Корабль Фетта.', r: ['Боба Фетт'] },
      { n: 'Ghost', b: 'canon', d: 'Корабль Геры.', r: ['Лотал'] },
      { n: 'Razor Crest', b: 'canon', d: 'Корабль Дина.', r: ['Дин Джарин'] },
      { n: 'Звезда Смерти', b: 'canon', d: 'Боевая станция.', r: ['Битва при Явине'] },
      { n: 'Звезда Смерти II', b: 'canon', d: 'Вторая станция.', r: ['Битва при Эндоре'] },
      { n: 'Старкиллер', b: 'canon', d: 'База Первого Ордена.', r: ['Первый Орден'] },
      { n: 'Звёздная кузница', b: 'legends', d: 'Станция Раката.', r: ['Раката'] },
      { n: 'Sun Crusher', b: 'legends', d: 'Вызывает сверхновые.', r: [] },
      { n: 'Ebon Hawk', b: 'legends', d: 'Корабль Ревана.', r: ['Дарт Реван'] },
      { n: 'Jedi starfighter', t: 'starships', i: '11', b: 'canon', d: 'Истребитель джедаев.', r: ['Орден джедаев'] },
      { n: 'CR90 corvette', b: 'canon', d: 'Корвет Тантив IV.', r: ['Лея Органа'] },
      { n: 'MC80 cruiser', b: 'canon', d: 'Крейсер Мон-Каламари.', r: ['Адмирал Акбар'] },
      { n: 'Venator-class', b: 'canon', d: 'Разрушитель Республики.', r: ['Войны клонов'] },
      { n: 'Malevolence', b: 'canon', d: 'Супероружие КНС.', r: ['КНС'] }
    ]
  },
  planets: {
    title: 'ПЛАНЕТЫ', icon: 'fa-globe', desc: 'От Корусанта до неизведанных миров.',
    subs: ['Ядро', 'Среднее', 'Внешнее', 'Легенды'],
    entries: [
      { n: 'Корусант', t: 'planets', i: '9', b: 'canon', d: 'Столица.', r: ['Храм джедаев на Корусанте'] },
      { n: 'Альдераан', t: 'planets', i: '2', b: 'canon', d: 'Уничтоженная планета.', r: ['Уничтожение Альдераана'] },
      { n: 'Татуин', t: 'planets', i: '1', b: 'canon', d: 'Пустынная.', r: ['Люк Скайуокер'] },
      { n: 'Набу', t: 'planets', i: '8', b: 'canon', d: 'Родная Падме.', r: ['Падме Амидала'] },
      { n: 'Джеонозис', t: 'planets', i: '17', b: 'canon', d: 'Армия дроидов.', r: ['Битва при Джеонезисе'] },
      { n: 'Камино', t: 'planets', i: '10', b: 'canon', d: 'Армия клонов.', r: ['Джанго Фетт'] },
      { n: 'Мустафар', t: 'planets', i: '13', b: 'canon', d: 'Вулканическая.', r: ['Дуэль на Мустафаре'] },
      { n: 'Хот', t: 'planets', i: '4', b: 'canon', d: 'Ледяная.', r: ['Битва при Хоте'] },
      { n: 'Дагоба', t: 'planets', i: '5', b: 'canon', d: 'Болотистая.', r: ['Йода'] },
      { n: 'Эндор', t: 'planets', i: '7', b: 'canon', d: 'Лесная луна.', r: ['Битва при Эндоре'] },
      { n: 'Скариф', t: 'planets', i: '19', b: 'canon', d: 'Чертежи.', r: ['Битва при Скарифе'] },
      { n: 'Илум', b: 'canon', d: 'Кристаллы.', r: ['Световой меч'] },
      { n: 'Лотал', b: 'canon', d: 'Восстание.', r: ['Эзра Бриджер'] },
      { n: 'Ахч-То', t: 'planets', i: '11', b: 'canon', d: 'Первый храм.', r: ['Люк Скайуокер'] },
      { n: 'Малакор V', b: 'canon', d: 'Мир ситхов.', r: ['Дарт Реван'] },
      { n: 'Экзегол', b: 'canon', d: 'Скрытый мир.', r: ['Палпатин'] },
      { n: 'Мандалор', b: 'canon', d: 'Мир воинов.', r: ['Дин Джарин'] },
      { n: 'Кореллия', b: 'canon', d: 'Родная Хана.', r: ['Хан Соло'] },
      { n: 'Беспин', t: 'planets', i: '16', b: 'canon', d: 'Облачный город.', r: ['Лэндо Калриссиан'] },
      { n: 'Мон-Кала', t: 'planets', i: '15', b: 'canon', d: 'Океаническая.', r: ['Адмирал Акбар'] },
      { n: 'Кашиик', t: 'planets', i: '14', b: 'canon', d: 'Вуки.', r: ['Чубакка'] },
      { n: 'Джейку', b: 'canon', d: 'Свалка.', r: ['Рей'] },
      { n: 'Оссус', b: 'legends', d: 'Центр джедаев.', r: ['Храм на Оссусе'] },
      { n: 'Тайтон', b: 'legends', d: 'Первая планета.', r: ['Храм на Тайтоне'] },
      { n: 'Зиост', b: 'legends', d: 'Древний мир.', r: ['Дворец ситхов на Зиосте'] },
      { n: 'Дромунд Каас', b: 'legends', d: 'Столица ситхов.', r: ['Вишейт'] },
      { n: 'Явин 4', t: 'planets', i: '3', b: 'legends', d: 'База повстанцев.', r: ['Битва при Явине'] },
      { n: 'Дантуин', t: 'planets', i: '6', b: 'legends', d: 'Руины.', r: ['Храм на Дантуине'] }
    ]
  },
  temples: {
    title: 'ХРАМЫ СИЛЫ', icon: 'fa-place-of-worship', desc: 'Вердженсы и святыни.',
    subs: ['Джедайские', 'Ситхские', 'Вердженсы'],
    entries: [
      { n: 'Храм джедаев на Корусанте', b: 'canon', d: 'Главный храм.', r: ['Корусант', 'Орден джедаев'] },
      { n: 'Храм на Лотале', b: 'canon', d: 'Межмировое пространство.', r: ['Лотал'] },
      { n: 'Храм на Илуме', b: 'canon', d: 'Сбор кристаллов.', r: ['Илум'] },
      { n: 'Храм Кайбера на Джедхе', b: 'canon', d: 'Святыня.', r: ['Джедха'] },
      { n: 'Святилище ситхов на Корусанте', b: 'canon', d: 'Тёмное место.', r: ['Корусант'] },
      { n: 'Колодец Жизни', b: 'canon', d: 'Бессмертие.', r: ['Квай-Гон Джинн'] },
      { n: 'Пещера на Дагобе', b: 'canon', d: 'Тёмная сторона.', r: ['Дагоба'] },
      { n: 'Храм на Ахч-То', b: 'canon', d: 'Первый храм.', r: ['Ахч-То'] },
      { n: 'Храм на Оссусе', b: 'legends', d: 'Академия.', r: ['Оссус'] },
      { n: 'Дворец ситхов на Зиосте', b: 'legends', d: 'Крепость.', r: ['Зиост'] },
      { n: 'Храм на Явине 4', b: 'legends', d: 'Храм Куна.', r: ['Явин 4'] },
      { n: 'Святилище на Малакоре V', b: 'canon', d: 'Место Ревана.', r: ['Дарт Реван'] },
      { n: 'Храм ситхов на Экзеголе', b: 'canon', d: 'Святилище.', r: ['Палпатин'] }
    ]
  },
  factions: {
    title: 'ФРАКЦИИ', icon: 'fa-shield-halved', desc: 'Государства и ордена.',
    subs: ['Государства', 'Ордена', 'Криминал', 'Корпорации'],
    entries: [
      { n: 'Галактическая Республика', b: 'canon', d: 'Демократия.', r: ['Корусант'] },
      { n: 'Галактическая Империя', b: 'canon', d: 'Режим Палпатина.', r: ['Палпатин'] },
      { n: 'Альянс повстанцев', b: 'canon', d: 'Борьба с Империей.', r: ['Лея Органа', 'Мон Мотма'] },
      { n: 'Новая Республика', b: 'canon', d: 'Сменила Империю.', r: ['Мон Мотма'] },
      { n: 'Первый Орден', b: 'canon', d: 'Наследники Империи.', r: ['Кайло Рен', 'Сноук'] },
      { n: 'Сопротивление', b: 'canon', d: 'Силы Леи.', r: ['Лея Органа'] },
      { n: 'КНС', b: 'canon', d: 'Сепаратисты.', r: ['Дарт Тиранус', 'Генерал Гривус'] },
      { n: 'Орден джедаев', b: 'canon', d: 'Хранители.', r: ['Йода'] },
      { n: 'Орден ситхов', b: 'canon', d: 'Тёмные лорды.', r: ['Палпатин', 'Дарт Вейдер'] },
      { n: 'Мандалорцы', b: 'canon', d: 'Кланы воинов.', r: ['Мандалор', 'Дин Джарин'] },
      { n: 'Красный Рассвет', b: 'canon', d: 'Синдикат Мола.', r: ['Дарт Мол'] },
      { n: 'Торговая федерация', b: 'canon', d: 'Корпорация.', r: ['Нут Ганрей', 'Набу'] },
      { n: 'Империя ситхов', b: 'legends', d: 'Государство лордов.', r: ['Вишейт'] }
    ]
  },
  species: {
    title: 'РАСЫ', icon: 'fa-dna', desc: 'Разумная жизнь галактики.',
    subs: ['Гуманоиды', 'Негуманоиды', 'Легенды'],
    entries: [
      { n: 'Люди', b: 'canon', d: 'Самая распространённая раса.', r: ['Корусант'] },
      { n: 'Тви\'леки', b: 'canon', d: 'Хвосты (лекку).', r: ['Рилот', 'Эйла Секура'] },
      { n: 'Тогруты', b: 'canon', d: 'Полосы и рога.', r: ['Асока Тано', 'Шак Ти'] },
      { n: 'Забраки', b: 'canon', d: 'Рога и тату.', r: ['Дарт Мол'] },
      { n: 'Вуки', b: 'canon', d: 'Волосатые.', r: ['Кашиик', 'Чубакка'] },
      { n: 'Эвоки', b: 'canon', d: 'Маленькие медведи.', r: ['Эндор'] },
      { n: 'Гунганы', b: 'canon', d: 'Амфибии.', r: ['Набу', 'Джа-Джа Бинкс'] },
      { n: 'Мон-Каламари', b: 'canon', d: 'Амфибии.', r: ['Мон-Кала', 'Адмирал Акбар'] },
      { n: 'Родианцы', b: 'canon', d: 'Зелёные.', r: ['Гридо'] },
      { n: 'Дуросы', b: 'canon', d: 'Бледные.', r: ['Кад Бэйн'] },
      { n: 'Хатты', b: 'canon', d: 'Слизни.', r: ['Джабба Хатт'] },
      { n: 'Каминоанцы', b: 'canon', d: 'Клонисты.', r: ['Камино'] },
      { n: 'Джеонозианцы', b: 'canon', d: 'Крылатые.', r: ['Джеонозис'] },
      { n: 'Миралуки', b: 'legends', d: 'Щупальца.', r: ['Вишас Марр'] },
      { n: 'Раката', b: 'legends', d: 'Древняя раса.', r: ['Звёздная кузница'] },
      { n: 'Юужань-вонги', b: 'legends', d: 'Вторженцы.', r: ['Юужань-вонгская война'] }
    ]
  }
};

/* ============================================================
   ЛОГИКА РЕНДЕРА И ВЗАИМОДЕЙСТВИЯ
   ============================================================ */

const IMAGE_BASE = 'https://starwarsgallery.netlify.app/assets';

function getImageUrl(type, id) {
  if (!type || !id) return null;
  return `${IMAGE_BASE}/${type}/${id}.jpg`;
}

function createBadge(type) {
  return type === 'legends'
    ? '<span class="badge badge-legends">Легенды</span>'
    : '<span class="badge badge-canon">Канон</span>';
}

function renderCategories() {
  const grid = document.getElementById('categoryGrid');
  grid.innerHTML = '';

  Object.entries(CATEGORIES).forEach(([key, cat]) => {
    const card = document.createElement('div');
    card.className = 'category-card';
    card.dataset.category = key;

    card.innerHTML = `
      <div class="cat-icon"><i class="fas ${cat.icon}"></i></div>
      <h2>${cat.title}</h2>
      <p>${cat.desc}</p>
      <div class="sub-tags">
        ${cat.subs.map(s => `<span class="sub-tag">${s}</span>`).join('')}
      </div>
      <div class="entry-count">${cat.entries.length} записей</div>
    `;

    card.addEventListener('mouseenter', () => SoundEngine.play('hover'));
    card.addEventListener('click', () => {
      SoundEngine.play('click');
      openCategoryModal(key);
    });
    grid.appendChild(card);
  });
}

function openCategoryModal(categoryKey) {
  const cat = CATEGORIES[categoryKey];
  const modalContent = document.getElementById('modalContent');

  modalContent.innerHTML = `
    <div class="modal-header">
      <h2>${cat.title}</h2>
      <div class="breadcrumb">Главная / ${cat.title} · ${cat.entries.length} записей</div>
    </div>
    <div class="entry-grid" id="entryGrid"></div>
  `;

  const entryGrid = document.getElementById('entryGrid');

  cat.entries.forEach((entry, index) => {
    const card = document.createElement('div');
    card.className = 'entry-card';
    const imgUrl = entry.t ? getImageUrl(entry.t, entry.i) : null;

    card.innerHTML = `
      ${imgUrl
        ? `<img src="${imgUrl}" alt="${entry.n}" loading="lazy" onerror="this.style.display='none'">`
        : `<div style="height:120px;display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:1.5rem;background:rgba(255,255,255,0.03)"><i class="fas fa-image"></i></div>`
      }
      <div class="entry-body">
        <h4>${entry.n} ${createBadge(entry.b)}</h4>
        <p>${entry.d}</p>
      </div>
    `;

    card.addEventListener('mouseenter', () => SoundEngine.play('hover'));
    card.addEventListener('click', (e) => {
      e.stopPropagation();
      SoundEngine.play('click');
      showEntryDetail(categoryKey, index);
    });
    entryGrid.appendChild(card);
  });

  openModal();
}

function showEntryDetail(categoryKey, entryIndex) {
  const cat = CATEGORIES[categoryKey];
  const entry = cat.entries[entryIndex];
  const modalContent = document.getElementById('modalContent');
  const imgUrl = entry.t ? getImageUrl(entry.t, entry.i) : null;

  const lowerName = entry.n.toLowerCase();
  if (lowerName.includes('меч') || lowerName.includes('сабер')) SoundEngine.play('lightsaber');
  else if (lowerName.includes('звезда смерти') || lowerName.includes('взрыв')) SoundEngine.play('force');
  else if (lowerName.includes('сокол') || lowerName.includes('разрушитель')) SoundEngine.play('hyperdrive');
  else if (lowerName.includes('бластер') || lowerName.includes('пушка')) SoundEngine.play('blaster');

  let relatedHtml = '';
  if (entry.r && entry.r.length > 0) {
    relatedHtml = `
      <div class="related-links">
        <div class="related-title">Связанные записи:</div>
        <ul>
          ${entry.r.map(relName => {
            for (const [catKey, catData] of Object.entries(CATEGORIES)) {
              if (catData.entries.find(e => e.n === relName)) {
                return `<li><a href="#" data-category="${catKey}" data-name="${relName}">${relName}</a></li>`;
              }
            }
            return `<li><span style="color:var(--text-muted);font-size:0.8rem">${relName}</span></li>`;
          }).join('')}
        </ul>
      </div>
    `;
  }

  modalContent.innerHTML = `
    <div class="detail-view active">
      <button class="back-btn" id="backToCategory">
        <i class="fas fa-arrow-left"></i> Назад к ${cat.title}
      </button>
      <div class="detail-hero">
        ${imgUrl
          ? `<img src="${imgUrl}" alt="${entry.n}" onerror="this.style.display='none'">`
          : `<div style="width:220px;height:220px;display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:3rem;background:rgba(255,255,255,0.03);border-radius:20px"><i class="fas fa-image"></i></div>`
        }
        <div class="detail-info">
          <h3>${entry.n} ${createBadge(entry.b)}</h3>
          <div class="meta">${cat.title} · ${entry.b === 'legends' ? 'Легенды (неканон)' : 'Официальный канон'}</div>
          <div class="desc">${entry.d}</div>
          ${relatedHtml}
        </div>
      </div>
    </div>
  `;

  modalContent.querySelectorAll('.related-links a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      SoundEngine.play('click');
      const targetCategory = link.dataset.category;
      const targetName = link.dataset.name;
      const targetCat = CATEGORIES[targetCategory];
      const targetIndex = targetCat.entries.findIndex(en => en.n === targetName);
      if (targetIndex !== -1) showEntryDetail(targetCategory, targetIndex);
    });
  });

  document.getElementById('backToCategory').addEventListener('click', () => {
    SoundEngine.play('click');
    openCategoryModal(categoryKey);
  });
}

function openModal() {
  document.getElementById('modalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  SoundEngine.play('error');
  document.getElementById('modalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

function initSearch() {
  document.getElementById('globalSearch').addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    document.querySelectorAll('.category-card').forEach(card => {
      const cat = CATEGORIES[card.dataset.category];
      const matches = cat.title.toLowerCase().includes(query) ||
        cat.desc.toLowerCase().includes(query) ||
        cat.entries.some(entry => entry.n.toLowerCase().includes(query) || entry.d.toLowerCase().includes(query));
      card.style.display = matches ? '' : 'none';
    });
  });
}

function init() {
  renderCategories();
  initSearch();
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

document.addEventListener('DOMContentLoaded', init);