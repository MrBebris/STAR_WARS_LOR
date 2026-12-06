/* ============================================================
   ЗВУКОВОЙ ДВИЖОК (Web Audio API) — генерирует звуки на лету
   ============================================================ */
const SoundEngine = (() => {
  let ctx = null;
  function getCtx() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function noiseBuffer(duration) {
    const c = getCtx(); if (!c) return null;
    const buffer = c.createBuffer(1, c.sampleRate * duration, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  const sounds = {
    hover() {
      const c = getCtx(); if (!c) return;
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'triangle'; o.frequency.value = 1200;
      g.gain.setValueAtTime(0.05, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.06);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + 0.06);
    },
    click() {
      const c = getCtx(); if (!c) return;
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(600, c.currentTime);
      o.frequency.exponentialRampToValueAtTime(200, c.currentTime + 0.08);
      g.gain.setValueAtTime(0.08, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.09);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + 0.09);
    },
    lightsaber() {
      const c = getCtx(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator(); const g = c.createGain(); const filter = c.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(400, t);
      o.frequency.exponentialRampToValueAtTime(80, t + 0.4);
      filter.type = 'lowpass'; filter.frequency.value = 800;
      g.gain.setValueAtTime(0.12, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(filter); filter.connect(g); g.connect(c.destination);
      o.start(); o.stop(t + 0.5);
    },
    blaster() {
      const c = getCtx(); if (!c) return;
      const t = c.currentTime;
      const src = c.createBufferSource(); src.buffer = noiseBuffer(0.2);
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.setValueAtTime(2000, t);
      filter.frequency.exponentialRampToValueAtTime(200, t + 0.15);
      filter.Q.value = 5;
      const g = c.createGain();
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      src.connect(filter); filter.connect(g); g.connect(c.destination);
      src.start(t); src.stop(t + 0.2);
    },
    force() {
      const c = getCtx(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(60, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.6);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(t + 0.7);
    },
    hyperdrive() {
      const c = getCtx(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(80, t);
      o.frequency.exponentialRampToValueAtTime(900, t + 0.5);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(t + 0.55);
    },
    error() {
      const c = getCtx(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(300, t);
      o.frequency.setValueAtTime(150, t + 0.1);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(t + 0.2);
    }
  };

  return {
    play(name) {
      try { if (sounds[name]) sounds[name](); }
      catch (e) { /* тихо игнорируем */ }
    },
    unlock() { getCtx(); }
  };
})();

// Разблокировка AudioContext при первом взаимодействии
document.addEventListener('click', () => SoundEngine.unlock(), { once: true });

/* ============================================================
   ДАННЫЕ: КАТЕГОРИИ (расширенная структура)
   ============================================================ */

const CATEGORIES = {

  /* ============================================================
     ОСНОВНОЙ ЛОР
     ============================================================ */
  lore: {
    title: 'ОСНОВНОЙ ЛОР',
    icon: 'fa-book-open',
    description: 'Эпохи, войны, ордена и ключевые события галактики.',
    subs: ['Эпохи', 'Войны', 'Ордена', 'События', 'Приказы'],
    entries: [
      { name: 'До Республики', swapiType: null, imgId: null, badge: 'legends', desc: 'Древнейший период, включающий эру Раката и становление первых цивилизаций.', related: ['Нага Садоу', 'Звёздная кузница'] },
      { name: 'Эра Раката', swapiType: null, imgId: null, badge: 'legends', desc: 'Правление расы Раката, использующей тёмную сторону для технологий.', related: ['Звёздная кузница'] },
      { name: 'Эра Старой Республики', swapiType: null, imgId: null, badge: 'legends', desc: 'Длинный период до возвышения Галактической Республики, описан в KOTOR.', related: ['Дарт Реван', 'Дарт Малак'] },
      { name: 'Высокая Республика', swapiType: null, imgId: null, badge: 'canon', desc: 'Золотой век джедаев, примерно за 200 лет до «Скрытой угрозы».', related: ['Орден джедаев'] },
      { name: 'Падение джедаев', swapiType: null, imgId: null, badge: 'canon', desc: 'Период Войн клонов и Великого истребления (Приказ 66).', related: ['Приказ 66', 'Великое истребление'] },
      { name: 'Правление Империи', swapiType: null, imgId: null, badge: 'canon', desc: 'Эра Галактической Империи от провозглашения до Битвы при Эндоре.', related: ['Палпатин', 'Звезда Смерти'] },
      { name: 'Эра Восстания', swapiType: null, imgId: null, badge: 'canon', desc: 'Галактическая гражданская война между Империей и Альянсом повстанцев.', related: ['Битва при Явине', 'Битва при Эндоре'] },
      { name: 'Новая Республика', swapiType: null, imgId: null, badge: 'canon', desc: 'Период после Эндора, описан в «Мандалорце», «Асоке» и Aftermath.', related: ['Мон Мотма', 'Хосниан-Прайм'] },
      { name: 'Возвышение Первого Ордена', swapiType: null, imgId: null, badge: 'canon', desc: 'Эра сиквелов, от падения Новой Республики до «Скайуокер. Восход».', related: ['Кайло Рен', 'Старкиллер'] },
      { name: 'Новая эра джедаев', swapiType: null, imgId: null, badge: 'canon', desc: 'Будущее саги, начало которому положила Рей.', related: ['Рей'] },
      { name: 'Войны клонов', swapiType: null, imgId: null, badge: 'canon', desc: 'Конфликт Республики и КНС (22–19 BBY).', related: ['Битва при Джеонезисе', 'Капитан Рекс'] },
      { name: 'Галактическая гражданская война', swapiType: null, imgId: null, badge: 'canon', desc: 'Противостояние Альянса повстанцев и Империи (0–5 ABY).', related: ['Битва при Явине', 'Битва при Эндоре'] },
      { name: 'Великая война гиперпространства', swapiType: null, imgId: null, badge: 'legends', desc: 'Древний конфликт (~5000 BBY) из Tales of the Jedi.', related: ['Нага Садоу'] },
      { name: 'Мандалорские войны', swapiType: null, imgId: null, badge: 'legends', desc: 'Серия конфликтов между Мандалором и Республикой.', related: ['Мандалор', 'Дарт Мол'] },
      { name: 'Война ситхов', swapiType: null, imgId: null, badge: 'legends', desc: 'Конфликт Братства Тьмы и Республики (~3996 BBY).', related: ['Дарт Реван', 'Дарт Малак'] },
      { name: 'Юужань-вонгская война', swapiType: null, imgId: null, badge: 'legends', desc: 'Вторжение чужаков (25–29 ABY) из серии «Новый орден джедаев».', related: ['Йевет'] },
      { name: 'Холодная война', swapiType: null, imgId: null, badge: 'legends', desc: 'Противостояние Республики и Ситхской Империи (3653–3640 BBY).', related: ['Вишейт', 'Дромунд Каас'] },
      { name: 'Гражданская война джедаев', swapiType: null, imgId: null, badge: 'legends', desc: 'Конфликт последователей Ревана и остатков Ордена (3954–3951 BBY).', related: ['Дарт Реван', 'Дарт Нихилус'] },
      { name: 'Вторжение йевет', swapiType: null, imgId: null, badge: 'legends', desc: 'Вторжение расы йевет (~44 ABY) из Fate of the Jedi.', related: ['Юужань-вонгская война'] },
      { name: 'Орден джедаев', swapiType: null, imgId: null, badge: 'canon', desc: 'Древний орден хранителей мира, владеющих Силой.', related: ['Храм джедаев на Корусанте', 'Йода'] },
      { name: 'Орден ситхов', swapiType: null, imgId: null, badge: 'canon', desc: 'Тёмный орден, использующий Силу для власти.', related: ['Дарт Бэйн', 'Дарт Вейдер'] },
      { name: 'Правило двух', swapiType: null, imgId: null, badge: 'canon', desc: 'Принцип ситхов: всегда только учитель и ученик.', related: ['Дарт Бэйн', 'Дарт Занна'] },
      { name: 'Джедаи-консулы', swapiType: null, imgId: null, badge: 'canon', desc: 'Ветвь джедаев — дипломатия и Сила.', related: [] },
      { name: 'Джедаи-стражи', swapiType: null, imgId: null, badge: 'canon', desc: 'Ветвь джедаев — боевые искусства и защита.', related: [] },
      { name: 'Джедаи-сентинелы', swapiType: null, imgId: null, badge: 'canon', desc: 'Ветвь джедаев — разведка и контрразведка.', related: [] },
      { name: 'Ситхские культы', swapiType: null, imgId: null, badge: 'legends', desc: 'Ответвления ситхов, включая «Пророков Тёмной стороны».', related: ['Дарт Крэйт'] },
      { name: 'Приказ 66', swapiType: null, imgId: null, badge: 'canon', desc: 'Секретный приказ Палпатина о ликвидации джедаев.', related: ['Великое истребление', 'Палпатин'] },
      { name: 'Приказ 65', swapiType: null, imgId: null, badge: 'canon', desc: 'Приказ об уничтожении клонов-дезертиров.', related: [] },
      { name: 'Приказ 67', swapiType: null, imgId: null, badge: 'canon', desc: 'Приказ о казни членов Сената-предателей.', related: [] },
      { name: 'Контрольный чип', swapiType: null, imgId: null, badge: 'canon', desc: 'Имплант в мозгу клонов, активирующий Приказ 66.', related: ['Приказ 66', 'ARC-трёпер Файвз'] },
      { name: 'Битва при Явине', swapiType: null, imgId: null, badge: 'canon', desc: 'Уничтожение первой Звезды Смерти (0 BBY).', related: ['Звезда Смерти', 'Люк Скайуокер'] },
      { name: 'Битва при Эндоре', swapiType: null, imgId: null, badge: 'canon', desc: 'Решающее сражение, гибель Императора (4 ABY).', related: ['Звезда Смерти II', 'Палпатин'] },
      { name: 'Уничтожение Альдераана', swapiType: null, imgId: null, badge: 'canon', desc: 'Демонстрация силы Звезды Смерти.', related: ['Альдераан', 'Лея Органа'] },
      { name: 'Дуэль на Мустафаре', swapiType: null, imgId: null, badge: 'canon', desc: 'Поединок Энакина и Оби-Вана.', related: ['Мустафар', 'Дарт Вейдер'] },
      { name: 'Ночь слёз', swapiType: null, imgId: null, badge: 'legends', desc: 'Ситхи захватили Корусант (~3653 BBY).', related: ['Корусант'] },
      { name: 'Великое истребление', swapiType: null, imgId: null, badge: 'canon', desc: 'Массовое убийство джедаев после Приказа 66.', related: ['Приказ 66', 'Храм джедаев на Корусанте'] },
      { name: 'Битва при Джеонезисе', swapiType: null, imgId: null, badge: 'canon', desc: 'Первое сражение Войн клонов (22 BBY).', related: ['Джеонозис', 'Мейс Винду'] },
      { name: 'Битва при Скарифе', swapiType: null, imgId: null, badge: 'canon', desc: 'Кража чертежей Звезды Смерти.', related: ['Скариф', 'Звезда Смерти'] },
      { name: 'Битва при Джаку', swapiType: null, imgId: null, badge: 'canon', desc: 'Финальное сражение гражданской войны (5 ABY).', related: ['Джейку'] },
      { name: 'Разрушение Хосниан-Прайм', swapiType: null, imgId: null, badge: 'canon', desc: 'Уничтожение столицы Новой Республики.', related: ['Хосниан-Прайм', 'Старкиллер'] },
      { name: 'Битва при Экзеголе', swapiType: null, imgId: null, badge: 'canon', desc: 'Финальное сражение сиквелов.', related: ['Экзегол', 'Палпатин'] },
      { name: 'Битва при Хоте', swapiType: null, imgId: null, badge: 'canon', desc: 'Поражение повстанцев на ледяной планете.', related: ['Хот', 'Хан Соло'] },
      { name: 'Битва при Джеонезисе (вторжение)', swapiType: null, imgId: null, badge: 'canon', desc: 'Полномасштабное сражение с участием клонов и джедаев.', related: ['Джеонозис'] },
      { name: 'Битва при Утапау', swapiType: null, imgId: null, badge: 'canon', desc: 'Столкновение Оби-Вана и Гривуса.', related: ['Утапау'] },
      { name: 'Дуэль на Звезде Смерти', swapiType: null, imgId: null, badge: 'canon', desc: 'Поединок Вейдера и Оби-Вана.', related: ['Оби-Ван Кеноби', 'Дарт Вейдер'] },
      { name: 'Дуэль в Облачном городе', swapiType: null, imgId: null, badge: 'canon', desc: 'Люк против Вейдера, потеря руки.', related: ['Беспин', 'Люк Скайуокер'] },
      { name: 'Дуэль на Звезде Смерти II', swapiType: null, imgId: null, badge: 'canon', desc: 'Люк против Вейдера и Императора.', related: ['Палпатин', 'Дарт Вейдер'] },
      { name: 'Дуэль на Набу', swapiType: null, imgId: null, badge: 'canon', desc: 'Квай-Гон и Оби-Ван против Дарта Мола.', related: ['Набу', 'Дарт Мол'] },
      { name: 'Дуэль на Джеонезисе (Дуку)', swapiType: null, imgId: null, badge: 'canon', desc: 'Дуку против Оби-Вана, Энакина и Йоды.', related: ['Дарт Тиранус'] },
      { name: 'Дуэль на Утапау (Гривус)', swapiType: null, imgId: null, badge: 'canon', desc: 'Оби-Ван против генерала Гривуса.', related: ['Утапау', 'Генерал Гривус'] },
      { name: 'Дуэль на Мандалоре', swapiType: null, imgId: null, badge: 'canon', desc: 'Дарт Мол против Пре Визслы и Сатин.', related: ['Мандалор', 'Дарт Мол'] },
      { name: 'Дуэль на Мортисе', swapiType: null, imgId: null, badge: 'canon', desc: 'Схватка Энакина с Сыном и Дочери.', related: ['Мортис'] },
      { name: 'Пробуждение Силы', swapiType: null, imgId: null, badge: 'canon', desc: 'Событие, давшее Рей осознание своей связи с Силой.', related: ['Рей', 'Кайло Рен'] },
      { name: 'Падение Бена Соло', swapiType: null, imgId: null, badge: 'canon', desc: 'Переход Бена на тёмную сторону под влиянием Сноука.', related: ['Кайло Рен', 'Сноук'] },
      { name: 'Возвращение Палпатина', swapiType: null, imgId: null, badge: 'canon', desc: 'Тайное возрождение Императора на Экзеголе.', related: ['Палпатин', 'Экзегол'] },
      { name: 'Смерть Хана Соло', swapiType: null, imgId: null, badge: 'canon', desc: 'Убийство Хана Кайло Реном.', related: ['Хан Соло', 'Кайло Рен'] },
      { name: 'Смерть Люка Скайуокера', swapiType: null, imgId: null, badge: 'canon', desc: 'Люк становится единым с Силой после проекции.', related: ['Люк Скайуокер'] },
      { name: 'Смерть Леи Органы', swapiType: null, imgId: null, badge: 'canon', desc: 'Лея жертвует собой, спасая сына.', related: ['Лея Органа', 'Кайло Рен'] },
      { name: 'Возрождение Рей', swapiType: null, imgId: null, badge: 'canon', desc: 'Рей принимает имя Скайуокер.', related: ['Рей'] },
      { name: 'Мандалорские войны (детально)', swapiType: null, imgId: null, badge: 'legends', desc: 'В Legends — детальный конфликт с Империей ситхов.', related: ['Мандалор'] },
      { name: 'Великая охота на джедаев', swapiType: null, imgId: null, badge: 'legends', desc: 'Ситхи почти уничтожили Орден после Войны ситхов.', related: ['Дарт Реван'] },
      { name: 'Падение Старой Республики', swapiType: null, imgId: null, badge: 'legends', desc: 'Разрушение Республики после возвращения Ревана.', related: ['Дарт Реван', 'Старая Республика'] },
      { name: 'Основание Галактической Империи', swapiType: null, imgId: null, badge: 'canon', desc: 'Провозглашение Империи Палпатином (19 BBY).', related: ['Палпатин'] },
      { name: 'Основание Новой Республики', swapiType: null, imgId: null, badge: 'canon', desc: 'Создание нового правительства после Эндора (4 ABY).', related: ['Мон Мотма'] },
      { name: 'Галактическое соглашение', swapiType: null, imgId: null, badge: 'canon', desc: 'Разоружение Новой Республики после войны.', related: ['Новая Республика'] },
      { name: 'Резня в Храме джедаев', swapiType: null, imgId: null, badge: 'canon', desc: 'Атака Энакина и клонов на Храм джедаев.', related: ['Храм джедаев на Корусанте', 'Дарт Вейдер'] },
      { name: 'Поколение после Восстания', swapiType: null, imgId: null, badge: 'canon', desc: 'Эпоха между Эндором и Первым Орденом.', related: ['Мандалорец'] },
      { name: 'Эра «Мандалорца»', swapiType: null, imgId: null, badge: 'canon', desc: 'Период после падения Империи (9 ABY).', related: ['Дин Джарин', 'Грогу'] },
      { name: 'Бегство из Храма', swapiType: null, imgId: null, badge: 'canon', desc: 'Спасение юнлингов во время Приказа 66.', related: ['Приказ 66'] },
      { name: 'Проект «Чёрный Шип»', swapiType: null, imgId: null, badge: 'canon', desc: 'Секретная программа Палпатина по изучению Силы.', related: ['Палпатин'] },
      { name: 'Проект «Звёздный свет»', swapiType: null, imgId: null, badge: 'canon', desc: 'Программа навигации через гиперпространство.', related: [] },
      { name: 'Сектор Арканис', swapiType: null, imgId: null, badge: 'canon', desc: 'Древний регион, связанный с джедаями.', related: [] },
      { name: 'Ритуал ситхов на Экзеголе', swapiType: null, imgId: null, badge: 'canon', desc: 'Возрождение Палпатина через тёмную сторону.', related: ['Экзегол', 'Палпатин'] }
    ]
  },

  /* ============================================================
     ПЕРСОНАЖИ
     ============================================================ */
  characters: {
    title: 'ПЕРСОНАЖИ',
    icon: 'fa-users',
    description: 'Джедаи, ситхи, охотники, контрабандисты, дроиды, клоны.',
    subs: ['Джедаи', 'Ситхи', 'Охотники', 'Пилоты', 'Дроиды', 'Клоны', 'Легенды'],
    entries: [
      // --- Джедаи (канон) ---
      { name: 'Люк Скайуокер', swapiType: 'people', imgId: '1', badge: 'canon', desc: 'Джедай, сын Энакина. Уничтожил первую Звезду Смерти, восстановил Орден.', related: ['Битва при Явине', 'Татуин', 'Оби-Ван Кеноби'] },
      { name: 'Оби-Ван Кеноби', swapiType: 'people', imgId: '10', badge: 'canon', desc: 'Джедай-мастер, наставник Энакина и Люка.', related: ['Дуэль на Мустафаре', 'Татуин', 'Дарт Вейдер'] },
      { name: 'Йода', swapiType: 'people', imgId: '20', badge: 'canon', desc: 'Легендарный гранд-мастер Ордена.', related: ['Дагоба', 'Орден джедаев'] },
      { name: 'Мейс Винду', swapiType: 'people', imgId: '24', badge: 'canon', desc: 'Мастер Вейлока, член Совета.', related: ['Палпатин', 'Корусант'] },
      { name: 'Квай-Гон Джинн', swapiType: 'people', imgId: '32', badge: 'canon', desc: 'Джедай-мастер, нашедший Энакина.', related: ['Татуин', 'Дарт Мол'] },
      { name: 'Асока Тано', swapiType: null, imgId: null, badge: 'canon', desc: 'Бывшая падаван Энакина, ключевая фигура Империи.', related: ['Войны клонов', 'Капитан Рекс'] },
      { name: 'Кэнан Джаррус', swapiType: null, imgId: null, badge: 'canon', desc: 'Джедай, выживший после Приказа 66.', related: ['Приказ 66', 'Лотал'] },
      { name: 'Эзра Бриджер', swapiType: null, imgId: null, badge: 'canon', desc: 'Юный джедай с Лотала.', related: ['Лотал', 'Храм на Лотале'] },
      { name: 'Шак Ти', swapiType: 'people', imgId: '34', badge: 'canon', desc: 'Тви’лечка-мастер, член Совета.', related: ['Приказ 66'] },
      { name: 'Эйла Секура', swapiType: 'people', imgId: '35', badge: 'canon', desc: 'Тви’лечка-джедай, мастер меча.', related: ['Войны клонов'] },
      { name: 'Кит Фисто', swapiType: 'people', imgId: '36', badge: 'canon', desc: 'Нотосский мастер, член Совета.', related: ['Войны клонов'] },
      { name: 'Пло Кун', swapiType: 'people', imgId: '37', badge: 'canon', desc: 'Кел-дорский мастер, лучший пилот.', related: ['Войны клонов'] },
      { name: 'Сайфо-Диас', swapiType: 'people', imgId: '38', badge: 'canon', desc: 'Мастер, заказавший армию клонов.', related: ['Камино'] },
      { name: 'Депа Биллаба', swapiType: 'people', imgId: '39', badge: 'canon', desc: 'Мастер, наставница Кэнана.', related: ['Кэнан Джаррус'] },
      { name: 'Люминара Ундули', swapiType: 'people', imgId: '40', badge: 'canon', desc: 'Мириаланская мастер, член Совета.', related: [] },
      { name: 'Баррисс Оффи', swapiType: 'people', imgId: '41', badge: 'canon', desc: 'Тви’лечка-джедай, падаван Люминары.', related: ['Люминара Ундули'] },
      { name: 'Джокаста Ню', swapiType: 'people', imgId: '42', badge: 'canon', desc: 'Хранительница Архивов.', related: ['Храм джедаев на Корусанте'] },
      { name: 'Ади Галлия', swapiType: 'people', imgId: '90', badge: 'canon', desc: 'Мастер-джедай, член Совета, погибла при Приказе 66.', related: [] },
      { name: 'Аген Колар', swapiType: 'people', imgId: '91', badge: 'canon', desc: 'Мастер-джедай, член Совета.', related: [] },
      { name: 'Станн Ли', swapiType: null, imgId: null, badge: 'canon', desc: 'Верховный канцлер до Палпатина.', related: ['Палпатин'] },
      { name: 'Сайрин', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер-джедай, играбельная в KOTOR II.', related: [] },
      { name: 'Кел-Дор', swapiType: null, imgId: null, badge: 'legends', desc: 'Древний джедай, «Барсэн’тор».', related: [] },
      { name: 'Наоми Сунуайдер', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер Старой Республики.', related: [] },
      { name: 'Тот Донита', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер Совета Старой Республики.', related: [] },
      { name: 'Ванер Шан', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер, погибший в Войне ситхов.', related: ['Война ситхов'] },
      { name: 'Зез-Кай Элл', swapiType: null, imgId: null, badge: 'legends', desc: 'Выживший после Великой охоты.', related: ['Великая охота на джедаев'] },
      { name: 'Вайм Тарл', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер Старой Республики.', related: [] },
      { name: 'Кайл Катарн', swapiType: null, imgId: null, badge: 'legends', desc: 'Джедай из Dark Forces / Jedi Knight.', related: [] },
      { name: 'Джан Орс', swapiType: null, imgId: null, badge: 'legends', desc: 'Джедай-изгнанник, герой KOTOR II.', related: ['Дарт Нихилус', 'Дарт Трейя'] },
      { name: 'Митра Сурик (Изгнанница)', swapiType: null, imgId: null, badge: 'legends', desc: 'Главная героиня KOTOR II.', related: ['Дарт Трейя'] },
      { name: 'Бастила Шан', swapiType: null, imgId: null, badge: 'legends', desc: 'Падаван Ревана, его возлюбленная.', related: ['Дарт Реван'] },
      { name: 'Син Дринкуотер', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер, наставница Дарта Крэйта.', related: ['Дарт Крэйт'] },
      { name: 'Аттон Рэнд', swapiType: null, imgId: null, badge: 'legends', desc: 'Солдат, компаньон Изгнанницы.', related: [] },
      { name: 'Бао-Дур', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер, наставник Изгнанницы.', related: [] },
      { name: 'Бриенна', swapiType: null, imgId: null, badge: 'legends', desc: 'Компаньон Ревана в KOTOR.', related: ['Дарт Реван'] },

      // --- Ситхи (канон) ---
      { name: 'Дарт Вейдер', swapiType: 'people', imgId: '4', badge: 'canon', desc: 'Тёмный лорд ситхов, Энакин Скайуокер.', related: ['Дуэль на Мустафаре', 'Палпатин'] },
      { name: 'Палпатин', swapiType: 'people', imgId: '21', badge: 'canon', desc: 'Дарт Сидиус, Император.', related: ['Приказ 66', 'Битва при Эндоре'] },
      { name: 'Дарт Мол', swapiType: 'people', imgId: '44', badge: 'canon', desc: 'Забрак-ситх, убийца Квай-Гона.', related: ['Квай-Гон Джинн', 'Мандалор'] },
      { name: 'Дарт Тиранус', swapiType: 'people', imgId: '45', badge: 'canon', desc: 'Граф Дуку, лидер сепаратистов.', related: ['Джеонозис', 'Войны клонов'] },
      { name: 'Дарт Плэгас', swapiType: null, imgId: null, badge: 'canon', desc: 'Учитель Палпатина, владел тайной жизни.', related: ['Палпатин'] },
      { name: 'Дарт Бэйн', swapiType: null, imgId: null, badge: 'canon', desc: 'Ситх, установивший Правило двух.', related: ['Правило двух'] },
      { name: 'Асaджж Вентресс', swapiType: null, imgId: null, badge: 'canon', desc: 'Датомирская наёмница, ученица Дуку.', related: ['Дарт Тиранус'] },
      { name: 'Саваж Опресс', swapiType: null, imgId: null, badge: 'canon', desc: 'Брат Дарта Мола, ситх-воин.', related: ['Дарт Мол'] },
      { name: 'Сноук', swapiType: null, imgId: null, badge: 'canon', desc: 'Верховный лидер Первого Ордена.', related: ['Первый Орден', 'Кайло Рен'] },
      { name: 'Кайло Рен', swapiType: 'people', imgId: '52', badge: 'canon', desc: 'Бен Соло, лидер Первого Ордена.', related: ['Хан Соло', 'Лея Органа'] },
      { name: 'Верховный лидер Сноук', swapiType: null, imgId: null, badge: 'canon', desc: 'Тайный создатель Первого Ордена.', related: ['Первый Орден'] },

      // --- Ситхи (Легенды) ---
      { name: 'Дарт Реван', swapiType: null, imgId: null, badge: 'legends', desc: 'Легендарный джедай-отступник, герой KOTOR.', related: ['Старая Республика', 'Звёздная кузница'] },
      { name: 'Дарт Малак', swapiType: null, imgId: null, badge: 'legends', desc: 'Ситх, вторгшийся в Республику.', related: ['Дарт Реван'] },
      { name: 'Дарт Нихилус', swapiType: null, imgId: null, badge: 'legends', desc: 'Пожиратель миров.', related: ['Гражданская война джедаев'] },
      { name: 'Дарт Трейя', swapiType: null, imgId: null, badge: 'legends', desc: 'Ситх-леди, наставница Изгнанницы.', related: ['Дарт Нихилус'] },
      { name: 'Дарт Крэйт', swapiType: null, imgId: null, badge: 'legends', desc: 'А\'Шарад Хетт, отменил Правило двух.', related: ['Ситхские культы'] },
      { name: 'Дарт Витязь', swapiType: null, imgId: null, badge: 'legends', desc: 'Древний ситх-император.', related: ['Холодная война'] },
      { name: 'Нага Садоу', swapiType: null, imgId: null, badge: 'legends', desc: 'Первый великий ситх-лорд.', related: ['Великая война гиперпространства'] },
      { name: 'Экзар Кун', swapiType: null, imgId: null, badge: 'legends', desc: 'Падший джедай, создал храм на Явине 4.', related: ['Явин 4', 'Храм на Явине 4'] },
      { name: 'Вишейт', swapiType: null, imgId: null, badge: 'legends', desc: 'Император ситхов, Дарт Витиэйт.', related: ['Холодная война', 'Дромунд Каас'] },
      { name: 'Дарт Марр', swapiType: null, imgId: null, badge: 'legends', desc: 'Член Триумвирата ситхов.', related: ['Холодная война'] },
      { name: 'Дарт Занна', swapiType: null, imgId: null, badge: 'legends', desc: 'Ученица Дарта Бэйна.', related: ['Дарт Бэйн'] },
      { name: 'Дарт Сион', swapiType: null, imgId: null, badge: 'legends', desc: 'Лорд боли, член Триумвирата.', related: ['Дарт Нихилус'] },
      { name: 'Дарт Трейя (Крейя)', swapiType: null, imgId: null, badge: 'legends', desc: 'Ситх-леди, учитель Изгнанницы.', related: [] },
      { name: 'Фридон Надд', swapiType: null, imgId: null, badge: 'legends', desc: 'Джедай, ставший ситхом.', related: ['Экзар Кун'] },
      { name: 'Карнесс Мур', swapiType: null, imgId: null, badge: 'legends', desc: 'Изобретатель чумы ракгулов.', related: [] },
      { name: 'Дарт Малгус', swapiType: null, imgId: null, badge: 'legends', desc: 'Ситх-король древности.', related: [] },
      { name: 'Дарт Андедду', swapiType: null, imgId: null, badge: 'legends', desc: 'Один из первых повелителей ситхов.', related: ['Нага Садоу'] },
      { name: 'Люк Скайуокер (Тёмный)', swapiType: null, imgId: null, badge: 'legends', desc: 'В Legends Люк иногда поддавался тёмной стороне.', related: ['Люк Скайуокер'] },
      { name: 'Дарт Каэдус', swapiType: null, imgId: null, badge: 'legends', desc: 'Джейсен Соло, ставший ситхом.', related: ['Джейсен Соло'] },
      { name: 'Дарт Вейдер (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'В Legends более детально раскрыт путь Энакина.', related: ['Дарт Вейдер'] },

      // --- Охотники, контрабандисты ---
      { name: 'Боба Фетт', swapiType: 'people', imgId: '22', badge: 'canon', desc: 'Легендарный охотник, клон Джанго.', related: ['Джанго Фетт', 'Камино'] },
      { name: 'Джанго Фетт', swapiType: 'people', imgId: '46', badge: 'canon', desc: 'Мандалорский охотник, донор клонов.', related: ['Камино'] },
      { name: 'Кад Бэйн', swapiType: null, imgId: null, badge: 'canon', desc: 'Дуросский охотник.', related: [] },
      { name: 'Асажж Вентресс (охотник)', swapiType: null, imgId: null, badge: 'canon', desc: 'Независимая наёмница.', related: ['Асaджж Вентресс'] },
      { name: 'Босск', swapiType: null, imgId: null, badge: 'canon', desc: 'Трандошанский охотник.', related: ['Джабба Хатт'] },
      { name: 'ИГ-88', swapiType: null, imgId: null, badge: 'canon', desc: 'Дроид-охотник.', related: ['IG-11'] },
      { name: 'Дин Джарин', swapiType: null, imgId: null, badge: 'canon', desc: 'Мандалорец, приёмный отец Грогу.', related: ['Мандалор', 'Грогу'] },
      { name: 'Аура Синг', swapiType: null, imgId: null, badge: 'canon', desc: 'Охотница с антенной.', related: [] },
      { name: 'Хан Соло', swapiType: 'people', imgId: '14', badge: 'canon', desc: 'Контрабандист, капитан «Сокола».', related: ['Тысячелетний сокол', 'Кореллия'] },
      { name: 'Лэндо Калриссиан', swapiType: 'people', imgId: '25', badge: 'canon', desc: 'Барон-администратор Беспина.', related: ['Беспин'] },
      { name: 'Талон Каррде', swapiType: null, imgId: null, badge: 'legends', desc: 'Лидер контрабандистов Legends.', related: ['Новая Республика'] },
      { name: 'Мара Джейд', swapiType: null, imgId: null, badge: 'legends', desc: 'Императорская Рука, жена Люка.', related: ['Люк Скайуокер', 'Палпатин'] },
      { name: 'Мира', swapiType: null, imgId: null, badge: 'legends', desc: 'Охотница, KOTOR II.', related: [] },
      { name: 'Ханхарр', swapiType: null, imgId: null, badge: 'legends', desc: 'Вуки-охотник, KOTOR II.', related: [] },
      { name: 'Кел Дор', swapiType: null, imgId: null, badge: 'legends', desc: 'Мандалорский охотник Legends.', related: ['Мандалор'] },
      { name: 'Кобб Вант', swapiType: null, imgId: null, badge: 'canon', desc: 'Маршал Мос-Пелго.', related: ['Татуин'] },
      { name: 'Гридо', swapiType: 'people', imgId: '92', badge: 'canon', desc: 'Родосский охотник, убитый Ханом Соло.', related: ['Хан Соло'] },
      { name: 'Зам Уэселл', swapiType: 'people', imgId: '93', badge: 'canon', desc: 'Клодуанская охотница, нанятая Джанго.', related: ['Джанго Фетт'] },
      { name: 'Эмбо', swapiType: null, imgId: null, badge: 'canon', desc: 'Охотник-вуки.', related: [] },
      { name: 'Синг', swapiType: null, imgId: null, badge: 'canon', desc: 'Охотник в «Мандалорце».', related: ['Дин Джарин'] },

      // --- Ключевые фигуры ---
      { name: 'Лея Органа', swapiType: 'people', imgId: '5', badge: 'canon', desc: 'Принцесса Альдераана, лидер Альянса.', related: ['Альдераан', 'Хан Соло'] },
      { name: 'Падме Амидала', swapiType: 'people', imgId: '35', badge: 'canon', desc: 'Королева Набу, жена Энакина.', related: ['Набу', 'Дарт Вейдер'] },
      { name: 'Мон Мотма', swapiType: 'people', imgId: '47', badge: 'canon', desc: 'Лидер Альянса, канцлер Новой Республики.', related: ['Новая Республика'] },
      { name: 'Адмирал Акбар', swapiType: 'people', imgId: '48', badge: 'canon', desc: 'Мон-каламари, адмирал.', related: ['Мон-Кала'] },
      { name: 'Гранд-адмирал Траун', swapiType: null, imgId: null, badge: 'legends', desc: 'Гениальный стратег Империи.', related: ['Империя'] },
      { name: 'Грогу', swapiType: null, imgId: null, badge: 'canon', desc: 'Малыш-джедай, найдён Дином.', related: ['Дин Джарин'] },
      { name: 'Рей', swapiType: 'people', imgId: '51', badge: 'canon', desc: 'Последняя джедай, внучка Палпатина.', related: ['Палпатин', 'Битва при Экзеголе'] },
      { name: 'Финн', swapiType: 'people', imgId: '53', badge: 'canon', desc: 'Бывший штурмовик, герой Сопротивления.', related: ['Первый Орден'] },
      { name: 'По Дэмерон', swapiType: 'people', imgId: '50', badge: 'canon', desc: 'Лучший пилот Сопротивления.', related: [] },
      { name: 'Маз Каната', swapiType: null, imgId: null, badge: 'canon', desc: 'Пиратка, владелица замка.', related: ['Такодана'] },
      { name: 'Джабба Хатт', swapiType: 'people', imgId: '16', badge: 'canon', desc: 'Криминальный лорд на Татуине.', related: ['Татуин'] },
      { name: 'Уотто', swapiType: 'people', imgId: '33', badge: 'canon', desc: 'Тойдарианин, бывший хозяин Энакина.', related: ['Татуин'] },
      { name: 'Шми Скайуокер', swapiType: 'people', imgId: '94', badge: 'canon', desc: 'Мать Энакина, рабыня Уотто.', related: ['Татуин', 'Дарт Вейдер'] },
      { name: 'Клигг Ларс', swapiType: 'people', imgId: '95', badge: 'canon', desc: 'Фермер с Татуина, приютивший Люка.', related: ['Татуин'] },
      { name: 'Беру Ларс', swapiType: 'people', imgId: '96', badge: 'canon', desc: 'Жена Оуэна, приёмная тётя Люка.', related: ['Татуин'] },
      { name: 'Оуэн Ларс', swapiType: 'people', imgId: '97', badge: 'canon', desc: 'Приёмный дядя Люка.', related: ['Татуин'] },
      { name: 'Бейл Органа', swapiType: 'people', imgId: '98', badge: 'canon', desc: 'Приёмный отец Леи, сенатор.', related: ['Альдераан', 'Лея Органа'] },
      { name: 'Биб Фортуна', swapiType: 'people', imgId: '99', badge: 'canon', desc: 'Тви’лек, мажордом Джаббы.', related: ['Джабба Хатт'] },
      { name: 'Саймон Фендер', swapiType: null, imgId: null, badge: 'canon', desc: 'Мажордом Джаббы.', related: ['Джабба Хатт'] },
      { name: 'Гарм Бел Иблис', swapiType: null, imgId: null, badge: 'canon', desc: 'Министр Империи.', related: ['Империя'] },
      { name: 'Уилхафф Таркин', swapiType: 'people', imgId: '100', badge: 'canon', desc: 'Гранд-мофф, командующий Звездой Смерти.', related: ['Звезда Смерти', 'Империя'] },
      { name: 'Директор Кренник', swapiType: null, imgId: null, badge: 'canon', desc: 'Директор Имперской разведки.', related: ['Империя'] },
      { name: 'Мофф Гидеон', swapiType: null, imgId: null, badge: 'canon', desc: 'Имперский мофф, охотник за Грогу.', related: ['Грогу', 'Империя'] },
      { name: 'Адмирал Пиетт', swapiType: null, imgId: null, badge: 'canon', desc: 'Адмирал флота Вейдера.', related: ['Дарт Вейдер'] },
      { name: 'Капитан Пеллеон', swapiType: null, imgId: null, badge: 'legends', desc: 'Один из лучших имперских командиров.', related: ['Империя'] },
      { name: 'Адмирал Даала', swapiType: null, imgId: null, badge: 'legends', desc: 'Имперский адмирал Legends.', related: ['Империя'] },
      { name: 'Сноук (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'В Legends Сноук — иная сущность.', related: ['Сноук'] },

      // --- Дроиды ---
      { name: 'R2-D2', swapiType: 'people', imgId: '3', badge: 'canon', desc: 'Астромех, верный спутник Люка и Энакина.', related: ['C-3PO', 'Люк Скайуокер'] },
      { name: 'C-3PO', swapiType: 'people', imgId: '2', badge: 'canon', desc: 'Протокольный дроид.', related: ['R2-D2'] },
      { name: 'BB-8', swapiType: 'people', imgId: '49', badge: 'canon', desc: 'Астромех По Дэмерона.', related: ['По Дэмерон'] },
      { name: 'K-2SO', swapiType: null, imgId: null, badge: 'canon', desc: 'Перепрограммированный имперский дроид.', related: ['Империя'] },
      { name: 'IG-11', swapiType: null, imgId: null, badge: 'canon', desc: 'Дроид-охотник, ставший нянькой.', related: ['Дин Джарин', 'Грогу'] },
      { name: 'HK-47', swapiType: null, imgId: null, badge: 'legends', desc: 'Дроид-убийца Ревана.', related: ['Дарт Реван'] },
      { name: 'T3-M4', swapiType: null, imgId: null, badge: 'legends', desc: 'Астромех Ревана.', related: ['Дарт Реван'] },
      { name: 'G0-T0', swapiType: null, imgId: null, badge: 'legends', desc: 'Дроид, создавший преступную империю.', related: [] },
      { name: 'MD-5', swapiType: null, imgId: null, badge: 'legends', desc: 'Медицинский дроид Триокулуса.', related: [] },
      { name: 'Трипио (T-3PO)', swapiType: null, imgId: null, badge: 'legends', desc: 'Протокольный дроид, созданный Энакином.', related: ['Энакин Скайуокер'] },
      { name: 'Дроид-паук', swapiType: null, imgId: null, badge: 'canon', desc: 'Малый дроид-разведчик.', related: [] },
      { name: 'Дроидека', swapiType: null, imgId: null, badge: 'canon', desc: 'Боевой дроид-роллер сепаратистов.', related: ['Войны клонов'] },
      { name: 'B1 battle droid', swapiType: null, imgId: null, badge: 'canon', desc: 'Стандартный дроид КНС.', related: ['Войны клонов'] },
      { name: 'B2 super battle droid', swapiType: null, imgId: null, badge: 'canon', desc: 'Тяжёлый боевой дроид КНС.', related: ['Войны клонов'] },
      { name: 'Дроид-ассасин', swapiType: null, imgId: null, badge: 'canon', desc: 'Боевой дроид-убийца.', related: [] },
      { name: 'Дроид-тактик', swapiType: null, imgId: null, badge: 'canon', desc: 'Командный дроид КНС.', related: [] },
      { name: 'Дроид-сорвиголова', swapiType: null, imgId: null, badge: 'canon', desc: 'Пилот-дроид сепаратистов.', related: [] },
      { name: 'Дроид-палач', swapiType: null, imgId: null, badge: 'canon', desc: 'Тяжёлый дроид-убийца.', related: [] },
      { name: 'Дроид-охранник', swapiType: null, imgId: null, badge: 'canon', desc: 'Охранный дроид.', related: [] },
      { name: 'Дроид-снайпер', swapiType: null, imgId: null, badge: 'canon', desc: 'Снайпер-дроид.', related: [] },

      // --- Клоны ---
      { name: 'Капитан Рекс', swapiType: null, imgId: null, badge: 'canon', desc: 'Клон-капитан 501-го легиона.', related: ['Войны клонов', 'Асока Тано'] },
      { name: 'Коммандер Коди', swapiType: null, imgId: null, badge: 'canon', desc: 'Клон-коммандер 212-го.', related: ['Оби-Ван Кеноби'] },
      { name: 'Коммандер Блай', swapiType: null, imgId: null, badge: 'canon', desc: 'Клон-коммандер 327-го.', related: [] },
      { name: 'Коммандер Григор', swapiType: null, imgId: null, badge: 'canon', desc: 'Клон-коммандер Мейса Винду.', related: ['Мейс Винду'] },
      { name: 'ARC-трёпер Файвз', swapiType: null, imgId: null, badge: 'canon', desc: 'ARC-клон, обнаруживший чипы.', related: ['Контрольный чип'] },
      { name: 'Эхо', swapiType: null, imgId: null, badge: 'canon', desc: 'ARC-клон, член Отряда 99.', related: ['Отряд 99'] },
      { name: 'Клон 99', swapiType: null, imgId: null, badge: 'canon', desc: 'Дефективный клон, ставший героем.', related: [] },
      { name: 'Хантер', swapiType: null, imgId: null, badge: 'canon', desc: 'Лидер Отряда 99.', related: ['Отряд 99'] },
      { name: 'Рекер', swapiType: null, imgId: null, badge: 'canon', desc: 'Снайпер Отряда 99.', related: ['Отряд 99'] },
      { name: 'Тек', swapiType: null, imgId: null, badge: 'canon', desc: 'Техник Отряда 99.', related: ['Отряд 99'] },
      { name: 'Кроссхейр', swapiType: null, imgId: null, badge: 'canon', desc: 'Меткий стрелок, предавший Отряд 99.', related: ['Отряд 99'] },
      { name: 'Рампаж', swapiType: null, imgId: null, badge: 'canon', desc: 'Тяжёлый пехотинец.', related: ['Отряд 99'] },
      { name: 'Клон-сержант', swapiType: null, imgId: null, badge: 'canon', desc: 'Стандартный сержант клонов.', related: [] },
      { name: 'Клон-лейтенант', swapiType: null, imgId: null, badge: 'canon', desc: 'Стандартный лейтенант клонов.', related: [] },
      { name: 'Капитан Фаза', swapiType: null, imgId: null, badge: 'canon', desc: 'Клон-капитан с характерной татуировкой.', related: [] },
      { name: 'Воин', swapiType: null, imgId: null, badge: 'canon', desc: 'Клон-дезертир с Салукемая.', related: [] },
      { name: 'Куинлан Вос', swapiType: 'people', imgId: '101', badge: 'canon', desc: 'Джедай-мастер, вёл разведку в Войнах клонов.', related: ['Войны клонов'] },
      { name: 'Ксиан Амар', swapiType: null, imgId: null, badge: 'legends', desc: 'Клон-спецназ Legends.', related: [] },

      // --- Легенды (персонажи) ---
      { name: 'Старкиллер (Гален Марек)', swapiType: null, imgId: null, badge: 'legends', desc: 'Тайный ученик Вейдера.', related: ['Дарт Вейдер'] },
      { name: 'Джухани', swapiType: null, imgId: null, badge: 'legends', desc: 'Котоподобный джедай KOTOR.', related: [] },
      { name: 'Корран Хорн', swapiType: null, imgId: null, badge: 'legends', desc: 'Пилот X-wing и джедай-мастер.', related: ['X-wing'] },
      { name: 'Каллиста Минг', swapiType: null, imgId: null, badge: 'legends', desc: 'Джедай, возлюбленная Люка.', related: ['Люк Скайуокер'] },
      { name: 'Кайл Катарн (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'Герой Dark Forces.', related: [] },
      { name: 'Кандерус Ордо', swapiType: null, imgId: null, badge: 'legends', desc: 'Мандалорский наёмник в KOTOR.', related: [] },
      { name: 'Мисс', swapiType: null, imgId: null, badge: 'legends', desc: 'Тви’лечка-техник в KOTOR.', related: [] },
      { name: 'Заалбар', swapiType: null, imgId: null, badge: 'legends', desc: 'Вуки-охотник, компаньон Ревана.', related: ['Дарт Реван'] },
      { name: 'Джоли Биндо', swapiType: null, imgId: null, badge: 'legends', desc: 'Контрабандист, компаньон Ревана.', related: ['Дарт Реван'] },
      { name: 'Карт Онадэр', swapiType: null, imgId: null, badge: 'legends', desc: 'Пилот, компаньон Ревана.', related: ['Дарт Реван'] },
      { name: 'Вишас Марр', swapiType: null, imgId: null, badge: 'legends', desc: 'Миралука, ученица Нихилуса.', related: ['Дарт Нихилус'] },
      { name: 'Крейя', swapiType: null, imgId: null, badge: 'legends', desc: 'Ситх-леди, наставница Изгнанницы.', related: ['Дарт Трейя'] },
      { name: 'А\'Шарад Хетт (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'Джедай, ставший Крэйтом.', related: ['Дарт Крэйт'] },
      { name: 'Миракс Террик', swapiType: null, imgId: null, badge: 'legends', desc: 'Контрабандистка, жена Коррана.', related: ['Корран Хорн'] },
      { name: 'Борск Фей\'лия', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер, выживший при Приказе 66.', related: ['Приказ 66'] },
      { name: 'Кип Дюррон', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер с чувством юмора.', related: [] },
      { name: 'Тенел Ка', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер боевых искусств.', related: [] },
      { name: 'Скай\'вард', swapiType: null, imgId: null, badge: 'legends', desc: 'Выживший при Приказе 66.', related: ['Приказ 66'] },
      { name: 'Кам Солусар', swapiType: null, imgId: null, badge: 'legends', desc: 'Герой Войн клонов в Legends.', related: ['Войны клонов'] },
      { name: 'Икрит', swapiType: null, imgId: null, badge: 'legends', desc: 'Пушистый джедай, обученный Йодой.', related: ['Йода'] },
      { name: 'Джейсен Соло', swapiType: null, imgId: null, badge: 'legends', desc: 'Сын Хана и Леи, ставший Дартом Каэдусом.', related: ['Хан Соло', 'Лея Органа'] },
      { name: 'Джейна Соло', swapiType: null, imgId: null, badge: 'legends', desc: 'Дочь Хана и Леи, джедай-мечница.', related: ['Хан Соло', 'Лея Органа'] },
      { name: 'Энакин Соло', swapiType: null, imgId: null, badge: 'legends', desc: 'Младший сын, погиб в Юужань-вонгской войне.', related: ['Юужань-вонгская война'] },
      { name: 'Тенел Ка (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'Мастер боевых искусств.', related: [] },
      { name: 'Скай\'вард (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'Выживший джедай.', related: [] },
      { name: 'Дарт Плэгас (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'Учитель Палпатина в романе.', related: ['Палпатин'] },
      { name: 'Дарт Бэйн (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'Ситх, установивший Правило двух.', related: ['Правило двух'] },
      { name: 'Тёмный Страйдер', swapiType: null, imgId: null, badge: 'legends', desc: 'Один из первых ситхов.', related: [] },
      { name: 'Скайуокер (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'Общее название для членов семьи в Legends.', related: ['Люк Скайуокер'] },
      { name: 'Триокулус', swapiType: null, imgId: null, badge: 'legends', desc: 'Ситх-близнец Триумвирата.', related: [] },
      { name: 'Триумвират ситхов', swapiType: null, imgId: null, badge: 'legends', desc: 'Три ситха-лорда в Холодной войне.', related: ['Холодная война'] },

      // --- Второстепенные ---
      { name: 'Биб Фортуна (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'Мажордом Джаббы в Legends.', related: ['Джабба Хатт'] },
      { name: 'Адмирал Мотти', swapiType: null, imgId: null, badge: 'canon', desc: 'Имперский адмирал.', related: ['Империя'] },
      { name: 'Генерал Гривус', swapiType: 'people', imgId: '102', badge: 'canon', desc: 'Киборг-генерал КНС, коллекционер световых мечей.', related: ['Войны клонов', 'Утапау'] },
      { name: 'Нут Ганрей', swapiType: 'people', imgId: '103', badge: 'canon', desc: 'Вице-король Торговой федерации.', related: ['Набу'] },
      { name: 'Уот Тамбор', swapiType: 'people', imgId: '104', badge: 'canon', desc: 'Сенатор Набу.', related: ['Набу'] },
      { name: 'Орн Фри Та', swapiType: 'people', imgId: '105', badge: 'canon', desc: 'Сенатор Рилота, друг Падме.', related: ['Падме Амидала'] },
      { name: 'Джа-Джа Бинкс', swapiType: 'people', imgId: '106', badge: 'canon', desc: 'Гунган, сенатор Набу.', related: ['Набу'] },
      { name: 'Босс Насс', swapiType: 'people', imgId: '107', badge: 'canon', desc: 'Лидер гунганов.', related: ['Набу'] },
      { name: 'Капитан Панака', swapiType: 'people', imgId: '108', badge: 'canon', desc: 'Капитан охраны Падме.', related: ['Падме Амидала'] },
      { name: 'Корде', swapiType: 'people', imgId: '109', badge: 'canon', desc: 'Двойник Падме, погибла на Набу.', related: ['Падме Амидала'] },
      { name: 'Сабе', swapiType: null, imgId: null, badge: 'canon', desc: 'Мандалорская воительница, сестра Бо-Катан.', related: ['Мандалор'] },
      { name: 'Бо-Катан Крайз', swapiType: null, imgId: null, badge: 'canon', desc: 'Мандалорская правительница.', related: ['Мандалор'] },
      { name: 'Урса Врен', swapiType: null, imgId: null, badge: 'canon', desc: 'Клан Врен.', related: ['Мандалор'] },
      { name: 'Тристан Врен', swapiType: null, imgId: null, badge: 'canon', desc: 'Мандалорский воин, брат Сабин.', related: ['Мандалор'] },
      { name: 'Фенн Рау', swapiType: null, imgId: null, badge: 'canon', desc: 'Мандалорский наёмник, союзник Бобы.', related: ['Боба Фетт'] },
      { name: 'Мейс Винду (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'В Legends раскрыт глубже.', related: ['Мейс Винду'] },
      { name: 'Квай-Гон (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'В Legends — больше деталей биографии.', related: ['Квай-Гон Джинн'] },
      { name: 'Йода (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'В Legends — более 800 лет служения.', related: ['Йода'] },
      { name: 'Энакин Скайуокер', swapiType: 'people', imgId: '11', badge: 'canon', desc: 'Избранный, ставший Дартом Вейдером.', related: ['Дарт Вейдер', 'Татуин'] },
      { name: 'Рей (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'Альтернативная версия Рей в Legends.', related: ['Рей'] },
      { name: 'Бен Соло (Ребёнок)', swapiType: null, imgId: null, badge: 'canon', desc: 'Сын Хана и Леи в детстве.', related: ['Кайло Рен'] },
      { name: 'Сноук (Первый Орден)', swapiType: null, imgId: null, badge: 'canon', desc: 'Верховный лидер Первого Ордена.', related: ['Первый Орден'] },
      { name: 'Энрик Pryde', swapiType: null, imgId: null, badge: 'canon', desc: 'Генерал Первого Ордена.', related: ['Первый Орден'] },
      { name: 'Армитаж Хакс', swapiType: 'people', imgId: '110', badge: 'canon', desc: 'Генерал Первого Ордена, сын имперского офицера.', related: ['Первый Орден'] },
      { name: 'Финес', swapiType: null, imgId: null, badge: 'canon', desc: 'Инженер Сопротивления.', related: [] },
      { name: 'Роуз Тико', swapiType: null, imgId: null, badge: 'canon', desc: 'Инженер Сопротивления.', related: [] },
      { name: 'Вице-адмирал Холдо', swapiType: null, imgId: null, badge: 'canon', desc: 'Героиня Сопротивления, таран гипердрайвом.', related: ['Сопротивление'] },
      { name: 'Зори Блисс', swapiType: null, imgId: null, badge: 'canon', desc: 'Мастер шпионажа Сопротивления.', related: [] },
      { name: 'Таллин', swapiType: null, imgId: null, badge: 'canon', desc: 'Шпион Сопротивления.', related: [] },
      { name: 'Карсон Тева', swapiType: null, imgId: null, badge: 'canon', desc: 'Пилот Новой Республики.', related: ['Новая Республика'] },
      { name: 'Гидеон Хэск', swapiType: null, imgId: null, badge: 'canon', desc: 'Имперский офицер, охотник за Грогу.', related: ['Грогу'] },
      { name: 'Мофф Гидеон (Мандалорец)', swapiType: null, imgId: null, badge: 'canon', desc: 'Имперский мофф с тёмным мечом.', related: ['Дарксабер'] },
      { name: 'Паз Визсла', swapiType: null, imgId: null, badge: 'canon', desc: 'Мандалорский воин, сторонник традиций.', related: ['Мандалор'] },
      { name: 'Коська Ривз', swapiType: null, imgId: null, badge: 'canon', desc: 'Мандалорский наёмник.', related: ['Мандалор'] },
      { name: 'Акс Вулф', swapiType: null, imgId: null, badge: 'canon', desc: 'Мандалорский воин, лидер клана.', related: ['Мандалор'] },
      { name: 'Пелли Мотто', swapiType: null, imgId: null, badge: 'canon', desc: 'Механик на Татуине.', related: ['Татуин'] },
      { name: 'Тион Медон', swapiType: null, imgId: null, badge: 'canon', desc: 'Джедай-ученик, погибший на Илуме.', related: ['Илум'] },
      { name: 'Сол', swapiType: null, imgId: null, badge: 'canon', desc: 'Джедай-мастер в «Аколите».', related: [] },
      { name: 'Оша', swapiType: null, imgId: null, badge: 'canon', desc: 'Близнец Мэй в «Аколите».', related: ['Брендок'] },
      { name: 'Мэй', swapiType: null, imgId: null, badge: 'canon', desc: 'Тёмная ученица в «Аколите».', related: ['Брендок'] },
      { name: 'Кимир', swapiType: null, imgId: null, badge: 'canon', desc: 'Тёмный ситх в «Аколите».', related: [] },
      { name: 'Йорд Фандар', swapiType: null, imgId: null, badge: 'canon', desc: 'Джедай-мастер в «Аколите».', related: [] },
      { name: 'Индара', swapiType: null, imgId: null, badge: 'canon', desc: 'Джедай в «Аколите».', related: [] },
      { name: 'Джеки Лон', swapiType: null, imgId: null, badge: 'canon', desc: 'Джедай в «Аколите».', related: [] },
      { name: 'Вернестра Рво', swapiType: null, imgId: null, badge: 'canon', desc: 'Джедай-мастер в «Аколите».', related: [] },
      { name: 'Торбин', swapiType: null, imgId: null, badge: 'canon', desc: 'Джедай в «Аколите».', related: [] },
      { name: 'Мог', swapiType: null, imgId: null, badge: 'canon', desc: 'Помощник Кимира в «Аколите».', related: ['Кимир'] }
    ]
  },

  /* ============================================================
     ТЕХНОЛОГИИ
     ============================================================ */
  tech: {
    title: 'ТЕХНОЛОГИИ',
    icon: 'fa-microchip',
    description: 'Оружие, корабли, дроиды, супероружие.',
    subs: ['Оружие', 'Корабли', 'Дроиды', 'Супероружие', 'Классы'],
    entries: [
      // --- Оружие ---
      { name: 'Световой меч', swapiType: null, imgId: null, badge: 'canon', desc: 'Оружие джедаев и ситхов.', related: ['Илум', 'Дарт Вейдер', 'Люк Скайуокер'] },
      { name: 'Дарксабер', swapiType: null, imgId: null, badge: 'canon', desc: 'Тёмный меч мандалорцев.', related: ['Мандалор'] },
      { name: 'Двойной световой меч', swapiType: null, imgId: null, badge: 'canon', desc: 'Меч с двумя клинками (Дарт Мол).', related: ['Дарт Мол'] },
      { name: 'Световой меч-посох', swapiType: null, imgId: null, badge: 'canon', desc: 'Меч с длинной рукоятью (Сноук).', related: ['Сноук'] },
      { name: 'Кёрстед световой меч', swapiType: null, imgId: null, badge: 'canon', desc: 'Меч с изогнутой рукоятью (Дуку).', related: ['Дарт Тиранус'] },
      { name: 'Бластер', swapiType: null, imgId: null, badge: 'canon', desc: 'Плазменное стрелковое оружие.', related: ['Хан Соло'] },
      { name: 'Тяжёлый бластер', swapiType: null, imgId: null, badge: 'canon', desc: 'Усиленный бластер.', related: [] },
      { name: 'Бластер-пистолет', swapiType: null, imgId: null, badge: 'canon', desc: 'Короткое стрелковое оружие.', related: [] },
      { name: 'Бластерная винтовка', swapiType: null, imgId: null, badge: 'canon', desc: 'Длинное стрелковое оружие.', related: [] },
      { name: 'Дисраптор', swapiType: null, imgId: null, badge: 'canon', desc: 'Дезинтегратор, запрещён.', related: [] },
      { name: 'Ионная пушка', swapiType: null, imgId: null, badge: 'canon', desc: 'Выводит из строя электронику.', related: [] },
      { name: 'Вибромеч', swapiType: null, imgId: null, badge: 'canon', desc: 'Клинок с ультразвуковой вибрацией.', related: [] },
      { name: 'Вибро-нож', swapiType: null, imgId: null, badge: 'canon', desc: 'Короткий виброклинок.', related: [] },
      { name: 'Слэгтроуэр', swapiType: null, imgId: null, badge: 'canon', desc: 'Огнестрельное оружие.', related: [] },
      { name: 'Лучевая пушка', swapiType: null, imgId: null, badge: 'canon', desc: 'Тяжёлое орудие.', related: [] },
      { name: 'Турболазер', swapiType: null, imgId: null, badge: 'canon', desc: 'Корабельное орудие.', related: ['Звёздный разрушитель'] },
      { name: 'Суперлазер', swapiType: null, imgId: null, badge: 'canon', desc: 'Оружие Звезды Смерти.', related: ['Звезда Смерти'] },
      { name: 'Амбанская фазово-импульсная винтовка', swapiType: null, imgId: null, badge: 'canon', desc: 'Снайперка Дина.', related: ['Дин Джарин'] },
      { name: 'Ракетный ранец', swapiType: null, imgId: null, badge: 'canon', desc: 'Реактивный ранец мандалорцев.', related: ['Мандалор'] },
      { name: 'Термальный детонатор', swapiType: null, imgId: null, badge: 'canon', desc: 'Мощная взрывчатка.', related: [] },
      { name: 'Электрошокер', swapiType: null, imgId: null, badge: 'canon', desc: 'Подавление и пытки.', related: [] },
      { name: 'Кистевой бластер', swapiType: null, imgId: null, badge: 'canon', desc: 'Встроенный в наруч.', related: [] },
      { name: 'Дроид-бластер', swapiType: null, imgId: null, badge: 'canon', desc: 'Встроенное оружие дроида.', related: [] },
      { name: 'Форс-пика', swapiType: null, imgId: null, badge: 'legends', desc: 'Оружие ситхов.', related: [] },
      { name: 'Блэйзер', swapiType: null, imgId: null, badge: 'legends', desc: 'Оружие ситхов, стреляющее молниями.', related: [] },
      { name: 'Суперлазер (Легенды)', swapiType: null, imgId: null, badge: 'legends', desc: 'В Legends было несколько типов.', related: ['Суперлазер'] },
      { name: 'Дроид-детонатор', swapiType: null, imgId: null, badge: 'canon', desc: 'Дроид-бомба.', related: [] },
      { name: 'Тяжёлый лазер', swapiType: null, imgId: null, badge: 'canon', desc: 'Стационарное орудие.', related: [] },
      { name: 'Плазменная пушка', swapiType: null, imgId: null, badge: 'canon', desc: 'Стреляет плазмой.', related: [] },
      { name: 'Ракетная установка', swapiType: null, imgId: null, badge: 'canon', desc: 'Метательное оружие.', related: [] },
      { name: 'Огнемёт', swapiType: null, imgId: null, badge: 'canon', desc: 'Струйное оружие.', related: [] },
      { name: 'Сканер', swapiType: null, imgId: null, badge: 'canon', desc: 'Сканирующее устройство.', related: [] },
      { name: 'Джетпак', swapiType: null, imgId: null, badge: 'canon', desc: 'Реактивный ранец.', related: ['Мандалор'] },
      { name: 'Джамппак', swapiType: null, imgId: null, badge: 'canon', desc: 'Прыжковый ранец.', related: [] },
      { name: 'Силовой щит', swapiType: null, imgId: null, badge: 'canon', desc: 'Защитное поле.', related: [] },
      { name: 'Персональный щит', swapiType: null, imgId: null, badge: 'canon', desc: 'Щит для пехоты.', related: [] },
      { name: 'Прицел', swapiType: null, imgId: null, badge: 'canon', desc: 'Оптическое устройство.', related: [] },
      { name: 'Ночное зрение', swapiType: null, imgId: null, badge: 'canon', desc: 'Оптика ночного видения.', related: [] },
      { name: 'Крюк-кошка', swapiType: null, imgId: null, badge: 'canon', desc: 'Вспомогательное устройство.', related: [] },
      { name: 'Плазма-граната', swapiType: null, imgId: null, badge: 'canon', desc: 'Осколочная граната.', related: [] },
      { name: 'Ионная граната', swapiType: null, imgId: null, badge: 'canon', desc: 'Выводит электронику.', related: [] },
      { name: 'ЭМИ-граната', swapiType: null, imgId: null, badge: 'canon', desc: 'Электромагнитный импульс.', related: [] },
      { name: 'Дымовая граната', swapiType: null, imgId: null, badge: 'canon', desc: 'Маскировка.', related: [] },
      { name: 'Ослепляющая граната', swapiType: null, imgId: null, badge: 'canon', desc: 'Вспышка.', related: [] },

      // --- Корабли (канон) ---
      { name: 'Тысячелетний сокол', swapiType: 'starships', imgId: '10', badge: 'canon', desc: 'YT-1300 Хана Соло.', related: ['Хан Соло', 'Кореллия'] },
      { name: 'X-wing', swapiType: 'starships', imgId: '12', badge: 'canon', desc: 'Истребитель Альянса.', related: ['Битва при Явине'] },
      { name: 'TIE fighter', swapiType: 'starships', imgId: '13', badge: 'canon', desc: 'Истребитель Империи.', related: ['Империя'] },
      { name: 'TIE Advanced', swapiType: null, imgId: null, badge: 'canon', desc: 'Улучшенный TIE Вейдера.', related: ['Дарт Вейдер'] },
      { name: 'TIE Interceptor', swapiType: null, imgId: null, badge: 'canon', desc: 'Быстрый перехватчик Империи.', related: [] },
      { name: 'TIE Bomber', swapiType: null, imgId: null, badge: 'canon', desc: 'Бомбардировщик Империи.', related: [] },
      { name: 'TIE Defender', swapiType: null, imgId: null, badge: 'canon', desc: 'Тяжёлый истребитель Империи.', related: [] },
      { name: 'TIE Silencer', swapiType: null, imgId: null, badge: 'canon', desc: 'Истребитель Кайло Рена.', related: ['Кайло Рен'] },
      { name: 'TIE Whisper', swapiType: null, imgId: null, badge: 'canon', desc: 'Улучшенный TIE.', related: [] },
      { name: 'TIE Reaper', swapiType: null, imgId: null, badge: 'canon', desc: 'Транспортный TIE.', related: [] },
      { name: 'TIE Striker', swapiType: null, imgId: null, badge: 'canon', desc: 'Атмосферный TIE.', related: [] },
      { name: 'Звёздный разрушитель', swapiType: null, imgId: null, badge: 'canon', desc: 'Крупный корабль Империи.', related: ['Империя'] },
      { name: 'Сверхзвёздный разрушитель «Палач»', swapiType: null, imgId: null, badge: 'legends', desc: 'Флагман Вейдера.', related: ['Дарт Вейдер'] },
      { name: 'Y-wing', swapiType: null, imgId: null, badge: 'canon', desc: 'Бомбардировщик Альянса.', related: ['Битва при Явине'] },
      { name: 'A-wing', swapiType: null, imgId: null, badge: 'canon', desc: 'Перехватчик Альянса.', related: [] },
      { name: 'B-wing', swapiType: null, imgId: null, badge: 'canon', desc: 'Тяжёлый бомбардировщик.', related: [] },
      { name: 'U-wing', swapiType: null, imgId: null, badge: 'canon', desc: 'Транспорт Альянса.', related: [] },
      { name: 'N-1 звездный истребитель', swapiType: null, imgId: null, badge: 'canon', desc: 'Истребитель Набу.', related: ['Набу'] },
      { name: 'Razor Crest', swapiType: null, imgId: null, badge: 'canon', desc: 'Корабль Дина.', related: ['Дин Джарин'] },
      { name: 'N-1 (Мандалорец)', swapiType: null, imgId: null, badge: 'canon', desc: 'Новый корабль Дина.', related: ['Дин Джарин'] },
      { name: 'Ghost', swapiType: null, imgId: null, badge: 'canon', desc: 'Корабль Геры Синдуллы.', related: ['Лотал'] },
      { name: 'Phantom', swapiType: null, imgId: null, badge: 'canon', desc: 'Шаттл «Призрака».', related: ['Ghost'] },
      { name: 'Jedi starfighter', swapiType: 'starships', imgId: '11', badge: 'canon', desc: 'Истребитель джедаев.', related: ['Орден джедаев'] },
      { name: 'Jedi Vector', swapiType: null, imgId: null, badge: 'canon', desc: 'Истребитель джедаев.', related: ['Орден джедаев'] },
      { name: 'Naboo royal starship', swapiType: null, imgId: null, badge: 'canon', desc: 'Королевский корабль Набу.', related: ['Набу'] },
      { name: 'Solar Sailer', swapiType: null, imgId: null, badge: 'canon', desc: 'Корабль Дуку.', related: ['Дарт Тиранус'] },
      { name: 'Slave I', swapiType: 'starships', imgId: '14', badge: 'canon', desc: 'Корабль Джанго и Бобы Феттов.', related: ['Боба Фетт', 'Джанго Фетт'] },
      { name: 'Lambda-class shuttle', swapiType: null, imgId: null, badge: 'canon', desc: 'Имперский шаттл.', related: ['Империя'] },
      { name: 'Sentinel-class shuttle', swapiType: null, imgId: null, badge: 'canon', desc: 'Имперский шаттл.', related: ['Империя'] },
      { name: 'CR90 corvette (Тантив IV)', swapiType: null, imgId: null, badge: 'canon', desc: 'Корвет Леи.', related: ['Лея Органа'] },
      { name: 'Nebulon-B frigate', swapiType: null, imgId: null, badge: 'canon', desc: 'Фрегат Альянса.', related: [] },
      { name: 'MC80 Mon Calamari cruiser', swapiType: null, imgId: null, badge: 'canon', desc: 'Крейсер Акбара.', related: ['Адмирал Акбар', 'Мон-Кала'] },
      { name: 'Home One', swapiType: null, imgId: null, badge: 'canon', desc: 'Флагман Акбара.', related: ['Адмирал Акбар'] },
      { name: 'Venator-class Star Destroyer', swapiType: null, imgId: null, badge: 'canon', desc: 'Разрушитель Республики.', related: ['Войны клонов'] },
      { name: 'Providence-class dreadnought', swapiType: null, imgId: null, badge: 'canon', desc: 'Флагман Гривуса.', related: ['Генерал Гривус'] },
      { name: 'Lucrehulk-class battleship', swapiType: null, imgId: null, badge: 'canon', desc: 'Корабль-дроид КНС.', related: ['Войны клонов'] },
      { name: 'Malevolence', swapiType: null, imgId: null, badge: 'canon', desc: 'Супероружие КНС.', related: ['Войны клонов'] },
      { name: 'Resurgent-class Star Destroyer', swapiType: null, imgId: null, badge: 'canon', desc: 'Разрушитель Первого Ордена.', related: ['Первый Орден'] },
      { name: 'Supremacy', swapiType: null, imgId: null, badge: 'canon', desc: 'Флагман Первого Ордена.', related: ['Первый Орден'] },
      { name: 'Raddus (MC85 Star Cruiser)', swapiType: null, imgId: null, badge: 'canon', desc: 'Флагман Сопротивления.', related: [] },
      { name: 'Liberty (MC80)', swapiType: null, imgId: null, badge: 'canon', desc: 'Крейсер Альянса.', related: [] },
      { name: 'Mon Calamari cruiser', swapiType: null, imgId: null, badge: 'canon', desc: 'Крейсер-каламари.', related: ['Мон-Кала'] },
      { name: 'Vanguard', swapiType: null, imgId: null, badge: 'canon', desc: 'Фрегат Альянса.', related: [] },
      { name: 'Millennium Falcon (оригинал)', swapiType: null, imgId: null, badge: 'canon', desc: 'Изначальный YT-1300.', related: ['Тысячелетний сокол'] },
      { name: 'J-type 327 Nubian', swapiType: null, imgId: null, badge: 'canon', desc: 'Королевский корабль Набу.', related: ['Набу'] },
      { name: 'H-type Nubian yacht', swapiType: null, imgId: null, badge: 'canon', desc: 'Яхта Падме.', related: ['Падме Амидала'] },
      { name: 'Naboo starfighter (новый)', swapiType: null, imgId: null, badge: 'canon', desc: 'Новый истребитель Набу.', related: ['Набу'] },
      { name: 'Executor', swapiType: null, imgId: null, badge: 'canon', desc: 'Флагман Вейдера.', related: ['Дарт Вейдер'] },
      { name: 'Devastator', swapiType: null, imgId: null, badge: 'canon', desc: 'Разрушитель Вейдера.', related: ['Дарт Вейдер'] },
      { name: 'Stardestroyer (Империя)', swapiType: null, imgId: null, badge: 'canon', desc: 'Стандартный разрушитель.', related: ['Империя'] },
      { name: 'Ravager', swapiType: null, imgId: null, badge: 'canon', desc: 'Флагман Первого Ордена.', related: ['Первый Орден'] },

      // --- Корабли (Легенды) ---
      { name: 'Ebon Hawk', swapiType: null, imgId: null, badge: 'legends', desc: 'Корабль Ревана.', related: ['Дарт Реван'] },
      { name: 'Leviathan', swapiType: null, imgId: null, badge: 'legends', desc: 'Флагман Малака.', related: ['Дарт Малак'] },
      { name: 'Star Forge', swapiType: null, imgId: null, badge: 'legends', desc: 'Станция Раката.', related: ['Звёздная кузница'] },
      { name: 'Sun Crusher', swapiType: null, imgId: null, badge: 'legends', desc: 'Звездолёт, вызывающий сверхновые.', related: ['Солнечный разрушитель'] },
      { name: 'Executor-class', swapiType: null, imgId: null, badge: 'legends', desc: 'Класс сверхразрушителей.', related: ['Сверхзвёздный разрушитель «Палач»'] },
      { name: 'Eclipse-class', swapiType: null, imgId: null, badge: 'legends', desc: 'Супероружие Палпатина.', related: ['Палпатин'] },
      { name: 'World Devastator', swapiType: null, imgId: null, badge: 'legends', desc: 'Корабль-фабрика.', related: [] },
      { name: 'Dreadnaught-class', swapiType: null, imgId: null, badge: 'legends', desc: 'Тяжёлый крейсер.', related: [] },
      { name: 'Victory-class', swapiType: null, imgId: null, badge: 'legends', desc: 'Ранний разрушитель.', related: [] },
      { name: 'Nebula-class', swapiType: null, imgId: null, badge: 'legends', desc: 'Разрушитель Новой Республики.', related: ['Новая Республика'] },
      { name: 'Viscount-class', swapiType: null, imgId: null, badge: 'legends', desc: 'Корабль Мон-Каламари.', related: ['Мон-Кала'] },
      { name: 'A-Wing (Legends)', swapiType: null, imgId: null, badge: 'legends', desc: 'В Legends — больше моделей.', related: ['A-wing'] },
      { name: 'K-wing', swapiType: null, imgId: null, badge: 'legends', desc: 'Тяжёлый бомбардировщик.', related: [] },
      { name: 'E-wing', swapiType: null, imgId: null, badge: 'legends', desc: 'Истребитель Новой Республики.', related: ['Новая Республика'] },
      { name: 'Skipray Blastboat', swapiType: null, imgId: null, badge: 'legends', desc: 'Тяжёлый истребитель.', related: [] },
      { name: 'YT-2400', swapiType: null, imgId: null, badge: 'legends', desc: 'Модель грузового корабля.', related: [] },
      { name: 'Moldy Crow', swapiType: null, imgId: null, badge: 'legends', desc: 'Корабль Кайла Катарна.', related: ['Кайл Катарн'] },
      { name: 'Outrider', swapiType: null, imgId: null, badge: 'legends', desc: 'Корабль Дэш Рендара.', related: [] },
      { name: 'Wild Karrde', swapiType: null, imgId: null, badge: 'legends', desc: 'Корабль Талон Каррде.', related: ['Талон Каррде'] },
      { name: 'Errant Venture', swapiType: null, imgId: null, badge: 'legends', desc: 'Разрушитель Бостер Террик.', related: [] },
      { name: 'Pulsar Skate', swapiType: null, imgId: null, badge: 'legends', desc: 'Корабль Миракс Террик.', related: ['Миракс Террик'] },

      // --- Супероружие ---
      { name: 'Звезда Смерти', swapiType: null, imgId: null, badge: 'canon', desc: 'Боевая станция Империи.', related: ['Битва при Явине', 'Уничтожение Альдераана'] },
      { name: 'Звезда Смерти II', swapiType: null, imgId: null, badge: 'canon', desc: 'Улучшенная версия.', related: ['Битва при Эндоре'] },
      { name: 'Старкиллер', swapiType: null, imgId: null, badge: 'canon', desc: 'Супероружие Первого Ордена.', related: ['Первый Орден'] },
      { name: 'Звёздная кузница', swapiType: null, imgId: null, badge: 'legends', desc: 'Станция Раката.', related: ['Star Forge', 'Дарт Реван'] },
      { name: 'Солнечный разрушитель', swapiType: null, imgId: null, badge: 'legends', desc: 'Вызывает сверхновую.', related: ['Sun Crusher'] },
      { name: 'Галактическая пушка', swapiType: null, imgId: null, badge: 'legends', desc: 'Стреляет через гиперпространство.', related: [] },
      { name: 'Око Сидиуса', swapiType: null, imgId: null, badge: 'legends', desc: 'Оружие Палпатина.', related: ['Палпатин'] },
      { name: 'Молот Врат', swapiType: null, imgId: null, badge: 'legends', desc: 'Ситхское супероружие.', related: ['Ситхи'] },
      { name: 'Герцогиня', swapiType: null, imgId: null, badge: 'canon', desc: 'Оружие Сабин Врен.', related: ['Мандалор'] },
      { name: 'Дефолиатор', swapiType: null, imgId: null, badge: 'canon', desc: 'Уничтожает всю органику.', related: [] },
      { name: 'Шоукен Девайс', swapiType: null, imgId: null, badge: 'legends', desc: 'Устройство вселенского масштаба.', related: [] },
      { name: 'Аеон Энджин', swapiType: null, imgId: null, badge: 'legends', desc: 'Манипулирует временем.', related: [] },
      { name: 'Космическая печь', swapiType: null, imgId: null, badge: 'legends', desc: 'Сжигает планеты.', related: [] },
      { name: 'Молот Богов', swapiType: null, imgId: null, badge: 'legends', desc: 'Древнее супероружие.', related: [] },
      { name: 'Старкиллер (основа)', swapiType: null, imgId: null, badge: 'canon', desc: 'База Первого Ордена.', related: ['Старкиллер'] },
      { name: 'Гиперпространственная пушка', swapiType: null, imgId: null, badge: 'legends', desc: 'Стреляет через гиперпространство.', related: [] },

      // --- Классы ---
      { name: 'Звездолёт', swapiType: null, imgId: null, badge: 'canon', desc: 'Класс малых боевых кораблей.', related: [] },
      { name: 'Корвет', swapiType: null, imgId: null, badge: 'canon', desc: 'Класс 100–200 м.', related: [] },
      { name: 'Фрегат', swapiType: null, imgId: null, badge: 'canon', desc: 'Класс 200–300 м.', related: [] },
      { name: 'Крейсер', swapiType: null, imgId: null, badge: 'canon', desc: 'Класс 300–600 м.', related: [] },
      { name: 'Звёздный разрушитель', swapiType: null, imgId: null, badge: 'canon', desc: 'Класс 800–16000 м.', related: [] },
      { name: 'Дредноут', swapiType: null, imgId: null, badge: 'canon', desc: 'Сверхтяжёлый класс.', related: [] },
      { name: 'Шаттл', swapiType: null, imgId: null, badge: 'canon', desc: 'Транспортный класс.', related: [] },
      { name: 'Бомбардировщик', swapiType: null, imgId: null, badge: 'canon', desc: 'Класс для наземных атак.', related: [] },
      { name: 'Перехватчик', swapiType: null, imgId: null, badge: 'canon', desc: 'Класс быстрых истребителей.', related: [] },
      { name: 'Разведчик', swapiType: null, imgId: null, badge: 'canon', desc: 'Класс разведывательных кораблей.', related: [] },
      { name: 'Линкор', swapiType: null, imgId: null, badge: 'canon', desc: 'Крупный боевой корабль.', related: [] },
      { name: 'Авианосец', swapiType: null, imgId: null, badge: 'canon', desc: 'Корабль-носитель истребителей.', related: [] }
    ]
  },

  /* ============================================================
     ПЛАНЕТЫ
     ============================================================ */
  planets: {
    title: 'ПЛАНЕТЫ',
    icon: 'fa-globe',
    description: 'От Корусанта до неизведанных миров.',
    subs: ['Ядро', 'Среднее кольцо', 'Внешнее кольцо', 'Дикий космос', 'Легенды'],
    entries: [
      { name: 'Корусант', swapiType: 'planets', imgId: '9', badge: 'canon', desc: 'Столица Республики и Империи.', related: ['Храм джедаев на Корусанте', 'Ночь слёз'] },
      { name: 'Альдераан', swapiType: 'planets', imgId: '2', badge: 'canon', desc: 'Мирная планета, уничтожена.', related: ['Уничтожение Альдераана', 'Лея Органа'] },
      { name: 'Татуин', swapiType: 'planets', imgId: '1', badge: 'canon', desc: 'Пустынная планета, родина Скайуокеров.', related: ['Люк Скайуокер', 'Дарт Вейдер', 'Квай-Гон Джинн'] },
      { name: 'Набу', swapiType: 'planets', imgId: '8', badge: 'canon', desc: 'Родная планета Падме.', related: ['Падме Амидала'] },
      { name: 'Джеонозис', swapiType: 'planets', imgId: '17', badge: 'canon', desc: 'Планета-улей, армия дроидов.', related: ['Битва при Джеонезисе', 'Дарт Тиранус'] },
      { name: 'Камино', swapiType: 'planets', imgId: '10', badge: 'canon', desc: 'Планета-океан, армия клонов.', related: ['Джанго Фетт', 'Боба Фетт'] },
      { name: 'Мустафар', swapiType: 'planets', imgId: '13', badge: 'canon', desc: 'Вулканическая планета.', related: ['Дуэль на Мустафаре', 'Дарт Вейдер'] },
      { name: 'Хот', swapiType: 'planets', imgId: '4', badge: 'canon', desc: 'Ледяная планета, база «Эхо».', related: ['Битва при Хоте'] },
      { name: 'Дагоба', swapiType: 'planets', imgId: '5', badge: 'canon', desc: 'Болотистая планета Йоды.', related: ['Йода', 'Люк Скайуокер'] },
      { name: 'Эндор', swapiType: 'planets', imgId: '7', badge: 'canon', desc: 'Лесная луна эвоков.', related: ['Битва при Эндоре'] },
      { name: 'Скариф', swapiType: 'planets', imgId: '19', badge: 'canon', desc: 'Тропическая планета, чертежи.', related: ['Битва при Скарифе'] },
      { name: 'Джедха', swapiType: 'planets', imgId: '20', badge: 'canon', desc: 'Пустынная луна, Церковь Силы.', related: ['Храм Кайбера на Джедхе'] },
      { name: 'Илум', swapiType: null, imgId: null, badge: 'canon', desc: 'Ледяная планета, кристаллы.', related: ['Световой меч, база Старкиллер'] }
    ]
  }
};

/* ============================================================
   ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
   ============================================================ */

const IMAGE_BASE = 'https://starwarsgallery.netlify.app/assets';

function getImageUrl(category, id) {
  if (!category || !id) return null;
  return `${IMAGE_BASE}/${category}/${id}.jpg`;
}

function createBadge(type) {
  if (type === 'legends') {
    return '<span class="badge badge-legends">Легенды</span>';
  }
  return '<span class="badge badge-canon">Канон</span>';
}

/* ============================================================
   РЕНДЕР КАТЕГОРИЙ
   ============================================================ */

function renderCategories() {
  const grid = document.getElementById('categoryGrid');
  grid.innerHTML = '';

  Object.entries(CATEGORIES).forEach(([key, cat]) => {
    const card = document.createElement('div');
    card.className = 'category-card';
    card.dataset.category = key;

    // Считаем общее количество записей в категории
    const totalEntries = cat.entries.length;

    card.innerHTML = `
      <div class="cat-icon"><i class="fas ${cat.icon}"></i></div>
      <h2>${cat.title}</h2>
      <p>${cat.description}</p>
      <div class="sub-tags">
        ${cat.subs.map(s => `<span class="sub-tag">${s}</span>`).join('')}
      </div>
      <div class="entry-count">${totalEntries} записей</div>
    `;

    card.addEventListener('mouseenter', () => SoundEngine.play('hover'));
    card.addEventListener('click', () => {
      SoundEngine.play('click');
      openCategoryModal(key);
    });

    grid.appendChild(card);
  });
}

/* ============================================================
   МОДАЛЬНОЕ ОКНО: КАТЕГОРИЯ
   ============================================================ */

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
    card.dataset.entryIndex = index;

    const imgUrl = entry.swapiType ? getImageUrl(entry.swapiType, entry.imgId) : null;

    card.innerHTML = `
      ${imgUrl
        ? `<img src="${imgUrl}" alt="${entry.name}" loading="lazy" onerror="this.style.display='none'">`
        : `<div style="height:85px;display:flex;align-items:center;justify-content:center;color:var(--text-secondary);font-size:1.5rem;background:rgba(255,255,255,0.03)"><i class="fas fa-image"></i></div>`
      }
      <div class="entry-body">
        <h4>${entry.name} ${createBadge(entry.badge)}</h4>
        <p>${entry.desc}</p>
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

/* ============================================================
   ДЕТАЛЬНЫЙ ПРОСМОТР ЗАПИСИ
   ============================================================ */

function showEntryDetail(categoryKey, entryIndex) {
  const cat = CATEGORIES[categoryKey];
  const entry = cat.entries[entryIndex];
  const modalContent = document.getElementById('modalContent');

  const imgUrl = entry.swapiType ? getImageUrl(entry.swapiType, entry.imgId) : null;

  // Специальные звуки
  const lowerName = entry.name.toLowerCase();
  if (lowerName.includes('меч') || lowerName.includes('сабер')) {
    SoundEngine.play('lightsaber');
  } else if (lowerName.includes('звезда смерти') || lowerName.includes('старкиллер') || lowerName.includes('взрыв')) {
    SoundEngine.play('force');
  } else if (lowerName.includes('сокол') || lowerName.includes('x-wing') || lowerName.includes('разрушитель')) {
    SoundEngine.play('hyperdrive');
  } else if (lowerName.includes('бластер') || lowerName.includes('пушка') || lowerName.includes('выстрел')) {
    SoundEngine.play('blaster');
  }

  let relatedHtml = '';
  if (entry.related && entry.related.length > 0) {
    relatedHtml = `
      <div class="related-links">
        <div class="related-title">Связанные записи:</div>
        <ul>
          ${entry.related.map(relName => {
            // Ищем, в какой категории находится связанная запись
            for (const [catKey, catData] of Object.entries(CATEGORIES)) {
              const found = catData.entries.find(e => e.name === relName);
              if (found) {
                return `<li><a href="#" data-category="${catKey}" data-name="${relName}">${relName}</a></li>`;
              }
            }
            return `<li><span style="color:var(--text-secondary);font-size:0.8rem">${relName}</span></li>`;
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
          ? `<img src="${imgUrl}" alt="${entry.name}" onerror="this.style.display='none'">`
          : `<div style="width:180px;height:180px;display:flex;align-items:center;justify-content:center;color:var(--text-secondary);font-size:3rem;background:rgba(255,255,255,0.03);border-radius:16px"><i class="fas fa-image"></i></div>`
        }
        <div class="detail-info">
          <h3>${entry.name} ${createBadge(entry.badge)}</h3>
          <div class="meta">${cat.title} · ${entry.badge === 'legends' ? 'Легенды (неканон)' : 'Официальный канон'}</div>
          <div class="desc">${entry.desc}</div>
          ${relatedHtml}
        </div>
      </div>
    </div>
  `;

  // Обработка кликов по связанным ссылкам
  modalContent.querySelectorAll('.related-links a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      SoundEngine.play('click');
      const targetCategory = link.dataset.category;
      const targetName = link.dataset.name;
      const targetCat = CATEGORIES[targetCategory];
      const targetIndex = targetCat.entries.findIndex(en => en.name === targetName);
      if (targetIndex !== -1) {
        showEntryDetail(targetCategory, targetIndex);
      }
    });
  });

  document.getElementById('backToCategory').addEventListener('click', () => {
    SoundEngine.play('click');
    openCategoryModal(categoryKey);
  });
}

/* ============================================================
   УПРАВЛЕНИЕ МОДАЛЬНЫМ ОКНОМ
   ============================================================ */

function openModal() {
  document.getElementById('modalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  SoundEngine.play('error');
  document.getElementById('modalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

/* ============================================================
   ГЛОБАЛЬНЫЙ ПОИСК
   ============================================================ */

function initSearch() {
  const searchInput = document.getElementById('globalSearch');

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    const cards = document.querySelectorAll('.category-card');

    cards.forEach(card => {
      const catKey = card.dataset.category;
      const cat = CATEGORIES[catKey];
      const matches = cat.title.toLowerCase().includes(query) ||
        cat.description.toLowerCase().includes(query) ||
        cat.entries.some(entry => entry.name.toLowerCase().includes(query) || entry.desc.toLowerCase().includes(query));

      card.style.display = matches ? '' : 'none';
    });
  });
}

/* ============================================================
   ИНИЦИАЛИЗАЦИЯ
   ============================================================ */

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