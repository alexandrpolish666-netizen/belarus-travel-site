// Standalone Telegram Bot for Belarus Architecture Guide (Node.js 20.6+ / 22+, zero npm dependencies)
// Run standalone: node --env-file=.env bot/bot.mjs

import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const BOT_VERSION = '20261210-sync-verify1';
export const DEFAULT_MINI_APP_URL = 'https://alexandrpolish666-netizen.github.io/belarus-travel-site/';
export const DEFAULT_WORKER_URL = 'https://belarus-guide-image.alexandrpolish666.workers.dev';
export const DEFAULT_BOT_USERNAME = 'sashapolish_bot';

export const REGIONS = [
  'Минская область',
  'Гродненская область',
  'Брестская область',
  'Витебская область',
  'Гомельская область',
  'Могилёвская область',
];

export const CITY_PRESETS = [
  { id: 'minsk', name: 'Минск', lat: 53.9045, lon: 27.5615 },
  { id: 'grodno', name: 'Гродно', lat: 53.6835, lon: 23.8343 },
  { id: 'brest', name: 'Брест', lat: 52.0976, lon: 23.7341 },
  { id: 'vitebsk', name: 'Витебск', lat: 55.1904, lon: 30.2049 },
  { id: 'gomel', name: 'Гомель', lat: 52.4345, lon: 30.9754 },
  { id: 'mogilev', name: 'Могилёв', lat: 53.9007, lon: 30.3313 },
];

export const CREATURES = {
  brickfox: { id: 'brickfox', name: 'Лис — хранитель', icon: '🦊', power: 'Замечает узоры кладки и следы эпох.' },
  scrollwing: { id: 'scrollwing', name: 'Зарянка — летописец', icon: '🐦', power: 'Находит истории в символах и орнаментах.' },
  towerbug: { id: 'towerbug', name: 'Ёж — дозорный', icon: '🦔', power: 'Помогает внимательнее рассматривать детали.' },
  ironowl: { id: 'ironowl', name: 'Филин — хранитель', icon: '🦉', power: 'Хранит важные истории и память о прошлом.' },
  riverbloom: { id: 'riverbloom', name: 'Белка — проводник', icon: '🐿', power: 'Подмечает отражения и детали у старых берегов.' },
  spirestag: { id: 'spirestag', name: 'Олень — путник', icon: '🦌', power: 'Показывает силуэты башен на горизонте.' },
  stonewatch: { id: 'stonewatch', name: 'Зубр — хранитель', icon: '🦬', power: 'Помогает замечать детали башен и дворцов.' },
  lightcat: { id: 'lightcat', name: 'Кот — хранитель', icon: '🐈', power: 'Подсказывает, как меняется здание в разном свете.' },
};

export const PLACES = [
  {
    id: 'mir',
    name: 'Мирский замок',
    town: 'посёлок Мир',
    region: 'Гродненская область',
    icon: '🏰',
    kind: 'Замок',
    fact: 'Кирпичная готика, выразительные башни и следы нескольких архитектурных эпох.',
    history:
      'Мирский замок начали возводить в конце XV — начале XVI века. Он вырос из оборонительной резиденции и получил черты готики, ренессанса и барокко. Сегодня входит в список Всемирного наследия ЮНЕСКО.',
    creature: 'brickfox',
    coords: [26.4728, 53.4514],
    photoFile: 'Mir-Castle.jpg',
    author: 'Torarne',
    license: 'Public domain',
  },
  {
    id: 'nesvizh',
    name: 'Несвижский дворцово-парковый комплекс',
    town: 'Несвиж',
    region: 'Минская область',
    icon: '🏛️',
    kind: 'Дворец и парк',
    fact: 'Резиденция Радзивиллов: дворцовый ансамбль связан с костёлом-усыпальницей.',
    history:
      'Главная резиденция рода Радзивиллов складывалась с XVI века. Дворец, бастионные укрепления и старинные парки объединяют ренессанс, барокко и классицизм; включён в список ЮНЕСКО.',
    creature: 'scrollwing',
    coords: [26.6913, 53.2229],
    photoFile: 'Nesvizh Castle 2011.JPG',
    author: 'Rave',
    license: 'CC BY-SA 3.0',
  },
  {
    id: 'lida',
    name: 'Лидский замок',
    town: 'Лида',
    region: 'Гродненская область',
    icon: '🧱',
    kind: 'Замок',
    fact: 'Средневековые стены и угловые башни XIV века.',
    history:
      'Заложен в XIV веке по распоряжению великого князя Гедимина. Каменные стены из валунов и кирпича защищали город и дороги; сегодня это один из главных замков-кастелей Беларуси.',
    creature: 'towerbug',
    coords: [25.3028, 53.8885],
    photoFile: 'The Lida castle.JPG',
    author: 'Palezik',
    license: 'CC BY-SA 4.0',
  },
  {
    id: 'grodno',
    name: 'Старый и Новый замки',
    town: 'Гродно',
    region: 'Гродненская область',
    icon: '🗝️',
    kind: 'Замковые комплексы',
    fact: 'Два замка над Неманом показывают переход от крепости к королевской резиденции.',
    history:
      'Старый замок имеет средневековые истоки и связан со Стефаном Баторием, а Новый построен в XVIII веке. Вместе они наглядно показывают эволюцию оборонной и парадной архитектуры.',
    creature: 'ironowl',
    coords: [23.8298, 53.6779],
    photoFile: 'Гродно Старый замок 01.jpg',
    author: 'A. Kostichev',
    license: 'CC BY-SA 3.0',
  },
  {
    id: 'kolozha',
    name: 'Коложская церковь',
    town: 'Гродно',
    region: 'Гродненская область',
    icon: '⛪',
    kind: 'Храм XII века',
    fact: 'Древний храм на высоком берегу Немана со вставками из валунов и майолики.',
    history:
      'Борисоглебская (Коложская) церковь датируется XII веком. В её стенах уникально сочетаются плинфа, шлифованные валуны и поливные керамические плитки-кресты, а в кладку встроены сосуды-голосники.',
    creature: 'riverbloom',
    coords: [23.81864527, 53.67851844],
    photoFile: 'Kalozha.jpg',
    author: 'Bonas',
    license: 'CC BY-SA 3.0',
  },
  {
    id: 'torhovaya',
    name: 'Улица Торговая (Советская)',
    town: 'Гродно',
    region: 'Гродненская область',
    icon: '🏘️',
    kind: 'Историческая улица',
    fact: 'Пешеходная артерия старого Гродно с купеческими фасадами и брусчаткой.',
    history:
      'Исторический район складывался вокруг торговли и ремёсел. Разновременная городская застройка XVIII–XX веков сохраняет человеческий масштаб и живую атмосферу старого центра.',
    creature: 'riverbloom',
    coords: [23.8255, 53.6771],
    photoFile: 'On the pedestrian street in Grodno.jpg',
    author: 'MarcinSkoreze',
    license: 'CC BY-SA 3.0',
  },
  {
    id: 'gervyaty',
    name: 'Троицкий костёл в Гервятах',
    town: 'Гервяты',
    region: 'Гродненская область',
    icon: '🔔',
    kind: 'Храм',
    fact: 'Неоготический силуэт со шпилем высотой около 61 метра.',
    history:
      'Костёл Святой Троицы возведён в начале XX века в стиле неоготики. Окружён ухоженным ландшафтным парком и выделяется стрельчатыми арками, контрфорсами и высокой башней.',
    creature: 'spirestag',
    coords: [26.1385, 54.6855],
    photoFile: 'Church of the Holy Trinity in Gierviaty.jpg',
    author: 'Viktar Palstsiuk',
    license: 'CC BY-SA 4.0',
  },
  {
    id: 'kossovo',
    name: 'Дворец Пусловских',
    town: 'Коссово',
    region: 'Брестская область',
    icon: '🏰',
    kind: 'Дворец',
    fact: 'Неоготический замок XIX века с двенадцатью зубчатыми башнями.',
    history:
      'Дворец в Коссово построен в 1838 году в неоготическом стиле рядом с усадьбой Тадеуша Костюшко. Двенадцать башен символизируют месяцы года, а фасады создают сказочный силуэт.',
    creature: 'scrollwing',
    coords: [25.1125, 52.7608],
    photoFile: 'Палац Пуслоўскіх - panoramio.jpg',
    author: 'Dima Sugonyaev',
    license: 'CC BY-SA 3.0',
  },
  {
    id: 'ruzhany',
    name: 'Дворцовый комплекс Сапег',
    town: 'Ружаны',
    region: 'Брестская область',
    icon: '🏚️',
    kind: 'Дворцовый комплекс',
    fact: 'Парадная брама, аркады и руины магнатской резиденции XVII–XVIII веков.',
    history:
      'Ружанский дворец расцвёл при роде Сапег как «белорусский Версаль». Сохранившиеся аркады, восстановленные въездные ворота и музейный флигель передают размах былой резиденции.',
    creature: 'brickfox',
    coords: [24.8933, 52.8646],
    photoFile: 'Палац Сапегаў, Ружаны.jpg',
    author: 'Pashuk.Dmitry',
    license: 'CC BY-SA 3.0',
  },
  {
    id: 'kamenets',
    name: 'Каменецкая башня',
    town: 'Каменец',
    region: 'Брестская область',
    icon: '🗼',
    kind: 'Оборонительная башня',
    fact: 'Уникальный каменный донжон XIII века высотой около 30 метров.',
    history:
      'Построена в 1276–1288 годах мастером Алексой при волынском князе Владимире Васильковиче. Круглая кирпичная башня с толщиной стен до 2,5 метров служила сторожевым пунктом и укрытием.',
    creature: 'stonewatch',
    coords: [23.8250, 52.3998],
    photoFile: 'Tower of Kamyanets.jpg',
    author: 'Cymus',
    license: 'Public domain',
  },
  {
    id: 'brest',
    name: 'Брестская крепость',
    town: 'Брест',
    region: 'Брестская область',
    icon: '🛡️',
    kind: 'Крепость и мемориал',
    fact: 'Крупнейший фортификационный комплекс XIX века и мемориал обороны 1941 года.',
    history:
      'Крепость строилась в 1830–1840-х годах на слиянии Мухавца и Западного Буга, а в 1941 году стала символом стойкости защитников. Сегодня здесь расположен мемориальный комплекс.',
    creature: 'ironowl',
    coords: [23.6568, 52.0843],
    photoFile: 'Brest fortress citadel.jpg',
    author: 'Vadim Tolbatov',
    license: 'CC BY-SA 3.0',
  },
  {
    id: 'polotsk',
    name: 'Софийский собор',
    town: 'Полоцк',
    region: 'Витебская область',
    icon: '🎼',
    kind: 'Собор',
    fact: 'Храм с истоками XI века, перестроенный в виленском барокко, с органным залом.',
    history:
      'Заложен в XI веке как символ древнего Полоцкого княжества. В XVIII веке перестроен архитектором Яном Глаубицем в стиле виленского барокко; в соборе сохранились древние фундаменты.',
    creature: 'lightcat',
    coords: [28.7656, 55.4865],
    photoFile: 'Belarus-Polatsk-Cathedral of Sophia-12.jpg',
    author: 'Alex Zelenko',
    license: 'CC BY-SA 4.0',
  },
  {
    id: 'euphrosyne',
    name: 'Спасо-Евфросиниевский монастырь',
    town: 'Полоцк',
    region: 'Витебская область',
    icon: '📜',
    kind: 'Монастырский комплекс',
    fact: 'Святыня XII века, основанная просветительницей Евфросинией Полоцкой.',
    history:
      'Главная жемчужина комплекса — Спасо-Преображенская церковь XII века (зодчий Иоанн), где сохранились уникальные домонгольские фрески, открытые реставраторами.',
    creature: 'scrollwing',
    coords: [28.7745, 55.4900],
    photoFile: 'Полацак, Спаса-Еўфрасіньнеўскі манастыр.jpg',
    author: 'Futureal',
    license: 'CC BY-SA 3.0',
  },
  {
    id: 'minsk',
    name: 'Минская ратуша',
    town: 'Минск',
    region: 'Минская область',
    icon: '🏫',
    kind: 'Городская архитектура',
    fact: 'Символ магдебургского права и городского самоуправления Минска.',
    history:
      'Минск получил магдебургское право в 1499 году. Здание на площади Свободы воссоздано по архивным чертежам XIX века и служит центром городских и культурных событий.',
    creature: 'towerbug',
    coords: [27.5584, 53.9023],
    photoFile: 'Belarus-Minsk-City Hall-1.jpg',
    author: 'Hanna Zelenko',
    license: 'CC BY-SA 3.0',
  },
  {
    id: 'troitskoye',
    name: 'Троицкое предместье',
    town: 'Минск',
    region: 'Минская область',
    icon: '🏘️',
    kind: 'Исторический квартал',
    fact: 'Уютная старинная застройка XIX века на берегу Свислочи.',
    history:
      'Один из древнейших районов Минска у излучины Свислочи. Черепичные крыши, дворики и пастельные фасады передают масштаб старого губернского города.',
    creature: 'riverbloom',
    coords: [27.5556, 53.9096],
    photoFile: 'Minsk. View to Trinity Suburb in rain.jpg',
    author: 'Bestalex',
    license: 'CC BY-SA 4.0',
  },
  {
    id: 'gomel',
    name: 'Дворцово-парковый ансамбль',
    town: 'Гомель',
    region: 'Гомельская область',
    icon: '🌳',
    kind: 'Дворец и парк',
    fact: 'Классицистический дворец Румянцевых и Паскевичей над Сожем.',
    history:
      'Ансамбль формировался с конца XVIII века. Дворец, Петропавловский собор, часовня-усыпальница, зимний сад и пейзажный парк составляют единый памятник архитектуры и природы.',
    creature: 'lightcat',
    coords: [31.0162, 52.4242],
    photoFile: 'Гомельский дворцово-парковый ансамбль.jpg',
    author: 'Diluted',
    license: 'CC BY-SA 3.0',
  },
  {
    id: 'krasnybereg',
    name: 'Усадьба Козелл-Поклевских',
    town: 'Красный Берег',
    region: 'Гомельская область',
    icon: '🏡',
    kind: 'Усадьба',
    fact: 'Эклектика неоготики и неоренессанса с изразцами, башенками и парком.',
    history:
      'Усадебный дом построен в 1890–1893 годах архитектором Евгением Шретером. Каждая комната была оформлена в своём историческом стиле, а рядом сохранился старинный парк и мемориал.',
    creature: 'spirestag',
    coords: [29.3306, 53.0503],
    photoFile: 'Дворец в Красном Береге.jpg',
    author: 'FaddeyDanila',
    license: 'CC BY-SA 4.0',
  },
  {
    id: 'zhilichi',
    name: 'Дворец в Жиличах',
    town: 'Жиличи',
    region: 'Могилёвская область',
    icon: '🏛️',
    kind: 'Дворец',
    fact: 'Парадный классицистический дворец рода Булгаков с кессонными потолками.',
    history:
      'Дворцовый ансамбль создавался в XIX веке как резиденция Игнатия Булгака. Выделяется колонным портиком, масштабным внутренним двором и восстановленными парадными залами.',
    creature: 'stonewatch',
    coords: [29.5141, 53.1724],
    photoFile: 'Palace of Zhilichi, yard.jpg',
    author: 'Tatiana Matlina',
    license: 'CC BY-SA 4.0',
  },
  {
    id: 'vitebsk-station',
    name: 'Железнодорожный вокзал в Витебске',
    town: 'Витебск',
    region: 'Витебская область',
    icon: '🚉',
    kind: 'Вокзал',
    fact: 'Парадный неоклассический фасад 1950-х с коринфскими колоннами и арками.',
    history:
      'Первая станция открылась в 1866 году, а нынешнее здание возведено в 1950-х годах, открывая ансамбль улицы Кирова от Западной Двины к центру города.',
    creature: 'ironowl',
    coords: [30.2009, 55.1947],
    photoFile: 'Budynek dworca kolejowego w Witebsku.jpg',
    author: 'Sikorka111',
    license: 'CC BY-SA 4.0',
  },
  {
    id: 'novogrudok',
    name: 'Новогрудский замок',
    town: 'Новогрудок',
    region: 'Гродненская область',
    icon: '🏰',
    kind: 'Замок',
    fact: 'Руины Щитовки и Костёльной башен на Замковой горе.',
    history:
      'К XVI веку Новогрудский замок насчитывал семь башен и был одним из самых мощных укреплений Великого княжества Литовского. С горы открываются широкие панорамы на десятки километров.',
    creature: 'ironowl',
    coords: [25.8283, 53.6017],
    photoFile: 'Novogrudok ruin.jpg',
    author: 'Igor Mostitsky',
    license: 'Public domain',
  },
];

export const PLACE_MAP = new Map(PLACES.map((p) => [p.id, p]));

export const SYNC_PLACE_ORDER = PLACES.map((p) => p.id);
export const SYNC_CREATURE_ORDER = [
  'stonewatch',
  'brickfox',
  'scrollwing',
  'towerbug',
  'ironowl',
  'riverbloom',
  'spirestag',
  'lightcat',
];

export function encodeSiteBotSyncCode({ visited = [], favorites = [], activeCreatureId = 'stonewatch' } = {}) {
  let visitedMask = 0;
  for (const id of Array.isArray(visited) ? visited : []) {
    const idx = SYNC_PLACE_ORDER.indexOf(id);
    if (idx >= 0) visitedMask |= 1 << idx;
  }
  let favMask = 0;
  for (const id of Array.isArray(favorites) ? favorites : []) {
    const idx = SYNC_PLACE_ORDER.indexOf(id);
    if (idx >= 0) favMask |= 1 << idx;
  }
  const activeIdx = Math.max(0, SYNC_CREATURE_ORDER.indexOf(activeCreatureId));
  return `sync_${visitedMask.toString(36)}_${favMask.toString(36)}_${activeIdx}`;
}

export function decodeSiteBotSyncCode(rawInput) {
  let clean = String(rawInput || '').trim();
  if (!clean) return null;
  const startMatch = clean.match(/(?:sync=|\/sync\s+|start=)?(sync_[0-9a-z]+_[0-9a-z]+_[0-7])/i);
  if (startMatch) clean = startMatch[1];
  const m = clean.toLowerCase().match(/^sync_([0-9a-z]+)_([0-9a-z]+)_([0-7])$/);
  if (!m) return null;
  const maxMask = (1 << SYNC_PLACE_ORDER.length) - 1;
  const visitedMask = Number.parseInt(m[1], 36);
  const favMask = Number.parseInt(m[2], 36);
  const activeIdx = Number.parseInt(m[3], 10);
  if (!Number.isInteger(visitedMask) || visitedMask < 0 || visitedMask > maxMask) return null;
  if (!Number.isInteger(favMask) || favMask < 0 || favMask > maxMask) return null;
  const visited = [];
  const favorites = [];
  for (let i = 0; i < SYNC_PLACE_ORDER.length; i += 1) {
    if ((visitedMask & (1 << i)) !== 0) visited.push(SYNC_PLACE_ORDER[i]);
    if ((favMask & (1 << i)) !== 0) favorites.push(SYNC_PLACE_ORDER[i]);
  }
  return {
    visited,
    favorites,
    activeCreatureId: SYNC_CREATURE_ORDER[activeIdx] || 'stonewatch',
  };
}

export function normalizeSyncRoomKey(raw) {
  let clean = typeof raw === 'string' ? raw.trim() : '';
  if (clean.startsWith('link_')) clean = clean.slice(5);
  return /^(?:room|tg)_[A-Za-z0-9_-]{3,48}$/.test(clean) ? clean : '';
}

function sanitizeFavSyncMap(rawFavSync, legacyFavorites = [], fallbackTs = 0) {
  /** @type {Record<string, { on: boolean, ts: number }>} */
  const out = {};
  if (rawFavSync && typeof rawFavSync === 'object' && !Array.isArray(rawFavSync)) {
    for (const [pid, entry] of Object.entries(rawFavSync)) {
      if (!PLACE_MAP.has(pid) || !entry || typeof entry !== 'object') continue;
      const ts = Number(/** @type {any} */ (entry).ts);
      out[pid] = {
        on: Boolean(/** @type {any} */ (entry).on),
        ts: Number.isFinite(ts) && ts > 0 ? ts : (fallbackTs || 1),
      };
    }
  }
  const hasExplicitFavSync = Object.keys(out).length > 0;
  for (const pid of Array.isArray(legacyFavorites) ? legacyFavorites : []) {
    if (!PLACE_MAP.has(pid)) continue;
    if (!hasExplicitFavSync || !out[pid]) {
      out[pid] = { on: true, ts: fallbackTs || 1 };
    }
  }
  return out;
}

function deriveFavoritesFromFavSync(favSync = {}, favClearAt = 0) {
  const out = [];
  for (const [pid, entry] of Object.entries(favSync || {})) {
    if (!PLACE_MAP.has(pid) || !entry || typeof entry !== 'object') continue;
    const ts = Number(entry.ts) || 0;
    if (entry.on === true && ts > favClearAt) {
      out.push(pid);
    }
  }
  return out;
}

export function sanitizeSyncReviews(rawReviews) {
  if (!Array.isArray(rawReviews)) return [];
  const dedup = new Map();
  for (const item of rawReviews) {
    if (!item || typeof item !== 'object') continue;
    const placeId = typeof item.placeId === 'string' ? item.placeId.trim() : '';
    const text = typeof item.text === 'string' ? item.text.trim().slice(0, 500) : '';
    if (!PLACE_MAP.has(placeId) || !text) continue;
    const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 32) : 'Путешественник';
    const ratingNum = Number(item.rating);
    const rating = Number.isFinite(ratingNum) ? Math.max(1, Math.min(5, Math.round(ratingNum))) : 5;
    const dateRaw = typeof item.date === 'string' ? item.date.trim().slice(0, 40) : '';
    const parsedDateMs = dateRaw ? Date.parse(dateRaw) : NaN;
    const updatedAtNum = Number(item.updatedAt);
    const updatedAt =
      Number.isFinite(updatedAtNum) && updatedAtNum > 0
        ? updatedAtNum
        : Number.isFinite(parsedDateMs) && parsedDateMs > 0
          ? parsedDateMs
          : Date.now();
    const date = dateRaw || new Date(updatedAt).toISOString();
    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim().slice(0, 64)
        : `${placeId}:${text.toLowerCase().slice(0, 48)}`;
    const key = `${placeId}:${text.toLowerCase()}`;
    const prev = dedup.get(key);
    if (!prev || updatedAt >= prev.updatedAt) {
      dedup.set(key, {
        id,
        placeId,
        name,
        rating,
        text,
        date,
        updatedAt,
        mine: Boolean(item.mine || prev?.mine),
      });
    }
  }
  return Array.from(dedup.values())
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 30);
}

export function sanitizeRoutePlan(rawPlan) {
  if (!rawPlan || typeof rawPlan !== 'object' || Array.isArray(rawPlan)) return null;
  const updatedAtNum = Number(rawPlan.updatedAt);
  const stops = [];
  const seen = new Set();
  for (const rawStop of Array.isArray(rawPlan.stops) ? rawPlan.stops : []) {
    const id = typeof rawStop === 'string' ? rawStop.trim() : '';
    if (id && PLACE_MAP.has(id) && !seen.has(id)) {
      seen.add(id);
      stops.push(id);
    }
  }
  const rawOrigin = typeof rawPlan.origin === 'string' ? rawPlan.origin.trim() : 'minsk';
  const origin = rawOrigin === 'me' || PLACE_MAP.has(rawOrigin) ? rawOrigin : 'minsk';
  const mode = rawPlan.mode === 'custom' ? 'custom' : 'preset';
  const presetId = typeof rawPlan.presetId === 'string' ? rawPlan.presetId.trim().slice(0, 32) : '';
  if (!stops.length && mode !== 'custom') return null;
  return {
    mode,
    ...(presetId ? { presetId } : {}),
    origin,
    stops,
    updatedAt: Number.isFinite(updatedAtNum) && updatedAtNum > 0 ? updatedAtNum : 0,
  };
}

export function applyFavoriteChange(st, placeId, shouldBeFavorite, ts = Date.now()) {
  if (!PLACE_MAP.has(placeId)) return false;
  if (!Array.isArray(st.favorites)) st.favorites = [];
  if (!st.favSync || typeof st.favSync !== 'object' || Array.isArray(st.favSync)) st.favSync = {};
  const clearAt = Number(st.favClearAt) || 0;
  const prevEntryTs = Number(st.favSync[placeId]?.ts) || 0;
  const nowTs = Math.max(Number(ts) || Date.now(), clearAt + 1, prevEntryTs + 1);
  st.favSync[placeId] = { on: Boolean(shouldBeFavorite), ts: nowTs };
  st.favorites = deriveFavoritesFromFavSync(st.favSync, clearAt);
  st.syncUpdatedAt = Math.max(Number(st.syncUpdatedAt) || 0, nowTs);
  return Boolean(shouldBeFavorite);
}

export function clearUserFavorites(st, ts = Date.now()) {
  if (!st.favSync || typeof st.favSync !== 'object' || Array.isArray(st.favSync)) st.favSync = {};
  let maxEntryTs = 0;
  for (const entry of Object.values(st.favSync)) {
    const entryTs = Number(entry?.ts) || 0;
    if (entryTs > maxEntryTs) maxEntryTs = entryTs;
  }
  const nowTs = Math.max(Number(ts) || Date.now(), (Number(st.favClearAt) || 0) + 1, maxEntryTs + 1);
  st.favClearAt = nowTs;
  for (const pid of new Set([...(Array.isArray(st.favorites) ? st.favorites : []), ...Object.keys(st.favSync)])) {
    if (PLACE_MAP.has(pid)) {
      st.favSync[pid] = { on: false, ts: nowTs };
    }
  }
  st.favorites = [];
  st.syncUpdatedAt = Math.max(Number(st.syncUpdatedAt) || 0, nowTs);
  return nowTs;
}

export function sanitizeCloudSyncState(raw = /** @type {any} */ ({})) {
  const cleanPlaces = (arr) => {
    const out = [];
    const seen = new Set();
    for (const id of Array.isArray(arr) ? arr : []) {
      const clean = typeof id === 'string' ? id.trim() : '';
      if (clean && PLACE_MAP.has(clean) && !seen.has(clean)) {
        seen.add(clean);
        out.push(clean);
      }
    }
    return out;
  };
  const updatedAtNum = Number(raw?.updatedAt);
  const updatedAt = Number.isFinite(updatedAtNum) && updatedAtNum > 0 ? updatedAtNum : 0;
  const favClearAtNum = Number(raw?.favClearAt);
  const favClearAt = Number.isFinite(favClearAtNum) && favClearAtNum > 0 ? favClearAtNum : 0;
  const hasExplicitFavSync = Boolean(raw?.favSync && typeof raw.favSync === 'object' && !Array.isArray(raw.favSync) && Object.keys(raw.favSync).length > 0);
  const favSync = sanitizeFavSyncMap(raw?.favSync, raw?.favorites, hasExplicitFavSync ? (updatedAt || 1) : 1);
  const favorites = deriveFavoritesFromFavSync(favSync, favClearAt);
  const active =
    typeof raw?.activeCreatureId === 'string' && SYNC_CREATURE_ORDER.includes(raw.activeCreatureId.trim())
      ? raw.activeCreatureId.trim()
      : 'stonewatch';
  const travelerName = typeof raw?.travelerName === 'string' ? raw.travelerName.trim().slice(0, 32) : '';
  const nameTsNum = Number(raw?.travelerNameUpdatedAt);
  /** @type {Record<string, number[]>} */
  const detailBingo = {};
  if (raw?.detailBingo && typeof raw.detailBingo === 'object' && !Array.isArray(raw.detailBingo)) {
    for (const [pid, arr] of Object.entries(raw.detailBingo)) {
      if (!PLACE_MAP.has(pid) || !Array.isArray(arr)) continue;
      const indices = [...new Set(arr.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0 && n <= 8))];
      if (indices.length) detailBingo[pid] = indices;
    }
  }
  const activeAccessory = typeof raw?.activeAccessory === 'string' ? raw.activeAccessory.trim().slice(0, 48) : '';
  const activeMood = typeof raw?.activeMood === 'string' ? raw.activeMood.trim().slice(0, 48) : '';
  const eventReminders = typeof raw?.eventReminders === 'boolean' ? raw.eventReminders : true;
  const rawQuiz = raw?.quizStats && typeof raw.quizStats === 'object' ? raw.quizStats : null;
  const quizStats = rawQuiz
    ? {
        score: Math.max(0, Math.round(Number(rawQuiz.score) || 0)),
        answered: Math.max(0, Math.round(Number(rawQuiz.answered) || 0)),
        correct: Math.max(0, Math.round(Number(rawQuiz.correct) || 0)),
        streak: Math.max(0, Math.round(Number(rawQuiz.streak) || 0)),
        updatedAt: Number.isFinite(Number(rawQuiz.updatedAt)) && Number(rawQuiz.updatedAt) > 0 ? Number(rawQuiz.updatedAt) : 0,
      }
    : null;
  return {
    visited: cleanPlaces(raw?.visited),
    verified: cleanPlaces(raw?.verified),
    favorites,
    favSync,
    favClearAt,
    activeCreatureId: active,
    travelerName,
    travelerNameUpdatedAt: Number.isFinite(nameTsNum) && nameTsNum > 0 ? nameTsNum : 0,
    detailBingo,
    activeAccessory,
    activeMood,
    eventReminders,
    reviews: sanitizeSyncReviews(raw?.reviews),
    routePlan: sanitizeRoutePlan(raw?.routePlan),
    quizStats,
    updatedAt,
  };
}

export function mergeCloudSyncState(existing = {}, incoming = {}) {
  const prev = sanitizeCloudSyncState(existing);
  const next = sanitizeCloudSyncState(incoming);
  const union = (a, b) => [...new Set([...a, ...b])];
  const hasPrev = Boolean(
    prev.visited.length ||
      prev.verified.length ||
      prev.favorites.length ||
      Object.keys(prev.favSync).length ||
      Object.keys(prev.detailBingo).length ||
      prev.reviews.length ||
      prev.routePlan ||
      prev.updatedAt > 0,
  );
  const pickNewer = !hasPrev || next.updatedAt === 0 || next.updatedAt >= prev.updatedAt;

  const mergedFavClearAt = Math.max(prev.favClearAt || 0, next.favClearAt || 0);
  /** @type {Record<string, { on: boolean, ts: number }>} */
  const mergedFavSync = { ...prev.favSync };
  for (const [pid, nextEntry] of Object.entries(next.favSync)) {
    const prevEntry = mergedFavSync[pid];
    if (!prevEntry || nextEntry.ts >= prevEntry.ts) {
      mergedFavSync[pid] = { on: Boolean(nextEntry.on), ts: nextEntry.ts };
    }
  }
  for (const [pid, entry] of Object.entries(mergedFavSync)) {
    if (entry.ts <= mergedFavClearAt) {
      mergedFavSync[pid] = { on: false, ts: mergedFavClearAt };
    }
  }
  const mergedFavorites = deriveFavoritesFromFavSync(mergedFavSync, mergedFavClearAt);

  const mergedBingo = { ...prev.detailBingo };
  for (const [pid, arr] of Object.entries(next.detailBingo)) {
    mergedBingo[pid] = [...new Set([...(mergedBingo[pid] || []), ...arr])].sort((a, b) => a - b);
  }

  const mergedReviews = sanitizeSyncReviews([...prev.reviews, ...next.reviews]);

  let mergedRoutePlan = prev.routePlan || null;
  if (next.routePlan && (!mergedRoutePlan || (next.routePlan.updatedAt || 0) >= (mergedRoutePlan.updatedAt || 0))) {
    mergedRoutePlan = next.routePlan;
  }

  const prevNameTs = prev.travelerNameUpdatedAt || (prev.travelerName ? prev.updatedAt : 0);
  const nextNameTs = next.travelerNameUpdatedAt || (next.travelerName ? next.updatedAt : 0);
  const isDefaultName = (v) => !v || /^путешественник$/i.test(String(v).trim());
  let mergedName = prev.travelerName || next.travelerName || '';
  if (!isDefaultName(next.travelerName) && (isDefaultName(prev.travelerName) || nextNameTs >= prevNameTs)) {
    mergedName = next.travelerName;
  } else if (!isDefaultName(prev.travelerName)) {
    mergedName = prev.travelerName;
  }
  const mergedNameTs = Math.max(prevNameTs || 0, nextNameTs || 0);

  let mergedQuizStats = prev.quizStats || next.quizStats || null;
  if (prev.quizStats && next.quizStats) {
    mergedQuizStats = {
      score: Math.max(prev.quizStats.score, next.quizStats.score),
      answered: Math.max(prev.quizStats.answered, next.quizStats.answered),
      correct: Math.max(prev.quizStats.correct, next.quizStats.correct),
      streak: next.quizStats.updatedAt >= prev.quizStats.updatedAt ? next.quizStats.streak : prev.quizStats.streak,
      updatedAt: Math.max(prev.quizStats.updatedAt, next.quizStats.updatedAt),
    };
  }

  const hasAccField = incoming && typeof incoming === 'object' && Object.prototype.hasOwnProperty.call(incoming, 'activeAccessory');
  const hasMoodField = incoming && typeof incoming === 'object' && Object.prototype.hasOwnProperty.call(incoming, 'activeMood');

  return {
    visited: union(prev.visited, next.visited),
    verified: union(prev.verified, next.verified),
    favorites: mergedFavorites,
    favSync: mergedFavSync,
    favClearAt: mergedFavClearAt,
    activeCreatureId: pickNewer ? next.activeCreatureId || prev.activeCreatureId : prev.activeCreatureId || next.activeCreatureId,
    travelerName: mergedName,
    travelerNameUpdatedAt: mergedNameTs,
    detailBingo: mergedBingo,
    activeAccessory: pickNewer ? (hasAccField ? next.activeAccessory : prev.activeAccessory) : prev.activeAccessory,
    activeMood: pickNewer ? (hasMoodField ? next.activeMood : prev.activeMood) : prev.activeMood,
    eventReminders: Boolean(
      pickNewer ? (incoming && /** @type {any} */ (incoming).eventReminders !== undefined ? next.eventReminders : prev.eventReminders) : prev.eventReminders || next.eventReminders,
    ),
    reviews: mergedReviews,
    routePlan: mergedRoutePlan,
    quizStats: mergedQuizStats,
    updatedAt: Math.max(prev.updatedAt || 0, next.updatedAt || 0, Date.now()),
  };
}

export function buildUserSyncPayload(st) {
  const favSync = sanitizeFavSyncMap(st?.favSync, st?.favorites, st?.syncUpdatedAt || 1);
  const favClearAt = Number(st?.favClearAt) || 0;
  const favorites = deriveFavoritesFromFavSync(favSync, favClearAt);
  return {
    visited: (st?.verifiedPlaces || []).filter((id) => PLACE_MAP.has(id)),
    viewed: (st?.viewedPlaces || []).filter((id) => PLACE_MAP.has(id)),
    verified: (st?.verifiedPlaces || []).filter((id) => PLACE_MAP.has(id)),
    favorites,
    favSync,
    favClearAt,
    activeCreatureId: st?.activeCreatureId || 'stonewatch',
    detailBingo: st?.detailBingo || {},
    activeAccessory: st?.activeAccessory || '',
    activeMood: st?.activeMood || '',
    eventReminders: st?.eventReminders !== false,
    travelerName: st?.name || 'Путешественник',
    travelerNameUpdatedAt: Number(st?.nameUpdatedAt) || 0,
    reviews: sanitizeSyncReviews(st?.reviews),
    routePlan: sanitizeRoutePlan(st?.routePlan),
    quizStats: {
      score: Math.max(0, Number(st?.quizScore) || 0),
      answered: Math.max(0, Number(st?.quizAnswered) || 0),
      correct: Math.max(0, Number(st?.quizCorrect) || 0),
      streak: Math.max(0, Number(st?.quizStreak) || 0),
      updatedAt: Number(st?.syncUpdatedAt) || 0,
    },
    updatedAt: Math.max(Number(st?.syncUpdatedAt) || 0, Date.now()),
  };
}

export function mergeBotSyncState(st, incoming = /** @type {any} */ ({})) {
  if (!Array.isArray(st.viewedPlaces)) st.viewedPlaces = [];
  if (!Array.isArray(st.verifiedPlaces)) st.verifiedPlaces = [];
  if (!Array.isArray(st.favorites)) st.favorites = [];
  if (!st.favSync || typeof st.favSync !== 'object' || Array.isArray(st.favSync)) st.favSync = {};
  if (typeof st.favClearAt !== 'number' || !Number.isFinite(st.favClearAt)) st.favClearAt = 0;
  if (!st.detailBingo || typeof st.detailBingo !== 'object' || Array.isArray(st.detailBingo)) st.detailBingo = {};
  if (typeof st.activeAccessory !== 'string') st.activeAccessory = '';
  if (typeof st.activeMood !== 'string') st.activeMood = '';
  if (typeof st.eventReminders !== 'boolean') st.eventReminders = true;
  if (!Array.isArray(st.reviews)) st.reviews = [];
  if (st.routePlan === undefined) st.routePlan = null;
  if (typeof st.nameUpdatedAt !== 'number') st.nameUpdatedAt = 0;
  if (typeof st.syncUpdatedAt !== 'number') st.syncUpdatedAt = 0;

  // Backfill favSync entries for existing favorites created before favSync existed
  for (const pid of st.favorites) {
    if (PLACE_MAP.has(pid) && !st.favSync[pid]) {
      st.favSync[pid] = { on: true, ts: Math.max(1, st.syncUpdatedAt || 1) };
    }
  }

  const computeCreatures = (placesList) => {
    const out = new Set(['stonewatch']);
    for (const pid of placesList) {
      const cId = PLACE_MAP.get(pid)?.creature;
      if (cId) out.add(cId);
    }
    return out;
  };
  const prevCreatures = computeCreatures(st.verifiedPlaces);
  const newlyUnlockedPlaces = [];

  for (const id of Array.isArray(incoming.viewed) ? incoming.viewed : []) {
    if (PLACE_MAP.has(id) && !st.viewedPlaces.includes(id)) {
      st.viewedPlaces.push(id);
    }
  }

  for (const id of Array.isArray(incoming.visited) ? incoming.visited : []) {
    if (!PLACE_MAP.has(id)) continue;
    if (!st.verifiedPlaces.includes(id)) {
      st.verifiedPlaces.push(id);
      newlyUnlockedPlaces.push(id);
    }
    if (!st.viewedPlaces.includes(id)) st.viewedPlaces.push(id);
  }
  for (const id of Array.isArray(incoming.verified) ? incoming.verified : []) {
    if (!PLACE_MAP.has(id)) continue;
    if (!st.verifiedPlaces.includes(id)) {
      st.verifiedPlaces.push(id);
      if (!newlyUnlockedPlaces.includes(id)) newlyUnlockedPlaces.push(id);
    }
    if (!st.viewedPlaces.includes(id)) st.viewedPlaces.push(id);
  }

  const hasStructuredFavSync =
    (incoming.favSync && typeof incoming.favSync === 'object' && !Array.isArray(incoming.favSync)) ||
    Number(incoming.favClearAt) > 0;
  if (hasStructuredFavSync) {
    const incomingClearAt = Number(incoming.favClearAt);
    if (Number.isFinite(incomingClearAt) && incomingClearAt > st.favClearAt) {
      st.favClearAt = incomingClearAt;
    }
    const hasExplicitIncomingFavMap = Boolean(
      incoming.favSync && typeof incoming.favSync === 'object' && !Array.isArray(incoming.favSync) && Object.keys(incoming.favSync).length > 0,
    );
    const incomingFavSync = sanitizeFavSyncMap(
      incoming.favSync,
      incoming.favorites,
      hasExplicitIncomingFavMap ? (Number(incoming.updatedAt) || Date.now()) : 1,
    );
    for (const [pid, entry] of Object.entries(incomingFavSync)) {
      const prevEntry = st.favSync[pid];
      if (!prevEntry || entry.ts >= prevEntry.ts) {
        st.favSync[pid] = { on: Boolean(entry.on), ts: entry.ts };
      }
    }
    for (const [pid, entry] of Object.entries(st.favSync)) {
      if ((Number(entry.ts) || 0) <= st.favClearAt) {
        st.favSync[pid] = { on: false, ts: st.favClearAt };
      }
    }
    st.favorites = deriveFavoritesFromFavSync(st.favSync, st.favClearAt);
  } else {
    const addTs = Math.max(Date.now(), (st.favClearAt || 0) + 1);
    for (const id of Array.isArray(incoming.favorites) ? incoming.favorites : []) {
      if (!PLACE_MAP.has(id)) continue;
      const prevEntry = st.favSync[id];
      if (!prevEntry || !prevEntry.on || prevEntry.ts <= st.favClearAt) {
        st.favSync[id] = { on: true, ts: addTs };
      }
    }
    st.favorites = deriveFavoritesFromFavSync(st.favSync, st.favClearAt);
  }

  if (incoming.detailBingo && typeof incoming.detailBingo === 'object' && !Array.isArray(incoming.detailBingo)) {
    for (const [placeId, rawIdxList] of Object.entries(incoming.detailBingo)) {
      if (!PLACE_MAP.has(placeId) || !Array.isArray(rawIdxList)) continue;
      const existing = Array.isArray(st.detailBingo[placeId]) ? [...st.detailBingo[placeId]] : [];
      for (const rawIdx of rawIdxList) {
        const idx = Number(rawIdx);
        if (Number.isInteger(idx) && idx >= 0 && idx < 5 && !existing.includes(idx)) {
          existing.push(idx);
        }
      }
      if (existing.length) st.detailBingo[placeId] = existing.sort((a, b) => a - b);
    }
  }

  const incomingTs = Number(incoming.updatedAt) || 0;
  const shouldApplyScalar = !st.syncUpdatedAt || incomingTs === 0 || incomingTs >= st.syncUpdatedAt;

  if (shouldApplyScalar && typeof incoming.activeAccessory === 'string') {
    const cleanAcc = incoming.activeAccessory.trim().slice(0, 48);
    if (!cleanAcc || PET_ACCESSORIES[cleanAcc]) st.activeAccessory = cleanAcc;
  }
  if (shouldApplyScalar && typeof incoming.activeMood === 'string') {
    const cleanMood = incoming.activeMood.trim().slice(0, 48);
    if (!cleanMood || PET_MOODS[cleanMood]) st.activeMood = cleanMood;
  }
  if (shouldApplyScalar && typeof incoming.eventReminders === 'boolean') {
    st.eventReminders = incoming.eventReminders;
  }

  if (Array.isArray(incoming.reviews)) {
    st.reviews = sanitizeSyncReviews([...(st.reviews || []), ...incoming.reviews]);
  }

  const incomingRoutePlan = sanitizeRoutePlan(incoming.routePlan);
  if (incomingRoutePlan) {
    const curRouteTs = Number(st.routePlan?.updatedAt) || 0;
    if (!st.routePlan || incomingRoutePlan.updatedAt >= curRouteTs) {
      st.routePlan = incomingRoutePlan;
    }
  }

  if (typeof incoming.travelerName === 'string' && incoming.travelerName.trim()) {
    const cleanName = incoming.travelerName.trim().slice(0, 32);
    const isIncomingDefault = /^путешественник$/i.test(cleanName);
    const isCurrentDefault = !st.name || /^путешественник$/i.test(String(st.name).trim());
    const incomingNameTs = Number(incoming.travelerNameUpdatedAt) || Number(incoming.updatedAt) || 0;
    if (!isIncomingDefault && (isCurrentDefault || incomingNameTs >= (st.nameUpdatedAt || 0))) {
      st.name = cleanName;
      st.nameUpdatedAt = Math.max(st.nameUpdatedAt || 0, incomingNameTs || Date.now());
    }
  }

  if (incoming.quizStats && typeof incoming.quizStats === 'object') {
    const q = incoming.quizStats;
    st.quizScore = Math.max(Number(st.quizScore) || 0, Math.max(0, Math.round(Number(q.score) || 0)));
    st.quizAnswered = Math.max(Number(st.quizAnswered) || 0, Math.max(0, Math.round(Number(q.answered) || 0)));
    st.quizCorrect = Math.max(Number(st.quizCorrect) || 0, Math.max(0, Math.round(Number(q.correct) || 0)));
    if ((Number(q.updatedAt) || 0) > (st.syncUpdatedAt || 0) && Number.isFinite(Number(q.streak))) {
      st.quizStreak = Math.max(0, Math.round(Number(q.streak)));
    }
  }

  const nextCreatures = computeCreatures(st.verifiedPlaces);
  if (
    shouldApplyScalar &&
    typeof incoming.activeCreatureId === 'string' &&
    CREATURES[incoming.activeCreatureId] &&
    nextCreatures.has(incoming.activeCreatureId)
  ) {
    st.activeCreatureId = incoming.activeCreatureId;
  } else if (!st.activeCreatureId || !nextCreatures.has(st.activeCreatureId)) {
    st.activeCreatureId = 'stonewatch';
  }

  st.syncUpdatedAt = Math.max(st.syncUpdatedAt || 0, Number.isFinite(incomingTs) ? incomingTs : 0, Date.now());

  const newlyUnlockedCreatures = [...nextCreatures].filter((id) => !prevCreatures.has(id));
  return {
    addedVisited: newlyUnlockedPlaces,
    newlyUnlockedPets: newlyUnlockedCreatures,
    newlyUnlockedPlaces,
    newlyUnlockedCreatures,
    totalUnlockedCreatures: nextCreatures.size,
  };
}

export const ROUTES = [
  {
    id: 'best-belarus',
    title: '🏆 Лучший маршрут по Беларуси (Гранд-тур)',
    duration: '5–7 дней · ~1 814 км',
    summary: 'Главный золотой маршрут страны по всем 6 областям: Минск, Жиличи, Красный Берег, Гомель, Витебск, Полоцк, Гервяты, Несвиж, Мир, Новогрудок, Лида, Гродно, Ружаны, Коссово, Каменецкая башня и Брестская крепость.',
    stops: ['minsk', 'troitskoye', 'zhilichi', 'krasnybereg', 'gomel', 'vitebsk-station', 'euphrosyne', 'polotsk', 'gervyaty', 'nesvizh', 'mir', 'novogrudok', 'lida', 'grodno', 'kolozha', 'torhovaya', 'ruzhany', 'kossovo', 'kamenets', 'brest'],
  },
  {
    id: 'mir-nesvizh',
    title: 'Классика за 1 день: Минск — Мир — Несвиж',
    duration: '1 день · ~215 км',
    summary: 'Идеальный первый маршрут: столица и два объекта Всемирного наследия ЮНЕСКО.',
    stops: ['minsk', 'mir', 'nesvizh'],
  },
  {
    id: 'grodno-arc',
    title: 'Замки и храмы Немана: Лида — Гервяты — Гродно',
    duration: '1–2 дня · ~290 км',
    summary: 'Неоготика Гервят, древняя Лида, королевские замки и старейшая Коложская церковь.',
    stops: ['gervyaty', 'lida', 'grodno', 'kolozha', 'torhovaya'],
  },
  {
    id: 'brest-palaces',
    title: 'Полесский маршрут: Коссово — Ружаны — Каменец — Брест',
    duration: '2 дня · ~235 км',
    summary: 'Сказочный дворец Пусловских, барочные руины Сапег, башня XIII века и Брестская крепость.',
    stops: ['kossovo', 'ruzhany', 'kamenets', 'brest'],
  },
  {
    id: 'east-north',
    title: 'Большое кольцо: Полоцк — Витебск — Жиличи — Красный Берег — Гомель',
    duration: '2–3 дня · ~640 км',
    summary: 'Древнейшие храмы Полоцка и классицизм дворцов восточной и южной Беларуси.',
    stops: ['polotsk', 'euphrosyne', 'vitebsk-station', 'zhilichi', 'krasnybereg', 'gomel'],
  },
];

export const QUIZ_QUESTIONS = [
  {
    id: 'q1',
    placeId: 'kamenets',
    prompt: 'Какой памятник представляет собой отдельно стоящую круглую кирпичную башню-донжон XIII века высотой ~30 м?',
    options: ['Каменецкая башня', 'Лидский замок', 'Минская ратуша'],
    correct: 0,
    explanation: 'Верно! Каменецкую башню возвели в 1276–1288 годах зодчим Алексой, и она дошла до нас почти в первозданном виде.',
  },
  {
    id: 'q2',
    placeId: 'kolozha',
    prompt: 'В стенах какого храма XII века использованы шлифованные валуны, майолика и сосуды-голосники для акустики?',
    options: ['Софийский собор в Полоцке', 'Коложская церковь в Гродно', 'Троицкий костёл в Гервятах'],
    correct: 1,
    explanation: 'Точно! Это Коложская (Борисоглебская) церковь на высоком берегу Немана в Гродно.',
  },
  {
    id: 'q3',
    placeId: 'kossovo',
    prompt: 'Какой дворец в Брестской области имеет 12 башен, символизирующих месяцы года?',
    options: ['Дворец Румянцевых и Паскевичей', 'Дворец в Жиличах', 'Дворец Пусловских в Коссово'],
    correct: 2,
    explanation: 'Да! Это неоготический Дворец Пусловских в Коссово, построенный рядом с усадьбой Тадеуша Костюшко.',
  },
  {
    id: 'q4',
    placeId: 'nesvizh',
    prompt: 'Какой дворцово-парковый комплекс Беларуси веками был главной резиденцией рода Радзивиллов?',
    options: ['Несвижский комплекс', 'Дворец Сапег в Ружанах', 'Усадьба в Красном Береге'],
    correct: 0,
    explanation: 'Верно! Несвижский ансамбль в Минской области — фамильная резиденция Радзивиллов и объект ЮНЕСКО.',
  },
  {
    id: 'q5',
    placeId: 'gervyaty',
    prompt: 'В каком городе или деревне стоит один из самых высоких неоготических костёлов Беларуси (шпиль ~61 м)?',
    options: ['Мир', 'Гервяты', 'Новогрудок'],
    correct: 1,
    explanation: 'Правильно! Троицкий костёл в Гервятах славится своей устремлённой ввысь 61-метровой башней и парком.',
  },
  {
    id: 'q6',
    placeId: 'lida',
    prompt: 'По распоряжению какого великого князя в XIV веке заложили Лидский замок?',
    options: ['Князь Гедимин', 'Князь Витовт', 'Стефан Баторий'],
    correct: 0,
    explanation: 'Именно так! Лидский замок-кастель заложен в 1323 году по приказу великого князя литовского Гедимина.',
  },
  {
    id: 'q7',
    placeId: 'euphrosyne',
    prompt: 'Где сохранились уникальные домонгольские фрески XII века, созданные при участии Евфросинии Полоцкой?',
    options: ['Минская ратуша', 'Спасо-Евфросиниевский монастырь в Полоцке', 'Гомельский дворец'],
    correct: 1,
    explanation: 'Верно! Спасо-Преображенская церковь Спасо-Евфросиниевского монастыря в Полоцке хранит подлинные фрески XII века.',
  },
  {
    id: 'q8',
    placeId: 'novogrudok',
    prompt: 'Сколько башен насчитывал Новогрудский замок в XVI веке на пике своего могущества?',
    options: ['Три башни', 'Пять башен', 'Семь башен'],
    correct: 2,
    explanation: 'Да! В XVI веке Новогрудский замок был одним из мощнейших в ВКЛ и имел семь оборонительных башен.',
  },
  {
    id: 'q9',
    placeId: 'minsk',
    prompt: 'С каким историческим правом городского самоуправления 1499 года связана Минская ратуша?',
    options: ['Магдебургское право', 'Статут 1588 года', 'Ганзейский союз'],
    correct: 0,
    explanation: 'Точно! Минск получил Магдебургское право в 1499 году, и ратуша стала символом городского магистрата.',
  },
  {
    id: 'q10',
    placeId: 'zhilichi',
    prompt: 'Какому роду принадлежал классицистический дворец в Жиличах в Могилёвской области?',
    options: ['Радзивиллы', 'Сапеги', 'Булгаки'],
    correct: 2,
    explanation: 'Верно! Роскошный классицистический дворец в Жиличах создавался в XIX веке как резиденция рода Булгаков.',
  },
  {
    id: 'q11',
    placeId: 'brest',
    prompt: 'На слиянии каких двух рек в 1830–1840-х годах была построена Брестская крепость?',
    options: ['Мухавец и Западный Буг', 'Днепр и Сож', 'Неман и Вилия'],
    correct: 0,
    explanation: 'Точно! Цитадель и укрепления Брестской крепости возвели на островах при слиянии Мухавца и Западного Буга.',
  },
  {
    id: 'q12',
    placeId: 'ruzhany',
    prompt: 'Какой дворцовый комплекс XVII–XVIII веков в Брестской области называли «белорусским Версалем»?',
    options: ['Мирский замок', 'Дворцовый комплекс Сапег в Ружанах', 'Троицкое предместье'],
    correct: 1,
    explanation: 'Да! Резиденция рода Сапег в Ружанах поражала современников масштабом аркад, брамы и театрального корпуса.',
  },
  {
    id: 'q13',
    placeId: 'gomel',
    prompt: 'Над какой рекой раскинулся классицистический дворец Румянцевых и Паскевичей в Гомеле?',
    options: ['Сож', 'Припять', 'Западная Двина'],
    correct: 0,
    explanation: 'Верно! Гомельский дворцово-парковый ансамбль возвышается на высоком живописном берегу реки Сож.',
  },
  {
    id: 'q14',
    placeId: 'polotsk',
    prompt: 'Какой архитектор в XVIII веке перестроил Софийский собор в Полоцке в стиле виленского барокко?',
    options: ['Иоганн Кристоф Глаубиц', 'Евгений Шретер', 'Джованни Бернардони'],
    correct: 0,
    explanation: 'Верно! Ян (Иоганн Кристоф) Глаубиц создал знаменитый двухбашенный фасад виленского барокко над древними стенами XI века.',
  },
  {
    id: 'q15',
    placeId: 'krasnybereg',
    prompt: 'Чем особенно известна усадьба Козелл-Поклевских в Красном Береге (Гомельская область)?',
    options: ['Деревянными стенами без гвоздей', 'Тем, что каждая комната оформлена в своём стиле', 'Подземным ходом под Неманом'],
    correct: 1,
    explanation: 'Да! Построенная в конце XIX века усадьба объединяет неоготику и неоренессанс, а её залы оформлены в самых разных исторических стилях.',
  },
];

export const DRAW_STYLES = [
  {
    id: 'golden',
    label: '🌅 Золотой час',
    promptHint:
      'dramatic golden hour architectural scene, warm low sunlight, soft atmospheric mist, crisp historic masonry details, rich natural colors, full-bleed edge-to-edge composition filling entire frame, no text, no letters, no watermark, no white border',
    generalHint:
      'warm golden hour sunlight, soft atmospheric light, rich natural colors, sharp focus, crisp authentic details, full-bleed composition, no text, no letters, no watermark',
  },
  {
    id: 'cinematic',
    label: '📸 Кино-открытка',
    promptHint:
      'editorial National Geographic architectural travel photograph, vibrant sky, crisp historic stonework and natural foliage, dramatic wide perspective, full-bleed edge-to-edge frame, no text, no watermark, no border',
    generalHint:
      'editorial photorealistic photography, crisp fine details, natural perspective, balanced contrast, realistic textures and anatomy, full-bleed frame, no text, no watermark',
  },
  {
    id: 'watercolor',
    label: '🎨 Акварель',
    promptHint:
      'delicate fine-art architectural watercolor and crisp ink illustration, rich luminous sky wash, expressive historic architecture details, full-bleed edge-to-edge painting filling entire frame, no text, no signature, no watermark, no white border',
    generalHint:
      'delicate fine-art watercolor and crisp ink illustration, rich luminous color washes, expressive fine details, full-bleed painting, no text, no signature, no watermark',
  },
  {
    id: 'winter',
    label: '❄ Зимняя сказка',
    promptHint:
      'cozy magical winter twilight architectural scene, gentle snowfall, warm glowing golden light in historic windows against deep cobalt dusk sky, snow-dusted roofs, full-bleed edge-to-edge composition, no text, no watermark, no white border',
    generalHint:
      'cozy winter twilight scene, gentle snowfall, crisp snow textures, warm glowing highlights against deep dusk sky, sharp details, full-bleed composition, no text, no watermark',
  },
];

/** @type {Record<string, string>} */
export const PLACE_VISUAL_PROMPTS = {
  mir: 'Mir Castle Complex in Belarus, iconic 16th-century Belarusian Gothic red brick fortress with five tall corner towers decorated with white plastered arched niches, steep dark emerald roofs, calm mirror lake reflection, lush park trees',
  nesvizh: 'Nesvizh Palace in Belarus, grand 16th-century pale cream and ochre baroque palace ensemble with high central clock tower, dark domed roofs, stone bridge over moat, landscaped gardens',
  lida: 'Lida Castle in Belarus, monumental 14th-century medieval castle with massive rough boulder and red brick defensive walls, two tall corner towers with steep tiled roofs, green courtyard',
  grodno: 'Old and New Castles perched on high steep green hillside above the Neman River in Grodno Belarus, stone retaining walls and historic white palace facades overlooking the river',
  kolozha: 'Kalozha Boris and Gleb Church in Grodno Belarus, unique 12th-century ancient red-brick church on high Neman river bank inlaid with polished boulders and colorful glazed ceramic cross inlays',
  torhovaya: 'Historic Sovetskaya pedestrian cobblestone street in old Grodno Belarus, charming 19th-century two-story pastel merchant townhouses, wrought iron street lanterns, serene old town perspective',
  gervyaty: 'Holy Trinity Neo-Gothic Roman Catholic Church in Gervyaty Belarus, soaring 61-meter slender red brick spire piercing the sky, pointed lancet arches, buttresses, surrounded by manicured ornamental evergreen park',
  kossovo: 'Kossovo Puslovsky Palace in Belarus, romantic 19th-century cream-white Neo-Gothic castle with twelve crenellated octagonal turrets and pointed arched windows overlooking wide terraced green lawns',
  ruzhany: 'Ruzhany Palace of the Sapieha family in Belarus, monumental 18th-century white classical triumphal gatehouse flanked by curved columned arcades and majestic historic red brick palace ruins',
  kamenets: 'Kamenets Tower Belaya Vezha in Belarus, solitary monumental 30-meter round 13th-century red-brick defensive keep with crenellated battlements rising on a grassy hill beside a river',
  brest: 'Brest Hero-Fortress Memorial Complex in Belarus, monumental giant carved concrete sculpture Courage showing a resolute soldier face emerging from rock alongside a soaring 100-meter silver bayonet obelisk, and historic red-brick Kholm Gatehouse walls by the river',
  polotsk: 'Saint Sophia Cathedral in Polotsk Belarus, gleaming white 18th-century Baroque cathedral with two soaring symmetrical bell towers standing high above the Western Dvina River',
  euphrosyne: 'Spaso-Preobrazhenskaya Church of St. Euphrosyne Monastery in Polotsk Belarus, serene white 12th-century ancient Rus cross-domed temple with golden cupola among green monastery trees',
  minsk: 'Minsk City Hall on Freedom Square in Belarus, elegant white neoclassical building with columned portico, clock tower spire, and historic cobblestone square',
  troitskoye: 'Trinity Suburb in Minsk Belarus, picturesque row of 19th-century pastel ochre, mint and cream townhouses with red tiled gable roofs reflected calmly in the Svisloch River',
  gomel: 'Rumyantsev-Paskevich Palace in Gomel Belarus, stately yellow-and-white neoclassical palace with columned portico and central dome nestled in lush riverbank park overlooking the Sozh River',
  krasnybereg: 'Kozell-Poklevsky Manor in Krasny Bereg Belarus, romantic late-19th-century red-brick eclectic mansion with steep dark roofs, decorative turrets, arched windows and ancient manor park',
  zhilichi: 'Bulgak Palace in Zhilichi Belarus, grand 19th-century yellow-and-white classical palace courtyard with sweeping curved colonnade wings and Corinthian portico',
  'vitebsk-station': 'Vitebsk Railway Station facade in Belarus, grand neoclassical building with tall arched windows, Corinthian columns and clock pediment',
  novogrudok: 'Novogrudok Castle ruins atop dramatic Castle Hill in Belarus, surviving weathered red brick Shchitovka and Kostelnaya watchtowers overlooking sweeping hills and distant church spires',
};

export const RANKS = [
  { minPoints: 0, title: 'Новичок', badge: '🌱' },
  { minPoints: 80, title: 'Следопыт', badge: '🧭' },
  { minPoints: 200, title: 'Знаток замков', badge: '🏰' },
  { minPoints: 360, title: 'Магистр наследия', badge: '📜' },
  { minPoints: 550, title: 'Хранитель Беларуси', badge: '👑' },
];

export const BISON_FACTS = [
  'Европейский зубр — самое тяжёлое наземное млекопитающее Европы: взрослые быки весят до 900 кг!',
  'В начале XX века зубры почти полностью исчезли в дикой природе, но учёные восстановили популяцию из всего 12 особей, и Беловежская пуща сыграла в этом решающую роль.',
  'Беларусь занимает одно из первых мест в мире по численности вольноживущих зубров — в стране обитает более 2 500 этих великанов.',
  'Зубры помогают лесу: протаптывая тропы и объедая кустарник, они создают светлые поляны, на которых приживаются редкие луговые травы и цветы.',
  'Несмотря на внушительную массу, зубр умеет развивать скорость до 50 км/ч и с места перепрыгивать преграду высотой около 2 метров.',
  'В путеводителе Зубр — базовый спутник, связанный с Каменецкой башней и дворцом в Жиличах.',
];

// --- 1. Best Photo Viewpoints & Panoramas (all 20 landmarks) ---

/** @type {Record<string, Array<{ title: string; coords: [number, number]; bestTime: string; tip: string }>>} */
export const PLACE_PHOTO_SPOTS = {
  mir: [
    {
      title: 'Берег замкового пруда (отражение в воде)',
      coords: [26.4734, 53.4494],
      bestTime: 'Золотой час перед закатом и тихое утро (06:30–08:30)',
      tip: 'Встаньте на южной кромке пруда — башни и белые ниши замка идеально отражаются в воде без ряби.',
    },
    {
      title: 'Парковая аллея со стороны башни-брамы',
      coords: [26.4706, 53.4521],
      bestTime: 'Утренний мягкий свет (08:30–11:00)',
      tip: 'Широкоугольный кадр захватывает сразу пятибашенный силуэт и старинный пейзажный парк.',
    },
  ],
  nesvizh: [
    {
      title: 'Дамба на Диком пруду (панорама дворца)',
      coords: [26.6879, 53.2248],
      bestTime: 'Вечерний закат (за 40 минут до захода солнца)',
      tip: 'С дамбы видны бастионы, башня с часами и зеркальное отражение всего комплекса в воде.',
    },
    {
      title: 'Парадный двор и башня ратушного типа',
      coords: [26.6915, 53.2226],
      bestTime: 'Утро (09:00–11:30)',
      tip: 'Снимайте от центральной арки, чтобы в кадр вошли лепные фронтоны и фамильный герб Радзивиллов.',
    },
  ],
  lida: [
    {
      title: 'Прогулочный мостик у Замкового озера',
      coords: [25.3009, 53.8876],
      bestTime: 'Поздний вечер и закат',
      tip: 'Массивные стены из валунов и красного кирпича отражаются в воде вместе с угловой башней Гедимина.',
    },
    {
      title: 'Северный фасад со стороны Замковой улицы',
      coords: [25.3036, 53.8895],
      bestTime: 'Первая половина дня (09:30–12:00)',
      tip: 'Идеальный ракурс, чтобы показать 12-метровые стены и контраст валунной и кирпичной кладки.',
    },
  ],
  grodno: [
    {
      title: 'Смотровая над Неманом у Старого замка',
      coords: [23.8286, 53.6774],
      bestTime: 'Закат над Неманом',
      tip: 'Высокий склон позволяет снять сразу королевский замок, арковый мост и изгиб реки.',
    },
    {
      title: 'Каменный мост между Старым и Новым замками',
      coords: [23.8266, 53.6769],
      bestTime: 'Утро (08:00–11:00)',
      tip: 'Старейший арочный мост через ров подчёркивает переход от средневековой крепости к дворцу XVIII века.',
    },
  ],
  kolozha: [
    {
      title: 'Коложский склон (юго-западный ракурс)',
      coords: [23.8178, 53.6778],
      bestTime: 'Поздний полдень (15:30–18:00)',
      tip: 'Солнце скользит по южной стене и зажигает майоликовые кресты и шлифованные валуны XII века.',
    },
    {
      title: 'Смотровая терраса над Неманом',
      coords: [23.8195, 53.6789],
      bestTime: 'Утро или сумерки с подсветкой',
      tip: 'Виден резкий силуэт храма над рекой и сочетание древней кирпичной кладки с деревянной стеной.',
    },
  ],
  torhovaya: [
    {
      title: 'Перспектива Советской от площади',
      coords: [23.8271, 53.6788],
      bestTime: 'Сумерки и час фонарей (20:30–22:00)',
      tip: 'Тёплый свет чугунных фонарей и мокрая после дождя брусчатка создают открыточную перспективу.',
    },
    {
      title: 'Угол старинной аптеки и купеческих фасадов',
      coords: [23.8253, 53.6774],
      bestTime: 'Утро до толпы (08:00–10:00)',
      tip: 'Пастельные двухэтажные дома лучше всего снимать без прохожих вдоль линии старой застройки.',
    },
  ],
  gervyaty: [
    {
      title: 'Парковая аллея с 12 статуями апостолов',
      coords: [26.1376, 54.6852],
      bestTime: 'Золотой час (17:00–19:30)',
      tip: 'Движущиеся по дуге туи и фигуры апостолов ведут взгляд прямо к 61-метровому шпилю костёла.',
    },
    {
      title: 'Западный портал с розой-витражом',
      coords: [26.1381, 54.6856],
      bestTime: 'За 30 минут до заката',
      tip: 'Тёплые лучи вытягивают фактуру красного кирпича и резких стрельчатых контрфорсов.',
    },
  ],
  kossovo: [
    {
      title: 'Нижняя терраса перед парадной лестницей',
      coords: [25.1112, 52.7613],
      bestTime: 'Утро (08:30–11:00)',
      tip: 'Симметричный кадр снизу вверх показывает все двенадцать зубчатых башен дворца Пусловских.',
    },
    {
      title: 'Тропа от усадьбы Тадеуша Костюшко',
      coords: [25.1149, 52.7621],
      bestTime: 'Предзакатный час',
      tip: 'В одном панорамном кадре умещаются и деревянная шляхетская усадьба, и сказочный неоготический замок.',
    },
  ],
  ruzhany: [
    {
      title: 'Сквозь центральную арку въездной брамы',
      coords: [24.8938, 52.8639],
      bestTime: 'Ясный полдень или мягкий закат',
      tip: 'Белые флигели брамы работают как естественная рама для величественных руин главного корпуса.',
    },
    {
      title: 'Курдонёр между изогнутыми аркадами',
      coords: [24.8929, 52.8648],
      bestTime: 'Рассвет или вечерние сумерки',
      tip: 'Изогнутые колоннады создают ощущение сцены «белорусского Версаля».',
    },
  ],
  kamenets: [
    {
      title: 'Склон у реки Лесной (полная высота донжона)',
      coords: [23.8241, 52.3991],
      bestTime: 'Утро на рассвете и золотой закат',
      tip: 'Снизу башня XIII века кажется ещё выше: в кадре видны все 30 метров кладки и зубцы короны.',
    },
    {
      title: 'Пешеходная тропа со стороны холма',
      coords: [23.8258, 52.4002],
      bestTime: 'После 16:00',
      tip: 'Боковой свет подчёркивает рельеф старого кирпича и узкие вертикальные бойницы.',
    },
  ],
  brest: [
    {
      title: 'Трёхарочный вход «Звезда» по оси штыка',
      coords: [23.6584, 52.0837],
      bestTime: 'Вечерняя подсветка (20:30–22:00)',
      tip: 'Перспектива выстроена на 100-метровый обелиск и монумент «Мужество».',
    },
    {
      title: 'Холмские ворота над рукавом Мухавца',
      coords: [23.6544, 52.0819],
      bestTime: 'Утро (08:30–11:00)',
      tip: 'Краснокирпичные башенки с арками красиво отражаются в тихой воде реки.',
    },
  ],
  polotsk: [
    {
      title: 'Набережная Западной Двины внизу у собора',
      coords: [28.7647, 55.4852],
      bestTime: 'Утро на рассвете и закат',
      tip: 'Снизу виден весь высокий склон и ослепительно белые башни виленского барокко.',
    },
    {
      title: 'Смотровая площадка у Борисова камня',
      coords: [28.7652, 55.4861],
      bestTime: 'Первая половина дня',
      tip: 'На переднем плане — древний валун XII века с крестом, а за ним — собор.',
    },
  ],
  euphrosyne: [
    {
      title: 'Главная аллея монастырского двора',
      coords: [28.7741, 55.4894],
      bestTime: 'Утро в ясную погоду (09:00–11:30)',
      tip: 'Золотой купол Спасо-Преображенской церкви XII века читается на фоне тихой зелени.',
    },
    {
      title: 'Южный дворик у древних стен Иоанна',
      coords: [28.7748, 55.4902],
      bestTime: 'После полудня (14:00–17:00)',
      tip: 'Удобно рассмотреть ступенчатое завершение закомар древнеполоцкой школы зодчества.',
    },
  ],
  minsk: [
    {
      title: 'Площадь Свободы по центру перед портиком',
      coords: [27.5582, 53.9027],
      bestTime: 'Сумерки с городской подсветкой',
      tip: 'Коринфские колонны и часовая башня симметрично отражаются в мощении площади.',
    },
    {
      title: 'Угол со стороны Архикафедрального собора',
      coords: [27.5576, 53.9032],
      bestTime: 'Утро (08:30–10:30)',
      tip: 'Живой городской кадр с историческими фонарями Верхнего города и шпилем ратуши.',
    },
  ],
  troitskoye: [
    {
      title: 'Пешеходный мост на Остров Слёз (отражение)',
      coords: [27.5540, 53.9098],
      bestTime: 'Золотой час и сумерки (19:00–21:30)',
      tip: 'Все черепичные домики Троицкого предместья выстраиваются в одну линию и отражаются в Свислочи.',
    },
    {
      title: 'Набережная у старинных двориков на Богдановича',
      coords: [27.5563, 53.9090],
      bestTime: 'Утро (09:00–11:30)',
      tip: 'Пастельные фасады XIX века и вымощенные дорожки передают уют старого Минска.',
    },
  ],
  gomel: [
    {
      title: 'Смотровая башня и набережная реки Сож',
      coords: [31.0169, 52.4234],
      bestTime: 'Утро и золотой закат',
      tip: 'С моста или набережной в кадр попадают портик дворца, собор и зелень парка.',
    },
    {
      title: 'Парадная лестница со стороны фонтана',
      coords: [31.0154, 52.4244],
      bestTime: 'Днём в рассеянном свете',
      tip: 'Классические колонны и купол дворца Румянцевых и Паскевичей раскрываются симметрично.',
    },
  ],
  krasnybereg: [
    {
      title: 'Главный подъезд с башенкой и химерами',
      coords: [29.3302, 53.0507],
      bestTime: 'Золотой час перед закатом',
      tip: 'Тёплое солнце подчёркивает красную кладку, изразцы и крутые островерхие крыши.',
    },
    {
      title: 'Парковый фасад со стороны реки Добосны',
      coords: [29.3313, 53.0497],
      bestTime: 'Утро (09:00–11:30)',
      tip: 'С паркового луга лучше видны терраса и эклектика неоготики и неоренессанса.',
    },
  ],
  zhilichi: [
    {
      title: 'Центр парадного курдонёра',
      coords: [29.5142, 53.1721],
      bestTime: 'Утро (09:00–12:00)',
      tip: 'Окружающие крылья с колоннами образуют классическую полукруглую композицию двора Булгаков.',
    },
    {
      title: 'Аллея со стороны оранжерейного пруда',
      coords: [29.5152, 53.1731],
      bestTime: 'Вечерний свет (17:00–19:00)',
      tip: 'Видна вся монументальная длина дворца на фоне зеркальной глади пруда.',
    },
  ],
  'vitebsk-station': [
    {
      title: 'Перспектива с оси улицы Кирова',
      coords: [30.2022, 55.1943],
      bestTime: 'Вечерняя подсветка',
      tip: 'Неоклассический вокзал 1950-х с часами и колоннами торжественно замыкает всю улицу.',
    },
    {
      title: 'Центральный портик с коринфскими колоннами',
      coords: [30.2012, 55.1948],
      bestTime: 'Утро (08:30–11:00)',
      tip: 'Высокие арочные окна и лепнина дают чистую архитектурную геометрию.',
    },
  ],
  novogrudok: [
    {
      title: 'Смотровая с горы Миндовга на Замковую гору',
      coords: [25.8299, 53.6003],
      bestTime: 'На рассвете в тумане или на закате',
      tip: 'Башни Щитовка и Костёльная парят над волнистым горизонтом Новогрудчины.',
    },
    {
      title: 'Склон у Фарного костёла под Замковой горой',
      coords: [25.8276, 53.6022],
      bestTime: 'Золотой час (17:30–19:30)',
      tip: 'Контраст белых стен костёла у подножия и красных средневековых руин наверху.',
    },
  ],
};

/**
 * @param {string} placeId
 * @returns {Array<{ title: string; coords: [number, number]; lat: number; lon: number; bestTime: string; tip: string }>}
 */
export function getPlacePhotoSpots(placeId) {
  return (PLACE_PHOTO_SPOTS[placeId] || []).map((sp) => {
    const lon = Array.isArray(sp.coords) ? sp.coords[0] : 0;
    const lat = Array.isArray(sp.coords) ? sp.coords[1] : 0;
    return {
      ...sp,
      coords: [lon, lat],
      lat,
      lon,
    };
  });
}

export function buildYandexPanoramaUrl(lat, lon, name = '') {
  const safeLat = Number(lat).toFixed(6);
  const safeLon = Number(lon).toFixed(6);
  const params = new URLSearchParams({
    ll: `${safeLon},${safeLat}`,
    z: '17',
    l: 'stv,sta',
    panorama: `${safeLon},${safeLat}`,
    ...(name ? { text: name } : {}),
  });
  return `https://yandex.ru/maps/?${params.toString()}`;
}

// --- 2. 1-Minute Radio-Play Audioquests (Alice + Local Guardian Pet) ---

/** @type {Record<string, { title: string; companionId: string; lines: Array<{ speaker: 'alice' | 'companion'; text: string }> }>} */
export const PLACE_AUDIO_QUESTS = {
  mir: {
    title: 'Тайна белых ниш и каменной головы',
    companionId: 'brickfox',
    lines: [
      { speaker: 'alice', text: 'Мы на берегу Мирского пруда! Присмотрись: почему у башен такие нарядные белые ниши на красном кирпиче?' },
      { speaker: 'companion', text: 'Тсс… Я Лис-хранитель. В XV–XVI веках ниши облегчали тяжесть стен и делали крепость заметной издалека, а ещё на южной стене замурована баранья голова — на удачу!' },
      { speaker: 'alice', text: 'Ого, прямо древний оберег замка! А почему на каждом углу сразу по башне?' },
      { speaker: 'companion', text: 'Так стрелки могли простреливать стены с флангов. Загляни во двор и найди пятиугольную башню-браму — в ней раньше был подъёмный мост!' },
    ],
  },
  nesvizh: {
    title: 'Золотая нить Радзивиллов',
    companionId: 'scrollwing',
    lines: [
      { speaker: 'alice', text: 'Зарянка, Несвижский дворец окружён водой со всех сторон, будто настоящий остров!' },
      { speaker: 'companion', text: 'Верно, Алиса! Радзивиллы построили здесь бастионы голландского типа, а я приношу новости из их огромного архива и театра XVIII века.' },
      { speaker: 'alice', text: 'Говорят, каждый фасад во дворе принадлежит своей эпохе?' },
      { speaker: 'companion', text: 'Да! Ренессанс, барокко и классицизм сошлись в одном каре. Отсчитай башенные часы и найди орла на главном фронтоне!' },
    ],
  },
  lida: {
    title: 'Валун и кирпич князя Гедимина',
    companionId: 'towerbug',
    lines: [
      { speaker: 'alice', text: 'Лидский замок похож на огромную каменную шкатулку! Из чего сложены эти суровые стены?' },
      { speaker: 'companion', text: 'Я Ёж-дозорный! Нижняя часть стен — это мощные ледниковые валуны на известковом растворе, а сверху — красная готическая кладка 1323 года.' },
      { speaker: 'alice', text: 'А деревянная галерея по верху стен — настоящая боевая тропа?' },
      { speaker: 'companion', text: 'Да, боевой ход! Послушай, как эхо разносится по трапециевидному двору, будто вот-вот выедут рыцари.' },
    ],
  },
  grodno: {
    title: 'Два королевских берега',
    companionId: 'ironowl',
    lines: [
      { speaker: 'alice', text: 'Удивительно: здесь через один каменный мост стоят сразу два замка — Старый и Новый!' },
      { speaker: 'companion', text: 'Филин на связи. Старый замок помнит Витовта и короля Стефана Батория, а Новый в XVIII веке стал парадной королевской резиденцией.' },
      { speaker: 'alice', text: 'Получается, здесь в одном месте видна вся история от средневековья к эпохе Просвещения?' },
      { speaker: 'companion', text: 'Именно! Выйди к краю Замковой горы и посмотри на мост XVIII века — лучший урок архитектуры под открытым небом.' },
    ],
  },
  kolozha: {
    title: 'Голоса древних стен XII века',
    companionId: 'riverbloom',
    lines: [
      { speaker: 'alice', text: 'Белка, почему в стенах Коложской церкви блестят зелёные и жёлтые кресты, а рядом видны круглые камни?' },
      { speaker: 'companion', text: 'Это знаменитые гродненские зодчие XII века! Они шлифовали речные валуны и вставляли поливные майоликовые плитки прямо в плинфу.' },
      { speaker: 'alice', text: 'А зачем внутри стен спрятаны глиняные кувшины?' },
      { speaker: 'companion', text: 'Это сосуды-голосники! Они снижают вес сводов и дают удивительно чистое, звонкое пение без тяжёлого эха.' },
    ],
  },
  torhovaya: {
    title: 'Брусчатка старых купеческих лавок',
    companionId: 'riverbloom',
    lines: [
      { speaker: 'alice', text: 'На Советской улице даже брусчатка звучит особенно. Что здесь было двести лет назад?' },
      { speaker: 'companion', text: 'Шумный базар, аптеки, кондитерские и ремесленные лавки! Дома ставили плотно «единой фасадой», чтобы каждый метр земли работал на город.' },
      { speaker: 'alice', text: 'Заметно, что ни один домик не похож на соседний!' },
      { speaker: 'companion', text: 'Присмотрись к кованым балкончикам и старым наличникам — у каждого купца был свой почерк.' },
    ],
  },
  gervyaty: {
    title: 'Шпиль, устремлённый к облакам',
    companionId: 'spirestag',
    lines: [
      { speaker: 'alice', text: 'Олень-путник, этот шпиль видно за много километров! Сколько метров от земли до креста?' },
      { speaker: 'companion', text: 'Шестьдесят один метр! Храм построили в 1903 году из местного кирпича, а вокруг высадили декоративный сад со статуями двенадцати апостолов.' },
      { speaker: 'alice', text: 'А зачем снаружи такие высокие каменные опоры-контрфорсы?' },
      { speaker: 'companion', text: 'В неоготике они принимают на себя тяжесть высоких сводов, чтобы стены оставались лёгкими и кружевными.' },
    ],
  },
  kossovo: {
    title: 'Двенадцать башен календаря',
    companionId: 'scrollwing',
    lines: [
      { speaker: 'alice', text: 'Смотри, Зарянка, дворец Пусловских в Коссово словно вырезан из кремового камня! Сколько же у него башен?' },
      { speaker: 'companion', text: 'Ровно двенадцать! По легенде каждая башня — это один месяц года, а четыре самые высокие в центре — плодородные май, июнь, июль и август.' },
      { speaker: 'alice', text: 'Настоящий каменный календарь XIX века!' },
      { speaker: 'companion', text: 'А ещё подними взгляд на зубцы-мерлоны и спустись в усадьбу Тадеуша Костюшко через дорожку внизу.' },
    ],
  },
  ruzhany: {
    title: 'Триумфальная брама Сапег',
    companionId: 'brickfox',
    lines: [
      { speaker: 'alice', text: 'Даже в руинах Ружанский дворец поражает масштабом! Какой высокий этот белый портик!' },
      { speaker: 'companion', text: 'В XVII–XVIII веках дворец Сапег называли «белорусским Версалем». Через эту триумфальную браму въезжали кареты королей и послов.' },
      { speaker: 'alice', text: 'А изогнутые колоннады соединяли главный дворец с театром?' },
      { speaker: 'companion', text: 'Да! Театр Сапег славился на всю Европу. Пройди сквозь арку — там хранится дух целого города-дворца.' },
    ],
  },
  kamenets: {
    title: 'На страже тридцати метров',
    companionId: 'stonewatch',
    lines: [
      { speaker: 'alice', text: 'Зубр, мы у самой Каменецкой башни! Поверить не могу, что ей больше семисот лет!' },
      { speaker: 'companion', text: 'Ухх! Мастер Алекса возвёл её в 1276–1288 годах из толстого тёмно-красного и жёлтого кирпича. Толщина стен — целых два с половиной метра!' },
      { speaker: 'alice', text: 'И круглую форму выбрали специально?' },
      { speaker: 'companion', text: 'Да! От круглой башни камни отскакивают под углом, и нет слабых углов. Посчитай зубцы и представь дозорного XIII века.' },
    ],
  },
  brest: {
    title: 'Цитадель на двух реках',
    companionId: 'ironowl',
    lines: [
      { speaker: 'alice', text: 'Тише, Филин… У Холмских ворот до сих пор чувствуется дыхание истории 1941 года.' },
      { speaker: 'companion', text: 'Крепость заложили в 1830-х годах на островах слияния Мухавца и Западного Буга, а в июне 1941-го её защитники превратили каждый кирпич в символ стойкости.' },
      { speaker: 'alice', text: 'Видишь этот стометровый стальной штык-обелиск над Цитаделью?' },
      { speaker: 'companion', text: 'Он виден из всех концов мемориала рядом со скульптурой «Мужество» — сохраним тихую минуту уважения.' },
    ],
  },
  polotsk: {
    title: 'Орган и древние камни Двины',
    companionId: 'lightcat',
    lines: [
      { speaker: 'alice', text: 'Кот-хранитель, почему Софийский собор в Полоцке одновременно иXI века, и XVIII-го?' },
      { speaker: 'companion', text: 'Мур-секрет! Храм XI века пострадал в Северную войну, а затем гений виленского барокко Ян Глаубиц возвёл эти воздушные башни прямо на древних фундаментах.' },
      { speaker: 'alice', text: 'Говорят, внутри звучит один из лучших концертных органов страны!' },
      { speaker: 'companion', text: 'И древнюю кладку-плинфу в подземелье бережно открыли для туристов — обязательно сравни две эпохи.' },
    ],
  },
  euphrosyne: {
    title: 'Фрески двенадцатого столетия',
    companionId: 'scrollwing',
    lines: [
      { speaker: 'alice', text: 'Белая звонкая церковь под золотым куполом… Она действительно построена при самой Евфросинии Полоцкой?' },
      { speaker: 'companion', text: 'Да! Зодчий Иоанн возвёл Спасо-Преображенский храм в XII веке. Это чудо пропорций и единственное здание Беларуси с почти полностью сохранившимися домонгольскими фресками.' },
      { speaker: 'alice', text: 'Значит, этим краскам уже около девяти веков!' },
      { speaker: 'companion', text: 'Рассмотри снаружи ступенчатый кокошник и пилястры — так храм словно «растёт» к небу.' },
    ],
  },
  minsk: {
    title: 'Колокол Магдебургского права',
    companionId: 'towerbug',
    lines: [
      { speaker: 'alice', text: 'Ёж, ты знал, что эта белая ратуша хранит память о дате 1499 года?' },
      { speaker: 'companion', text: 'Конечно! Минск тогда получил Магдебургское право на самоуправление. В XIX веке ратушу снесли, но в XXI веке точно воссоздали по чертежам!' },
      { speaker: 'alice', text: 'А башенные часы до сих пор отбивают мелодию города?' },
      { speaker: 'companion', text: 'Каждый час! Поднимись по лестнице взглядом от портика к шпилю и проверь герб столицы над входом.' },
    ],
  },
  troitskoye: {
    title: 'Черепица над тихой Свислочью',
    companionId: 'riverbloom',
    lines: [
      { speaker: 'alice', text: 'Троицкое предместье напоминает цветную акварельную открытку прямо в центре Минска!' },
      { speaker: 'companion', text: 'Белка-проводник любит эти пастельные домики XIX века! Когда-то здесь жили ремесленники и торговцы, а лодки причаливали прямо к берегу.' },
      { speaker: 'alice', text: 'А почему крыши такие высокие и черепичные?' },
      { speaker: 'companion', text: 'Чтобы снег не задерживался зимой и чердаки служили кладовыми. Посмотри с моста на отражение!' },
    ],
  },
  gomel: {
    title: 'Колоннада над рекой Сож',
    companionId: 'lightcat',
    lines: [
      { speaker: 'alice', text: 'Золотисто-белый дворец, уходящий в огромный парк над рекой… Добро пожаловать в Гомель!' },
      { speaker: 'companion', text: 'Кот-хранитель подсказывает: стройку начали в конце XVIII века при Румянцеве, а продолжили Паскевичи, добавив башню и знаменитый Зимний сад.' },
      { speaker: 'alice', text: 'А прямо за дворцом стоит стройный собор и часовня?' },
      { speaker: 'companion', text: 'Да! Вся планировка парка ведёт от воды к портику — поймай в объектив золотой купол среди старых дубов.' },
    ],
  },
  krasnybereg: {
    title: 'Загадка изразцов и химер',
    companionId: 'spirestag',
    lines: [
      { speaker: 'alice', text: 'Похоже на сказочный терем в готическом саду! Кто построил эту усадьбу в Красном Береге?' },
      { speaker: 'companion', text: 'Архитектор Евгений Шретер в 1890-х для Козелл-Поклевских! Внутри нет двух одинаковых комнат — от мавританской до готической.' },
      { speaker: 'alice', text: 'Даже на крыше прячутся сказочные водостоки и флюгеры!' },
      { speaker: 'companion', text: 'Внимательно рассмотри майоликовые вставки и барельефы — это одна из самых нарядных усадеб страны.' },
    ],
  },
  zhilichi: {
    title: 'Парадный двор Булгаков',
    companionId: 'stonewatch',
    lines: [
      { speaker: 'alice', text: 'Жиличи называют восточным дворцом мечты! Какой же широкий здесь двор-курдонёр!' },
      { speaker: 'companion', text: 'Зубр здесь! Род Булгаков возводил этот ансамбль XIX века с необычайным размахом: колонны, кессонные потолки, лепнина и собственный домовой костёл.' },
      { speaker: 'alice', text: 'А лепные розетки на потолках выглядят словно ювелирная работа!' },
      { speaker: 'companion', text: 'Обязательно найди коринфские капители портика и посмотри на оранжерейное крыло.' },
    ],
  },
  'vitebsk-station': {
    title: 'Ворота старого Витебска',
    companionId: 'ironowl',
    lines: [
      { speaker: 'alice', text: 'Даже железнодорожный вокзал в Витебске выглядит как античный дворец культуры!' },
      { speaker: 'companion', text: 'Правда! Первую станцию открыли ещё в 1866 году, а нынешний парадный фасад 1950-х с коринфскими колоннами торжественно открывает улицу Кирова к Двине.' },
      { speaker: 'alice', text: 'И часы на фронтоне встречают каждый поезд!' },
      { speaker: 'companion', text: 'Посчитай высокие арочные окна центральной галереи — вечером они светятся особенно тепло.' },
    ],
  },
  novogrudok: {
    title: 'Сторожевые башни Замковой горы',
    companionId: 'ironowl',
    lines: [
      { speaker: 'alice', text: 'Какой ветер на Замковой горе в Новогрудке! Не зря отсюда видны десятки километров!' },
      { speaker: 'companion', text: 'В XVI веке здесь стоял мощнейший семибашенный замок Великого княжества Литовского! До нас дошли знаменитые Щитовка и Костёльная.' },
      { speaker: 'alice', text: 'Вон там внизу белеет старинный костёл?' },
      { speaker: 'companion', text: 'Да, древний Фарный костёл — там венчался сам король Ягайло и крестили Адама Мицкевича!' },
    ],
  },
};

export function getPlaceAudioQuest(placeId) {
  const quest = PLACE_AUDIO_QUESTS[placeId];
  const place = PLACE_MAP.get(placeId);
  if (!quest || !place) return null;
  const pet = CREATURES[quest.companionId] || CREATURES.stonewatch;
  const transcript = quest.lines
    .map((line) => `${line.speaker === 'alice' ? 'Алиса' : pet.name.split(' — ')[0]}: ${line.text}`)
    .join('\n');
  return {
    placeId,
    placeName: place.name,
    town: place.town,
    title: quest.title,
    companion: pet,
    lines: quest.lines,
    transcript,
    speechText: `Радиоспектакль у памятника ${place.name}. ${quest.lines.map((l) => l.text).join(' ')}`,
  };
}

export function findNearbyAudioQuestPlace(lat, lon, maxKm = 0.6) {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return null;
  const nearest = findNearestPlaces(Number(lat), Number(lon), 1)[0];
  if (!nearest || nearest.distanceKm > maxKm) return null;
  const quest = getPlaceAudioQuest(nearest.place.id);
  if (!quest) return null;
  return {
    place: nearest.place,
    distanceKm: nearest.distanceKm,
    quest,
  };
}

// --- 3. Architectural Detail Hunter ("Фото-бинго") & Pet Accessories / Moods ---

/** @type {Record<string, { id: string; name: string; icon: string; desc: string }>} */
export const PET_ACCESSORIES = {
  brass_monocle: { id: 'brass_monocle', name: 'Латунный монокль', icon: '🧐', desc: 'Для знатоков гербов и мелкой лепнины.' },
  velvet_beret: { id: 'velvet_beret', name: 'Берет художника', icon: '🎨', desc: 'Выдаётся за охоту за фасадами и витражами.' },
  compass_charm: { id: 'compass_charm', name: 'Бронзовый компас', icon: '🧭', desc: 'Для искателей сторожевых башен и донжонов.' },
  archive_scroll: { id: 'archive_scroll', name: 'Свиток летописца', icon: '📜', desc: 'За найденные старинные таблички и фрески.' },
  lantern_clip: { id: 'lantern_clip', name: 'Магический фонарь', icon: '🏮', desc: 'Освещает ночные экскурсии и подземные ходы.' },
  crown_pin: { id: 'crown_pin', name: 'Значок хранителя', icon: '👑', desc: 'Редкая награда за фото-бинго деталей.' },
};

/** @type {Record<string, { id: string; name: string; icon: string; desc: string }>} */
export const PET_MOODS = {
  curious: { id: 'curious', name: 'Любопытный исследователь', icon: '✨', desc: 'Ушки на макушке в поиске секретов кладки.' },
  inspired: { id: 'inspired', name: 'Вдохновлённый романтик', icon: '🌟', desc: 'Ловит золотой свет на закате у башен.' },
  knightly: { id: 'knightly', name: 'Рыцарская отвага', icon: '🛡', desc: 'Готов к турнирам и средневековым легендам.' },
  festive: { id: 'festive', name: 'Праздничное настроение', icon: '🎉', desc: 'Любит замковые фестивали и музыку.' },
};

/** @type {Record<string, Array<{ title: string; hint: string; accessoryId?: string; moodId?: string }>>} */
export const DETAIL_BINGO_ITEMS = {
  mir: [
    { title: 'Белые оштукатуренные ниши на башне', hint: 'Характерный декор белорусской готики на красном кирпиче.', accessoryId: 'velvet_beret' },
    { title: 'Каменная баранья голова в кладке', hint: 'Знаменитый древний талисман на южной стене замка.', moodId: 'curious' },
    { title: 'Пятиугольная башня-брама', hint: 'Центральный въезд, куда раньше поднимался деревянный мост.', accessoryId: 'compass_charm' },
  ],
  nesvizh: [
    { title: 'Часовая башня парадного двора', hint: 'Сложный барочный силуэт в центре ансамбля.', accessoryId: 'brass_monocle' },
    { title: 'Чёрный орёл с гербом Радзивиллов', hint: 'Украшает парадный въезд и фронтоны дворца.', accessoryId: 'crown_pin' },
    { title: 'Бастионный земляной вал и ров', hint: 'Фортификация XVI века вокруг всего комплекса.', moodId: 'knightly' },
  ],
  lida: [
    { title: 'Переход от валунной кладки к кирпичу', hint: 'Виден в нижнем поясе 12-метровых стен.', accessoryId: 'compass_charm' },
    { title: 'Угловая башня Гедимина', hint: 'Мощная северо-восточная башня XIV века.', moodId: 'knightly' },
    { title: 'Деревянная боевая галерея под крышей', hint: 'Ход для защитников вдоль верхней части стен.' },
  ],
  grodno: [
    { title: 'Арочный каменный мост к Старому замку', hint: 'Один из самых старых мостов Беларуси над сухим рвом.', accessoryId: 'compass_charm' },
    { title: 'Ажурные балконы Нового замка', hint: 'Рококо и классицизм королевской резиденции XVIII века.', accessoryId: 'brass_monocle' },
  ],
  kolozha: [
    { title: 'Шлифованные разноцветные валуны в стене', hint: 'Визитная карточка гродненской архитектурной школы XII века.', accessoryId: 'archive_scroll' },
    { title: 'Поливные керамические плитки-кресты (майолика)', hint: 'Цветные глазурованные вставки, сохранившиеся со времён древней Руси.', moodId: 'inspired' },
  ],
  torhovaya: [
    { title: 'Старый кованый фонарь на мостовой', hint: 'Вдоль пешеходной Советской стоят ретро-фонари.', accessoryId: 'lantern_clip' },
    { title: 'Резной деревянный или лепной балкончик XIX века', hint: 'Сохранился на фасадах купеческих домов.', accessoryId: 'velvet_beret' },
  ],
  gervyaty: [
    { title: 'Ажурное окно-роза над западным входом', hint: 'Символ неоготических храмов с цветным витражом.', accessoryId: 'velvet_beret' },
    { title: 'Стрельчатые контрфорсы и пинакли', hint: 'Каменные опоры, поддерживающие стены к небу.', moodId: 'inspired' },
    { title: 'Одна из 12 статуй апостолов в саду', hint: 'Стоят полукругом в ландшафтном парке перед костёлом.' },
  ],
  kossovo: [
    { title: 'Восьмигранная зубчатая башенка', hint: 'Одна из 12 башен, символизирующих месяцы года.', accessoryId: 'crown_pin' },
    { title: 'Высокое стрельчатое окно парадного зала', hint: 'Создаёт лёгкий сказочный ритм белого фасада.', moodId: 'inspired' },
  ],
  ruzhany: [
    { title: 'Арка триумфальной въездной брамы', hint: 'Белоснежный въезд с фигурными флигелями.', accessoryId: 'brass_monocle' },
    { title: 'Полукруглая колоннада-аркада', hint: 'Соединяла дворец и театр Сапег.', moodId: 'festive' },
  ],
  kamenets: [
    { title: 'Корона из 14 квадратных зубцов наверху', hint: 'Венчает 30-метровую башню XIII века.', accessoryId: 'compass_charm' },
    { title: 'Узкая вертикальная бойница в кирпиче', hint: 'Служила защитникам и для света на винтовой лестнице.', moodId: 'knightly' },
  ],
  brest: [
    { title: 'Трёхэтажные Холмские ворота с аркой', hint: 'Знаменитые кирпичные ворота с башенками у Мухавца.', accessoryId: 'compass_charm' },
    { title: 'Мемориальный вход «Звезда» или обелиск «Штык»', hint: 'Главный символ подвига защитников 1941 года.', moodId: 'knightly' },
  ],
  polotsk: [
    { title: 'Две симметричные барочные колокольни', hint: 'Работа Яна Глаубица в стиле виленского барокко.', accessoryId: 'archive_scroll' },
    { title: 'Борисов камень XII века у стен собора', hint: 'Древний валун с высеченным крестом и надписью.', moodId: 'curious' },
  ],
  euphrosyne: [
    { title: 'Ступенчатые кокошники под золотым куполом', hint: 'Древнерусская форма XII века зодчего Иоанна.', accessoryId: 'archive_scroll' },
    { title: 'Узкие полукруглые апсиды с востока', hint: 'Характерная черта храмов полоцкой школы.', moodId: 'inspired' },
  ],
  minsk: [
    { title: 'Башенные часы и шпиль с флюгером', hint: 'Каждый час ратуша отбивает мелодию на площади Свободы.', accessoryId: 'lantern_clip' },
    { title: 'Коринфский портик главного входа', hint: 'Четыре стройные белые колонны под треугольным фронтоном.', accessoryId: 'brass_monocle' },
  ],
  troitskoye: [
    { title: 'Черепичная двускатная крыша с мансардой', hint: 'Характерный силуэт застройки XIX века.', accessoryId: 'velvet_beret' },
    { title: 'Чугунная уличная табличка или фонарь во дворике', hint: 'Детали старого губернского Минска.', accessoryId: 'lantern_clip' },
  ],
  gomel: [
    { title: 'Классический портик со скульптурами и куполом', hint: 'Центральная композиция дворца Румянцевых и Паскевичей.', accessoryId: 'crown_pin' },
    { title: 'Чугунные или ажурные ворота парка над Сожем', hint: 'Украшают вход к собору и аллее.', moodId: 'festive' },
  ],
  krasnybereg: [
    { title: 'Флюгер или горгулья-водосток на крыше', hint: 'Сказочная деталь эклектики Евгения Шретера.', accessoryId: 'lantern_clip' },
    { title: 'Разноцветные изразцы и неоготические окна', hint: 'Превращают усадьбу Козелл-Поклевских в терем.', moodId: 'festive' },
  ],
  zhilichi: [
    { title: 'Коринфский портик с фронтоном', hint: 'Главный парадный акцент дворца Булгаков.', accessoryId: 'brass_monocle' },
    { title: 'Изогнутые боковые крылья с колоннами', hint: 'Образуют гармоничный полукруг курдонёра.', moodId: 'inspired' },
  ],
  'vitebsk-station': [
    { title: 'Циферблат вокзальных часов над портиком', hint: 'Венчает главный фасад со стороны улицы Кирова.', accessoryId: 'compass_charm' },
    { title: 'Колонны и высокие арочные окна 1950-х', hint: 'Образец парадного неоклассицизма.', moodId: 'curious' },
  ],
  novogrudok: [
    { title: 'Уцелевшая руина башни Щитовка', hint: 'Главный страж Замковой горы над городом.', accessoryId: 'compass_charm' },
    { title: 'Фрагмент Костёльной башни на склоне', hint: 'Сохранившаяся часть семибашенного замка ВКЛ.', moodId: 'knightly' },
  ],
};

export function getPlaceBingoItems(placeId) {
  return DETAIL_BINGO_ITEMS[placeId] || [];
}

export function getUnlockedAccessoriesAndMoods(st) {
  const accessories = new Set();
  const moods = new Set();
  const bingo = st?.detailBingo && typeof st.detailBingo === 'object' ? st.detailBingo : {};
  for (const [placeId, idxs] of Object.entries(bingo)) {
    const items = getPlaceBingoItems(placeId);
    for (const idx of Array.isArray(idxs) ? idxs : []) {
      const item = items[Number(idx)];
      if (!item) continue;
      if (item.accessoryId && PET_ACCESSORIES[item.accessoryId]) accessories.add(item.accessoryId);
      if (item.moodId && PET_MOODS[item.moodId]) moods.add(item.moodId);
    }
  }
  return { accessories, moods };
}

export function countDetailBingo(st) {
  const bingo = st?.detailBingo && typeof st.detailBingo === 'object' ? st.detailBingo : {};
  let total = 0;
  for (const arr of Object.values(bingo)) {
    if (Array.isArray(arr)) total += arr.length;
  }
  return total;
}

export function unlockBingoDetail(st, placeId, idx) {
  if (!PLACE_MAP.has(placeId)) return { ok: false, isNew: false, rewardAccessory: null, rewardMood: null };
  const items = getPlaceBingoItems(placeId);
  const item = items[Number(idx)];
  if (!item) return { ok: false, isNew: false, rewardAccessory: null, rewardMood: null };
  if (!st.detailBingo || typeof st.detailBingo !== 'object' || Array.isArray(st.detailBingo)) {
    st.detailBingo = {};
  }
  if (!Array.isArray(st.detailBingo[placeId])) {
    st.detailBingo[placeId] = [];
  }
  const numIdx = Number(idx);
  const isNew = !st.detailBingo[placeId].includes(numIdx);
  if (isNew) {
    st.detailBingo[placeId].push(numIdx);
    st.detailBingo[placeId].sort((a, b) => a - b);
  }
  const rewardAccessory = item.accessoryId ? PET_ACCESSORIES[item.accessoryId] || null : null;
  const rewardMood = item.moodId ? PET_MOODS[item.moodId] || null : null;
  if (rewardAccessory && !st.activeAccessory) st.activeAccessory = rewardAccessory.id;
  if (rewardMood && !st.activeMood) st.activeMood = rewardMood.id;
  return { ok: true, isNew, item, rewardAccessory, rewardMood };
}

// --- 4. Dynamic Events, Castle Festivals, Night Tours & Restoration Calendar ---

/**
 * Generates upcoming dates dynamically relative to referenceDate so events are always actionable.
 * @param {Date} [referenceDate]
 */
export function getUpcomingEvents(referenceDate = new Date()) {
  const baseUtc = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate()));
  const addDays = (days) => {
    const d = new Date(baseUtc.getTime() + days * 86400000);
    return d.toISOString().slice(0, 10);
  };
  const nextSeasonalDate = (monthOneBased, dayOfMonth) => {
    let year = baseUtc.getUTCFullYear();
    let candidate = new Date(Date.UTC(year, monthOneBased - 1, dayOfMonth));
    if (candidate.getTime() < baseUtc.getTime() - 86400000) {
      year += 1;
      candidate = new Date(Date.UTC(year, monthOneBased - 1, dayOfMonth));
    }
    return candidate.toISOString().slice(0, 10);
  };

  const templates = [
    {
      id: 'mir-night-torch',
      placeId: 'mir',
      category: 'Ночные экскурсии',
      icon: '🕯',
      title: 'Ночная театрализованная экскурсия «Тайны Мирского замка»',
      dateIso: addDays(2),
      timeHint: '20:30 · внутренний дворик и башня',
      description: 'Вечерний обход замковых галерей при свете фонарей с историями князей Ильиничей и Радзивиллов.',
    },
    {
      id: 'nesvizh-organ-fest',
      placeId: 'nesvizh',
      category: 'Фестивали',
      icon: '🎼',
      title: 'Вечер барочной музыки и прогулка по парку Радзивиллов',
      dateIso: addDays(3),
      timeHint: '18:00 · Театральный зал',
      description: 'Старинные камерные пьесы в парадных залах Несвижского дворца и вечерняя подсветка дамбы.',
    },
    {
      id: 'lida-knight-sword',
      placeId: 'lida',
      category: 'Рыцарские турниры',
      icon: '⚔',
      title: 'Рыцарский турнир «Меч Лидского замка»',
      dateIso: addDays(14),
      timeHint: '12:00–20:00 · замковый двор',
      description: 'Средневековые поединки латников, стрельба из лука, ремесленная ярмарка и огненное шоу у стен XIV века.',
    },
    {
      id: 'grodno-old-castle-restoration',
      placeId: 'grodno',
      category: 'Реставрации',
      icon: '🧱',
      title: 'Новая экспозиция ренессансной въездной галереи Старого замка',
      dateIso: addDays(21),
      timeHint: '10:00–18:00 · Старый замок',
      description: 'Открытие обновлённых королевских интерьеров эпохи Стефана Батория и смотровой галереи над Неманом.',
    },
    {
      id: 'polotsk-organ-evening',
      placeId: 'polotsk',
      category: 'Фестивали',
      icon: '🎹',
      title: 'Органный концерт при свечах в Софийском соборе',
      dateIso: nextSeasonalDate(5, 18),
      timeHint: '17:00 · концертный зал собора',
      description: 'Живой голос органа под сводами виленского барокко и спуск к древней кладке XI века.',
    },
    {
      id: 'kossovo-ball-spring',
      placeId: 'kossovo',
      category: 'Ночные экскурсии',
      icon: '✨',
      title: 'Костюмированный вечер в залах Дворца Пусловских',
      dateIso: addDays(28),
      timeHint: '19:00 · Белый и Чёрный залы',
      description: 'Прогулка по восстановленным анфиладам дворца и обзор 12 башен в вечерней подсветке.',
    },
    {
      id: 'novogrudok-medieval',
      placeId: 'novogrudok',
      category: 'Рыцарские турниры',
      icon: '🛡',
      title: 'Фестиваль исторической реконструкции на Замковой горе',
      dateIso: nextSeasonalDate(7, 6),
      timeHint: 'Весь день · у Щитовки и Костёльной башни',
      description: 'Походные лагеря, мастер-классы кузнецов и историческая музыка на древнем городище.',
    },
    {
      id: 'zhilichi-restoration',
      placeId: 'zhilichi',
      category: 'Реставрации',
      icon: '🏛',
      title: 'Открытие обновлённого лепного потолка и южного флигеля',
      dateIso: addDays(9),
      timeHint: '10:00–17:00 · Жиличский дворец',
      description: 'Реставраторы завершили восстановление золочёных розеток и парадной анфилады XIX века.',
    },
  ];

  return templates
    .map((ev) => {
      const place = PLACE_MAP.get(ev.placeId);
      const evMs = Date.parse(`${ev.dateIso}T00:00:00Z`);
      const daysUntil = Math.round((evMs - baseUtc.getTime()) / 86400000);
      return {
        ...ev,
        placeName: place?.name || ev.placeId,
        town: place?.town || '',
        region: place?.region || '',
        daysUntil,
      };
    })
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso));
}

// --- 5. Traveler Passport (6 Oblast Stamps & Portable Share Code) ---

export function computeOblastStamps(st = {}) {
  const visitedSet = new Set(Array.isArray(st.verifiedPlaces) ? st.verifiedPlaces : []);
  return REGIONS.map((region) => {
    const placesInRegion = PLACES.filter((p) => p.region === region);
    const visitedInRegion = placesInRegion.filter((p) => visitedSet.has(p.id));
    return {
      region,
      shortName: region.replace(' область', ''),
      totalCount: placesInRegion.length,
      visitedCount: visitedInRegion.length,
      stamped: visitedInRegion.length > 0,
      completed: visitedInRegion.length >= placesInRegion.length && placesInRegion.length > 0,
    };
  });
}

export function encodePassportShareData(data = {}) {
  const payload = {
    v: 1,
    n: String(data.name || 'Путешественник').trim().slice(0, 28),
    vis: Array.isArray(data.visited) ? data.visited.filter((id) => PLACE_MAP.has(id)).slice(0, 24) : [],
    ver: Array.isArray(data.verified) ? data.verified.filter((id) => PLACE_MAP.has(id)).slice(0, 24) : [],
    pet: CREATURES[data.activeCreatureId] ? data.activeCreatureId : 'stonewatch',
    acc: typeof data.activeAccessory === 'string' && PET_ACCESSORIES[data.activeAccessory] ? data.activeAccessory : '',
    mood: typeof data.activeMood === 'string' && PET_MOODS[data.activeMood] ? data.activeMood : '',
    bingo: Math.max(0, Number(data.bingoCount) || 0),
    pts: Math.max(0, Number(data.points) || 0),
  };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodePassportShareData(rawToken) {
  const clean = String(rawToken || '').trim();
  if (!clean || clean.length > 2048) return null;
  try {
    const parsed = JSON.parse(Buffer.from(clean, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    const visited = Array.isArray(parsed.vis) ? parsed.vis.filter((id) => PLACE_MAP.has(id)) : [];
    const verified = Array.isArray(parsed.ver) ? parsed.ver.filter((id) => PLACE_MAP.has(id)) : [];
    const activeCreatureId = CREATURES[parsed.pet] ? parsed.pet : 'stonewatch';
    const activeAccessory = PET_ACCESSORIES[parsed.acc] ? parsed.acc : '';
    const activeMood = PET_MOODS[parsed.mood] ? parsed.mood : '';
    const bingoCount = Math.max(0, Number(parsed.bingo) || 0);
    const points = Math.max(0, Number(parsed.pts) || visited.length * 100);
    return {
      name: String(parsed.n || 'Путешественник').trim().slice(0, 28) || 'Путешественник',
      visited,
      verified,
      activeCreatureId,
      activeAccessory,
      activeMood,
      bingoCount,
      points,
      stamps: computeOblastStamps({ verifiedPlaces: verified.length ? verified : visited }),
    };
  } catch {
    return null;
  }
}

// --- Pure helpers ---

export function escapeHtml(input) {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function normalizeMiniAppUrl(rawUrl) {
  const clean = (rawUrl || DEFAULT_MINI_APP_URL).trim();
  if (!/^https:\/\//i.test(clean)) return `${DEFAULT_MINI_APP_URL}?v=${BOT_VERSION}`;
  const url = new URL(clean);
  if (!url.searchParams.has('v')) url.searchParams.set('v', BOT_VERSION);
  return url.toString();
}

export function nextUtcMidnightMs(now = Date.now()) {
  const d = new Date(now);
  d.setUTCHours(24, 0, 0, 0);
  return d.getTime();
}

export function normalizeCfWorkerUrl(raw) {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (!clean) return '';
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

export function buildPlaceMiniAppUrl(baseUrl, placeId) {
  const url = new URL(normalizeMiniAppUrl(baseUrl));
  if (placeId) url.searchParams.set('place', placeId);
  return url.toString();
}

export function buildSectionMiniAppUrl(baseUrl, section) {
  const url = new URL(normalizeMiniAppUrl(baseUrl));
  if (section) url.searchParams.set('section', section);
  return url.toString();
}

export function commonsPhotoUrl(file, width = 960) {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
}

export function placeAudioUrl(baseUrl, placeId) {
  const clean = new URL(normalizeMiniAppUrl(baseUrl));
  clean.search = '';
  clean.hash = '';
  const basePath = clean.toString().endsWith('/') ? clean.toString() : `${clean.toString()}/`;
  return `${basePath}audio/stories/${encodeURIComponent(placeId)}.mp3`;
}

export function buildYandexPlaceUrl(place) {
  const params = new URLSearchParams({
    pt: `${place.coords[0]},${place.coords[1]}`,
    z: '15',
    l: 'map',
    text: `${place.name} ${place.town}`,
  });
  return `https://yandex.ru/maps/?${params.toString()}`;
}

/**
 * @param {string[]} placeIds
 * @param {{ lat: number; lon: number } | null} [originCoords]
 */
export function buildYandexRouteUrl(placeIds, originCoords = null) {
  const points = [];
  if (originCoords && Number.isFinite(originCoords.lat) && Number.isFinite(originCoords.lon)) {
    points.push(`${originCoords.lat.toFixed(6)},${originCoords.lon.toFixed(6)}`);
  }
  for (const id of placeIds) {
    const p = PLACE_MAP.get(id);
    if (p) points.push(`${p.coords[1].toFixed(6)},${p.coords[0].toFixed(6)}`);
  }
  if (points.length === 0) return 'https://yandex.ru/maps/';
  if (points.length === 1) {
    const p = PLACE_MAP.get(placeIds[0]);
    return p ? buildYandexPlaceUrl(p) : 'https://yandex.ru/maps/';
  }
  const params = new URLSearchParams({
    mode: 'routes',
    rtext: points.join('~'),
    rtt: 'auto',
  });
  return `https://yandex.ru/maps/?${params.toString()}`;
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function extractExifFromBytes(bytes) {
  try {
    if (!bytes || typeof bytes.byteLength !== 'number' || bytes.byteLength < 12) return null;
    const view = new DataView(bytes.buffer, bytes.byteOffset || 0, bytes.byteLength);
    if (view.getUint16(0, false) !== 0xffd8) return null;
    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset, false);
      if (marker === 0xffe1) {
        const len = view.getUint16(offset + 2, false);
        if (offset + 10 <= view.byteLength && view.getUint32(offset + 4, false) === 0x45786966 && view.getUint16(offset + 8, false) === 0x0000) {
          const tiff = offset + 10;
          if (tiff + 8 > view.byteLength) return null;
          const endian = view.getUint16(tiff, false);
          const le = endian === 0x4949;
          if (!le && endian !== 0x4d4d) return null;
          const u16 = (p) => (p + 2 <= view.byteLength ? view.getUint16(p, le) : 0);
          const u32 = (p) => (p + 4 <= view.byteLength ? view.getUint32(p, le) : 0);
          const readAscii = (pos, count) => {
            let out = '';
            for (let i = 0; i < count - 1 && pos + i < view.byteLength; i += 1) {
              const ch = view.getUint8(pos + i);
              if (!ch) break;
              out += String.fromCharCode(ch);
            }
            return out.trim();
          };
          const readRational3 = (pos) => {
            const out = [];
            for (let i = 0; i < 3; i += 1) {
              const num = u32(pos + i * 8);
              const den = u32(pos + i * 8 + 4);
              if (!den) return null;
              out.push(num / den);
            }
            return out[0] + out[1] / 60 + out[2] / 3600;
          };
          const ifd0 = tiff + u32(tiff + 4);
          let gpsPtr = 0;
          let exifPtr = 0;
          let software = '';
          const n0 = u16(ifd0);
          for (let i = 0; i < n0 && ifd0 + 2 + i * 12 + 12 <= view.byteLength; i += 1) {
            const e = ifd0 + 2 + i * 12;
            const tag = u16(e);
            const type = u16(e + 2);
            const cnt = u32(e + 4);
            const valOff = cnt > 4 ? tiff + u32(e + 8) : e + 8;
            if (tag === 0x0131 && type === 2) software = readAscii(valOff, cnt);
            else if (tag === 0x8769) exifPtr = tiff + u32(e + 8);
            else if (tag === 0x8825) gpsPtr = tiff + u32(e + 8);
          }
          let dateTimeOriginal = '';
          if (exifPtr && exifPtr + 2 < view.byteLength) {
            const ne = u16(exifPtr);
            for (let i = 0; i < ne && exifPtr + 2 + i * 12 + 12 <= view.byteLength; i += 1) {
              const e = exifPtr + 2 + i * 12;
              if (u16(e) === 0x9003 && u16(e + 2) === 2) {
                const cnt = u32(e + 4);
                const valOff = cnt > 4 ? tiff + u32(e + 8) : e + 8;
                dateTimeOriginal = readAscii(valOff, cnt);
                break;
              }
            }
          }
          let latRef = '';
          let lonRef = '';
          let lat = NaN;
          let lon = NaN;
          if (gpsPtr && gpsPtr + 2 < view.byteLength) {
            const ng = u16(gpsPtr);
            for (let i = 0; i < ng && gpsPtr + 2 + i * 12 + 12 <= view.byteLength; i += 1) {
              const e = gpsPtr + 2 + i * 12;
              const tag = u16(e);
              const cnt = u32(e + 4);
              const valOff = tiff + u32(e + 8);
              if (tag === 1) latRef = readAscii(e + 8, Math.min(cnt, 4));
              else if (tag === 2 && cnt === 3) lat = readRational3(valOff) ?? NaN;
              else if (tag === 3) lonRef = readAscii(e + 8, Math.min(cnt, 4));
              else if (tag === 4 && cnt === 3) lon = readRational3(valOff) ?? NaN;
            }
          }
          if (Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0)) {
            if (latRef.toUpperCase() === 'S') lat = -Math.abs(lat);
            if (lonRef.toUpperCase() === 'W') lon = -Math.abs(lon);
            if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon, dateTimeOriginal, software };
          }
          return dateTimeOriginal || software ? { lat: NaN, lon: NaN, dateTimeOriginal, software } : null;
        }
        offset += 2 + len;
      } else {
        if (marker === 0xffda || offset + 4 >= view.byteLength) break;
        const len = view.getUint16(offset + 2, false);
        if (len < 2) break;
        offset += 2 + len;
      }
    }
  } catch {
    // ignore malformed EXIF
  }
  return null;
}

export function findNearestPlaces(lat, lon, limit = 4) {
  return PLACES.map((place) => ({
    place,
    distanceKm: haversineKm(lat, lon, place.coords[1], place.coords[0]),
  }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export function searchPlaces(query) {
  const q = String(query || '').trim().toLocaleLowerCase('ru-RU');
  if (!q) return [];
  const scored = [];
  for (const place of PLACES) {
    const name = place.name.toLocaleLowerCase('ru-RU');
    const town = place.town.toLocaleLowerCase('ru-RU');
    const region = place.region.toLocaleLowerCase('ru-RU');
    const hay = `${name} ${town} ${region} ${place.kind} ${place.fact} ${place.history}`.toLocaleLowerCase('ru-RU');
    let score = 0;
    if (place.id === q || name === q || town === q) score = 100;
    else if (name.includes(q) || town.includes(q)) score = 60;
    else if (hay.includes(q)) score = 25;
    else {
      const tokens = q.split(/[^\p{L}\p{N}-]+/u).filter((t) => t.length >= 3);
      for (const token of tokens) {
        if (hay.includes(token)) {
          score += 12;
        } else if (token.length >= 5) {
          const stem = token.slice(0, token.length - 1);
          if (hay.includes(stem)) score += 8;
        }
      }
    }
    if (score > 0) scored.push({ place, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((x) => x.place);
}

export function getTravelerRank(points) {
  let current = RANKS[0];
  let next = RANKS[1] || null;
  for (let i = 0; i < RANKS.length; i += 1) {
    if (points >= RANKS[i].minPoints) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  return { ...current, next };
}

export function renderProgressBar(done, total, width = 10) {
  const safeTotal = Math.max(1, total);
  const ratio = Math.max(0, Math.min(1, done / safeTotal));
  const filled = Math.round(ratio * width);
  return `${'▓'.repeat(filled)}${'░'.repeat(Math.max(0, width - filled))} ${Math.round(ratio * 100)}%`;
}

export function getDailyPlace(date = new Date()) {
  const dayKey = date.getUTCFullYear() * 372 + date.getUTCMonth() * 31 + date.getUTCDate();
  return PLACES[dayKey % PLACES.length] || PLACES[0];
}

/**
 * Orders a list of monument IDs by nearest-neighbor starting from originCoords (or the first stop).
 * @param {string[]} placeIds
 * @param {{ lat: number; lon: number } | null} [originCoords]
 */
export function optimizeRouteOrder(placeIds, originCoords = null) {
  const unique = [];
  const seen = new Set();
  for (const id of placeIds) {
    if (PLACE_MAP.has(id) && !seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  if (unique.length <= 2 && !originCoords) return unique;

  const remaining = [...unique];
  const ordered = [];
  let curLat = originCoords && Number.isFinite(originCoords.lat) ? originCoords.lat : PLACE_MAP.get(remaining[0]).coords[1];
  let curLon = originCoords && Number.isFinite(originCoords.lon) ? originCoords.lon : PLACE_MAP.get(remaining[0]).coords[0];

  if (!originCoords && remaining.length > 0) {
    ordered.push(remaining.shift());
  }

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i += 1) {
      const p = PLACE_MAP.get(remaining[i]);
      const d = haversineKm(curLat, curLon, p.coords[1], p.coords[0]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [pickedId] = remaining.splice(bestIdx, 1);
    const picked = PLACE_MAP.get(pickedId);
    curLat = picked.coords[1];
    curLon = picked.coords[0];
    ordered.push(pickedId);
  }
  return ordered;
}

/**
 * @param {string[]} placeIds
 * @param {{ lat: number; lon: number } | null} [originCoords]
 */
export function calculateRouteDistanceKm(placeIds, originCoords = null) {
  let total = 0;
  let prev =
    originCoords && Number.isFinite(originCoords.lat) && Number.isFinite(originCoords.lon)
      ? { lat: originCoords.lat, lon: originCoords.lon }
      : null;

  for (const id of placeIds) {
    const p = PLACE_MAP.get(id);
    if (!p) continue;
    const cur = { lat: p.coords[1], lon: p.coords[0] };
    if (prev) total += haversineKm(prev.lat, prev.lon, cur.lat, cur.lon);
    prev = cur;
  }
  return Math.round(total);
}

/**
 * @param {{ viewedPlaces: string[]; favorites: string[]; quizCorrect: number; quizStreak: number }} st
 */
export function computeUserAchievements(st) {
  const viewedSet = new Set(st.viewedPlaces || []);
  const regionsCovered = new Set(
    [...viewedSet].map((id) => PLACE_MAP.get(id)?.region).filter(Boolean),
  );
  const unlocked = [];
  if (viewedSet.size >= 1) unlocked.push('🌱 Первые шаги');
  if (viewedSet.size >= 5) unlocked.push('🏰 Охотник за замками (5+ мест)');
  if (viewedSet.size >= 12) unlocked.push('🧭 Большой путешественник (12+ мест)');
  if ((st.favorites || []).length >= 3) unlocked.push('⭐ Картограф (3+ в избранном)');
  if ((st.quizCorrect || 0) >= 3) unlocked.push('🧠 Эрудит (3+ верных ответа)');
  if ((st.quizStreak || 0) >= 3) unlocked.push('🔥 Горячая серия (3 подряд)');
  if (regionsCovered.size >= REGIONS.length) unlocked.push('🇧🇾 Вся Беларусь (все 6 областей)');
  return unlocked;
}

export function describeWeatherCode(code) {
  const n = Number(code);
  if (n === 0) return { icon: '☀️', text: 'Ясно' };
  if (n === 1 || n === 2) return { icon: '🌤️', text: 'Малооблачно' };
  if (n === 3) return { icon: '☁️', text: 'Пасмурно' };
  if (n === 45 || n === 48) return { icon: '🌫️', text: 'Туман' };
  if ((n >= 51 && n <= 67) || (n >= 80 && n <= 82)) return { icon: '🌧️', text: 'Дождь' };
  if ((n >= 71 && n <= 77) || n === 85 || n === 86) return { icon: '❄️', text: 'Снег' };
  if (n >= 95) return { icon: '⛈️', text: 'Гроза' };
  return { icon: '⛅', text: 'Переменная облачность' };
}

export function buildWeatherAdvice(tempC, code, windKmh) {
  const n = Number(code);
  if ((n >= 51 && n <= 67) || (n >= 80 && n <= 82) || n >= 95) {
    return 'Возьми дождевик или зонт — для уличных стен и парков лучше заложить время на музейные залы.';
  }
  if ((n >= 71 && n <= 77) || n === 85 || n === 86 || tempC <= 0) {
    return 'Одевайся теплее и выбирай нескользящую обувь для брусчатки; заснеженные башни смотрятся особенно сказочно.';
  }
  if (windKmh >= 28) {
    return 'На открытых замковых холмах и берегах рек ветрено — пригодится ветровка.';
  }
  if (n <= 2 && tempC >= 12) {
    return 'Идеальная погода для прогулки и фотосъёмки фасадов: лучший свет — за час до заката.';
  }
  return 'Комфортная погода для осмотра ансамбля и неспешной прогулки по территории.';
}

export function mapMetNoSymbolToWmo(symbolCode) {
  const s = String(symbolCode || '').toLowerCase();
  if (!s) return 2;
  if (s.includes('thunder')) return 95;
  if (s.includes('snow') && !s.includes('sleet')) return 71;
  if (s.includes('rain') || s.includes('drizzle') || s.includes('sleet')) return 61;
  if (s.includes('fog')) return 45;
  if (s.startsWith('clearsky')) return 0;
  if (s.startsWith('fair')) return 1;
  if (s.startsWith('partlycloudy')) return 2;
  if (s.startsWith('cloudy')) return 3;
  return 2;
}

export function mapWttrCodeToWmo(code) {
  const n = Number(code);
  if (n === 113) return 0;
  if (n === 116) return 2;
  if (n === 119 || n === 122) return 3;
  if (n === 143 || n === 248 || n === 260) return 45;
  if ([200, 386, 389, 392, 395].includes(n)) return 95;
  if ([179, 182, 185, 227, 230, 323, 326, 329, 332, 335, 338, 368, 371, 374, 377].includes(n)) return 71;
  if (n >= 176) return 61;
  return 2;
}

export async function fetchOpenMeteoWeather(lat, lon, fetchImpl = fetch) {
  const errors = [];

  // 1. Primary: Open-Meteo
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}` +
      `&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code,wind_speed_10m&timezone=Europe%2FMinsk`;
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(5500) });
    const data = await res.json();
    if (!res.ok || !data?.current) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }
    return {
      tempC: Math.round(Number(data.current.temperature_2m)) || 0,
      code: Number(data.current.weather_code),
      windKmh: Math.round(Number(data.current.wind_speed_10m || 0)),
    };
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  // 2. Fallback: Norwegian Meteorological Institute (api.met.no — resilient in Europe/Frankfurt)
  try {
    const metUrl = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${Number(lat).toFixed(4)}&lon=${Number(lon).toFixed(4)}`;
    const res = await fetchImpl(metUrl, {
      headers: {
        'User-Agent': 'BelarusTravelGuideBot/1.0 (https://alexandrpolish666-netizen.github.io/belarus-travel-site/)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(5500),
    });
    const data = await res.json();
    const first = data?.properties?.timeseries?.[0]?.data;
    const tempRaw = first?.instant?.details?.air_temperature;
    if (!res.ok || !Number.isFinite(Number(tempRaw))) {
      throw new Error(`Met.no HTTP ${res.status}`);
    }
    const windMs = Number(first?.instant?.details?.wind_speed || 0);
    const symbolCode =
      first?.next_1_hours?.summary?.symbol_code ||
      first?.next_6_hours?.summary?.symbol_code ||
      '';
    return {
      tempC: Math.round(Number(tempRaw)) || 0,
      code: mapMetNoSymbolToWmo(symbolCode),
      windKmh: Math.round(windMs * 3.6) || 0,
    };
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  // 3. Fallback: wttr.in JSON
  try {
    const wttrUrl = `https://wttr.in/${encodeURIComponent(`${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`)}?format=j1`;
    const res = await fetchImpl(wttrUrl, {
      headers: { 'User-Agent': 'curl/8.0', Accept: 'application/json' },
      signal: AbortSignal.timeout(5500),
    });
    const data = await res.json();
    const cur = data?.current_condition?.[0];
    if (!res.ok || !cur || !Number.isFinite(Number(cur.temp_C))) {
      throw new Error(`wttr HTTP ${res.status}`);
    }
    return {
      tempC: Math.round(Number(cur.temp_C)) || 0,
      code: mapWttrCodeToWmo(cur.weatherCode),
      windKmh: Math.round(Number(cur.windspeedKmph || 0)) || 0,
    };
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  throw new Error(`Weather providers failed: ${errors.join(' | ')}`);
}

export function findWeatherTarget(rawQuery) {
  const clean = String(rawQuery || '').replace(/[?!.,]+$/g, '').trim();
  if (!clean) return null;
  const lower = clean.toLocaleLowerCase('ru-RU');
  const cityStems = [
    { re: /^минск/, id: 'minsk' },
    { re: /^брест/, id: 'brest' },
    { re: /^гродн/, id: 'grodno' },
    { re: /^витебск/, id: 'vitebsk' },
    { re: /^гомел/, id: 'gomel' },
    { re: /^могил[её]в/, id: 'mogilev' },
  ];
  const stemHit = cityStems.find((item) => item.re.test(lower));
  const city = stemHit ? CITY_PRESETS.find((c) => c.id === stemHit.id) : null;
  if (city) {
    return { lat: city.lat, lon: city.lon, title: `г. ${city.name}`, placeId: null };
  }
  const foundPlace = searchPlaces(clean)[0];
  if (foundPlace) {
    return {
      lat: foundPlace.coords[1],
      lon: foundPlace.coords[0],
      title: `${foundPlace.name} (${foundPlace.town})`,
      placeId: foundPlace.id,
    };
  }
  return null;
}

const ALLOWED_WIKI_IMAGE_HOSTS = new Set([
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'commons.wikimedia.org',
]);

export function isAllowedWikiPhotoUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !/^https:\/\//i.test(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' || !ALLOWED_WIKI_IMAGE_HOSTS.has(parsed.hostname)) return false;
    const lowerPath = parsed.pathname.toLowerCase();
    if (/\.(svg|pdf|tif|tiff|ogg|ogv|webm|djvu|xcf)(\?|$)/.test(lowerPath)) return false;
    if (/(flag_of_|coat_of_arms|map_of_|locator_map|blank_map)/.test(lowerPath)) return false;
    return true;
  } catch {
    return false;
  }
}

export async function searchWikipediaAndCommons(rawQuery, fetchImpl = fetch) {
  const clean = String(rawQuery || '')
    .replace(/[?!.,«»"']+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
  if (clean.length < 3) return null;

  const hasCyrillic = /[\u0400-\u04FF]/.test(clean);
  const wikiHost = hasCyrillic ? 'ru.wikipedia.org' : 'en.wikipedia.org';
  const headers = {
    'User-Agent': 'BelarusTravelGuideBot/1.0 (https://alexandrpolish666-netizen.github.io/belarus-travel-site/)',
    Accept: 'application/json',
  };

  let summary = '';
  let photoUrl = null;
  let sourceTitle = '';

  // 1. Wikipedia Search API -> factual extract + lead thumbnail photo
  try {
    const wikiUrl =
      `https://${wikiHost}/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(clean)}&gsrlimit=3` +
      `&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=768&exintro=1&explaintext=1&exchars=500&format=json&origin=*`;
    const res = await fetchImpl(wikiUrl, { headers, signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const data = await res.json();
      const pages = Object.values(data?.query?.pages || {}).sort(
        (a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99),
      );
      const withBoth = pages.find((p) => p?.extract && isAllowedWikiPhotoUrl(p?.thumbnail?.source));
      const best = withBoth || pages[0];
      if (best) {
        sourceTitle = typeof best.title === 'string' ? best.title : '';
        summary = typeof best.extract === 'string' ? best.extract.replace(/\s+/g, ' ').trim().slice(0, 480) : '';
        const withImg = pages.find((p) => isAllowedWikiPhotoUrl(p?.thumbnail?.source));
        if (withImg?.thumbnail?.source) {
          photoUrl = withImg.thumbnail.source;
        }
      }
    }
  } catch {
    // Non-fatal search failure
  }

  // 2. Fallback: Wikimedia Commons File Search for a real photograph
  if (!photoUrl) {
    try {
      const commonsUrl =
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6` +
        `&gsrsearch=${encodeURIComponent(clean)}&gsrlimit=5&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=768&format=json&origin=*`;
      const res = await fetchImpl(commonsUrl, { headers, signal: AbortSignal.timeout(4500) });
      if (res.ok) {
        const data = await res.json();
        const pages = Object.values(data?.query?.pages || {}).sort(
          (a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99),
        );
        for (const page of pages) {
          const info = page?.imageinfo?.[0];
          const candidateUrl = info?.thumburl || info?.url || '';
          const mime = String(info?.mime || '').toLowerCase();
          if (
            (mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp') &&
            Number(info?.width || 0) >= 320 &&
            isAllowedWikiPhotoUrl(candidateUrl)
          ) {
            photoUrl = candidateUrl;
            if (!sourceTitle && typeof page?.title === 'string') {
              sourceTitle = page.title.replace(/^File:/i, '');
            }
            break;
          }
        }
      }
    } catch {
      // Non-fatal commons fallback failure
    }
  }

  if (!summary && !photoUrl) return null;
  return { summary, photoUrl, sourceTitle };
}

export function localAliceFallback(prompt) {
  const found = searchPlaces(prompt);
  if (found.length > 0) {
    const top = found[0];
    const c = CREATURES[top.creature];
    return (
      `${top.icon} <b>${escapeHtml(top.name)}</b> (${escapeHtml(top.town)}, ${escapeHtml(top.region)}):\n` +
      `${escapeHtml(top.history)}\n\n` +
      `<i>Архитектурный акцент:</i> ${escapeHtml(top.fact)}` +
      (c ? `\n<i>Спутник места:</i> ${c.icon} ${escapeHtml(c.name)}` : '')
    );
  }
  return (
    `Привет! Я Алиса, юный гид по архитектуре Беларуси.\n` +
    `Нажми любую кнопку в меню ниже или просто напиши название замка (например: <i>«Мирский замок»</i>, <i>«Коложа»</i>, <i>«Несвиж»</i>), и я покажу подробную карточку!`
  );
}

// --- Keyboards ---

export function buildLocationRequestKeyboard() {
  return {
    keyboard: [
      [{ text: '📡 Отправить мою геолокацию', request_location: true }],
      [{ text: '❌ Закрыть панель геолокации' }],
    ],
    resize_keyboard: true,
    one_time_keyboard: true,
  };
}

export function buildPersistentKeyboard(miniAppUrl) {
  return {
    keyboard: [
      [{ text: '🏰 Места по областям' }, { text: '📡 Отправить мою геолокацию', request_location: true }],
      [{ text: '🗺 Маршруты' }, { text: '🎲 Случайное место' }],
      [{ text: '🧠 Викторина' }, { text: '💬 Спросить Алису' }],
      [{ text: '⭐ Избранное' }, { text: '📱 Открыть путеводитель', web_app: { url: miniAppUrl } }],
    ],
    resize_keyboard: true,
    is_persistent: true,
  };
}

/**
 * @param {typeof PLACES[number]} place
 * @param {{ lat: number; lon: number; label?: string } | null} [fromLocation]
 */
export function formatPlaceCaption(place, fromLocation = null) {
  const creature = CREATURES[place.creature];
  const distLine =
    fromLocation && Number.isFinite(fromLocation.lat) && Number.isFinite(fromLocation.lon)
      ? ` · ~${Math.round(haversineKm(fromLocation.lat, fromLocation.lon, place.coords[1], place.coords[0]))} км от тебя`
      : '';
  const caption =
    `${place.icon} <b>${escapeHtml(place.name)}</b>\n` +
    `📍 <i>${escapeHtml(place.town)} · ${escapeHtml(place.region)} · ${escapeHtml(place.kind)}${escapeHtml(distLine)}</i>\n\n` +
    `<blockquote>${escapeHtml(place.fact)}</blockquote>\n\n` +
    `${escapeHtml(place.history)}` +
    (creature ? `\n\n<b>Спутник места:</b> ${creature.icon} ${escapeHtml(creature.name)} — <i>${escapeHtml(creature.power)}</i>` : '') +
    `\n\n<a href="${buildYandexPlaceUrl(place)}">Открыть точку на Яндекс Картах</a>`;
  return caption.length <= 1020 ? caption : `${caption.slice(0, 1015)}…`;
}

export function buildPlaceInlineKeyboard(place, miniAppUrl, isFavorite, backCallback = null, customMiniAppUrl = null, isVerified = false) {
  const regionIdx = REGIONS.indexOf(place.region);
  const resolvedBack = backCallback || (regionIdx >= 0 ? `reg:${regionIdx}:0` : 'regions');
  const resolvedMiniAppUrl = customMiniAppUrl || buildPlaceMiniAppUrl(miniAppUrl, place.id);
  return {
    inline_keyboard: [
      [
        {
          text: isVerified ? '✅ Визит подтверждён' : '📷 Отметить визит (фото + гео)',
          callback_data: `visit_check:${place.id}`,
        },
      ],
      [
        { text: '🎧 Послушать рассказ', callback_data: `audio:${place.id}` },
        { text: '🎭 Аудиоквест', callback_data: `audioquest:${place.id}` },
      ],
      [
        { text: '📸 Точки и панорама', callback_data: `spots:${place.id}` },
        { text: '🔍 Фото-бинго деталей', callback_data: `bingo_place:${place.id}` },
      ],
      [
        { text: isFavorite ? '💛 В избранном (убрать)' : '⭐ В избранное', callback_data: `fav:${place.id}` },
        { text: '🌤 Погода сейчас', callback_data: `weather_place:${place.id}` },
      ],
      [
        { text: '📍 Геометка сюда', callback_data: `venue:${place.id}` },
        { text: '🗺 Яндекс Карты', url: buildYandexPlaceUrl(place) },
      ],
      [
        { text: '🎨 Открытка ИИ', callback_data: `draw_sample:${place.id}` },
        { text: '💬 Спросить Алису о месте', callback_data: `ask_place:${place.id}` },
      ],
      [
        { text: '📱 Открыть в Mini App', web_app: { url: resolvedMiniAppUrl } },
      ],
      [
        { text: '⬅ Назад к списку', callback_data: resolvedBack },
        { text: '🏠 Главное меню', callback_data: 'home' },
      ],
    ],
  };
}

// --- Bot commands descriptor ---

export const BOT_COMMANDS = [
  { command: 'start', description: 'Главное меню и старт' },
  { command: 'places', description: '20 памятников по областям Беларуси' },
  { command: 'search', description: 'Быстрый поиск памятника' },
  { command: 'routes', description: 'Готовые маршруты для путешествия' },
  { command: 'near', description: 'Что интересного рядом (город или GPS)' },
  { command: 'events', description: 'Фестивали, ночные туры и реставрации' },
  { command: 'bingo', description: 'Фото-бинго деталей и аксессуары' },
  { command: 'passport', description: 'Публичный паспорт путешественника' },
  { command: 'weather', description: 'Погода и советы в дорогу' },
  { command: 'quiz', description: 'Викторина по архитектуре Беларуси' },
  { command: 'daily', description: 'Памятник дня' },
  { command: 'random', description: 'Случайное место' },
  { command: 'favorites', description: 'Моё избранное и умный маршрут' },
  { command: 'alice', description: 'Спросить юного гида Алису (голос/текст)' },
  { command: 'bison', description: 'Спросить зубра + факты о пуще' },
  { command: 'draw', description: 'Нарисовать открытку через ИИ' },
  { command: 'puter', description: 'Подключить свой аккаунт Puter' },
  { command: 'sync', description: 'Синхронизация питомцев и мест с сайтом' },
  { command: 'stats', description: 'Профиль, ранг и достижения' },
  { command: 'help', description: 'Все возможности бота' },
];

// --- Shared Free AI & Hugging Face FLUX 3 -> FLUX 2 -> FLUX 1 Cascade (Zero Pollinations) ---

export const HF_FLUX_SPACES = [
  {
    id: 'black-forest-labs/flux-3-image-klein',
    label: 'FLUX.3 Image Klein',
    host: 'https://black-forest-labs-flux-3-image-klein.hf.space',
    endpoint: '/generate',
    buildData: (prompt, width, height) => [
      prompt,
      [],
      'Distilled (16 steps)',
      0,
      true,
      width,
      height,
      16,
      1,
      false,
    ],
  },
  {
    id: 'Diskfo/flux-3-image-klein',
    label: 'FLUX.3 Image Klein (Mirror)',
    host: 'https://diskfo-flux-3-image-klein.hf.space',
    endpoint: '/generate',
    buildData: (prompt, width, height) => [
      prompt,
      [],
      'Distilled (16 steps)',
      0,
      true,
      width,
      height,
      16,
      1,
      false,
    ],
  },
  {
    id: 'black-forest-labs/FLUX.2-klein-9B',
    label: 'FLUX.2 Klein 9B',
    host: 'https://black-forest-labs-flux-2-klein-9b.hf.space',
    endpoint: '/generate',
    buildData: (prompt, width, height) => [
      prompt,
      [],
      'Distilled (4 steps)',
      0,
      true,
      width,
      height,
      4,
      1,
      false,
    ],
  },
  {
    id: 'black-forest-labs/FLUX.2-dev',
    label: 'FLUX.2 Dev',
    host: 'https://black-forest-labs-flux-2-dev.hf.space',
    endpoint: '/infer',
    buildData: (prompt, width, height) => [
      prompt,
      [],
      0,
      true,
      width,
      height,
      24,
      4,
      true,
    ],
  },
  {
    id: 'black-forest-labs/FLUX.2-klein-4B',
    label: 'FLUX.2 Klein 4B',
    host: 'https://black-forest-labs-flux-2-klein-4b.hf.space',
    endpoint: '/infer',
    buildData: (prompt, width, height) => [
      prompt,
      [],
      'Distilled (4 steps)',
      0,
      true,
      width,
      height,
      4,
      1,
      false,
    ],
  },
  {
    id: 'black-forest-labs/FLUX.1-dev',
    label: 'FLUX.1 Dev',
    host: 'https://black-forest-labs-flux-1-dev.hf.space',
    endpoint: '/infer',
    buildData: (prompt, width, height) => [
      prompt,
      0,
      true,
      width,
      height,
      3.5,
      24,
    ],
  },
  {
    id: 'black-forest-labs/FLUX.1-krea-dev',
    label: 'FLUX.1 Krea Dev',
    host: 'https://black-forest-labs-flux-1-krea-dev.hf.space',
    endpoint: '/infer',
    buildData: (prompt, width, height) => [
      prompt,
      0,
      true,
      width,
      height,
      4.5,
      24,
    ],
  },
  {
    id: 'black-forest-labs/FLUX.1-schnell',
    label: 'FLUX.1 Schnell',
    host: 'https://black-forest-labs-flux-1-schnell.hf.space',
    endpoint: '/infer',
    buildData: (prompt, width, height) => [
      prompt,
      0,
      true,
      width,
      height,
      4,
    ],
  },
];

export const HF_EXTRA_IMAGE_SPACES = [
  {
    id: 'Efficient-Large-Model/SanaSprint',
    label: 'SanaSprint 0.6B (2 шага)',
    host: 'https://efficient-large-model-sanasprint.hf.space',
    endpoint: '/infer',
    buildData: (prompt, width, height) => [
      prompt,
      '0.6B',
      0,
      true,
      Math.min(width || 768, 768),
      Math.min(height || 576, 576),
      4.5,
      2,
    ],
  },
  {
    id: 'mrfakename/Z-Image-Turbo',
    label: 'Z-Image-Turbo',
    host: 'https://mrfakename-z-image-turbo.hf.space',
    endpoint: '/generate_image',
    buildData: (prompt, width, height) => [prompt, Math.min(height, 768), Math.min(width, 1024), 8, 42, true],
  },
  {
    id: 'Tongyi-MAI/Z-Image-Turbo',
    label: 'Tongyi Z-Image-Turbo',
    host: 'https://tongyi-mai-z-image-turbo.hf.space',
    endpoint: '/generate',
    buildData: (prompt) => [prompt, '1152x864 ( 4:3 )', 42, 8, 3, true, []],
  },
  {
    id: 'anycoderapps/Z-Image-Turbo',
    label: 'Z-Image-Turbo Mirror',
    host: 'https://anycoderapps-z-image-turbo.hf.space',
    endpoint: '/generate_image',
    buildData: (prompt) => [prompt],
  },
  {
    id: 'HiDream-ai/HiDream-I1-Dev',
    label: 'HiDream-I1 Dev',
    host: 'https://hidream-ai-hidream-i1-dev.hf.space',
    endpoint: '/generate_with_status',
    buildData: (prompt) => [prompt, '4:3', Math.floor(Math.random() * 2147483647)],
  },
  {
    id: 'HiDream-ai/HiDream-O1-Image',
    label: 'HiDream-O1 Image',
    host: 'https://hidream-ai-hidream-o1-image.hf.space',
    endpoint: '/_generate_wrapped',
    buildData: (prompt) => [prompt, '4:3', '', false, -1, 5],
  },
  {
    id: 'Qwen/Qwen-Image',
    label: 'Qwen-Image',
    host: 'https://qwen-qwen-image.hf.space',
    endpoint: '/infer',
    buildData: (prompt) => [prompt, 0, true, '4:3', 4, 28, true],
  },
  {
    id: 'KingNish/SDXL-Flash',
    label: 'SDXL Flash',
    host: 'https://kingnish-sdxl-flash.hf.space',
    endpoint: '/run',
    buildData: (prompt, width, height) => [
      prompt,
      '',
      false,
      0,
      Math.min(width || 768, 1024),
      Math.min(height || 576, 768),
      3,
      8,
      true,
    ],
  },
  {
    id: 'stabilityai/stable-diffusion-3.5-large-turbo',
    label: 'SD 3.5 Large Turbo',
    host: 'https://stabilityai-stable-diffusion-3-5-large-turbo.hf.space',
    endpoint: '/infer',
    buildData: (prompt, width, height) => [
      prompt,
      '',
      0,
      true,
      Math.min(width || 768, 768),
      Math.min(height || 576, 576),
      0,
      4,
    ],
  },
];

export const HF_LIGHTWEIGHT_SPACES = [
  HF_EXTRA_IMAGE_SPACES[0], // Efficient-Large-Model/SanaSprint (0.6B, 2 steps)
  HF_FLUX_SPACES[1], // black-forest-labs/FLUX.2-klein-4B (4 steps)
  HF_FLUX_SPACES[4], // black-forest-labs/FLUX.1-schnell (4 steps)
  HF_EXTRA_IMAGE_SPACES[7], // KingNish/SDXL-Flash (8 steps)
  HF_EXTRA_IMAGE_SPACES[8], // stabilityai/stable-diffusion-3.5-large-turbo (4 steps)
  HF_EXTRA_IMAGE_SPACES[2], // Tongyi-MAI/Z-Image-Turbo
  HF_EXTRA_IMAGE_SPACES[1], // mrfakename/Z-Image-Turbo
  HF_EXTRA_IMAGE_SPACES[3], // anycoderapps/Z-Image-Turbo
];

export const DEFAULT_HF_IMAGE_SPACES = [
  ...HF_LIGHTWEIGHT_SPACES,
  HF_EXTRA_IMAGE_SPACES[6], // Qwen/Qwen-Image
  HF_EXTRA_IMAGE_SPACES[4], // HiDream-ai/HiDream-I1-Dev
  HF_EXTRA_IMAGE_SPACES[5], // HiDream-ai/HiDream-O1-Image
  HF_FLUX_SPACES[0], // FLUX.3 / FLUX.1-Merged
  HF_FLUX_SPACES[2], // FLUX.1-dev
  HF_FLUX_SPACES[3], // FLUX.1-krea-dev
];

export function parseHfTokensPool(envOrRaw = process.env) {
  const rawTokens = [];
  if (typeof envOrRaw === 'string') {
    rawTokens.push(...envOrRaw.split(/[\s,;]+/));
  } else if (Array.isArray(envOrRaw)) {
    for (const item of envOrRaw) {
      if (typeof item === 'string') rawTokens.push(...item.split(/[\s,;]+/));
    }
  } else if (envOrRaw && typeof envOrRaw === 'object') {
    const pushList = (val) => {
      if (typeof val === 'string' && val.trim()) {
        rawTokens.push(...val.split(/[\s,;]+/));
      }
    };
    pushList(envOrRaw.HF_TOKENS);
    pushList(envOrRaw.HUGGINGFACE_TOKENS);
    for (let i = 1; i <= 12; i += 1) {
      pushList(envOrRaw[`HF_TOKEN_${i}`]);
    }
    pushList(envOrRaw.HF_TOKEN);
    pushList(envOrRaw.HUGGINGFACE_API_KEY);
    pushList(envOrRaw.HF_API_KEY);
  }
  return Array.from(new Set(rawTokens.map((t) => String(t || '').trim()).filter(Boolean)));
}

export const PUTER_IMAGE_MODELS = [
  { id: 'prunaai/z-image-turbo', label: 'Z-Image-Turbo' },
  { id: 'black-forest-labs/flux-2-klein-4b', label: 'FLUX.2 Klein 4B' },
  { id: 'prunaai/p-image', label: 'Pruna P-Image' },
  { id: 'black-forest-labs/flux-schnell', label: 'FLUX.1 Schnell' },
  { id: 'luma/photon-flash', label: 'Luma Photon Flash' },
  { id: 'minimax/image-01', label: 'MiniMax Image-01' },
  { id: 'qwen/qwen-image', label: 'Qwen-Image' },
];

export function estimateStageProgress({
  phase = 3,
  now = Date.now(),
  stageStartedAt = now,
  etaMs = 9500,
  minPct = 8,
  capPct = 94,
  lastPct = 0,
  queueWaitSec = null,
} = /** @type {any} */ ({})) {
  const safeMin = Math.max(0, Math.min(99, Number(minPct) || 0));
  const safeCap = Math.max(safeMin, Math.min(99, Number(capPct) || 96));
  const basePct = Math.max(Math.min(99, Number(lastPct) || 0), safeMin);
  const safeEtaMs = Math.max(1000, Number(etaMs) || 9500);
  const stageElapsedMs = Math.max(0, Number(now) - Number(stageStartedAt || now));
  const tau = safeEtaMs / 1.72;
  const fraction = 1 - Math.exp(-stageElapsedMs / tau);
  const computed = Math.round(basePct + Math.max(0, safeCap - basePct) * fraction);
  const pct = Math.max(basePct, Math.min(safeCap, computed));
  let etaText = '';
  if (phase < 4) {
    if (queueWaitSec !== null && Number.isFinite(Number(queueWaitSec)) && Number(queueWaitSec) > 0) {
      etaText = `~${Math.max(1, Math.round(Number(queueWaitSec)))} с`;
    } else {
      const remMs = safeEtaMs - stageElapsedMs;
      etaText = remMs > 800 ? `~${Math.ceil(remMs / 1000)} с` : 'почти готово';
    }
  }
  return { pct, etaText };
}

export function renderBotCanvasPreviewFrame(pct, frameIdx = 0) {
  const safePct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  const targetRows = [
    '  ✧    ✦     ·  ',
    '   ▄█▄    ▄█▄   ',
    '  ████▄▄▄▄████  ',
    ' ▓▓████▀██▀████ ',
    '▒▒▓▓▒▒▒▒▒▒▒▒▓▓▒▒',
  ];
  const progressRatio = safePct / 100;
  const waveCol = ((frameIdx * 3) % 18) - 1;
  const frostChars = ['░', '·', '░', ' ', '░'];
  const canvasLines = targetRows.map((rowStr, r) => {
    let out = '';
    for (let c = 0; c < rowStr.length; c += 1) {
      const ch = rowStr[c];
      const onWave = Math.abs(c - waveCol) <= 1;
      if (safePct >= 97) {
        if (safePct === 100 || !onWave) {
          out += ch;
        } else {
          out += ch === ' ' ? '·' : ch;
        }
        continue;
      }
      const rowBias = r / 4;
      const centerDist = Math.abs(c - 7.5) / 8;
      const grain = ((r * 13 + c * 29 + 7) % 11) / 11;
      const revealThreshold = 0.08 + 0.42 * rowBias + 0.18 * centerDist + 0.18 * grain;
      if (progressRatio >= revealThreshold + 0.1) {
        out += ch;
      } else if (progressRatio >= revealThreshold - 0.06) {
        if (ch === ' ') out += onWave ? '✧' : '·';
        else out += r <= 2 ? '▓' : '▒';
      } else {
        out += onWave ? '▒' : frostChars[(r * 5 + c + frameIdx) % frostChars.length];
      }
    }
    return out;
  });
  const barLen = 14;
  const filled = Math.max(0, Math.min(barLen, Math.round((safePct / 100) * barLen)));
  const bar = `${'▰'.repeat(filled)}${'▱'.repeat(barLen - filled)}`;
  return {
    canvas: canvasLines.join('\n'),
    bar: `${bar} ${safePct}%`,
  };
}

export function parsePuterTokensPool(envOrRaw = process.env) {
  const rawTokens = [];
  if (typeof envOrRaw === 'string') {
    rawTokens.push(...envOrRaw.split(/[\s,;]+/));
  } else if (Array.isArray(envOrRaw)) {
    for (const item of envOrRaw) {
      if (typeof item === 'string') rawTokens.push(...item.split(/[\s,;]+/));
    }
  } else if (envOrRaw && typeof envOrRaw === 'object') {
    const pushList = (val) => {
      if (typeof val === 'string' && val.trim()) {
        rawTokens.push(...val.split(/[\s,;]+/));
      }
    };
    pushList(envOrRaw.PUTER_AUTH_TOKENS);
    pushList(envOrRaw.PUTER_TOKENS);
    for (let i = 1; i <= 12; i += 1) {
      pushList(envOrRaw[`PUTER_TOKEN_${i}`]);
    }
    pushList(envOrRaw.PUTER_AUTH_TOKEN);
    pushList(envOrRaw.PUTER_TOKEN);
    pushList(envOrRaw.PUTER_API_KEY);
  }
  return Array.from(new Set(rawTokens.map((t) => String(t || '').trim()).filter(Boolean)));
}

export function createHfTokenPool(tokensInput = []) {
  const tokens = parseHfTokensPool(tokensInput);
  const cooldownUntil = new Map();
  let cursor = 0;

  const getOrderedTokens = () => {
    if (!tokens.length) return [];
    const now = Date.now();
    const healthy = [];
    const cooled = [];
    for (let offset = 0; offset < tokens.length; offset += 1) {
      const idx = (cursor + offset) % tokens.length;
      const token = tokens[idx];
      const until = cooldownUntil.get(token) || 0;
      if (until > now) cooled.push(token);
      else healthy.push(token);
    }
    cursor = (cursor + 1) % tokens.length;
    return healthy.length ? healthy : cooled;
  };

  const markCooldown = (token, ms = 12 * 60 * 1000) => {
    if (!token) return;
    cooldownUntil.set(token, Date.now() + ms);
  };

  return { tokens, getOrderedTokens, markCooldown };
}

export const HF_CHAT_SPACES = [
  {
    id: 'huggingface-projects/gemma-2-2b-it',
    label: 'Gemma 2 2B (лёгкая)',
    host: 'https://huggingface-projects-gemma-2-2b-it.hf.space',
    endpoint: '/generate',
    buildData: (systemPrompt, userPrompt, maxTokens = 240, temperature = 0.45) => [
      `${systemPrompt}\n\nВопрос: ${userPrompt}`,
      maxTokens,
      temperature,
      0.9,
      50,
      1.15,
    ],
    extractText: (payload) => {
      const first = Array.isArray(payload) ? payload[0] : payload;
      return typeof first === 'string' ? first : '';
    },
  },
  {
    id: 'mxderncultxre/Gemma4-31b-uncensored-assistant',
    label: 'Gemma 4 31B',
    host: 'https://mxderncultxre-gemma4-31b-uncensored-assistant.hf.space',
    endpoint: '/chat',
    buildData: (systemPrompt, userPrompt, maxTokens = 240, temperature = 0.45) => [
      userPrompt,
      [],
      [],
      false,
      maxTokens,
      560,
      systemPrompt,
      temperature,
      0.9,
      40,
      1,
    ],
    extractText: (payload) => {
      const first = Array.isArray(payload) ? payload[0] : payload;
      if (first && typeof first === 'object') {
        if (first.error) {
          throw new Error(String(first.error));
        }
        if (typeof first.content === 'string') return first.content;
      }
      return typeof first === 'string' ? first : '';
    },
  },
  {
    id: 'huggingface-projects/llama-2-13b-chat',
    label: 'Llama 2 13B',
    host: 'https://huggingface-projects-llama-2-13b-chat.hf.space',
    endpoint: '/generate',
    buildData: (systemPrompt, userPrompt, maxTokens = 240, temperature = 0.45) => [
      userPrompt,
      systemPrompt,
      maxTokens,
      temperature,
      0.9,
      50,
      1.15,
    ],
    extractText: (payload) => {
      const first = Array.isArray(payload) ? payload[0] : payload;
      return typeof first === 'string' ? first : '';
    },
  },
  {
    id: 'huggingface-projects/llama-2-7b-chat',
    label: 'Llama 2 7B',
    host: 'https://huggingface-projects-llama-2-7b-chat.hf.space',
    endpoint: '/generate',
    buildData: (systemPrompt, userPrompt, maxTokens = 240, temperature = 0.45) => [
      userPrompt,
      systemPrompt,
      maxTokens,
      temperature,
      0.9,
      50,
      1.15,
    ],
    extractText: (payload) => {
      const first = Array.isArray(payload) ? payload[0] : payload;
      return typeof first === 'string' ? first : '';
    },
  },
];

export function stripModelThought(rawText) {
  const cleaned = String(rawText || '')
    .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, ' ')
    .replace(/<\|im_end\|>[\s\S]*$/i, '')
    .replace(/<\/?(?:assistant|system|user)>/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned;
}

export function parseGradioSseEvents(rawSse) {
  const events = [];
  let currentEvent = 'message';
  let dataLines = [];
  const flush = () => {
    if (!dataLines.length) return;
    const rawData = dataLines.join('\n').trim();
    let parsed = rawData;
    try {
      parsed = JSON.parse(rawData);
    } catch {
      // keep raw string
    }
    events.push({ event: currentEvent, data: parsed });
    dataLines = [];
  };
  for (const line of String(rawSse || '').split(/\r?\n/)) {
    if (!line.trim()) {
      flush();
      currentEvent = 'message';
      continue;
    }
    if (line.startsWith('event:')) {
      currentEvent = line.slice(6).trim() || 'message';
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim());
    }
  }
  flush();
  return events;
}

export async function generateWithHfFluxCascade(
  prompt,
  {
    fetchFn = fetch,
    hfApiKey = '',
    hfApiKeys = [],
    tokenPool = null,
    width = 1024,
    height = 768,
    spaces = DEFAULT_HF_IMAGE_SPACES,
    timeoutMs = 15000,
    totalBudgetMs = 32000,
    onStage = null,
  } = /** @type {any} */ ({}),
) {
  const cleanPrompt = String(prompt || '').trim().slice(0, 1000);
  if (!cleanPrompt) throw new Error('Empty prompt for HF cascade');

  const pool =
    tokenPool ||
    createHfTokenPool([
      ...(Array.isArray(hfApiKeys) ? hfApiKeys : parseHfTokensPool(hfApiKeys)),
      ...(hfApiKey ? parseHfTokensPool(hfApiKey) : []),
    ]);
  const rotatedTokens = pool.getOrderedTokens();
  const authVariants = rotatedTokens.length
    ? rotatedTokens.slice(0, 2).map((token) => ({ token, headers: { Authorization: `Bearer ${token}` } }))
    : [{ token: '', headers: {} }];
  const deadline = Date.now() + totalBudgetMs;
  let lastError = new Error('No HF spaces available');

  for (let i = 0; i < spaces.length; i += 1) {
    if (Date.now() >= deadline) {
      lastError = new Error('HF spaces time budget reached');
      break;
    }
    const space = spaces[i];
    if (typeof onStage === 'function') {
      await Promise.resolve(onStage({ provider: 'Hugging Face', model: space.label, index: i, total: spaces.length })).catch(() => {});
    }
    for (const variant of authVariants) {
      if (Date.now() >= deadline) break;
      const authHeaders = variant.headers;
      try {
        const postRes = await fetchFn(`${space.host}/gradio_api/call${space.endpoint}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...authHeaders,
          },
          body: JSON.stringify({ data: space.buildData(cleanPrompt, width, height) }),
          signal: AbortSignal.timeout(5500),
        });
        if (!postRes.ok) {
          lastError = new Error(`${space.id} submit HTTP ${postRes.status}`);
          if (postRes.status === 401 || postRes.status === 403 || postRes.status === 429) {
            if (variant.token) pool.markCooldown(variant.token, postRes.status === 401 ? 60 * 60 * 1000 : 12 * 60 * 1000);
            continue;
          }
          break;
        }
        const postJson = await postRes.json().catch(() => null);
        const eventId = postJson?.event_id;
        if (!eventId) {
          lastError = new Error(`${space.id} returned no event_id`);
          break;
        }

        const remaining = Math.max(4000, deadline - Date.now());
        const sseRes = await fetchFn(`${space.host}/gradio_api/call${space.endpoint}/${encodeURIComponent(eventId)}`, {
          headers: { Accept: 'text/event-stream', ...authHeaders },
          signal: AbortSignal.timeout(Math.min(timeoutMs, remaining)),
        });
        if (!sseRes.ok) {
          lastError = new Error(`${space.id} stream HTTP ${sseRes.status}`);
          if (variant.token && (sseRes.status === 401 || sseRes.status === 403 || sseRes.status === 429)) {
            pool.markCooldown(variant.token);
          }
          continue;
        }

        const rawSse = await sseRes.text();
        const events = parseGradioSseEvents(rawSse);
        const errorEv = events.find((ev) => ev.event === 'error');
        if (errorEv) {
          const msg =
            typeof errorEv.data === 'object' && errorEv.data !== null
              ? errorEv.data.error || 'ZeroGPU quota exceeded'
              : String(errorEv.data || 'Space generation error');
          if (variant.token && /quota|limit|exceeded|busy/i.test(msg)) {
            pool.markCooldown(variant.token);
          }
          lastError = new Error(`${space.id}: ${msg}`);
          continue;
        }

        const completeEv = [...events].reverse().find((ev) => ev.event === 'complete');
        const payload = completeEv?.data;
        const first = Array.isArray(payload) ? payload[0] : payload;
        const imgObj = first && typeof first === 'object' ? (Array.isArray(first) ? first[0] : first) : null;
        const fileObj = imgObj?.image && typeof imgObj.image === 'object' ? imgObj.image : imgObj;
        const rawUrl =
          fileObj?.url ||
          (fileObj?.path ? `${space.host}/gradio_api/file=${String(fileObj.path).replace(/^\/+/, '')}` : '');
        if (!rawUrl) {
          lastError = new Error(`${space.id} returned no image URL`);
          break;
        }

        const fileRes = await fetchFn(rawUrl, {
          headers: { Accept: 'image/*', ...authHeaders },
          signal: AbortSignal.timeout(15000),
        });
        const ct = (fileRes.headers.get('content-type') || 'image/png').split(';')[0].trim();
        if (!fileRes.ok || !ct.startsWith('image/')) {
          lastError = new Error(`${space.id} image download HTTP ${fileRes.status}`);
          break;
        }
        const buf = Buffer.from(await fileRes.arrayBuffer());
        if (buf.length <= 512) {
          lastError = new Error(`${space.id} returned tiny image`);
          break;
        }

        return {
          dataUrl: `data:${ct};base64,${buf.toString('base64')}`,
          provider: 'Hugging Face',
          model: space.label,
          spaceId: space.id,
          usedReferencePhoto: false,
        };
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
      }
    }
  }

  throw lastError;
}

export function normalizeReferencePhotoUrl(rawUrl, preferWidth = 768) {
  const s = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(s)) return '';
  if (/commons\.wikimedia\.org\/wiki\/Special:FilePath\//i.test(s)) {
    const clean = s.split('?')[0];
    return `${clean}?width=${preferWidth}`;
  }
  return s;
}

export async function generateWithHfKontextImg2Img(
  prompt,
  referenceImageUrl,
  {
    fetchFn = fetch,
    hfApiKey = '',
    hfApiKeys = [],
    tokenPool = null,
    timeoutMs = 24000,
    onStage = null,
  } = /** @type {any} */ ({}),
) {
  const cleanPrompt = String(prompt || '').trim().slice(0, 900);
  const refUrl = normalizeReferencePhotoUrl(referenceImageUrl, 768);
  if (!cleanPrompt || !refUrl) throw new Error('Reference image or prompt missing for FLUX.1 Kontext');

  if (typeof onStage === 'function') {
    await Promise.resolve(onStage({ provider: 'FLUX.1 Kontext', model: 'по реальному фото' })).catch(() => {});
  }

  const refRes = await fetchFn(refUrl, {
    headers: { Accept: 'image/*', 'User-Agent': 'BelarusTravelGuideBot/1.0' },
    signal: AbortSignal.timeout(7000),
  });
  if (!refRes.ok) throw new Error(`Reference photo fetch HTTP ${refRes.status}`);
  const refCt = (refRes.headers?.get?.('content-type') || 'image/jpeg').split(';')[0].trim();
  if (!refCt.startsWith('image/')) throw new Error('Reference URL is not an image');
  const refBuf = Buffer.from(await refRes.arrayBuffer());
  if (refBuf.length < 256) throw new Error('Reference photo too small');

  const pool =
    tokenPool ||
    createHfTokenPool([
      ...(Array.isArray(hfApiKeys) ? hfApiKeys : parseHfTokensPool(hfApiKeys)),
      ...(hfApiKey ? parseHfTokensPool(hfApiKey) : []),
    ]);
  const rotatedTokens = pool.getOrderedTokens();
  const authVariants = rotatedTokens.length
    ? rotatedTokens.slice(0, 2).map((token) => ({ token, headers: { Authorization: `Bearer ${token}` } }))
    : [{ token: '', headers: {} }];

  const kontextHost = 'https://black-forest-labs-flux-1-kontext-dev.hf.space';
  const editInstruction =
    `Using this exact real photograph as the strict architectural blueprint, keep every tower, roof shape, facade aperture, wall texture, and proportion identical to the real building without inventing extra towers or fantasy elements. Apply this style and atmosphere: ${cleanPrompt}. No text, no watermark.`;

  let lastError = new Error('FLUX.1 Kontext unavailable');
  for (const variant of authVariants) {
    try {
      const fd = new FormData();
      fd.append('files', new Blob([refBuf], { type: refCt }), 'reference.jpg');
      const upRes = await fetchFn(`${kontextHost}/gradio_api/upload`, {
        method: 'POST',
        headers: { ...variant.headers },
        body: fd,
        signal: AbortSignal.timeout(8000),
      });
      if (!upRes.ok) {
        lastError = new Error(`Kontext upload HTTP ${upRes.status}`);
        if (variant.token && (upRes.status === 401 || upRes.status === 403 || upRes.status === 429)) {
          pool.markCooldown(variant.token);
          continue;
        }
        continue;
      }
      const upJson = await upRes.json().catch(() => null);
      const uploadedPath = Array.isArray(upJson) && upJson[0] ? String(upJson[0]) : '';
      if (!uploadedPath) {
        lastError = new Error('Kontext empty upload path');
        continue;
      }

      const fileData = {
        path: uploadedPath,
        url: `${kontextHost}/gradio_api/file=${uploadedPath.replace(/^\/+/, '')}`,
        orig_name: 'reference.jpg',
        mime_type: refCt,
        meta: { _type: 'gradio.FileData' },
      };

      const postRes = await fetchFn(`${kontextHost}/gradio_api/call/infer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...variant.headers },
        body: JSON.stringify({ data: [fileData, editInstruction.slice(0, 950), 0, true, 2.5, 20] }),
        signal: AbortSignal.timeout(7000),
      });
      if (!postRes.ok) {
        lastError = new Error(`Kontext submit HTTP ${postRes.status}`);
        continue;
      }
      const postJson = await postRes.json().catch(() => null);
      const eventId = postJson?.event_id;
      if (!eventId) {
        lastError = new Error('Kontext returned no event_id');
        continue;
      }

      const sseRes = await fetchFn(`${kontextHost}/gradio_api/call/infer/${encodeURIComponent(eventId)}`, {
        headers: { Accept: 'text/event-stream', ...variant.headers },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!sseRes.ok) {
        lastError = new Error(`Kontext stream HTTP ${sseRes.status}`);
        continue;
      }
      const events = parseGradioSseEvents(await sseRes.text());
      const errEv = events.find((ev) => ev.event === 'error');
      if (errEv) {
        lastError = new Error(typeof errEv.data === 'object' ? errEv.data?.error || 'Kontext quota error' : String(errEv.data || 'Kontext error'));
        if (variant.token) pool.markCooldown(variant.token);
        continue;
      }
      const completeEv = [...events].reverse().find((ev) => ev.event === 'complete');
      const first = Array.isArray(completeEv?.data) ? completeEv.data[0] : completeEv?.data;
      const imgObj = first && typeof first === 'object' ? (Array.isArray(first) ? first[0] : first) : null;
      const fileObj = imgObj?.image && typeof imgObj.image === 'object' ? imgObj.image : imgObj;
      const outUrl =
        fileObj?.url ||
        (fileObj?.path ? `${kontextHost}/gradio_api/file=${String(fileObj.path).replace(/^\/+/, '')}` : '');
      if (!outUrl) {
        lastError = new Error('Kontext returned no image URL');
        continue;
      }
      const imgRes = await fetchFn(outUrl, { headers: { Accept: 'image/*', ...variant.headers }, signal: AbortSignal.timeout(12000) });
      const outCt = (imgRes.headers?.get?.('content-type') || 'image/webp').split(';')[0].trim();
      if (imgRes.ok && outCt.startsWith('image/')) {
        const outBuf = Buffer.from(await imgRes.arrayBuffer());
        if (outBuf.length > 512) {
          return {
            dataUrl: `data:${outCt};base64,${outBuf.toString('base64')}`,
            provider: 'FLUX.1 Kontext',
            model: 'по фото',
            usedReferencePhoto: true,
          };
        }
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError;
}

export async function generateWithPuterImage(
  prompt,
  {
    fetchFn = fetch,
    puterToken = '',
    puterTokens = [],
    tokenPool = null,
    models = PUTER_IMAGE_MODELS,
    width = 768,
    height = 576,
    timeoutMs = 20000,
    onStage = null,
  } = /** @type {any} */ ({}),
) {
  const cleanPrompt = String(prompt || '').trim().slice(0, 1000);
  if (!cleanPrompt) throw new Error('Empty prompt for Puter');

  const pool =
    tokenPool ||
    createHfTokenPool([
      ...(Array.isArray(puterTokens) ? puterTokens : parsePuterTokensPool(puterTokens)),
      ...(puterToken ? parsePuterTokensPool(puterToken) : []),
    ]);
  const orderedTokens = pool.getOrderedTokens();
  if (!orderedTokens.length) throw new Error('PUTER_AUTH_TOKEN missing');

  let lastError = new Error('Puter image generation unavailable');
  for (let i = 0; i < models.length; i += 1) {
    const m = models[i];
    if (typeof onStage === 'function') {
      await Promise.resolve(onStage({ provider: 'Puter.js', model: m.label, index: i, total: models.length })).catch(() => {});
    }
    for (const token of orderedTokens.slice(0, 3)) {
      try {
        const res = await fetchFn('https://api.puter.com/drivers/call', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'image/*, application/json',
          },
          body: JSON.stringify({
            auth_token: token,
            interface: 'puter-image-generation',
            driver: 'ai-image',
            test_mode: false,
            method: 'generate',
            args: {
              prompt: cleanPrompt,
              model: m.id,
              width,
              height,
            },
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });

        const ct = (res.headers?.get?.('content-type') || '').split(';')[0].trim().toLowerCase();
        if (res.ok && ct.startsWith('image/')) {
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 512) {
            return {
              dataUrl: `data:${ct};base64,${buf.toString('base64')}`,
              provider: 'Puter.js',
              model: m.label,
              usedReferencePhoto: false,
            };
          }
        }

        const data = await res.json().catch(() => null);
        const errCode = String(data?.error?.code || data?.code || '').toLowerCase();
        const errMsg = String(data?.error?.message || data?.message || data?.error || '');
        if (!res.ok || data?.success === false || data?.error) {
          lastError = new Error(errMsg || `Puter HTTP ${res.status}`);
          if (res.status === 401 || errCode.includes('token_auth_failed')) {
            pool.markCooldown(token, 60 * 60 * 1000);
            continue;
          }
          if (res.status === 403 || res.status === 429) {
            pool.markCooldown(token, 12 * 60 * 1000);
            continue;
          }
          if (res.status === 402 || errCode.includes('insufficient_funds') || Boolean(data?.metadata?.usage_limited)) {
            /** @type {any} */ (lastError).isFunds = true;
            continue;
          }
          break;
        }

        const outUrl = data?.result?.asset_url || data?.result?.url || data?.result?.href || data?.asset_url || data?.url;
        if (typeof outUrl === 'string' && /^https?:\/\//i.test(outUrl)) {
          const imgRes = await fetchFn(outUrl, { signal: AbortSignal.timeout(15000) });
          const imgCt = (imgRes.headers?.get?.('content-type') || 'image/png').split(';')[0].trim();
          if (imgRes.ok && imgCt.startsWith('image/')) {
            const buf = Buffer.from(await imgRes.arrayBuffer());
            if (buf.length > 512) {
              return {
                dataUrl: `data:${imgCt};base64,${buf.toString('base64')}`,
                provider: 'Puter.js',
                model: m.label,
                usedReferencePhoto: false,
              };
            }
          }
        }

        const rawB64 = data?.result?.b64_json || data?.result?.image || data?.b64_json || data?.image;
        if (typeof rawB64 === 'string' && rawB64.length > 128) {
          const cleanB64 = rawB64.replace(/^data:image\/[^;]+;base64,/i, '');
          return {
            dataUrl: `data:image/png;base64,${cleanB64}`,
            provider: 'Puter.js',
            model: m.label,
            usedReferencePhoto: false,
          };
        }
        lastError = new Error(data?.message || `Puter (${m.label}) empty output`);
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
      }
    }
  }
  throw lastError;
}

export async function generateWithZhipuCogView(
  prompt,
  { fetchFn = fetch, apiKey = '', model = 'cogview-3-flash', size = '1152x864', onStage = null } = /** @type {any} */ ({}),
) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) throw new Error('ZHIPU_API_KEY missing');
  const cleanPrompt = String(prompt || '').trim().slice(0, 1000);
  if (!cleanPrompt) throw new Error('Empty Zhipu prompt');
  if (typeof onStage === 'function') {
    await Promise.resolve(onStage({ provider: 'Zhipu AI', model })).catch(() => {});
  }
  const res = await fetchFn('https://open.bigmodel.cn/api/paas/v4/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cleanKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      model,
      prompt: cleanPrompt,
      size,
    }),
    signal: AbortSignal.timeout(22000),
  });
  const data = await res.json().catch(() => null);
  const url = data?.data?.[0]?.url;
  if (!res.ok || !url || !/^https?:\/\//i.test(url)) {
    throw new Error(data?.error?.message || `Zhipu HTTP ${res.status}`);
  }
  const imgRes = await fetchFn(url, { signal: AbortSignal.timeout(15000) });
  if (!imgRes.ok) throw new Error(`Zhipu image HTTP ${imgRes.status}`);
  const ct = (imgRes.headers.get('content-type') || 'image/png').split(';')[0].trim();
  const buf = Buffer.from(await imgRes.arrayBuffer());
  if (buf.length <= 512) throw new Error('Zhipu returned tiny image');
  return {
    dataUrl: `data:${ct.startsWith('image/') ? ct : 'image/png'};base64,${buf.toString('base64')}`,
    provider: 'Zhipu AI',
    model,
    usedReferencePhoto: false,
  };
}

export async function generateWithG4fImage(
  prompt,
  { fetchFn = fetch, apiUrl = '', apiKey = '', models = ['dall-e-3', 'flux'], onStage = null } = /** @type {any} */ ({}),
) {
  const cleanBase = String(apiUrl || '').trim().replace(/\/+$/, '');
  if (!cleanBase || !/^https?:\/\//i.test(cleanBase)) throw new Error('G4F_API_URL missing');
  const cleanPrompt = String(prompt || '').trim().slice(0, 1000);
  if (!cleanPrompt) throw new Error('Empty G4F prompt');
  let lastError = new Error('G4F image unavailable');

  for (const model of models) {
    if (typeof onStage === 'function') {
      await Promise.resolve(onStage({ provider: 'G4F Hybrid', model })).catch(() => {});
    }
    try {
      const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      const res = await fetchFn(`${cleanBase}/v1/images/generations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          prompt: cleanPrompt,
          n: 1,
          size: '1024x768',
          response_format: 'b64_json',
        }),
        signal: AbortSignal.timeout(24000),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        lastError = new Error(data?.error?.message || `G4F HTTP ${res.status}`);
        continue;
      }
      const item = data?.data?.[0];
      if (typeof item?.b64_json === 'string' && item.b64_json.length > 64) {
        return {
          dataUrl: item.b64_json.startsWith('data:image/') ? item.b64_json : `data:image/png;base64,${item.b64_json}`,
          provider: 'G4F Hybrid',
          model,
          usedReferencePhoto: false,
        };
      }
      if (typeof item?.url === 'string' && /^https?:\/\//i.test(item.url)) {
        const imgRes = await fetchFn(item.url, { signal: AbortSignal.timeout(15000) });
        if (imgRes.ok) {
          const ct = (imgRes.headers.get('content-type') || 'image/png').split(';')[0].trim();
          const buf = Buffer.from(await imgRes.arrayBuffer());
          if (buf.length > 512) {
            return {
              dataUrl: `data:${ct.startsWith('image/') ? ct : 'image/png'};base64,${buf.toString('base64')}`,
              provider: 'G4F Hybrid',
              model,
              usedReferencePhoto: false,
            };
          }
        }
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError;
}

export async function generateWithTogetherImage(
  prompt,
  { fetchFn = fetch, apiKey = '', model = 'black-forest-labs/FLUX.1-schnell-Free', width = 1024, height = 768 } = /** @type {any} */ ({}),
) {
  if (!apiKey) throw new Error('TOGETHER_API_KEY missing');
  const res = await fetchFn('https://api.together.xyz/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      model,
      prompt: String(prompt || '').slice(0, 1000),
      width,
      height,
      steps: 4,
      n: 1,
      response_format: 'b64_json',
    }),
    signal: AbortSignal.timeout(25000),
  });
  const data = await res.json().catch(() => null);
  const b64 = data?.data?.[0]?.b64_json;
  if (res.ok && typeof b64 === 'string' && b64.length > 64) {
    return {
      dataUrl: b64.startsWith('data:image/') ? b64 : `data:image/jpeg;base64,${b64}`,
      provider: 'Together AI',
      model: model.split('/').pop() || 'FLUX.1-schnell',
      usedReferencePhoto: false,
    };
  }
  const url = data?.data?.[0]?.url;
  if (res.ok && typeof url === 'string' && /^https:\/\//i.test(url)) {
    const imgRes = await fetchFn(url, { signal: AbortSignal.timeout(15000) });
    if (imgRes.ok) {
      const ct = (imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length > 512) {
        return {
          dataUrl: `data:${ct.startsWith('image/') ? ct : 'image/jpeg'};base64,${buf.toString('base64')}`,
          provider: 'Together AI',
          model: model.split('/').pop() || 'FLUX.1-schnell',
          usedReferencePhoto: false,
        };
      }
    }
  }
  throw new Error(data?.error?.message || `Together HTTP ${res.status}`);
}

export async function generateWithDeApiImage(
  prompt,
  { fetchFn = fetch, apiKey = '', width = 1024, height = 768 } = /** @type {any} */ ({}),
) {
  if (!apiKey) throw new Error('DEAPI_API_KEY missing');
  const submitRes = await fetchFn('https://api.deapi.ai/api/v1/client/txt2img', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      prompt: String(prompt || '').slice(0, 1000),
      model: 'Flux1schnell',
      width,
      height,
      steps: 4,
      guidance: 3.5,
      seed: Math.floor(Math.random() * 2147483647),
    }),
    signal: AbortSignal.timeout(15000),
  });
  const submitJson = await submitRes.json().catch(() => null);
  const requestId = submitJson?.data?.request_id || submitJson?.request_id;
  if (!submitRes.ok || !requestId) {
    throw new Error(submitJson?.message || `deAPI submit HTTP ${submitRes.status}`);
  }
  for (let i = 0; i < 16; i += 1) {
    await new Promise((r) => setTimeout(r, 1400));
    const stRes = await fetchFn(`https://api.deapi.ai/api/v1/client/request-status/${encodeURIComponent(requestId)}`, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!stRes.ok) continue;
    const stJson = await stRes.json().catch(() => null);
    const resultUrl = stJson?.data?.result_url || stJson?.result_url;
    if (resultUrl && /^https:\/\//i.test(resultUrl)) {
      const imgRes = await fetchFn(resultUrl, { signal: AbortSignal.timeout(15000) });
      if (imgRes.ok) {
        const ct = (imgRes.headers.get('content-type') || 'image/png').split(';')[0].trim();
        const buf = Buffer.from(await imgRes.arrayBuffer());
        if (buf.length > 512) {
          return {
            dataUrl: `data:${ct.startsWith('image/') ? ct : 'image/png'};base64,${buf.toString('base64')}`,
            provider: 'deAPI',
            model: 'Flux1schnell',
            usedReferencePhoto: false,
          };
        }
      }
      break;
    }
    if (stJson?.data?.status === 'failed' || stJson?.status === 'failed') break;
  }
  throw new Error('deAPI generation failed or timed out');
}

export async function generateWithFalImage(
  prompt,
  { fetchFn = fetch, apiKey = '' } = /** @type {any} */ ({}),
) {
  if (!apiKey) throw new Error('FAL_KEY missing');
  const res = await fetchFn('https://fal.run/fal-ai/flux/schnell', {
    method: 'POST',
    headers: {
      Authorization: `Key ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      prompt: String(prompt || '').slice(0, 1000),
      image_size: 'landscape_4_3',
      num_inference_steps: 4,
      num_images: 1,
    }),
    signal: AbortSignal.timeout(25000),
  });
  const data = await res.json().catch(() => null);
  const url = data?.images?.[0]?.url;
  if (!res.ok || !url) throw new Error(data?.detail || `fal.ai HTTP ${res.status}`);
  const imgRes = await fetchFn(url, { signal: AbortSignal.timeout(15000) });
  if (!imgRes.ok) throw new Error(`fal.ai image HTTP ${imgRes.status}`);
  const ct = (imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
  const buf = Buffer.from(await imgRes.arrayBuffer());
  if (buf.length <= 512) throw new Error('fal.ai returned empty image');
  return {
    dataUrl: `data:${ct.startsWith('image/') ? ct : 'image/jpeg'};base64,${buf.toString('base64')}`,
    provider: 'fal.ai',
    model: 'FLUX.1 Schnell',
    usedReferencePhoto: false,
  };
}

export async function generateWithReplicateImage(
  prompt,
  { fetchFn = fetch, apiKey = '' } = /** @type {any} */ ({}),
) {
  if (!apiKey) throw new Error('REPLICATE_API_TOKEN missing');
  const res = await fetchFn('https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Prefer: 'wait=20',
    },
    body: JSON.stringify({
      input: {
        prompt: String(prompt || '').slice(0, 1000),
        aspect_ratio: '4:3',
        output_format: 'jpg',
      },
    }),
    signal: AbortSignal.timeout(25000),
  });
  const data = await res.json().catch(() => null);
  let outputUrl = Array.isArray(data?.output) ? data.output[0] : data?.output;
  if (!outputUrl && data?.urls?.get) {
    for (let i = 0; i < 10; i += 1) {
      await new Promise((r) => setTimeout(r, 1500));
      const poll = await fetchFn(data.urls.get, { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(8000) });
      const pData = await poll.json().catch(() => null);
      if (pData?.status === 'succeeded') {
        outputUrl = Array.isArray(pData.output) ? pData.output[0] : pData.output;
        break;
      }
      if (pData?.status === 'failed' || pData?.status === 'canceled') break;
    }
  }
  if (!outputUrl) throw new Error(data?.detail || `Replicate HTTP ${res.status}`);
  const imgRes = await fetchFn(outputUrl, { signal: AbortSignal.timeout(15000) });
  if (!imgRes.ok) throw new Error(`Replicate image HTTP ${imgRes.status}`);
  const ct = (imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
  const buf = Buffer.from(await imgRes.arrayBuffer());
  if (buf.length <= 512) throw new Error('Replicate returned empty image');
  return {
    dataUrl: `data:${ct.startsWith('image/') ? ct : 'image/jpeg'};base64,${buf.toString('base64')}`,
    provider: 'Replicate',
    model: 'FLUX.1 Schnell',
    usedReferencePhoto: false,
  };
}

export async function generateWithDeepInfraImage(
  prompt,
  { fetchFn = fetch, apiKey = '' } = /** @type {any} */ ({}),
) {
  if (!apiKey) throw new Error('DEEPINFRA_API_KEY missing');
  const res = await fetchFn('https://api.deepinfra.com/v1/inference/black-forest-labs/FLUX-1-schnell', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt: String(prompt || '').slice(0, 1000) }),
    signal: AbortSignal.timeout(22000),
  });
  const data = await res.json().catch(() => null);
  const img = data?.images?.[0];
  if (!res.ok || typeof img !== 'string' || img.length < 64) {
    throw new Error(`DeepInfra HTTP ${res.status}`);
  }
  return {
    dataUrl: img.startsWith('data:image/') ? img : `data:image/jpeg;base64,${img}`,
    provider: 'DeepInfra',
    model: 'FLUX.1 Schnell',
    usedReferencePhoto: false,
  };
}

export async function generateWithModelScopeImage(
  prompt,
  {
    fetchFn = fetch,
    apiKey = '',
    models = ['Qwen/Qwen-Image-2512', 'Qwen/Qwen-Image', 'Tongyi-MAI/Z-Image-Turbo'],
    pollIntervalMs = 1500,
    maxPolls = 14,
    onStage = null,
  } = /** @type {any} */ ({}),
) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) throw new Error('MODELSCOPE_API_KEY missing');
  const cleanPrompt = String(prompt || '').trim().slice(0, 1000);
  if (!cleanPrompt) throw new Error('Empty ModelScope prompt');
  let lastError = new Error('ModelScope unavailable');

  for (const modelId of models) {
    const shortName = modelId.split('/').pop() || modelId;
    if (typeof onStage === 'function') {
      await Promise.resolve(onStage({ provider: 'ModelScope', model: shortName })).catch(() => {});
    }
    try {
      const submitRes = await fetchFn('https://api-inference.modelscope.cn/v1/images/generations', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cleanKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-ModelScope-Async-Mode': 'true',
        },
        body: JSON.stringify({
          model: modelId,
          prompt: cleanPrompt,
        }),
        signal: AbortSignal.timeout(14000),
      });
      if (!submitRes.ok) {
        lastError = new Error(`ModelScope (${shortName}) HTTP ${submitRes.status}`);
        if (submitRes.status === 401 || submitRes.status === 403) break;
        continue;
      }
      const submitted = await submitRes.json().catch(() => null);
      let imageUrl = submitted?.images?.[0]?.url || submitted?.data?.[0]?.url || '';
      if (!imageUrl) {
        const taskId = submitted?.task_id;
        if (!taskId) {
          lastError = new Error(`ModelScope (${shortName}) missing task_id`);
          continue;
        }
        for (let i = 0; i < maxPolls; i += 1) {
          await new Promise((r) => setTimeout(r, pollIntervalMs));
          const pollRes = await fetchFn(
            `https://api-inference.modelscope.cn/v1/tasks/${encodeURIComponent(taskId)}`,
            {
              headers: {
                Authorization: `Bearer ${cleanKey}`,
                Accept: 'application/json',
                'X-ModelScope-Task-Type': 'image_generation',
              },
              signal: AbortSignal.timeout(10000),
            },
          );
          if (!pollRes.ok) continue;
          const pollData = await pollRes.json().catch(() => null);
          const status = String(pollData?.task_status || '').toUpperCase();
          if (status === 'SUCCEED') {
            imageUrl = pollData?.output_images?.[0] || pollData?.outputs?.output_images?.[0] || '';
            break;
          }
          if (status === 'FAILED' || status === 'CANCELED' || status === 'UNKNOWN') {
            lastError = new Error(`ModelScope (${shortName}) ${status}`);
            break;
          }
        }
      }
      if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) continue;
      const imgRes = await fetchFn(imageUrl, { signal: AbortSignal.timeout(16000) });
      if (!imgRes.ok) {
        lastError = new Error(`ModelScope image HTTP ${imgRes.status}`);
        continue;
      }
      const ct = (imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length > 512) {
        return {
          dataUrl: `data:${ct.startsWith('image/') ? ct : 'image/jpeg'};base64,${buf.toString('base64')}`,
          provider: 'ModelScope',
          model: shortName,
          usedReferencePhoto: false,
        };
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError;
}

export async function generateWithSiliconFlowImage(
  prompt,
  { fetchFn = fetch, apiKey = '', model = 'Kwai-Kolors/Kolors', onStage = null } = /** @type {any} */ ({}),
) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) throw new Error('SILICONFLOW_API_KEY missing');
  const cleanPrompt = String(prompt || '').trim().slice(0, 1000);
  if (!cleanPrompt) throw new Error('Empty SiliconFlow prompt');
  const shortName = model.split('/').pop() || model;
  if (typeof onStage === 'function') {
    await Promise.resolve(onStage({ provider: 'SiliconFlow', model: shortName })).catch(() => {});
  }
  let lastError = new Error('SiliconFlow unavailable');
  for (const host of ['https://api.siliconflow.com', 'https://api.siliconflow.cn']) {
    try {
      const res = await fetchFn(`${host}/v1/images/generations`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cleanKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          model,
          prompt: cleanPrompt,
          image_size: '1024x768',
          batch_size: 1,
          num_inference_steps: 20,
        }),
        signal: AbortSignal.timeout(24000),
      });
      if (!res.ok) {
        lastError = new Error(`SiliconFlow HTTP ${res.status}`);
        if (res.status === 401) continue;
        if (res.status === 403 || res.status === 429) break;
        continue;
      }
      const data = await res.json().catch(() => null);
      const url = data?.images?.[0]?.url || data?.data?.[0]?.url;
      if (!url || !/^https?:\/\//i.test(url)) {
        lastError = new Error('SiliconFlow empty image url');
        continue;
      }
      const imgRes = await fetchFn(url, { signal: AbortSignal.timeout(15000) });
      if (!imgRes.ok) {
        lastError = new Error(`SiliconFlow image HTTP ${imgRes.status}`);
        continue;
      }
      const ct = (imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length > 512) {
        return {
          dataUrl: `data:${ct.startsWith('image/') ? ct : 'image/jpeg'};base64,${buf.toString('base64')}`,
          provider: 'SiliconFlow',
          model: shortName,
          usedReferencePhoto: false,
        };
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError;
}

export async function generateWithPollinationsImage(
  prompt,
  { fetchFn = fetch, randomFn = Math.random, width = 1024, height = 768, models = ['turbo', 'flux', 'sana'], onStage = null } = /** @type {any} */ ({}),
) {
  const cleanPrompt = String(prompt || '').trim().slice(0, 800);
  if (!cleanPrompt) throw new Error('Empty Pollinations prompt');
  let lastError = new Error('Pollinations unavailable');
  for (const model of models) {
    if (typeof onStage === 'function') {
      await Promise.resolve(onStage({ provider: 'Pollinations', model })).catch(() => {});
    }
    try {
      const seed = Math.floor(randomFn() * 1e9);
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?model=${encodeURIComponent(model)}&width=${width}&height=${height}&nologo=true&enhance=true&seed=${seed}`;
      const res = await fetchFn(url, {
        headers: { Accept: 'image/*', 'User-Agent': 'BelarusTravelGuideBot/1.0' },
        signal: AbortSignal.timeout(25000),
      });
      const ct = (res.headers.get('content-type') || '').split(';')[0].trim();
      if (res.ok && ct.startsWith('image/')) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 512) {
          return {
            dataUrl: `data:${ct};base64,${buf.toString('base64')}`,
            provider: 'Pollinations',
            model,
            usedReferencePhoto: false,
          };
        }
      }
      lastError = new Error(`Pollinations (${model}) HTTP ${res.status}`);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError;
}

export async function askHfChatSpaces(
  systemPrompt,
  userPrompt,
  {
    fetchFn = fetch,
    hfApiKey = '',
    maxTokens = 240,
    temperature = 0.45,
    spaces = HF_CHAT_SPACES,
    timeoutMs = 15000,
  } = /** @type {any} */ ({}),
) {
  const authVariants = hfApiKey ? [{}, { Authorization: `Bearer ${hfApiKey}` }] : [{}];
  let lastError = new Error('No HF chat spaces available');

  for (const space of spaces) {
    for (const authHeaders of authVariants) {
      try {
        const postRes = await fetchFn(`${space.host}/gradio_api/call${space.endpoint}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...authHeaders,
          },
          body: JSON.stringify({ data: space.buildData(systemPrompt, userPrompt, maxTokens, temperature) }),
          signal: AbortSignal.timeout(8000),
        });
        if (!postRes.ok) {
          lastError = new Error(`${space.id} chat HTTP ${postRes.status}`);
          if (postRes.status === 401 || postRes.status === 403 || postRes.status === 429) continue;
          break;
        }
        const postJson = await postRes.json().catch(() => null);
        const eventId = postJson?.event_id;
        if (!eventId) break;

        const sseRes = await fetchFn(`${space.host}/gradio_api/call${space.endpoint}/${encodeURIComponent(eventId)}`, {
          headers: { Accept: 'text/event-stream', ...authHeaders },
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!sseRes.ok) {
          lastError = new Error(`${space.id} chat SSE HTTP ${sseRes.status}`);
          continue;
        }
        const events = parseGradioSseEvents(await sseRes.text());
        const errEv = events.find((ev) => ev.event === 'error');
        if (errEv) {
          lastError = new Error(`${space.id}: ${JSON.stringify(errEv.data)}`);
          continue;
        }
        const completeEv =
          [...events].reverse().find((ev) => ev.event === 'complete') ||
          [...events].reverse().find((ev) => ev.event === 'generating');
        if (!completeEv) break;
        const rawText = space.extractText(completeEv.data);
        const cleaned = stripModelThought(rawText);
        if (cleaned) {
          return { text: cleaned, provider: `Hugging Face · ${space.label}` };
        }
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
      }
    }
  }

  throw lastError;
}

export async function generateWithAiHordeImage(
  prompt,
  {
    fetchFn = fetch,
    clientAgent = 'BelarusTravelGuide:1.0:bot',
    referenceImageUrl = '',
    refBase64 = '',
    denoisingStrength = 0.42,
    lightweightMode = false,
    onStage = null,
  } = /** @type {any} */ ({}),
) {
  const cleanPrompt = String(prompt || '').trim().slice(0, 800);
  let sourceImageB64 = String(refBase64 || '').replace(/^data:image\/[^;]+;base64,/i, '').trim();
  if (!sourceImageB64 && referenceImageUrl && !lightweightMode) {
    try {
      const refRes = await fetchFn(normalizeReferencePhotoUrl(referenceImageUrl, 512), {
        headers: { Accept: 'image/*', 'User-Agent': 'BelarusTravelGuideBot/1.0' },
        signal: AbortSignal.timeout(6000),
      });
      if (refRes.ok) {
        const refBuf = Buffer.from(await refRes.arrayBuffer());
        if (refBuf.length > 256) sourceImageB64 = refBuf.toString('base64');
      }
    } catch {
      // ignore ref fetch error and allow txt2img
    }
  }
  const hasRef = sourceImageB64.length > 256;
  const attempts = lightweightMode
    ? [{ width: 512, height: 384, steps: 8, cfg_scale: 6.5, sampler_name: 'k_euler_a' }]
    : [
        { width: 512, height: 384, steps: 14, cfg_scale: 7, sampler_name: 'k_euler_a' },
        { width: 512, height: 384, steps: 10, cfg_scale: 7, sampler_name: 'k_euler_a' },
      ];
  const fastModels = [
    'Anything Diffusion',
    'Anima-Turbo-v1.1',
    'Dreamshaper',
    'Deliberate',
    "ICBINP - I Can't Believe It's Not Photography",
    'stable_diffusion',
  ];
  let lastError = new Error('AI Horde image unavailable');

  for (let i = 0; i < attempts.length; i += 1) {
    const params = attempts[i];
    try {
      const submitRes = await fetchFn('https://stablehorde.net/api/v2/generate/async', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          apikey: '0000000000',
          'Client-Agent': clientAgent,
        },
        body: JSON.stringify({
          prompt: cleanPrompt,
          params: {
            ...params,
            n: 1,
            ...(hasRef ? { denoising_strength: denoisingStrength } : {}),
          },
          ...(hasRef ? { source_image: sourceImageB64, source_processing: 'img2img' } : {}),
          ...(i === 0 ? { models: fastModels } : {}),
          nsfw: false,
          censor_nsfw: true,
          trusted_workers: false,
          r2: true,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!submitRes.ok) {
        lastError = new Error(`AI Horde HTTP ${submitRes.status}`);
        continue;
      }
      const queued = await submitRes.json().catch(() => null);
      const taskId = queued?.id;
      if (!taskId) continue;

      if (typeof onStage === 'function') {
        await Promise.resolve(
          onStage({ provider: 'AI Horde', model: hasRef ? 'img2img (по фото)…' : 'очередь GPU…', queuePos: null, waitTime: null }),
        ).catch(() => {});
      }

      for (let attempt = 0; attempt < 22; attempt += 1) {
        await new Promise((r) => setTimeout(r, 2000));
        const statusRes = await fetchFn(`https://stablehorde.net/api/v2/generate/status/${encodeURIComponent(taskId)}`, {
          headers: { Accept: 'application/json', 'Client-Agent': clientAgent },
          signal: AbortSignal.timeout(10000),
        });
        if (!statusRes.ok) continue;
        const statusData = await statusRes.json().catch(() => null);
        if (statusData?.faulted) break;
        if (typeof onStage === 'function' && statusData && !statusData.done) {
          await Promise.resolve(
            onStage({
              provider: 'AI Horde',
              model: statusData.processing ? (hasRef ? 'img2img на GPU…' : 'рисует GPU-воркер…') : 'очередь GPU',
              queuePos: Number.isFinite(Number(statusData.queue_position)) ? Number(statusData.queue_position) : null,
              waitTime: Number.isFinite(Number(statusData.wait_time)) ? Number(statusData.wait_time) : null,
            }),
          ).catch(() => {});
        }
        if (statusData?.done && Array.isArray(statusData?.generations) && statusData.generations[0]?.img) {
          const gen = statusData.generations[0];
          const imgRes = await fetchFn(gen.img, { signal: AbortSignal.timeout(15000) });
          if (imgRes.ok) {
            const ct = (imgRes.headers.get('content-type') || 'image/webp').split(';')[0].trim();
            const buf = Buffer.from(await imgRes.arrayBuffer());
            if (buf.length > 512) {
              const mime = ct.startsWith('image/') ? ct : 'image/webp';
              return {
                dataUrl: `data:${mime};base64,${buf.toString('base64')}`,
                provider: 'AI Horde',
                model: hasRef ? `${gen.model || 'AI Horde'} · img2img` : gen.model || 'AI Horde',
                usedReferencePhoto: hasRef,
              };
            }
          }
          break;
        }
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError;
}

export async function convertAudioToTelegramOgg(audioBytes, inputMime = 'audio/wav') {
  const inputBuf = Buffer.isBuffer(audioBytes) ? audioBytes : Buffer.from(audioBytes || []);
  if (!inputBuf.length) throw new Error('Empty audio bytes');
  if (inputMime.includes('ogg')) {
    return { bytes: inputBuf, mime: 'audio/ogg', filename: 'alice-voice.ogg' };
  }
  const ffmpegBin = fs.existsSync('/usr/bin/ffmpeg') ? '/usr/bin/ffmpeg' : 'ffmpeg';
  return new Promise((resolve) => {
    try {
      const proc = spawn(
        ffmpegBin,
        ['-y', '-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-c:a', 'libopus', '-b:a', '32k', '-ac', '1', '-ar', '24000', '-f', 'ogg', 'pipe:1'],
        { stdio: ['pipe', 'pipe', 'pipe'] },
      );
      const chunks = [];
      let settled = false;
      const done = (result) => {
        if (settled) return;
        settled = true;
        clearTimeout(killTimer);
        resolve(result);
      };
      const killTimer = setTimeout(() => {
        try { proc.kill('SIGKILL'); } catch {}
        done({
          bytes: inputBuf,
          mime: inputMime.includes('mpeg') || inputMime.includes('mp3') ? 'audio/mpeg' : 'audio/wav',
          filename: inputMime.includes('mpeg') || inputMime.includes('mp3') ? 'alice-voice.mp3' : 'alice-voice.wav',
        });
      }, 9000);
      killTimer.unref?.();

      proc.stdout.on('data', (c) => chunks.push(c));
      proc.on('error', () => {
        done({
          bytes: inputBuf,
          mime: inputMime.includes('mpeg') || inputMime.includes('mp3') ? 'audio/mpeg' : 'audio/wav',
          filename: inputMime.includes('mpeg') || inputMime.includes('mp3') ? 'alice-voice.mp3' : 'alice-voice.wav',
        });
      });
      proc.on('close', (code) => {
        const outBuf = Buffer.concat(chunks);
        if (code === 0 && outBuf.length > 256) {
          done({ bytes: outBuf, mime: 'audio/ogg', filename: 'alice-voice.ogg' });
        } else {
          done({
            bytes: inputBuf,
            mime: inputMime.includes('mpeg') || inputMime.includes('mp3') ? 'audio/mpeg' : 'audio/wav',
            filename: inputMime.includes('mpeg') || inputMime.includes('mp3') ? 'alice-voice.mp3' : 'alice-voice.wav',
          });
        }
      });
      proc.stdin.end(inputBuf);
    } catch {
      resolve({
        bytes: inputBuf,
        mime: inputMime.includes('mpeg') || inputMime.includes('mp3') ? 'audio/mpeg' : 'audio/wav',
        filename: inputMime.includes('mpeg') || inputMime.includes('mp3') ? 'alice-voice.mp3' : 'alice-voice.wav',
      });
    }
  });
}

export async function synthesizeHumanVoiceAudio(
  text,
  { fetchFn = fetch, geminiApiKey = '', workerUrl = DEFAULT_WORKER_URL } = /** @type {any} */ ({}),
) {
  const cleanText = String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1400);
  if (!cleanText) throw new Error('Пустой текст для озвучки');

  // 1. Google Gemini Native Human Voice TTS
  const cleanGemKey = String(geminiApiKey || '').trim();
  if (cleanGemKey) {
    const gemVoices = [
      { model: 'gemini-3.8-flash-lite-tts', voiceName: 'Kore', promptText: `Прочитай тепло, выразительно и естественно на русском языке, как живой гид Алиса:\n${cleanText}` },
      { model: 'gemini-2.5-flash-preview-tts', voiceName: 'Aoede', promptText: `Прочитай естественно и дружелюбно по-русски:\n${cleanText}` },
    ];
    for (const cfg of gemVoices) {
      try {
        const res = await fetchFn(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cleanGemKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: cfg.promptText }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.voiceName } } },
              },
            }),
            signal: AbortSignal.timeout(14000),
          },
        );
        if (!res.ok) continue;
        const data = await res.json().catch(() => null);
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const audioPart = parts.find((p) => p?.inlineData?.data);
        if (audioPart?.inlineData?.data) {
          let bytes = Buffer.from(audioPart.inlineData.data, 'base64');
          let outMime = audioPart.inlineData.mimeType || 'audio/wav';
          if (bytes.length > 256) {
            const isRiff = bytes.subarray(0, 4).toString('ascii') === 'RIFF';
            if (!isRiff && /pcm|l16/i.test(outMime)) {
              const rateMatch = outMime.match(/rate=(\d+)/i);
              const sampleRate = rateMatch ? Math.max(8000, Math.min(48000, Number(rateMatch[1]) || 24000)) : 24000;
              const hdr = Buffer.alloc(44);
              hdr.write('RIFF', 0, 'ascii');
              hdr.writeUInt32LE(36 + bytes.length, 4);
              hdr.write('WAVEfmt ', 8, 'ascii');
              hdr.writeUInt32LE(16, 16);
              hdr.writeUInt16LE(1, 20);
              hdr.writeUInt16LE(1, 22);
              hdr.writeUInt32LE(sampleRate, 24);
              hdr.writeUInt32LE(sampleRate * 2, 28);
              hdr.writeUInt16LE(2, 32);
              hdr.writeUInt16LE(16, 34);
              hdr.write('data', 36, 'ascii');
              hdr.writeUInt32LE(bytes.length, 40);
              bytes = Buffer.concat([hdr, bytes]);
              outMime = 'audio/wav';
            }
            return {
              bytes,
              mimeType: outMime,
              provider: `Gemini Human TTS · ${cfg.voiceName}`,
            };
          }
        }
      } catch {
        // try next Gemini voice
      }
    }
  }

  // 2. Cloudflare Worker Human Voice TTS endpoint (Gemini Native -> Chatterbox Alice clone -> Google Cloud)
  if (workerUrl && /^https?:\/\//i.test(workerUrl)) {
    try {
      const wRes = await fetchFn(workerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'audio/*',
          Origin: 'https://alexandrpolish666-netizen.github.io',
        },
        body: JSON.stringify({ mode: 'tts', text: cleanText }),
        signal: AbortSignal.timeout(18000),
      });
      const ct = (wRes.headers?.get?.('content-type') || '').split(';')[0].trim().toLowerCase();
      if (wRes.ok && ct.startsWith('audio/')) {
        const bytes = Buffer.from(await wRes.arrayBuffer());
        if (bytes.length > 256) {
          return {
            bytes,
            mimeType: ct,
            provider: wRes.headers?.get?.('x-voice-provider') || 'Cloud Human TTS',
          };
        }
      }
    } catch {
      // fall through
    }
  }

  // 3. Free Neural Voice Clone via Chatterbox Multilingual Space (Alice sample voice)
  try {
    const cbHost = 'https://resembleai-chatterbox-multilingual-tts.hf.space';
    const refRes = await fetchFn('https://alexandrpolish666-netizen.github.io/belarus-travel-site/audio/alisa-welcome.mp3', {
      signal: AbortSignal.timeout(5000),
    });
    if (refRes.ok) {
      const refBuf = Buffer.from(await refRes.arrayBuffer());
      const fd = new FormData();
      fd.append('files', new Blob([refBuf], { type: 'audio/mpeg' }), 'alisa.mp3');
      const upRes = await fetchFn(`${cbHost}/gradio_api/upload`, {
        method: 'POST',
        body: fd,
        signal: AbortSignal.timeout(6000),
      });
      const upPaths = upRes.ok ? await upRes.json().catch(() => null) : null;
      if (Array.isArray(upPaths) && upPaths[0]) {
        const audioRef = {
          path: upPaths[0],
          url: `${cbHost}/gradio_api/file=${String(upPaths[0]).replace(/^\/+/, '')}`,
          orig_name: 'alisa.mp3',
          mime_type: 'audio/mpeg',
          meta: { _type: 'gradio.FileData' },
        };
        const postRes = await fetchFn(`${cbHost}/gradio_api/call/generate_tts_audio`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ data: [cleanText.slice(0, 420), 'ru', audioRef, 0.45, 0.75, 0, 0.5] }),
          signal: AbortSignal.timeout(6000),
        });
        const postJson = postRes.ok ? await postRes.json().catch(() => null) : null;
        if (postJson?.event_id) {
          const sseRes = await fetchFn(`${cbHost}/gradio_api/call/generate_tts_audio/${encodeURIComponent(postJson.event_id)}`, {
            headers: { Accept: 'text/event-stream' },
            signal: AbortSignal.timeout(16000),
          });
          if (sseRes.ok) {
            const events = parseGradioSseEvents(await sseRes.text());
            const completeEv = [...events].reverse().find((ev) => ev.event === 'complete');
            const outObj = Array.isArray(completeEv?.data) ? completeEv.data[0] : completeEv?.data;
            const outUrl =
              outObj?.url ||
              (outObj?.path ? `${cbHost}/gradio_api/file=${String(outObj.path).replace(/^\/+/, '')}` : '');
            if (outUrl) {
              const wavRes = await fetchFn(outUrl, { signal: AbortSignal.timeout(9000) });
              if (wavRes.ok) {
                const wavBuf = Buffer.from(await wavRes.arrayBuffer());
                if (wavBuf.length > 512) {
                  return { bytes: wavBuf, mimeType: 'audio/wav', provider: 'Chatterbox Neural Voice' };
                }
              }
            }
          }
        }
      }
    }
  } catch {
    // fall through
  }

  // 4. Reliable chunked Russian Cloud MP3 fallback
  const words = cleanText.split(/\s+/);
  const chunks = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > 175 && cur) {
      chunks.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) chunks.push(cur);

  const mp3Parts = [];
  for (const part of chunks.slice(0, 8)) {
    const tRes = await fetchFn(
      `https://translate.google.com/translate_tts?ie=UTF-8&tl=ru&client=tw-ob&q=${encodeURIComponent(part)}`,
      { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'audio/mpeg,audio/*' }, signal: AbortSignal.timeout(6000) },
    );
    if (tRes.ok) {
      const partBuf = Buffer.from(await tRes.arrayBuffer());
      if (partBuf.length > 128) mp3Parts.push(partBuf);
    }
  }
  if (mp3Parts.length) {
    return {
      bytes: Buffer.concat(mp3Parts),
      mimeType: 'audio/mpeg',
      provider: 'Cloud Russian TTS',
    };
  }
  throw new Error('Голосовой синтез временно недоступен');
}

export async function askAiHordeText(
  systemPrompt,
  userPrompt,
  {
    fetchFn = fetch,
    clientAgent = 'BelarusTravelGuide:1.0:bot',
    maxLength = 220,
    temperature = 0.45,
  } = /** @type {any} */ ({}),
) {
  const hordePrompt =
    `<|im_start|>system\n${systemPrompt}<|im_end|>\n` +
    `<|im_start|>user\n${userPrompt}<|im_end|>\n<|im_start|>assistant\n`;

  const modelBatches = [
    ['koboldcpp/gemma-4-31B-it-heretic', 'Qwen/Qwen3.8-Flash-Next', 'Qwen/Qwen4-35B-A3B', 'aphrodite/TheDrummer/Skyfall-31B-v4.2'],
    null,
  ];

  for (const models of modelBatches) {
    try {
      const submitRes = await fetchFn('https://stablehorde.net/api/v2/generate/text/async', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          apikey: '0000000000',
          'Client-Agent': clientAgent,
        },
        body: JSON.stringify({
          prompt: hordePrompt,
          ...(models ? { models } : {}),
          params: { max_context_length: 2048, max_length: maxLength, temperature },
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!submitRes.ok) continue;
      const queued = await submitRes.json().catch(() => null);
      if (!queued?.id) continue;

      for (let attempt = 0; attempt < 12; attempt += 1) {
        await new Promise((r) => setTimeout(r, 1500));
        const statusRes = await fetchFn(
          `https://stablehorde.net/api/v2/generate/text/status/${encodeURIComponent(queued.id)}`,
          { headers: { Accept: 'application/json', 'Client-Agent': clientAgent }, signal: AbortSignal.timeout(8000) },
        );
        if (!statusRes.ok) continue;
        const statusData = await statusRes.json().catch(() => null);
        if (statusData?.faulted) break;
        const rawReply = statusData?.generations?.[0]?.text;
        if (statusData?.done && typeof rawReply === 'string') {
          const cleaned = stripModelThought(rawReply);
          if (cleaned) return { text: cleaned, provider: 'AI Horde' };
          break;
        }
      }
    } catch {
      // try next batch
    }
  }
  throw new Error('AI Horde text unavailable');
}

// --- Stateful Bot Engine (injectable tgApi + AI worker + weather for tests and runtime) ---

/**
 * @param {{
 *   tgApi: (method: string, body?: any) => Promise<any>;
 *   miniAppUrl?: string;
 *   workerUrl?: string;
 *   persistPath?: string | null;
 *   askAi?: ((prompt: string) => Promise<string>) | null;
 *   drawAi?: ((prompt: string) => Promise<string>) | null;
 *   fetchWeather?: ((lat: number, lon: number) => Promise<{ tempC: number; code: number; windKmh: number }>) | null;
 *   fetchPhoto?: ((url: string) => Promise<{ bytes: Buffer; mime: string }>) | null;
 *   fetchAudio?: ((url: string) => Promise<{ bytes: Buffer; mime: string }>) | null;
 *   fetchTelegramFile?: ((fileId: string) => Promise<{ bytes: Buffer; mimeType?: string } | null>) | null;
 *   transcribeVoice?: ((bytes: Buffer, mimeType?: string) => Promise<string>) | null;
 *   botToken?: string;
 *   nvidiaApiKey?: string;
 *   hfApiKey?: string;
 *   hfApiKeys?: string[];
 *   hfImageModel?: string;
 *   puterToken?: string;
 *   puterTokens?: string[];
 *   zhipuApiKey?: string;
 *   g4fApiUrl?: string;
 *   g4fApiKey?: string;
 *   geminiApiKey?: string;
 *   geminiImageModel?: string;
 *   togetherApiKey?: string;
 *   deapiApiKey?: string;
 *   falKey?: string;
 *   replicateToken?: string;
 *   deepinfraKey?: string;
 *   modelscopeApiKey?: string;
 *   siliconflowApiKey?: string;
 *   externalUrl?: string;
 *   botUsername?: string;
 *   authSecret?: string;
 *   requireUserPuter?: boolean;
 *   searchKnowledge?: ((query: string) => Promise<{ summary: string; photoUrl: string | null; sourceTitle: string } | null>) | null;
 *   enableLiveSearch?: boolean;
 *   fetchFn?: typeof fetch;
 *   randomFn?: () => number;
 * }} options
 */
export function createBotEngine({
  tgApi,
  miniAppUrl = DEFAULT_MINI_APP_URL,
  workerUrl = DEFAULT_WORKER_URL,
  persistPath = null,
  askAi = null,
  drawAi = null,
  fetchWeather = null,
  fetchPhoto = null,
  fetchAudio = null,
  fetchTelegramFile = null,
  transcribeVoice = null,
  botToken = '',
  nvidiaApiKey = '',
  hfApiKey = '',
  hfApiKeys = [],
  hfImageModel = 'black-forest-labs/FLUX.2-dev',
  puterToken = '',
  puterTokens = [],
  zhipuApiKey = '',
  g4fApiUrl = '',
  g4fApiKey = '',
  geminiApiKey = '',
  geminiImageModel = 'gemini-3.1-flash-lite-image',
  togetherApiKey = '',
  deapiApiKey = '',
  falKey = '',
  replicateToken = '',
  deepinfraKey = '',
  modelscopeApiKey = '',
  siliconflowApiKey = '',
  externalUrl = '',
  botUsername = DEFAULT_BOT_USERNAME,
  authSecret = '',
  requireUserPuter = true,
  searchKnowledge = null,
  fetchFn = fetch,
  enableLiveSearch = fetchFn === fetch,
  randomFn = Math.random,
} = /** @type {any} */ ({})) {
  const hfTokenPool = createHfTokenPool([
    ...(Array.isArray(hfApiKeys) ? hfApiKeys : parseHfTokensPool(hfApiKeys)),
    ...(hfApiKey ? parseHfTokensPool(hfApiKey) : []),
  ]);
  const puterTokenPool = createHfTokenPool([
    ...(Array.isArray(puterTokens) ? puterTokens : parsePuterTokensPool(puterTokens)),
    ...(puterToken ? parsePuterTokensPool(puterToken) : []),
  ]);
  const primaryHfKey = hfApiKey || hfTokenPool.tokens[0] || '';
  const normalizedUrl = normalizeMiniAppUrl(miniAppUrl);
  let resolvedBotUsername = String(botUsername || '').replace(/^@/, '').trim();
  const normalizedExternalUrl = /^https?:\/\//i.test(String(externalUrl || '').trim())
    ? String(externalUrl || '').trim().replace(/\/+$/, '')
    : '';
  const hmacSecretKey = crypto
    .createHash('sha256')
    .update(`belarus-puter-link:${String(authSecret || '') || crypto.randomBytes(32).toString('hex')}`)
    .digest();
  const users = new Map();
  const photoFileIdCache = new Map();
  const audioFileIdCache = new Map();
  const inFlightMedia = new Map();
  const inFlightWeather = new Map();
  const weatherCache = new Map();
  const urlBlockedKeys = new Set();
  const activeDrawUsers = new Set();
  const pendingVoiceReplies = new Map();
  let voiceReplySeq = 0;
  const MAX_VOICE_REPLIES = 200;
  const MAX_CACHED_USERS = 25000;
  const WEATHER_CACHE_TTL_MS = 5 * 60 * 1000;
  let saveTimer = null;
  let maxSaveTimer = null;

  if (persistPath && fs.existsSync(persistPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(persistPath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (v && typeof v === 'object') users.set(String(k), v);
        }
      }
    } catch {
      // Ignore corrupt cache file and start clean
    }
  }

  function saveStateNow() {
    clearTimeout(saveTimer);
    clearTimeout(maxSaveTimer);
    saveTimer = null;
    maxSaveTimer = null;
    if (!persistPath) return;
    try {
      fs.mkdirSync(path.dirname(persistPath), { recursive: true });
      const spacing = users.size > 100 ? undefined : 2;
      const json = JSON.stringify(Object.fromEntries(users), null, spacing);
      const tmpPath = `${persistPath}.tmp`;
      fs.writeFileSync(tmpPath, json, 'utf8');
      fs.renameSync(tmpPath, persistPath);
    } catch {
      // Non-fatal persistence error
    }
  }

  function scheduleSave() {
    if (!persistPath) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveStateNow, 300);
    saveTimer.unref?.();
    if (!maxSaveTimer) {
      maxSaveTimer = setTimeout(saveStateNow, 3000);
      maxSaveTimer.unref?.();
    }
  }

  function getUserState(userId, firstName = 'путешественник') {
    const key = String(userId);
    let state = users.get(key);
    if (!state) {
      if (users.size >= MAX_CACHED_USERS) {
        const oldestKey = users.keys().next().value;
        if (oldestKey !== undefined) users.delete(oldestKey);
      }
      state = {
        name: firstName,
        favorites: [],
        quizScore: 0,
        quizAnswered: 0,
        quizCorrect: 0,
        quizStreak: 0,
        activeQuizId: null,
        quizAskedIds: [],
        chatMode: 'alice', // 'alice' | 'bison' | 'draw' | 'search'
        drawStyle: 'golden',
        drawEngine: 'auto', // 'auto' | 'cf' | 'weak_free' | 'nano' | 'eco'
        cfWorkerUrl: '',
        cfWorkerUrls: [],
        cfCooldowns: {}, // { [url]: timestamp }
        puterCooldownUntil: 0,
        cfRecoverPending: false,
        awaitingCfUrl: false,
        lastChatId: null,
        notifiedCreatures: [],
        viewedPlaces: [],
        verifiedPlaces: [],
        activeCreatureId: 'stonewatch',
        lastLocation: null,
        chatHistory: [],
        puterAuthToken: '',
        puterUsername: '',
        puterConnectedAt: null,
        puterSkipUntil: 0,
        pendingDraw: null,
        puterGateMsgId: null,
        detailBingo: {},
        activeAccessory: '',
        activeMood: '',
        eventReminders: true,
        notifiedEventKeys: [],
        pendingBingoTarget: null,
        pendingVisitTarget: null,
        favSync: {},
        favClearAt: 0,
        reviews: [],
        routePlan: null,
        nameUpdatedAt: 0,
        linkedSyncKeys: [],
        lastCloudPullAt: 0,
        syncUpdatedAt: 0,
      };
      users.set(key, state);
    } else {
      // Refresh LRU insertion order
      users.delete(key);
      users.set(key, state);
      if (firstName && firstName !== 'путешественник' && !state.nameUpdatedAt) state.name = firstName;
      if (!Array.isArray(state.favorites)) state.favorites = [];
      if (!Array.isArray(state.viewedPlaces)) state.viewedPlaces = [];
      if (!Array.isArray(state.verifiedPlaces)) state.verifiedPlaces = [];
      if (typeof state.activeCreatureId !== 'string' || !CREATURES[state.activeCreatureId]) state.activeCreatureId = 'stonewatch';
      if (!Array.isArray(state.quizAskedIds)) state.quizAskedIds = [];
      if (!Array.isArray(state.chatHistory)) state.chatHistory = [];
      if (!state.drawStyle) state.drawStyle = 'golden';
      if (!['auto', 'cf', 'weak_free', 'nano', 'eco'].includes(state.drawEngine)) state.drawEngine = 'auto';
      if (typeof state.cfWorkerUrl !== 'string') state.cfWorkerUrl = '';
      if (!Array.isArray(state.cfWorkerUrls)) state.cfWorkerUrls = state.cfWorkerUrl ? [state.cfWorkerUrl] : [];
      if (!state.cfCooldowns || typeof state.cfCooldowns !== 'object') state.cfCooldowns = {};
      if (typeof state.puterCooldownUntil !== 'number') state.puterCooldownUntil = 0;
      if (typeof state.cfRecoverPending !== 'boolean') state.cfRecoverPending = false;
      if (typeof state.awaitingCfUrl !== 'boolean') state.awaitingCfUrl = false;
      if (!Array.isArray(state.notifiedCreatures)) state.notifiedCreatures = [];
      if (state.lastLocation === undefined) state.lastLocation = null;
      if (typeof state.puterAuthToken !== 'string') state.puterAuthToken = '';
      if (typeof state.puterUsername !== 'string') state.puterUsername = '';
      if (state.puterConnectedAt === undefined) state.puterConnectedAt = null;
      if (typeof state.puterSkipUntil !== 'number') state.puterSkipUntil = 0;
      if (state.pendingDraw === undefined) state.pendingDraw = null;
      if (state.puterGateMsgId === undefined) state.puterGateMsgId = null;
      if (!state.detailBingo || typeof state.detailBingo !== 'object' || Array.isArray(state.detailBingo)) state.detailBingo = {};
      if (typeof state.activeAccessory !== 'string') state.activeAccessory = '';
      if (typeof state.activeMood !== 'string') state.activeMood = '';
      if (typeof state.eventReminders !== 'boolean') state.eventReminders = true;
      if (!Array.isArray(state.notifiedEventKeys)) state.notifiedEventKeys = [];
      if (state.pendingBingoTarget === undefined) state.pendingBingoTarget = null;
      if (state.pendingVisitTarget === undefined) state.pendingVisitTarget = null;
      if (!state.favSync || typeof state.favSync !== 'object' || Array.isArray(state.favSync)) state.favSync = {};
      if (typeof state.favClearAt !== 'number' || !Number.isFinite(state.favClearAt)) state.favClearAt = 0;
      for (const pid of state.favorites) {
        if (PLACE_MAP.has(pid) && !state.favSync[pid]) {
          state.favSync[pid] = { on: true, ts: 1 };
        }
      }
      if (!Array.isArray(state.reviews)) state.reviews = [];
      if (state.routePlan === undefined) state.routePlan = null;
      if (typeof state.nameUpdatedAt !== 'number') state.nameUpdatedAt = 0;
      if (!Array.isArray(state.linkedSyncKeys)) state.linkedSyncKeys = [];
      if (typeof state.lastCloudPullAt !== 'number') state.lastCloudPullAt = 0;
      if (typeof state.syncUpdatedAt !== 'number') state.syncUpdatedAt = 0;
    }
    return state;
  }

  function isValidPuterToken(token) {
    const clean = String(token || '').trim();
    return clean.length >= 12 && clean.length <= 2048 && !/[\s\r\n]/.test(clean);
  }

  function signPuterLinkPayload(uid, cid, exp) {
    return crypto
      .createHmac('sha256', hmacSecretKey)
      .update(`${String(uid)}:${String(cid)}:${String(exp)}`)
      .digest('hex');
  }

  function verifyPuterLinkPayload(uid, cid, exp, sig) {
    const uidStr = String(uid || '').trim();
    const cidStr = String(cid || '').trim();
    const expStr = String(exp || '').trim();
    const sigStr = String(sig || '').trim().toLowerCase();
    if (!/^-?\d{1,20}$/.test(uidStr) || !/^-?\d{1,20}$/.test(cidStr)) return false;
    const expNum = Number(expStr);
    if (!Number.isFinite(expNum) || expNum < Date.now()) return false;
    if (!/^[a-f0-9]{64}$/.test(sigStr)) return false;
    const expected = signPuterLinkPayload(uidStr, cidStr, expStr);
    try {
      return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sigStr, 'hex'));
    } catch {
      return false;
    }
  }

  function buildPuterConnectUrls(userId, chatId, { forceSwitch = false } = {}) {
    const uid = String(userId);
    const cid = String(chatId);
    const exp = String(Date.now() + 20 * 60 * 1000);
    const sig = signPuterLinkPayload(uid, cid, exp);

    const miniUrl = new URL(normalizedUrl);
    miniUrl.searchParams.set('puter_bot', '1');
    if (forceSwitch) miniUrl.searchParams.set('force', '1');

    let serverConnectUrl = '';
    if (normalizedExternalUrl) {
      const serverUrl = new URL(`${normalizedExternalUrl}/puter-connect`);
      serverUrl.searchParams.set('uid', uid);
      serverUrl.searchParams.set('cid', cid);
      serverUrl.searchParams.set('exp', exp);
      serverUrl.searchParams.set('sig', sig);
      if (forceSwitch) serverUrl.searchParams.set('force', '1');
      serverConnectUrl = serverUrl.toString();

      miniUrl.searchParams.set('uid', uid);
      miniUrl.searchParams.set('cid', cid);
      miniUrl.searchParams.set('exp', exp);
      miniUrl.searchParams.set('sig', sig);
      miniUrl.searchParams.set('api', normalizedExternalUrl);
    }

    return {
      serverConnectUrl,
      miniAppConnectUrl: miniUrl.toString(),
      exp,
      sig,
    };
  }

  function getUnlockedCreatures(st) {
    const unlocked = new Set(['stonewatch']);
    for (const id of st?.verifiedPlaces || []) {
      const p = PLACE_MAP.get(id);
      if (p?.creature) unlocked.add(p.creature);
    }
    return unlocked;
  }

  function getTotalPoints(st) {
    const verifiedBonus = (st.verifiedPlaces || []).length * 25;
    const bingoBonus = countDetailBingo(st) * 15;
    return st.quizScore + st.viewedPlaces.length * 10 + st.favorites.length * 15 + verifiedBonus + bingoBonus;
  }

  function getStateSyncCode(st) {
    const unlockedPlaces = [...new Set(st?.verifiedPlaces || [])];
    return encodeSiteBotSyncCode({
      visited: unlockedPlaces,
      favorites: st.favorites || [],
      activeCreatureId: st.activeCreatureId || 'stonewatch',
    });
  }

  function linkUserSyncKey(st, rawKey) {
    const clean = normalizeSyncRoomKey(rawKey);
    if (!clean) return '';
    if (!Array.isArray(st.linkedSyncKeys)) st.linkedSyncKeys = [];
    if (!st.linkedSyncKeys.includes(clean)) {
      st.linkedSyncKeys = [clean, ...st.linkedSyncKeys].slice(0, 5);
      scheduleSave();
    }
    return clean;
  }

  function getUserSyncKeys(userId, st) {
    const cleanUid = String(userId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const primary = cleanUid ? `tg_${cleanUid}` : '';
    const extra = Array.isArray(st?.linkedSyncKeys) ? st.linkedSyncKeys.filter((k) => normalizeSyncRoomKey(k)) : [];
    return [...new Set([primary, ...extra].filter((k) => k && k.length >= 4))];
  }

  function buildSyncedMiniAppUrl(st, userId, chatId = userId, { section = '', placeId = '' } = {}) {
    const base = placeId
      ? buildPlaceMiniAppUrl(normalizedUrl, placeId)
      : section
        ? buildSectionMiniAppUrl(normalizedUrl, section)
        : normalizedUrl;
    const url = new URL(base);
    if (st) url.searchParams.set('sync', getStateSyncCode(st));
    if (resolvedBotUsername) url.searchParams.set('bot', resolvedBotUsername);
    if (userId !== undefined && userId !== null && /^-?\d+$/.test(String(userId))) {
      url.searchParams.set('tg_uid', String(userId));
    }
    if (st?.linkedSyncKeys?.length) {
      url.searchParams.set('room', st.linkedSyncKeys[0]);
    }
    if (normalizedExternalUrl && userId !== undefined && userId !== null) {
      const uid = String(userId);
      const cid = String(chatId ?? userId);
      const exp = String(Date.now() + 24 * 60 * 60 * 1000);
      const sig = signPuterLinkPayload(uid, cid, exp);
      url.searchParams.set('uid', uid);
      url.searchParams.set('cid', cid);
      url.searchParams.set('exp', exp);
      url.searchParams.set('sig', sig);
      url.searchParams.set('api', normalizedExternalUrl);
    }
    return url.toString();
  }

  async function syncWithCloudWorker(userId, st, { pullOnly = false, pushOnly = false } = {}) {
    if (!workerUrl || !enableLiveSearch || !userId) return;
    const keys = getUserSyncKeys(userId, st);
    if (!keys.length) return;
    try {
      let dataChangedOnPull = false;
      if (!pushOnly) {
        const beforeSnapshot = JSON.stringify({ ...buildUserSyncPayload(st), updatedAt: 0 });
        const pulledStates = await Promise.all(
          keys.map(async (syncKey) => {
            try {
              const pullRes = await fetchFn(workerUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Origin: 'https://alexandrpolish666-netizen.github.io' },
                body: JSON.stringify({ mode: 'sync-pull', syncKey }),
                signal: AbortSignal.timeout(2200),
              });
              if (!pullRes.ok) return null;
              const pulled = await pullRes.json().catch(() => null);
              return pulled?.found && pulled.state ? pulled.state : null;
            } catch {
              return null;
            }
          }),
        );
        let mergedAny = false;
        for (const remoteState of pulledStates) {
          if (remoteState) {
            mergeBotSyncState(st, remoteState);
            mergedAny = true;
          }
        }
        st.lastCloudPullAt = Date.now();
        if (mergedAny) {
          const afterSnapshot = JSON.stringify({ ...buildUserSyncPayload(st), updatedAt: 0 });
          dataChangedOnPull = afterSnapshot !== beforeSnapshot;
          scheduleSave();
        }
      }

      if (!pullOnly || (dataChangedOnPull && keys.length > 1)) {
        const payload = buildUserSyncPayload(st);
        await Promise.all(
          keys.map((syncKey) =>
            fetchFn(workerUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Origin: 'https://alexandrpolish666-netizen.github.io' },
              body: JSON.stringify({
                mode: 'sync-push',
                syncKey,
                payload,
              }),
              signal: AbortSignal.timeout(2500),
            }).catch(() => {}),
          ),
        );
      }
    } catch {
      // Non-fatal Worker sync fallback
    }
  }

  async function refreshUserSyncIfStale(userId, st, { force = false } = {}) {
    if (!workerUrl || !enableLiveSearch || !userId || !st) return;
    const age = Date.now() - (Number(st.lastCloudPullAt) || 0);
    if (!force && age < 2500) return;
    await syncWithCloudWorker(userId, st, { pullOnly: true });
  }

  async function resolveWeather(lat, lon) {
    if (fetchWeather) return fetchWeather(lat, lon);
    const cacheKey = `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
    const now = Date.now();
    const cached = weatherCache.get(cacheKey);
    if (cached && now - cached.ts < WEATHER_CACHE_TTL_MS) {
      return cached.data;
    }
    const pending = inFlightWeather.get(cacheKey);
    if (pending) return pending;

    const reqPromise = fetchOpenMeteoWeather(lat, lon)
      .then((data) => {
        if (weatherCache.size >= 200) {
          const oldest = weatherCache.keys().next().value;
          if (oldest !== undefined) weatherCache.delete(oldest);
        }
        weatherCache.set(cacheKey, { ts: Date.now(), data });
        return data;
      })
      .finally(() => {
        inFlightWeather.delete(cacheKey);
      });
    inFlightWeather.set(cacheKey, reqPromise);
    return reqPromise;
  }

  async function downloadOnce(key, loader) {
    const existing = inFlightMedia.get(key);
    if (existing) return existing;
    const p = Promise.resolve()
      .then(loader)
      .finally(() => {
        inFlightMedia.delete(key);
      });
    inFlightMedia.set(key, p);
    return p;
  }

  async function downloadRemoteBinary(url, fallbackMime) {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'BelarusTravelGuideBot/1.0 (https://alexandrpolish666-netizen.github.io/belarus-travel-site/)',
        Accept: '*/*',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      throw new Error(`Media HTTP ${res.status}`);
    }
    const bytes = Buffer.from(await res.arrayBuffer());
    if (!bytes.length) {
      throw new Error('Empty media response');
    }
    const mime = (res.headers.get('content-type') || fallbackMime).split(';')[0].trim();
    return { bytes, mime };
  }

  async function editOrSend(chatId, editMessageId, payload) {
    if (!editMessageId) {
      return tgApi('sendMessage', payload);
    }
    try {
      return await tgApi('editMessageText', { ...payload, message_id: editMessageId });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || '');
      if (/message is not modified/i.test(msg)) {
        return null;
      }
      return tgApi('sendMessage', payload);
    }
  }

  async function sendResilientPhoto({ chatId, cacheKey, photoUrl, filename = 'place.jpg', caption, replyMarkup }) {
    const warmKey = `photo:${cacheKey}`;
    const sendWithFileId = async (fileId) =>
      tgApi('sendPhoto', {
        chat_id: chatId,
        photo: fileId,
        caption,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
      });

    let cachedId = photoFileIdCache.get(cacheKey);
    if (!cachedId && inFlightMedia.has(`warm:${warmKey}`)) {
      await inFlightMedia.get(`warm:${warmKey}`).catch(() => {});
      cachedId = photoFileIdCache.get(cacheKey);
    }

    if (cachedId) {
      try {
        return await sendWithFileId(cachedId);
      } catch {
        photoFileIdCache.delete(cacheKey);
      }
    }

    const doWarmAndSend = async () => {
      let urlError = null;
      if (!urlBlockedKeys.has(warmKey)) {
        try {
          const res = await tgApi('sendPhoto', {
            chat_id: chatId,
            photo: photoUrl,
            caption,
            parse_mode: 'HTML',
            reply_markup: replyMarkup,
          });
          const fileId = res?.photo?.at(-1)?.file_id;
          if (fileId) photoFileIdCache.set(cacheKey, fileId);
          return res;
        } catch (err) {
          urlError = err;
          urlBlockedKeys.add(warmKey);
        }
      }

      const urlErrMsg = urlError instanceof Error ? urlError.message : String(urlError || '');
      if (fetchPhoto || !/simulated failure/i.test(urlErrMsg)) {
        try {
          const media = await downloadOnce(warmKey, () =>
            fetchPhoto ? fetchPhoto(photoUrl) : downloadRemoteBinary(photoUrl, 'image/jpeg'),
          );
          const ext = media.mime.includes('png') ? 'png' : media.mime.includes('webp') ? 'webp' : 'jpg';
          const form = new FormData();
          form.append('chat_id', String(chatId));
          form.append('caption', caption);
          form.append('parse_mode', 'HTML');
          form.append('reply_markup', JSON.stringify(replyMarkup));
          form.append('photo', new Blob([media.bytes], { type: media.mime }), filename.replace(/\.[a-z0-9]+$/i, `.${ext}`));
          const res = await tgApi('sendPhoto', form);
          const fileId = res?.photo?.at(-1)?.file_id;
          if (fileId) photoFileIdCache.set(cacheKey, fileId);
          return res;
        } catch {
          // Fall through to text card below
        }
      }

      return tgApi('sendMessage', {
        chat_id: chatId,
        text: caption,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
      });
    };

    const warmPromise = doWarmAndSend().finally(() => {
      if (inFlightMedia.get(`warm:${warmKey}`) === warmPromise) {
        inFlightMedia.delete(`warm:${warmKey}`);
      }
    });
    inFlightMedia.set(`warm:${warmKey}`, warmPromise);
    return warmPromise;
  }

  async function sendResilientAudio(chatId, place) {
    const cacheKey = place.id;
    const warmKey = `audio:${cacheKey}`;
    const audioTitle = `${place.name} — рассказ гида`;
    const audioPerformer = 'Алиса · Путеводитель по Беларуси';
    const caption = `🎧 ${place.icon} <b>${escapeHtml(place.name)}</b> (${escapeHtml(place.town)})`;

    const sendWithFileId = async (fileId) =>
      tgApi('sendAudio', {
        chat_id: chatId,
        audio: fileId,
        title: audioTitle,
        performer: audioPerformer,
        caption,
        parse_mode: 'HTML',
      });

    let cachedId = audioFileIdCache.get(cacheKey);
    if (!cachedId && inFlightMedia.has(`warm:${warmKey}`)) {
      await inFlightMedia.get(`warm:${warmKey}`).catch(() => {});
      cachedId = audioFileIdCache.get(cacheKey);
    }

    if (cachedId) {
      try {
        return await sendWithFileId(cachedId);
      } catch {
        audioFileIdCache.delete(cacheKey);
      }
    }

    const doWarmAndSend = async () => {
      const audioUrl = placeAudioUrl(normalizedUrl, place.id);
      let urlError = null;
      if (!urlBlockedKeys.has(warmKey)) {
        try {
          const res = await tgApi('sendAudio', {
            chat_id: chatId,
            audio: audioUrl,
            title: audioTitle,
            performer: audioPerformer,
            caption,
            parse_mode: 'HTML',
          });
          const fileId = res?.audio?.file_id;
          if (fileId) audioFileIdCache.set(cacheKey, fileId);
          return res;
        } catch (err) {
          urlError = err;
          urlBlockedKeys.add(warmKey);
        }
      }

      const urlErrMsg = urlError instanceof Error ? urlError.message : String(urlError || '');
      if (fetchAudio || !/simulated failure/i.test(urlErrMsg)) {
        try {
          const media = await downloadOnce(warmKey, () =>
            fetchAudio ? fetchAudio(audioUrl) : downloadRemoteBinary(audioUrl, 'audio/mpeg'),
          );
          const form = new FormData();
          form.append('chat_id', String(chatId));
          form.append('title', audioTitle);
          form.append('performer', audioPerformer);
          form.append('caption', caption);
          form.append('parse_mode', 'HTML');
          form.append('audio', new Blob([media.bytes], { type: media.mime || 'audio/mpeg' }), `${place.id}.mp3`);
          const res = await tgApi('sendAudio', form);
          const fileId = res?.audio?.file_id;
          if (fileId) audioFileIdCache.set(cacheKey, fileId);
          return res;
        } catch {
          // Fall through to text story fallback below
        }
      }

      return tgApi('sendMessage', {
        chat_id: chatId,
        text: `🎧 <b>${escapeHtml(place.name)}:</b>\n${escapeHtml(place.history)}`,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [[{ text: '🏠 Главное меню', callback_data: 'home' }]],
        },
      });
    };

    const warmPromise = doWarmAndSend().finally(() => {
      if (inFlightMedia.get(`warm:${warmKey}`) === warmPromise) {
        inFlightMedia.delete(`warm:${warmKey}`);
      }
    });
    inFlightMedia.set(`warm:${warmKey}`, warmPromise);
    return warmPromise;
  }

  async function lookupWebKnowledge(query) {
    if (searchKnowledge) {
      return searchKnowledge(query).catch(() => null);
    }
    if (!enableLiveSearch) return null;
    return searchWikipediaAndCommons(query, fetchFn).catch(() => null);
  }

  const lastImageMeta = {
    provider: null,
    model: null,
    nvidiaStatus: nvidiaApiKey ? 'ready' : 'unconfigured',
    usedReferencePhoto: false,
    at: null,
  };

  function isNvidiaAuthBlocked() {
    return lastImageMeta.nvidiaStatus === 401 || lastImageMeta.nvidiaStatus === 403;
  }

  async function fetchImageAsInlinePart(imageUrl) {
    if (!imageUrl || typeof imageUrl !== 'string' || !/^https:\/\//i.test(imageUrl)) return null;
    try {
      const imgRes = await fetchFn(imageUrl, {
        headers: { Accept: 'image/*', 'User-Agent': 'BelarusTravelGuideBot/1.0' },
        signal: AbortSignal.timeout(4500),
      });
      if (!imgRes.ok) return null;
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length < 64 || buf.length > 2.2 * 1024 * 1024) return null;
      const ct = (imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
      return {
        inlineData: {
          mimeType: ct.startsWith('image/') ? ct : 'image/jpeg',
          data: buf.toString('base64'),
        },
      };
    } catch {
      return null;
    }
  }

  async function callGeminiHydrogen(systemPrompt, userParts, { maxOutputTokens = 320, temperature = 0.4 } = {}) {
    if (!geminiApiKey) return '';
    const chatModels = ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
    for (const gModel of chatModels) {
      try {
        const res = await fetchFn(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(gModel)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: 'user', parts: userParts }],
              generationConfig: gModel.startsWith('gemini-4-')
                ? { thinkingConfig: { thinkingLevel: 'LOW' } }
                : { temperature, maxOutputTokens },
            }),
            signal: AbortSignal.timeout(14000),
          },
        );
        if (!res.ok) continue;
        const data = await res.json().catch(() => null);
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const text = parts
          .filter((p) => !p?.thought && typeof p?.text === 'string')
          .map((p) => p.text)
          .join('')
          .trim();
        if (text) return stripModelThought(text);
      } catch {
        // try next Gemini chat model
      }
    }
    return '';
  }

  async function callWorkerChat(prompt) {
    if (askAi) return askAi(prompt);
    const cleanPrompt = String(prompt || '').slice(0, 1400);
    let workerError = null;

    // 0. Primary when GEMINI_API_KEY configured on bot: Gemini 4 Hydrogen
    if (geminiApiKey) {
      const gText = await callGeminiHydrogen(
        'Ты Алиса — дружелюбный юный гид по архитектуре и природе Беларуси. Отвечай по-русски тепло, точно и кратко (2–5 предложений).',
        [{ text: cleanPrompt }],
      );
      if (gText) return gText;
    }

    // 1. Primary fallback: Cloudflare Worker (uses Gemini 4 Hydrogen on CF or Llama fast)
    try {
      const res = await fetchFn(workerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Origin: 'https://alexandrpolish666-netizen.github.io',
        },
        body: JSON.stringify({ mode: 'chat', prompt: cleanPrompt }),
        signal: AbortSignal.timeout(16000),
      });
      const data = await res.json();
      if (!res.ok || typeof data?.text !== 'string' || !data.text.trim()) {
        throw new Error(data?.error || `Worker HTTP ${res.status}`);
      }
      return data.text.trim();
    } catch (err) {
      workerError = err;
    }

    // 2. Backup #1: Hugging Face Inference Router chat completions (no-SMS if HF_TOKEN/HF_TOKENS set)
    const chatHfKey = hfTokenPool.getOrderedTokens()[0] || primaryHfKey;
    if (chatHfKey) {
      try {
        const res = await fetchFn('https://router.huggingface.co/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${chatHfKey}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            model: 'meta-llama/Llama-3.1-8B-Instruct:fastest',
            messages: [
              {
                role: 'system',
                content:
                  'Ты Алиса, дружелюбный юный гид по Беларуси. Отвечай по-русски, кратко и понятно, без выдуманных фактов.',
              },
              { role: 'user', content: cleanPrompt },
            ],
            max_tokens: 280,
            temperature: 0.45,
          }),
          signal: AbortSignal.timeout(14000),
        });
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (res.ok && typeof text === 'string' && text.trim()) {
          return stripModelThought(text);
        }
      } catch {
        // Fall through
      }
    }

    // 3. Backup #2: NVIDIA NIM Llama chat (skip fast if account is 401/403 phone-blocked)
    if (nvidiaApiKey && !isNvidiaAuthBlocked()) {
      try {
        const res = await fetchFn('https://integrate.api.nvidia.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${nvidiaApiKey}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            model: 'meta/llama-3.1-8b-instruct',
            messages: [
              {
                role: 'system',
                content:
                  'Ты Алиса, дружелюбный юный гид по Беларуси. Отвечай по-русски, кратко и понятно, без выдуманных фактов.',
              },
              { role: 'user', content: cleanPrompt },
            ],
            max_tokens: 280,
            temperature: 0.45,
            stream: false,
          }),
          signal: AbortSignal.timeout(14000),
        });
        if (res.status === 401 || res.status === 403) {
          lastImageMeta.nvidiaStatus = res.status;
        }
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (res.ok && typeof text === 'string' && text.trim()) {
          return text.trim();
        }
      } catch {
        // Fall through to free HF Chat Spaces / AI Horde
      }
    }

    // 4. Backup #3: Free Hugging Face Chat Spaces (Gemma 4 31B -> Llama 2 13B -> Llama 2 7B)
    try {
      const hfChat = await askHfChatSpaces(
        'Ты Алиса, дружелюбный юный гид по архитектуре и природе Беларуси. Отвечай по-русски тепло, точно и кратко (2–5 предложений).',
        cleanPrompt,
        { fetchFn, hfApiKey: primaryHfKey },
      );
      if (hfChat?.text) return hfChat.text;
    } catch {
      // Fall through to AI Horde text
    }

    // 5. Backup #4: Zero-key AI Horde text LLM fallback
    try {
      const horde = await askAiHordeText(
        'Ты Алиса, дружелюбный юный гид по архитектуре и природе Беларуси. Отвечай по-русски тепло, точно и понятно (2–4 предложения).',
        cleanPrompt,
        { fetchFn, clientAgent: 'BelarusTravelGuide:1.0:bot' },
      );
      if (horde?.text) return horde.text;
    } catch {
      // Fall through to throw primary error -> localAliceFallback
    }

    throw workerError instanceof Error ? workerError : new Error('All chat providers failed');
  }

  async function callWorkerImageWithMeta(prompt, context = /** @type {any} */ ({})) {
    if (drawAi) {
      const dataUrl = await drawAi(prompt, context);
      return { dataUrl, provider: '', model: '', usedReferencePhoto: false };
    }
    const cleanPrompt = String(prompt || '').slice(0, 1100);
    const lightweightMode = Boolean(context?.lightweightMode);
    const isAsciiEnglish = /[a-zA-Z]{6,}/.test(cleanPrompt) && !/[\u0400-\u04FF]{3,}/.test(cleanPrompt);
    const onStage = typeof context?.onStage === 'function' ? context.onStage : null;
    const emitStage = async (info) => {
      if (onStage) await Promise.resolve(onStage(info)).catch(() => {});
    };
    let lastError = null;

    const runGoogleNanoBanana = async (pctMinBase = 72, pctCapBase = 96) => {
      if (!geminiApiKey) return null;
      await emitStage({
        provider: 'Google Nano Banana',
        model: geminiImageModel || 'gemini-3.1-flash-lite-image',
        pctMin: pctMinBase,
        pctCap: pctCapBase,
        etaMs: 9000,
      });
      const refPart = context?.referenceImageUrl ? await fetchImageAsInlinePart(context.referenceImageUrl) : null;
      const geminiModels = Array.from(
        new Set([
          geminiImageModel || 'gemini-3.1-flash-lite-image',
          'gemini-3.1-flash-lite-image',
          'gemini-nano-banana-2.1',
          'gemini-3-pro-image',
          'gemini-2.5-flash-image',
        ]),
      );
      for (const gModel of geminiModels) {
        try {
          await emitStage({
            provider: 'Google Nano Banana',
            model: gModel,
            pctMin: pctMinBase + 2,
            pctCap: pctCapBase,
            etaMs: 9000,
          });
          const parts = refPart
            ? [refPart, { text: `Use this real reference photo for authentic architectural proportions and details: ${cleanPrompt}` }]
            : [{ text: cleanPrompt }];
          const res = await fetchFn(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(gModel)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({
                contents: [{ parts }],
                generationConfig:
                  gModel === 'gemini-2.5-flash-image'
                    ? { responseModalities: ['IMAGE'] }
                    : { imageConfig: { aspectRatio: '4:3' } },
              }),
              signal: AbortSignal.timeout(35000),
            },
          );
          if (res.ok) {
            const data = await res.json();
            const cParts = data?.candidates?.[0]?.content?.parts || [];
            const imgPart = cParts.find((p) => p?.inlineData?.data);
            if (imgPart?.inlineData?.data) {
              const mime = imgPart.inlineData.mimeType || 'image/png';
              const dataUrl = `data:${mime};base64,${imgPart.inlineData.data}`;
              const usedRef = Boolean(refPart);
              lastImageMeta.provider = 'Nano Banana';
              lastImageMeta.model = gModel;
              lastImageMeta.usedReferencePhoto = usedRef;
              lastImageMeta.at = new Date().toISOString();
              return { dataUrl, provider: 'Nano Banana', model: gModel, usedReferencePhoto: usedRef };
            }
          }
          lastError = new Error(`Nano Banana (${gModel}) HTTP ${res.status}`);
          if (res.status === 401 || res.status === 403 || res.status === 429) break;
        } catch (err) {
          lastError = err;
        }
      }
      return null;
    };

    const runCloudflareWorkerImage = async (pctMinBase = 48, pctCapBase = 92) => {
      const activeWorker = context?.cfWorkerUrl || workerUrl;
      if (!activeWorker || context?.skipCloudflare || context?.drawEngine === 'weak_free') return null;
      try {
        await emitStage({
          provider: 'Cloudflare Workers AI',
          model: lightweightMode
            ? 'Dreamshaper LCM / SanaSprint (лёгкая)'
            : context?.referenceImageUrl
              ? 'FLUX.1 Kontext / FLUX.2 (по фото)'
              : 'FLUX.2 / HF Pool',
          pctMin: pctMinBase,
          pctCap: pctCapBase,
          etaMs: lightweightMode ? 6500 : 11000,
        });
        const res = await fetchFn(activeWorker, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Origin: 'https://alexandrpolish666-netizen.github.io',
          },
          body: JSON.stringify({
            mode: 'image',
            prompt: cleanPrompt,
            rawPrompt: isAsciiEnglish,
            ...(lightweightMode ? { lightweight: true } : {}),
            ...(context?.rawRussian ? { rawRussian: context.rawRussian } : {}),
            ...(context?.factSummary ? { factSummary: context.factSummary } : {}),
            ...(context?.placeId ? { placeId: context.placeId } : {}),
            ...(context?.styleId ? { styleId: context.styleId } : {}),
            ...(!lightweightMode && context?.referenceImageUrl ? { referenceImageUrl: context.referenceImageUrl } : {}),
          }),
          signal: AbortSignal.timeout(34000),
        });
        const data = await res.json().catch(() => ({}));
        const isCfDailyQuota = Boolean(
          data?.dailyLimitReached ||
          data?.errorCode === 'cf_daily_limit' ||
          /daily.*limit|daily.*neurons|neurons.*exhausted|allocation.*exceeded/i.test(String(data?.error || '')),
        );
        if ((res.status === 429 && isCfDailyQuota) || isCfDailyQuota) {
          const cfErr = new Error('CF_DAILY_LIMIT_EXHAUSTED');
          /** @type {any} */ (cfErr).isCfDailyLimit = true;
          /** @type {any} */ (cfErr).workerUrl = activeWorker;
          throw cfErr;
        }
        if (!res.ok || typeof data?.imageUrl !== 'string' || !data.imageUrl.startsWith('data:image/')) {
          throw new Error(`Worker image HTTP ${res.status}${data?.error ? `: ${data.error}` : ''}`);
        }
        const cfModel =
          typeof data?.modelUsed === 'string' && data.modelUsed.trim()
            ? data.modelUsed.split('/').pop()
            : 'Workers AI';
        const cfProvider =
          typeof data?.provider === 'string' && data.provider.trim() ? data.provider.trim() : 'Cloudflare';
        const usedRef = Boolean(data?.usedReferencePhoto || (!lightweightMode && context?.referenceImageUrl && /flux-2|kontext|nano|gemini/i.test(cfModel)));
        lastImageMeta.provider = cfProvider;
        lastImageMeta.model = cfModel;
        lastImageMeta.usedReferencePhoto = usedRef;
        lastImageMeta.at = new Date().toISOString();
        return { dataUrl: data.imageUrl, provider: cfProvider, model: cfModel, usedReferencePhoto: usedRef };
      } catch (err) {
        lastError = err;
        if (err?.message === 'CF_DAILY_LIMIT_EXHAUSTED') {
          throw err;
        }
        return null;
      }
    };

    if (context?.preferNanoBanana && geminiApiKey) {
      const nbPrimary = await runGoogleNanoBanana(28, 92);
      if (nbPrimary?.dataUrl) return nbPrimary;
    }

    // 0-ECO: Ultra-lightweight guest path (no Puter/Cloudflare registration, tiny GPU/step cost, high volume)
    if (lightweightMode) {
      try {
        const ecoHfImg = await generateWithHfFluxCascade(cleanPrompt, {
          fetchFn,
          hfApiKey: primaryHfKey,
          tokenPool: hfTokenPool,
          width: 768,
          height: 576,
          spaces: HF_LIGHTWEIGHT_SPACES,
          timeoutMs: 12000,
          totalBudgetMs: 22000,
          onStage: (info) =>
            emitStage({
              provider: 'Hugging Face (лёгкая)',
              model: info.model,
              pctMin: 28 + Math.min(24, info.index * 5),
              pctCap: 90,
              etaMs: 6500,
            }),
        });
        if (ecoHfImg?.dataUrl) {
          lastImageMeta.provider = ecoHfImg.provider;
          lastImageMeta.model = ecoHfImg.model;
          lastImageMeta.usedReferencePhoto = false;
          lastImageMeta.at = new Date().toISOString();
          return ecoHfImg;
        }
      } catch (err) {
        lastError = err;
      }

      const ecoWorkerImg = await runCloudflareWorkerImage(48, 88);
      if (ecoWorkerImg?.dataUrl) return ecoWorkerImg;

      try {
        const ecoPollImg = await generateWithPollinationsImage(cleanPrompt, {
          fetchFn,
          randomFn,
          width: 768,
          height: 576,
          models: ['turbo', 'flux', 'sana'],
          onStage: (info) =>
            emitStage({ provider: 'Pollinations (лёгкая)', model: info.model, pctMin: 58, pctCap: 92, etaMs: 8500 }),
        });
        if (ecoPollImg?.dataUrl) {
          lastImageMeta.provider = ecoPollImg.provider;
          lastImageMeta.model = ecoPollImg.model;
          lastImageMeta.usedReferencePhoto = false;
          lastImageMeta.at = new Date().toISOString();
          return ecoPollImg;
        }
      } catch (err) {
        lastError = err;
      }

      try {
        const ecoHordeImg = await generateWithAiHordeImage(cleanPrompt, {
          fetchFn,
          clientAgent: 'BelarusTravelGuide:1.0:bot',
          lightweightMode: true,
          onStage: (info) =>
            emitStage({
              provider: 'AI Horde (8 шагов)',
              model: info.queuePos !== null ? `очередь #${info.queuePos}` : info.model,
              pctMin: 68,
              pctCap: 96,
              etaMs: 11000,
            }),
        });
        if (ecoHordeImg?.dataUrl) {
          lastImageMeta.provider = ecoHordeImg.provider;
          lastImageMeta.model = ecoHordeImg.model;
          lastImageMeta.usedReferencePhoto = false;
          lastImageMeta.at = new Date().toISOString();
          return ecoHordeImg;
        }
      } catch (err) {
        lastError = err;
      }

      throw lastError instanceof Error ? lastError : new Error('All lightweight open providers failed');
    }

    // 0. User's personal Puter token first, then optional server PUTER_AUTH_TOKEN(S) pool
    const skipUserPuter = Boolean(context?.skipUserPuter);
    const userPuterToken = !skipUserPuter && isValidPuterToken(context?.userPuterToken)
      ? String(context.userPuterToken).trim()
      : '';
    const candidatePuterTokens = Array.from(
      new Set([
        ...(userPuterToken ? [userPuterToken] : []),
        ...(requireUserPuter && (userPuterToken || skipUserPuter) ? [] : puterTokenPool.tokens),
      ]),
    );
    if (candidatePuterTokens.length) {
      const requestPuterPool = userPuterToken && candidatePuterTokens.length === 1
        ? createHfTokenPool([userPuterToken])
        : puterTokenPool;
      try {
        const puterImg = await generateWithPuterImage(cleanPrompt, {
          fetchFn,
          tokenPool: requestPuterPool,
          width: 768,
          height: 576,
          onStage: (info) =>
            emitStage({
              provider: 'Puter.js',
              model: info.model,
              pctMin: 28 + Math.min(18, info.index * 3),
              pctCap: 88,
              etaMs: 8500,
            }),
        });
        if (puterImg?.dataUrl) {
          if (typeof context?.onPuterSuccess === 'function') context.onPuterSuccess();
          lastImageMeta.provider = puterImg.provider;
          lastImageMeta.model = puterImg.model;
          lastImageMeta.usedReferencePhoto = false;
          lastImageMeta.at = new Date().toISOString();
          return puterImg;
        }
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err || '');
        if (userPuterToken && /401|token_auth_failed|unauthorized|invalid.*token/i.test(errMsg)) {
          const authErr = new Error('PUTER_USER_AUTH_EXPIRED');
          /** @type {any} */ (authErr).code = 'PUTER_USER_AUTH_EXPIRED';
          throw authErr;
        }
        if (userPuterToken && (/** @type {any} */ (err)?.isFunds || /402|insufficient|low balance|funding|limit reached/i.test(errMsg))) {
          if (typeof context?.onPuterFundsExhausted === 'function') context.onPuterFundsExhausted();
          if (requireUserPuter) {
            const fundsErr = new Error('PUTER_USER_FUNDS_EXHAUSTED');
            /** @type {any} */ (fundsErr).code = 'PUTER_USER_FUNDS_EXHAUSTED';
            throw fundsErr;
          }
        }
        lastError = err;
      }
    }

    // 0A. When a real Belarusian / Wikipedia landmark photo exists, prioritize PHOTO-ANCHORED img2img FIRST
    // so real architecture is preserved 1:1 (no fairytale/cartoon castle hallucinations)
    const hasReferencePhoto = Boolean(context?.referenceImageUrl);
    let workerAlreadyTried = false;
    if (hasReferencePhoto && !context?.skipCloudflare && context?.drawEngine !== 'weak_free') {
      try {
        await emitStage({
          provider: 'FLUX.1 Kontext',
          model: 'по эталонному фото',
          pctMin: 30,
          pctCap: 86,
          etaMs: 13000,
        });
        const kontextImg = await generateWithHfKontextImg2Img(cleanPrompt, context.referenceImageUrl, {
          fetchFn,
          hfApiKey: primaryHfKey,
          tokenPool: hfTokenPool,
        });
        if (kontextImg?.dataUrl) {
          lastImageMeta.provider = kontextImg.provider;
          lastImageMeta.model = kontextImg.model;
          lastImageMeta.usedReferencePhoto = true;
          lastImageMeta.at = new Date().toISOString();
          return kontextImg;
        }
      } catch (err) {
        lastError = err;
      }

      workerAlreadyTried = true;
      const workerRefImg = await runCloudflareWorkerImage(38, 88);
      if (workerRefImg?.dataUrl) return workerRefImg;
    }

    // 1. Hugging Face Spaces Pool w/ Token Rotation
    try {
      const hfSpaceImg = await generateWithHfFluxCascade(cleanPrompt, {
        fetchFn,
        hfApiKey: primaryHfKey,
        tokenPool: hfTokenPool,
        width: 1024,
        height: 768,
        onStage: (info) =>
          emitStage({
            provider: 'Hugging Face',
            model: info.model,
            pctMin: 32 + Math.min(24, info.index * 3),
            pctCap: 90,
            etaMs: 14000,
          }),
      });
      if (hfSpaceImg?.dataUrl) {
        lastImageMeta.provider = hfSpaceImg.provider;
        lastImageMeta.model = hfSpaceImg.model;
        lastImageMeta.usedReferencePhoto = false;
        lastImageMeta.at = new Date().toISOString();
        return hfSpaceImg;
      }
    } catch (err) {
      lastError = err;
    }

    // 2. INSTANT RESERVE: Zhipu AI (CogView-3-Flash)
    if (zhipuApiKey) {
      try {
        const zhipuImg = await generateWithZhipuCogView(cleanPrompt, {
          fetchFn,
          apiKey: zhipuApiKey,
          onStage: (info) => emitStage({ provider: info.provider, model: info.model, pctMin: 42, pctCap: 90, etaMs: 5500 }),
        });
        if (zhipuImg?.dataUrl) {
          lastImageMeta.provider = zhipuImg.provider;
          lastImageMeta.model = zhipuImg.model;
          lastImageMeta.usedReferencePhoto = false;
          lastImageMeta.at = new Date().toISOString();
          return zhipuImg;
        }
      } catch (err) {
        lastError = err;
      }
    }

    // 3. OPTIONAL G4F HYBRID (DALL-E 3 + Flux via g4f OpenAI-compatible proxy)
    if (g4fApiUrl) {
      try {
        const g4fImg = await generateWithG4fImage(cleanPrompt, {
          fetchFn,
          apiUrl: g4fApiUrl,
          apiKey: g4fApiKey,
          onStage: (info) => emitStage({ provider: info.provider, model: info.model, pctMin: 46, pctCap: 90, etaMs: 9000 }),
        });
        if (g4fImg?.dataUrl) {
          lastImageMeta.provider = g4fImg.provider;
          lastImageMeta.model = g4fImg.model;
          lastImageMeta.usedReferencePhoto = false;
          lastImageMeta.at = new Date().toISOString();
          return g4fImg;
        }
      } catch (err) {
        lastError = err;
      }
    }

    // 4. Cloudflare Worker (for free-form prompts when not already tried in photo-anchored step 0A)
    if (!workerAlreadyTried) {
      const workerImg = await runCloudflareWorkerImage(48, 92);
      if (workerImg?.dataUrl) return workerImg;
    }

    // 5. Fallback: ModelScope (Qwen/Qwen-Image-2512 -> Qwen/Qwen-Image -> Tongyi-MAI/Z-Image-Turbo)
    if (modelscopeApiKey) {
      try {
        const msImg = await generateWithModelScopeImage(cleanPrompt, {
          fetchFn,
          apiKey: modelscopeApiKey,
          onStage: (info) => emitStage({ provider: info.provider, model: info.model, pctMin: 50, pctCap: 80 }),
        });
        if (msImg?.dataUrl) {
          lastImageMeta.provider = msImg.provider;
          lastImageMeta.model = msImg.model;
          lastImageMeta.usedReferencePhoto = false;
          lastImageMeta.at = new Date().toISOString();
          return msImg;
        }
      } catch (err) {
        lastError = err;
      }
    }

    // 6. Optional Email/GitHub No-SMS API keys
    const routerTokens = hfTokenPool.getOrderedTokens();
    const routerKey = routerTokens[0] || primaryHfKey;
    if (routerKey) {
      const hfModels = Array.from(
        new Set([hfImageModel, 'black-forest-labs/FLUX.2-klein-4B', 'black-forest-labs/FLUX.1-schnell'].filter(Boolean)),
      );
      for (const hModel of hfModels) {
        for (const candidateToken of (routerTokens.length ? routerTokens.slice(0, 4) : [routerKey])) {
          try {
            await emitStage({ provider: 'HF Router', model: hModel.split('/').pop() || hModel, pctMin: 56, pctCap: 82 });
            const steps = /schnell|klein/i.test(hModel) ? 4 : 18;
            const res = await fetchFn(
              `https://router.huggingface.co/hf-inference/models/${hModel}`,
              {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${candidateToken}`,
                  'Content-Type': 'application/json',
                  Accept: 'image/jpeg',
                },
                body: JSON.stringify({
                  inputs: cleanPrompt,
                  parameters: { width: 1024, height: 768, num_inference_steps: steps },
                }),
                signal: AbortSignal.timeout(30000),
              },
            );
            const ct = (res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
            if (res.ok && !ct.includes('application/json')) {
              const buf = Buffer.from(await res.arrayBuffer());
              if (buf.length > 512) {
                const mime = ct.startsWith('image/') ? ct : 'image/jpeg';
                const dataUrl = `data:${mime};base64,${buf.toString('base64')}`;
                const shortHfModel = hModel.split('/').pop() || hModel;
                lastImageMeta.provider = 'Hugging Face';
                lastImageMeta.model = shortHfModel;
                lastImageMeta.usedReferencePhoto = false;
                lastImageMeta.at = new Date().toISOString();
                return { dataUrl, provider: 'Hugging Face', model: shortHfModel, usedReferencePhoto: false };
              }
            }
            if (!res.ok) {
              lastError = new Error(`Hugging Face (${hModel}) HTTP ${res.status}`);
              if (res.status === 401 || res.status === 403 || res.status === 429) {
                hfTokenPool.markCooldown(candidateToken);
                continue;
              }
              break;
            }
          } catch (err) {
            lastError = err;
            break;
          }
        }
      }
    }

    const noSmsKeyProviders = [
      { key: siliconflowApiKey, name: 'SiliconFlow', model: 'Kolors', fn: () => generateWithSiliconFlowImage(cleanPrompt, { fetchFn, apiKey: siliconflowApiKey }) },
      { key: togetherApiKey, name: 'Together AI', model: 'FLUX.1 Schnell', fn: () => generateWithTogetherImage(cleanPrompt, { fetchFn, apiKey: togetherApiKey }) },
      { key: deapiApiKey, name: 'deAPI', model: 'FLUX.1 Schnell', fn: () => generateWithDeApiImage(cleanPrompt, { fetchFn, apiKey: deapiApiKey }) },
      { key: falKey, name: 'fal.ai', model: 'FLUX.1 Schnell', fn: () => generateWithFalImage(cleanPrompt, { fetchFn, apiKey: falKey }) },
      { key: replicateToken, name: 'Replicate', model: 'FLUX.1 Schnell', fn: () => generateWithReplicateImage(cleanPrompt, { fetchFn, apiKey: replicateToken }) },
      { key: deepinfraKey, name: 'DeepInfra', model: 'FLUX.1 Schnell', fn: () => generateWithDeepInfraImage(cleanPrompt, { fetchFn, apiKey: deepinfraKey }) },
    ];
    for (const np of noSmsKeyProviders) {
      if (!np.key) continue;
      try {
        await emitStage({ provider: np.name, model: np.model, pctMin: 60, pctCap: 85 });
        const imgRes = await np.fn();
        if (imgRes?.dataUrl) {
          lastImageMeta.provider = imgRes.provider;
          lastImageMeta.model = imgRes.model;
          lastImageMeta.usedReferencePhoto = false;
          lastImageMeta.at = new Date().toISOString();
          return imgRes;
        }
      } catch (err) {
        lastError = err;
      }
    }

    // 5. Optional NVIDIA NIM FLUX.1-dev
    if (nvidiaApiKey && !isNvidiaAuthBlocked()) {
      try {
        await emitStage({ provider: 'NVIDIA NIM', model: 'FLUX.1-dev', pctMin: 62, pctCap: 86 });
        const res = await fetchFn('https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-dev', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${nvidiaApiKey}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            prompt: cleanPrompt,
            mode: 'base',
            cfg_scale: 4.5,
            width: 1024,
            height: 768,
            steps: 28,
            seed: Math.floor(randomFn() * 2147483647),
          }),
          signal: AbortSignal.timeout(35000),
        });
        lastImageMeta.nvidiaStatus = res.status;
        if (res.ok) {
          const data = await res.json();
          const b64 = data?.artifacts?.[0]?.base64 || data?.image || data?.data?.[0]?.b64_json;
          if (typeof b64 === 'string' && b64.length > 64) {
            const dataUrl = b64.startsWith('data:image/') ? b64 : `data:image/jpeg;base64,${b64}`;
            const usedRef = Boolean(context?.visionGrounded);
            lastImageMeta.provider = 'NVIDIA';
            lastImageMeta.model = 'FLUX.1-dev';
            lastImageMeta.usedReferencePhoto = usedRef;
            lastImageMeta.at = new Date().toISOString();
            return { dataUrl, provider: 'NVIDIA', model: 'FLUX.1-dev', usedReferencePhoto: usedRef };
          }
        }
        lastError = new Error(`NVIDIA image HTTP ${res.status}`);
      } catch (err) {
        lastImageMeta.nvidiaStatus = 'network_error';
        lastError = err;
      }
    }

    // 6. Zero-key AI Horde img2img when photo-anchored, or Pollinations -> AI Horde
    if (hasReferencePhoto) {
      try {
        const hordeRefImg = await generateWithAiHordeImage(cleanPrompt, {
          fetchFn,
          clientAgent: 'BelarusTravelGuide:1.0:bot',
          referenceImageUrl: context.referenceImageUrl,
          onStage: (info) => {
            const qTxt = info.queuePos !== null ? `очередь #${info.queuePos}` : info.model;
            const waitSec = info.waitTime !== null && info.waitTime > 0 ? Number(info.waitTime) : null;
            const wTxt = waitSec ? ` (~${waitSec} с)` : '';
            return emitStage({
              provider: 'AI Horde',
              model: `${qTxt}${wTxt}`,
              pctMin: 68,
              pctCap: 95,
              etaMs: waitSec ? Math.max(6000, waitSec * 1000 + 3000) : 14000,
              queueWaitSec: waitSec,
            });
          },
        });
        if (hordeRefImg?.dataUrl) {
          lastImageMeta.provider = hordeRefImg.provider;
          lastImageMeta.model = hordeRefImg.model;
          lastImageMeta.usedReferencePhoto = Boolean(hordeRefImg.usedReferencePhoto);
          lastImageMeta.at = new Date().toISOString();
          return hordeRefImg;
        }
      } catch (err) {
        lastError = err;
      }
    }

    try {
      const pollImg = await generateWithPollinationsImage(cleanPrompt, {
        fetchFn,
        randomFn,
        onStage: (info) => emitStage({ provider: info.provider, model: info.model, pctMin: 64, pctCap: 93, etaMs: 12000 }),
      });
      if (pollImg?.dataUrl) {
        lastImageMeta.provider = pollImg.provider;
        lastImageMeta.model = pollImg.model;
        lastImageMeta.usedReferencePhoto = false;
        lastImageMeta.at = new Date().toISOString();
        return pollImg;
      }
    } catch (err) {
      lastError = err;
    }

    if (!hasReferencePhoto) {
      try {
        const hordeImg = await generateWithAiHordeImage(cleanPrompt, {
          fetchFn,
          clientAgent: 'BelarusTravelGuide:1.0:bot',
          onStage: (info) => {
            const qTxt = info.queuePos !== null ? `очередь #${info.queuePos}` : info.model;
            const waitSec = info.waitTime !== null && info.waitTime > 0 ? Number(info.waitTime) : null;
            const wTxt = waitSec ? ` (~${waitSec} с)` : '';
            return emitStage({
              provider: 'AI Horde',
              model: `${qTxt}${wTxt}`,
              pctMin: 68,
              pctCap: 96,
              etaMs: waitSec ? Math.max(6000, waitSec * 1000 + 3000) : 14000,
              queueWaitSec: waitSec,
            });
          },
        });
        if (hordeImg?.dataUrl) {
          lastImageMeta.provider = hordeImg.provider;
          lastImageMeta.model = hordeImg.model;
          lastImageMeta.usedReferencePhoto = false;
          lastImageMeta.at = new Date().toISOString();
          return hordeImg;
        }
      } catch (err) {
        lastError = err;
      }
    }

    // 8. Optional paid Google Nano Banana fallback
    if (geminiApiKey && !context?.preferNanoBanana) {
      const nbFallback = await runGoogleNanoBanana(74, 96);
      if (nbFallback?.dataUrl) return nbFallback;
    }

    throw lastError instanceof Error ? lastError : new Error('All image providers failed');
  }

  async function callWorkerImage(prompt, context = /** @type {any} */ ({})) {
    const res = await callWorkerImageWithMeta(prompt, context);
    return res.dataUrl;
  }

  async function sendHome(chatId, userId, firstName) {
    const st = getUserState(userId, firstName);
    await refreshUserSyncIfStale(userId, st);
    st.chatMode = 'alice';
    const favCount = st.favorites.length;
    const totalPoints = getTotalPoints(st);
    const rank = getTravelerRank(totalPoints);
    const unlockedCount = getUnlockedCreatures(st).size;
    const daily = getDailyPlace();
    const verifiedCount = (st.verifiedPlaces || []).length;
    const progressLine = renderProgressBar(verifiedCount, PLACES.length, 10);

    const caption =
      `✨ <b>Главное меню · Путеводитель по Беларуси</b>\n\n` +
      `👋 Привет, <b>${escapeHtml(st.name)}</b>! ${rank.badge} <i>${escapeHtml(rank.title)}</i>\n` +
      `<blockquote>Выбирай раздел кнопками ниже: 20 памятников с фото и аудио, живая погода, маршруты, поиск рядом, викторина и ИИ-гид Алиса.</blockquote>\n` +
      `📊 Прогресс визитов: <code>${progressLine}</code>\n` +
      `✅ Визиты: <b>${verifiedCount}/${PLACES.length}</b> · 🐾 <b>${unlockedCount}/8</b> · ⭐ <b>${favCount}</b> · 🏆 <b>${totalPoints}</b>\n` +
      `🌟 Памятник дня: ${daily.icon} <b>${escapeHtml(daily.name)}</b> (${escapeHtml(daily.town)})`;

    const miniAppSyncedUrl = buildSyncedMiniAppUrl(st, userId, chatId);
    const replyMarkup = {
      inline_keyboard: [
        [{ text: '📱 Открыть интерактивный путеводитель', web_app: { url: miniAppSyncedUrl } }],
        [
          { text: '🏰 Места по областям', callback_data: 'regions' },
          { text: '🔎 Найти место', callback_data: 'search_menu' },
        ],
        [
          { text: '🗺 Готовые маршруты', callback_data: 'routes_menu' },
          { text: '📍 Что рядом', callback_data: 'near_menu' },
        ],
        [
          { text: `🌟 Место дня`, callback_data: `place:${daily.id}` },
          { text: '🎲 Случайное место', callback_data: 'random_place' },
        ],
        [
          { text: '🧠 Викторина', callback_data: 'quiz_next' },
          { text: '🌤 Погода в поездку', callback_data: 'weather_menu' },
        ],
        [
          { text: '💬 Гид Алиса (ИИ)', callback_data: 'alice_menu' },
          { text: '🎨 Открытка ИИ', callback_data: 'draw_menu' },
        ],
        [
          { text: '🦬 Спросить зубра', callback_data: 'bison_fact' },
          { text: favCount ? `⭐ Избранное (${favCount})` : '⭐ Избранное', callback_data: 'fav_list' },
        ],
        [
          { text: `🐾 Хранители (${unlockedCount}/8)`, callback_data: 'creatures_view' },
          { text: '🔄 Синхронизация с сайтом', callback_data: 'sync_menu' },
        ],
        [
          { text: '🔍 Фото-бинго', callback_data: 'bingo_menu' },
          { text: '🎭 События замков', callback_data: 'events_menu' },
        ],
        [
          { text: '🪪 Паспорт путешественника', callback_data: 'passport_view' },
          { text: `🏅 Профиль (${totalPoints} оч.)`, callback_data: 'stats_view' },
        ],
      ],
    };

    await sendResilientPhoto({
      chatId,
      cacheKey: 'home:mir',
      photoUrl: commonsPhotoUrl('Mir-Castle.jpg', 1200),
      filename: 'mir-castle.jpg',
      caption,
      replyMarkup,
    });
  }

  async function sendRegionsMenu(chatId, editMessageId = null) {
    const rows = [];
    for (let i = 0; i < REGIONS.length; i += 2) {
      const pair = REGIONS.slice(i, i + 2).map((reg, offset) => {
        const count = PLACES.filter((p) => p.region === reg).length;
        return { text: `${reg.replace(' область', '')} (${count})`, callback_data: `reg:${i + offset}:0` };
      });
      rows.push(pair);
    }
    rows.push([{ text: `🇧🇾 Все 20 мест списком`, callback_data: 'reg:all:0' }]);
    rows.push([
      { text: '📱 Карта в Mini App', web_app: { url: buildSectionMiniAppUrl(normalizedUrl, 'places') } },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);

    const payload = {
      chat_id: chatId,
      text: '🏰 <b>Каталог по областям Беларуси</b>\n<blockquote>Нажми на область, чтобы выбрать замок, храм или дворец и получить фото с аудиорассказом.</blockquote>',
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendRegionPlaces(chatId, regionSelector, page = 0, editMessageId = null) {
    const isAll = regionSelector === 'all';
    const regionIdx = isAll ? -1 : Number(regionSelector);
    const regionName = !isAll && Number.isInteger(regionIdx) && REGIONS[regionIdx] ? REGIONS[regionIdx] : null;
    const filtered = regionName ? PLACES.filter((p) => p.region === regionName) : PLACES;

    const perPage = 6;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    const safePage = Math.max(0, Math.min(page, totalPages - 1));
    const slice = filtered.slice(safePage * perPage, safePage * perPage + perPage);

    const rows = slice.map((p) => [
      { text: `${p.icon} ${p.name} · ${p.town}`, callback_data: `place:${p.id}` },
    ]);

    if (totalPages > 1) {
      const nav = [];
      if (safePage > 0) nav.push({ text: '⬅ Назад', callback_data: `reg:${regionSelector}:${safePage - 1}` });
      nav.push({ text: `${safePage + 1} / ${totalPages}`, callback_data: 'noop' });
      if (safePage < totalPages - 1) nav.push({ text: 'Вперёд ➡', callback_data: `reg:${regionSelector}:${safePage + 1}` });
      rows.push(nav);
    }
    rows.push([
      { text: '⬅ Все области', callback_data: 'regions' },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);

    const header = regionName ? `🏰 <b>${escapeHtml(regionName)}</b> (${filtered.length})` : `🇧🇾 <b>Все памятники Беларуси</b> (${filtered.length})`;
    const payload = {
      chat_id: chatId,
      text: `${header}\nВыбери объект — открою фото, историю, координаты и аудиорассказ:`,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendPlaceCard(chatId, userId, placeId) {
    const place = PLACE_MAP.get(placeId);
    if (!place) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: 'Не нашёл такое место. Выбери объект в каталоге:',
        reply_markup: {
          inline_keyboard: [[{ text: '🏰 Каталог по областям', callback_data: 'regions' }, { text: '🏠 Главное меню', callback_data: 'home' }]],
        },
      });
      return;
    }
    const st = getUserState(userId);
    await refreshUserSyncIfStale(userId, st);
    const isNewView = !st.viewedPlaces.includes(place.id);
    if (isNewView) {
      st.viewedPlaces.push(place.id);
      scheduleSave();
    }
    const isFav = st.favorites.includes(place.id);
    const isVerified = (st.verifiedPlaces || []).includes(place.id);
    const creature = CREATURES[place.creature];
    const unlockedNow = getUnlockedCreatures(st);
    const captionBase = formatPlaceCaption(place, st.lastLocation);
    let caption = captionBase;
    if (creature && !unlockedNow.has(creature.id)) {
      const hint = `\n\n🔒 <i>Спутник ${creature.icon} ${escapeHtml(creature.name)} откроется после подтверждения визита (📷 фото + 📍 геолокация ≤ 2,5 км).</i>`;
      if (captionBase.length + hint.length <= 1020) {
        caption = captionBase + hint;
      }
    } else if (isVerified && creature) {
      const badge = `\n\n✅ <i>Визит подтверждён · спутник ${creature.icon} ${escapeHtml(creature.name)} открыт.</i>`;
      if (captionBase.length + badge.length <= 1020) {
        caption = captionBase + badge;
      }
    }
    const finalCaption = caption.length <= 1020 ? caption : captionBase;
    const syncedPlaceUrl = buildSyncedMiniAppUrl(st, userId, chatId, { placeId: place.id });
    const replyMarkup = buildPlaceInlineKeyboard(place, normalizedUrl, isFav, null, syncedPlaceUrl, isVerified);

    await sendResilientPhoto({
      chatId,
      cacheKey: `place:${place.id}`,
      photoUrl: commonsPhotoUrl(place.photoFile, 960),
      filename: `${place.id}.jpg`,
      caption: finalCaption,
      replyMarkup,
    });
  }

  async function sendRoutesMenu(chatId, editMessageId = null, userId = null) {
    const st = userId !== null && userId !== undefined ? getUserState(userId) : null;
    if (st && userId !== null) await refreshUserSyncIfStale(userId, st);
    const rows = ROUTES.map((r) => [{ text: r.id === 'best-belarus' ? r.title : `🗺 ${r.title}`, callback_data: `route:${r.id}` }]);
    const savedRoute = st?.routePlan?.stops?.length ? st.routePlan : null;
    if (savedRoute) {
      const originPlace = savedRoute.origin && savedRoute.origin !== 'me' ? PLACE_MAP.get(savedRoute.origin) : null;
      const originCoords = originPlace ? { lat: originPlace.coords[1], lon: originPlace.coords[0] } : null;
      rows.unshift([
        {
          text: `🚗 Мой маршрут с сайта (${savedRoute.stops.length} ост.)`,
          url: buildYandexRouteUrl(savedRoute.stops, originCoords),
        },
      ]);
    }
    rows.push([{ text: '✏ Проложить свой (по геолокации / городу)', callback_data: 'near_menu' }]);
    rows.push([
      {
        text: '📱 Конструктор в Mini App',
        web_app: { url: buildSyncedMiniAppUrl(st, userId ?? chatId, chatId, { section: 'map-route' }) },
      },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);
    const savedNames = savedRoute
      ? savedRoute.stops
          .slice(0, 6)
          .map((id) => PLACE_MAP.get(id)?.name || id)
          .join(' → ')
      : '';
    const payload = {
      chat_id: chatId,
      text:
        '🗺 <b>Лучший маршрут и поездки по Беларуси</b>\n' +
        '<blockquote>Наверху — готовый Гранд-тур по главным замкам и храмам страны, а ниже можно проложить свой маршрут от вашего города.</blockquote>' +
        (savedRoute
          ? `\n\n🧭 <b>Сохранённый маршрут:</b> ${escapeHtml(savedNames)}${savedRoute.stops.length > 6 ? '…' : ''}`
          : ''),
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendRouteDetails(chatId, routeId, editMessageId = null, userId = null) {
    const route = ROUTES.find((r) => r.id === routeId);
    if (!route) return;
    const st = userId !== null && userId !== undefined ? getUserState(userId) : null;
    const stopLines = route.stops
      .map((id, i) => {
        const p = PLACE_MAP.get(id);
        return p ? `${i + 1}. ${p.icon} <b>${escapeHtml(p.name)}</b> (${escapeHtml(p.town)})` : null;
      })
      .filter(Boolean)
      .join('\n');

    const yandexUrl = buildYandexRouteUrl(route.stops);
    const firstPlace = route.stops[0];
    const buttons = [
      [{ text: '🚗 Открыть весь маршрут в Яндекс Картах', url: yandexUrl }],
      ...route.stops.slice(0, 8).map((id) => {
        const p = PLACE_MAP.get(id);
        return [{ text: `📖 Карточка: ${p.name}`, callback_data: `place:${p.id}` }];
      }),
      [
        {
          text: '📱 Маршрут в Mini App',
          web_app: {
            url: buildSyncedMiniAppUrl(st, userId ?? chatId, chatId, {
              section: 'map-route',
              placeId: route.id === 'best-belarus' ? '' : firstPlace,
            }),
          },
        },
        { text: '✏ Собрать свой', callback_data: 'near_menu' },
      ],
      [
        { text: '⬅ К маршрутам', callback_data: 'routes_menu' },
        { text: '🏠 Главное меню', callback_data: 'home' },
      ],
    ];

    const payload = {
      chat_id: chatId,
      text:
        `🗺 <b>${escapeHtml(route.title)}</b>\n` +
        `⏱ <i>${escapeHtml(route.duration)}</i>\n\n` +
        `<blockquote>${escapeHtml(route.summary)}</blockquote>\n\n` +
        `<b>Остановки:</b>\n${stopLines}`,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: buttons },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendQuizQuestion(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    if (st.quizAskedIds.length >= QUIZ_QUESTIONS.length) {
      st.quizAskedIds = [];
    }
    let pool = QUIZ_QUESTIONS.filter((q) => q.id !== st.activeQuizId && !st.quizAskedIds.includes(q.id));
    if (!pool.length) {
      pool = QUIZ_QUESTIONS.filter((q) => q.id !== st.activeQuizId);
    }
    const q = pool[Math.floor(randomFn() * pool.length)] || QUIZ_QUESTIONS[0];
    st.activeQuizId = q.id;
    if (!st.quizAskedIds.includes(q.id)) st.quizAskedIds.push(q.id);
    scheduleSave();

    const rows = q.options.map((opt, idx) => [
      { text: `${idx + 1}. ${opt}`, callback_data: `quiz_ans:${q.id}:${idx}` },
    ]);
    rows.push([
      { text: '📱 Квест в Mini App', web_app: { url: buildSectionMiniAppUrl(normalizedUrl, 'quest') } },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);

    const questionNumber = Math.min(QUIZ_QUESTIONS.length, st.quizAskedIds.length);
    const text =
      `🧠 <b>Архитектурная викторина</b> (${questionNumber}/${QUIZ_QUESTIONS.length})\n` +
      (st.quizScore > 0 ? `🏆 Очки: <b>${st.quizScore}</b> · 🔥 Серия: <b>${st.quizStreak}</b>\n\n` : '\n') +
      `<blockquote>${escapeHtml(q.prompt)}</blockquote>`;

    const payload = {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function handleQuizAnswer(chatId, userId, qId, optionIdx, editMessageId, callbackQueryId = null) {
    const q = QUIZ_QUESTIONS.find((item) => item.id === qId);
    if (!q) return;
    const st = getUserState(userId);
    if (st.activeQuizId !== qId) {
      await tgApi('answerCallbackQuery', {
        callback_query_id: callbackQueryId,
        text: 'Этот вопрос уже засчитан! Нажми «➡ Следующий вопрос».',
      }).catch(() => {});
      return;
    }
    st.activeQuizId = null;
    if (callbackQueryId) {
      await tgApi('answerCallbackQuery', { callback_query_id: callbackQueryId }).catch(() => {});
    }
    const isCorrect = Number(optionIdx) === q.correct;
    st.quizAnswered += 1;
    let earned = 0;
    if (isCorrect) {
      st.quizCorrect += 1;
      st.quizStreak += 1;
      earned = 20 + Math.min(st.quizStreak, 5) * 5;
      st.quizScore += earned;
    } else {
      st.quizStreak = 0;
    }
    scheduleSave();

    const verdict = isCorrect
      ? `✅ <b>Правильно!</b> +${earned} очков`
      : `❌ <b>Не совсем!</b> Правильный ответ: <b>${escapeHtml(q.options[q.correct])}</b>`;

    const text =
      `${verdict}\n\n` +
      `<blockquote>${escapeHtml(q.explanation)}</blockquote>\n\n` +
      `🏆 Всего очков: <b>${st.quizScore}</b> · Верно: ${st.quizCorrect} из ${st.quizAnswered}`;

    const replyMarkup = {
      inline_keyboard: [
        [
          { text: '➡ Следующий вопрос', callback_data: 'quiz_next' },
          { text: '📖 Открыть место', callback_data: `place:${q.placeId}` },
        ],
        [
          { text: '🏅 Профиль', callback_data: 'stats_view' },
          { text: '🏠 Главное меню', callback_data: 'home' },
        ],
      ],
    };
    await editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: replyMarkup,
    });
  }

  async function sendFavorites(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    await refreshUserSyncIfStale(userId, st);
    if (!st.favorites.length) {
      const emptyPayload = {
        chat_id: chatId,
        text: '⭐ <b>В избранном пока пусто.</b>\n<blockquote>Открой любую карточку места и нажми «⭐ В избранное», чтобы собрать личный маршрут по Беларуси.</blockquote>',
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [
              { text: '🏰 Выбрать места', callback_data: 'regions' },
              { text: '🏠 Главное меню', callback_data: 'home' },
            ],
          ],
        },
      };
      await editOrSend(chatId, editMessageId, emptyPayload);
      return;
    }

    const origin = st.lastLocation ? { lat: st.lastLocation.lat, lon: st.lastLocation.lon } : null;
    const orderedIds = optimizeRouteOrder(st.favorites, origin);
    const items = orderedIds.map((id) => PLACE_MAP.get(id)).filter(Boolean);
    const totalKm = items.length >= 2 || origin ? calculateRouteDistanceKm(orderedIds, origin) : 0;
    const lines = items.map((p, i) => `${i + 1}. ${p.icon} <b>${escapeHtml(p.name)}</b> — ${escapeHtml(p.town)}`).join('\n');
    const summaryLine =
      items.length >= 2 || origin
        ? `\n\n🛣 Оптимальный маршрут${st.lastLocation ? ` (${escapeHtml(st.lastLocation.label)})` : ''}: <b>~${totalKm} км</b>`
        : '';

    const rows = items.slice(0, 8).map((p) => [
      { text: `${p.icon} ${p.name}`, callback_data: `place:${p.id}` },
    ]);
    rows.push([{ text: '🚗 Маршрут по избранному (Яндекс Карты)', url: buildYandexRouteUrl(orderedIds, origin) }]);
    rows.push([
      { text: '📤 Поделиться в чате', switch_inline_query: items[0].town },
      { text: '🗑 Очистить', callback_data: 'fav_clear' },
    ]);
    rows.push([{ text: '🏠 Главное меню', callback_data: 'home' }]);

    const payload = {
      chat_id: chatId,
      text: `⭐ <b>Твоё избранное (${items.length}):</b>\n\n${lines}${summaryLine}`,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendSearchMenu(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    st.chatMode = 'search';
    scheduleSave();
    const payload = {
      chat_id: chatId,
      text:
        '🔎 <b>Умный поиск достопримечательностей</b>\n' +
        '<blockquote>Нажми на популярную подборку ниже или просто напиши название города/памятника в этот чат (например: <i>«Лида»</i>, <i>«дворец»</i>, <i>«майолика»</i>).</blockquote>',
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🌟 Объекты ЮНЕСКО', callback_data: 'search_tag:unesco' },
            { text: '🏰 Замки и крепости', callback_data: 'search_tag:castles' },
          ],
          [
            { text: '🏛 Дворцы и усадьбы', callback_data: 'search_tag:palaces' },
            { text: '⛪ Древние храмы', callback_data: 'search_tag:churches' },
          ],
          [
            { text: '🔍 Ввести в другом чате', switch_inline_query_current_chat: '' },
            { text: '🏠 Главное меню', callback_data: 'home' },
          ],
        ],
      },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendSearchResults(chatId, title, places, editMessageId = null) {
    if (!places.length) {
      const payload = {
        chat_id: chatId,
        text: `🔎 По запросу <b>«${escapeHtml(title)}»</b> ничего не нашлось. Попробуй другое слово или выбери область:`,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [
              { text: '🏰 Каталог по областям', callback_data: 'regions' },
              { text: '🏠 Главное меню', callback_data: 'home' },
            ],
          ],
        },
      };
      await editOrSend(chatId, editMessageId, payload);
      return;
    }

    const rows = places.slice(0, 8).map((p) => [
      { text: `${p.icon} ${p.name} · ${p.town}`, callback_data: `place:${p.id}` },
    ]);
    rows.push([
      { text: '🔎 Новый поиск', callback_data: 'search_menu' },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);
    const payload = {
      chat_id: chatId,
      text: `🔎 <b>Результаты: ${escapeHtml(title)}</b> (${places.length})`,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendNearMenu(chatId, editMessageId = null) {
    const cityRows = [];
    for (let i = 0; i < CITY_PRESETS.length; i += 3) {
      cityRows.push(
        CITY_PRESETS.slice(i, i + 3).map((c) => ({
          text: `📍 ${c.name}`,
          callback_data: `near_city:${c.id}`,
        })),
      );
    }
    cityRows.push([{ text: '📡 По моей GPS-точке (с телефона)', callback_data: 'near_gps' }]);
    cityRows.push([{ text: '🏠 Главное меню', callback_data: 'home' }]);

    const payload = {
      chat_id: chatId,
      text:
        '📍 <b>Поиск достопримечательностей рядом</b>\n' +
        '<blockquote>Выбери город одной кнопкой или передай точную GPS-точку — посчитаю расстояния и запомню твою точку для маршрутов.</blockquote>',
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: cityRows },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendWeatherMenu(chatId, editMessageId = null) {
    const cityRows = [];
    for (let i = 0; i < CITY_PRESETS.length; i += 3) {
      cityRows.push(
        CITY_PRESETS.slice(i, i + 3).map((c) => ({
          text: `🌤 ${c.name}`,
          callback_data: `weather_city:${c.id}`,
        })),
      );
    }
    cityRows.push([
      { text: '🌟 Погода у памятника дня', callback_data: `weather_place:${getDailyPlace().id}` },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);

    const payload = {
      chat_id: chatId,
      text:
        '🌤 <b>Погода и советы в поездку</b>\n' +
        '<blockquote>Выбери город или нажми «🌤 Погода сейчас» на любой карточке места — покажу актуальную температуру и подскажу, как планировать прогулку.</blockquote>',
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: cityRows },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendWeatherReport(chatId, lat, lon, title, placeId = null, editMessageId = null) {
    try {
      const w = await resolveWeather(lat, lon);
      const safeTempC = Math.round(Number(w.tempC)) || 0;
      const safeWindKmh = Math.round(Number(w.windKmh)) || 0;
      const desc = describeWeatherCode(w.code);
      const advice = buildWeatherAdvice(safeTempC, w.code, safeWindKmh);
      const sign = safeTempC > 0 ? `+${safeTempC}` : `${safeTempC}`;
      const buttons = [];
      if (placeId) {
        buttons.push([{ text: '📖 Вернуться к месту', callback_data: `place:${placeId}` }]);
      }
      buttons.push([
        { text: '🌤 Другой город', callback_data: 'weather_menu' },
        { text: '🏠 Главное меню', callback_data: 'home' },
      ]);

      const payload = {
        chat_id: chatId,
        text:
          `${desc.icon} <b>Погода: ${escapeHtml(title)}</b>\n\n` +
          `• Температура: <b>${sign}°C</b> (${escapeHtml(desc.text)})\n` +
          `• Ветер: <b>${safeWindKmh} км/ч</b>\n\n` +
          `<blockquote>💡 ${escapeHtml(advice)}</blockquote>`,
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: buttons },
      };
      await editOrSend(chatId, editMessageId, payload);
    } catch {
      const payload = {
        chat_id: chatId,
        text: '🌤 Не удалось получить свежий прогноз прямо сейчас — попробуй чуть позже.',
        reply_markup: {
          inline_keyboard: [[{ text: '🌤 Назад к погоде', callback_data: 'weather_menu' }, { text: '🏠 Главное меню', callback_data: 'home' }]],
        },
      };
      await editOrSend(chatId, editMessageId, payload);
    }
  }

  async function sendAlicePromptMenu(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    st.chatMode = 'alice';
    scheduleSave();
    const payload = {
      chat_id: chatId,
      text:
        '💬 <b>Юный гид Алиса (ИИ)</b>\n' +
        '<blockquote>Выбери готовый вопрос кнопкой или просто напиши свой вопрос в этот чат — я помню контекст беседы!</blockquote>',
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🏰 Самые древние замки', callback_data: 'alice_q:castles' },
            { text: '⛪ Секреты Коложи', callback_data: 'alice_q:kolozha' },
          ],
          [
            { text: '🗺 Поездка из Минска на 1 день', callback_data: 'alice_q:weekend' },
            { text: '🎨 Открытка ИИ', callback_data: 'draw_menu' },
          ],
          [
            { text: '🦬 Спросить зубра', callback_data: 'bison_fact' },
            { text: '🏠 Главное меню', callback_data: 'home' },
          ],
        ],
      },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendDrawMenu(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    st.chatMode = 'alice';
    scheduleSave();
    const activeStyle = DRAW_STYLES.find((s) => s.id === st.drawStyle) || DRAW_STYLES[0];
    const hasPuter = isValidPuterToken(st.puterAuthToken);
    const isEco = st.drawEngine === 'eco';
    const engineLine = isEco
      ? '⚡ Режим: <b>Без входа · Лёгкая открытая модель (SanaSprint 0.6B · FLUX Klein · много фото)</b>'
      : '📸 Режим: <b>Точная архитектура (по реальному фото) · FLUX / Puter / HF</b>';
    const puterLine = isEco
      ? '🆓 Вход не нужен: <b>генерация сразу без Puter и без регистрации</b>'
      : hasPuter
        ? `🔑 Puter: <b>подключён ✅</b>${st.puterUsername ? ` (<i>${escapeHtml(st.puterUsername)}</i>)` : ''}`
        : `🔑 Puter: <b>нужна бесплатная регистрация</b> (или выбери режим «⚡ Без входа» выше)`;
    const styleRow = DRAW_STYLES.slice(0, 2).map((s) => ({
      text: s.id === activeStyle.id ? `✓ ${s.label}` : s.label,
      callback_data: `draw_style:${s.id}`,
    }));
    const styleRow2 = DRAW_STYLES.slice(2, 4).map((s) => ({
      text: s.id === activeStyle.id ? `✓ ${s.label}` : s.label,
      callback_data: `draw_style:${s.id}`,
    }));
    const payload = {
      chat_id: chatId,
      text:
        `🎨 <b>Мастерская иллюстраций Алисы (ИИ)</b>\n` +
        `Выбранный стиль: <b>${escapeHtml(activeStyle.label)}</b>\n` +
        `${engineLine}\n` +
        `${puterLine}\n\n` +
        `<blockquote>Выбери стиль и нажми на сюжет — или «⚡ Без входа (лёгкая)», если хочется рисовать много без регистрации!</blockquote>`,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: isEco ? '✓ ⚡ Без входа (лёгкая)' : '⚡ Без входа (лёгкая)', callback_data: 'draw_engine:eco' },
            { text: !isEco ? '✓ 📸 Авто (Puter / по фото)' : '📸 Авто (Puter / по фото)', callback_data: 'draw_engine:auto' },
          ],
          styleRow,
          styleRow2,
          [
            { text: '🏰 Мирский замок', callback_data: 'draw_sample:mir' },
            { text: '🏛 Несвижский дворец', callback_data: 'draw_sample:nesvizh' },
          ],
          [
            { text: '⛪ Коложская церковь', callback_data: 'draw_sample:kolozha' },
            { text: '🗼 Каменецкая башня', callback_data: 'draw_sample:kamenets' },
          ],
          [
            { text: '🎲 Случайный памятник (из 20)', callback_data: 'draw_sample:random' },
          ],
          [
            { text: '✍ Написать свою идею', callback_data: 'draw_custom' },
            { text: hasPuter ? '🔑 Аккаунт Puter ✅' : '🔑 Войти в Puter', callback_data: 'puter_menu' },
          ],
          [{ text: '🏠 Главное меню', callback_data: 'home' }],
        ],
      },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendPuterAuthGate(chatId, userId, promptPreview = '', editMessageId = null) {
    const st = getUserState(userId);
    const urls = buildPuterConnectUrls(userId, chatId);
    const primaryUrl = urls.serverConnectUrl || urls.miniAppConnectUrl;
    const previewLine = promptPreview
      ? `\n📌 Запрос в очереди: <i>«${escapeHtml(String(promptPreview).slice(0, 90))}»</i>\n`
      : '\n';

    const gateText = requireUserPuter
      ? `🔐 <b>Регистрация в Puter для генерации фото</b>\n` +
        `${previewLine}\n` +
        `Чтобы Алиса могла создавать изображения (<i>Z-Image-Turbo, FLUX Klein, Qwen-Image</i>), нужен один раз бесплатный аккаунт <b>Puter</b>. Без входа генерация не запустится.`
      : `🔐 <b>Войти в Puter или выбрать лёгкую открытую модель</b>\n` +
        `${previewLine}\n` +
        `Через бесплатный аккаунт <b>Puter</b> доступны тяжёлые модели по фото (<i>Z-Image-Turbo, Qwen-Image</i>).\n\n` +
        `⚡ <b>Не хочешь регистрироваться?</b> Нажми «⚡ Без входа (лёгкая открытая модель)» — включится быстрая открытая модель (<i>SanaSprint 0.6B · FLUX Klein · Dreamshaper</i>) с минимальным расходом квоты, чтобы рисовать много без аккаунта!`;

    const inlineRows = [
      [{ text: '🔑 Зарегистрироваться / Войти в Puter', url: primaryUrl }],
      ...(requireUserPuter ? [] : [[{ text: '⚡ Без входа (лёгкая открытая модель)', callback_data: 'puter_guest_lightweight' }]]),
      [{ text: '❌ Нет, не сейчас', callback_data: 'puter_decline' }],
    ];

    const sent = await editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text: gateText,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: inlineRows },
    });
    if (sent?.message_id) {
      st.puterGateMsgId = sent.message_id;
      scheduleSave();
    }

    if (!urls.serverConnectUrl) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text:
          `📱 <b>Быстрый вход прямо в Telegram:</b> нажми кнопку внизу экрана.\n` +
          `<i>Если во встроенном браузере вход Google не откроется — нажми «Зарегистрироваться» выше, скопируй токен и отправь:</i> <code>/puter ТОКЕН</code>`,
        parse_mode: 'HTML',
        reply_markup: {
          keyboard: [
            [{ text: '🔑 Войти в Puter (Mini App)', web_app: { url: urls.miniAppConnectUrl } }],
            [{ text: '❌ Нет, не сейчас' }],
          ],
          resize_keyboard: true,
          one_time_keyboard: true,
        },
      }).catch(() => {});
    }
    return sent;
  }

  async function sendPuterLimitChoice(chatId, userId, promptPreview = '', editMessageId = null) {
    const st = getUserState(userId);
    st.puterCooldownUntil = Date.now() + 10 * 60 * 1000;
    st.pendingDraw = {
      prompt: promptPreview,
      placeId: resolveAnchorPlaceId(promptPreview),
      chatId,
      createdAt: Date.now(),
    };
    scheduleSave();
    const urls = buildPuterConnectUrls(userId, chatId, { forceSwitch: true });
    const forceSwitchUrl = `${urls.serverConnectUrl || urls.miniAppConnectUrl}&force=1`;
    const previewLine = promptPreview ? `\n📌 Запрос: <i>«${escapeHtml(String(promptPreview).slice(0, 90))}»</i>\n` : '';
    const text =
      `⚠ <b>На аккаунте Puter закончился лимит</b>\n` +
      `${previewLine}\n` +
      `Бесплатная квота на текущем аккаунте Puter исчерпана. Перейди на другой аккаунт Puter или подключи Cloudflare (10 000 Neurons/день). Когда лимит Puter восстановится, я автоматически переключу обратно.`;
    const inlineRows = [
      [{ text: '🔄 Перейти на другой аккаунт Puter', url: forceSwitchUrl }],
      [{ text: '☁ Подключить Cloudflare', callback_data: 'cf_connect_menu' }],
      [{ text: '❌ Отмена', callback_data: 'draw_menu' }],
    ];
    return editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: inlineRows },
    });
  }

  async function sendCfLimitChoice(chatId, userId, promptPreview = '', workerHost = '', editMessageId = null) {
    const st = getUserState(userId);
    const currentUrl = workerHost || st.cfWorkerUrl || workerUrl;
    if (currentUrl) {
      if (!st.cfCooldowns || typeof st.cfCooldowns !== 'object') st.cfCooldowns = {};
      st.cfCooldowns[currentUrl] = nextUtcMidnightMs();
    }
    st.pendingDraw = {
      prompt: promptPreview,
      placeId: resolveAnchorPlaceId(promptPreview),
      chatId,
      createdAt: Date.now(),
    };
    scheduleSave();
    const previewLine = promptPreview ? `\n📌 Запрос: <i>«${escapeHtml(String(promptPreview).slice(0, 90))}»</i>\n` : '';
    const text =
      `⚠ <b>Дневной лимит Cloudflare исчерпан</b>\n` +
      `${previewLine}\n` +
      `Дневная квота (10 000 Neurons) на Worker израсходована и обновится в 00:00 UTC. Смени аккаунт Cloudflare или временно переключись на слабые бесплатные (не Cloudflare) — при сбросе лимита вернёмся обратно.`;
    const inlineRows = [
      [{ text: '🔄 Сменить аккаунт Cloudflare', callback_data: 'cf_switch_menu' }],
      [{ text: '⚡ Временно на слабые бесплатные (не Cloudflare)', callback_data: 'cf_temp_weak_free' }],
      [{ text: '❌ Отмена', callback_data: 'draw_menu' }],
    ];
    return editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: inlineRows },
    });
  }

  async function sendCloudflareConnectMenu(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    st.lastChatId = chatId;
    st.awaitingCfUrl = true;
    scheduleSave();
    const cfUrls = Array.isArray(st.cfWorkerUrls) ? st.cfWorkerUrls : [];
    const rows = [];
    if (cfUrls.length > 0) {
      cfUrls.forEach((u, idx) => {
        const shortHost = u.replace(/^https:\/\//i, '').slice(0, 26);
        const isCur = u === st.cfWorkerUrl;
        rows.push([{ text: `${isCur ? '✓ ' : ''}☁ Worker #${idx + 1}: ${shortHost}`, callback_data: `cf_use_idx:${idx}` }]);
      });
    }
    rows.push([{ text: '⚡ Временно на слабые бесплатные', callback_data: 'cf_temp_weak_free' }]);
    rows.push([{ text: '🎨 В мастерскую', callback_data: 'draw_menu' }]);

    const text =
      `☁ <b>Подключение Cloudflare Workers AI</b>\n\n` +
      `Каждый бесплатный аккаунт Cloudflare даёт <b>10 000 Neurons в день</b> (хватает на сотни открыток!).\n\n` +
      `Отправь мне ссылку на свой воркер командой:\n<code>/cf https://твой-воркер.workers.dev</code>\n` +
      `<i>Или просто пришли ссылку следующим сообщением в этот чат:</i>`;
    return editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    });
  }

  function resolveActiveCfWorker(st) {
    const now = Date.now();
    const cooldowns = st?.cfCooldowns && typeof st.cfCooldowns === 'object' ? st.cfCooldowns : {};
    const candidates = Array.from(
      new Set([
        ...(st?.cfWorkerUrl ? [st.cfWorkerUrl] : []),
        ...(Array.isArray(st?.cfWorkerUrls) ? st.cfWorkerUrls : []),
        ...(workerUrl ? [workerUrl] : []),
      ]),
    );
    return candidates.find((u) => !cooldowns[u] || Number(cooldowns[u]) <= now) || st?.cfWorkerUrl || workerUrl || '';
  }

  async function notifyNewlyUnlockedPets(targetChatId, pets, st = null) {
    if (!targetChatId || !Array.isArray(pets) || pets.length === 0) return [];
    const notifiedSet = st && Array.isArray(st.notifiedCreatures) ? new Set(st.notifiedCreatures) : null;
    const sentPets = [];
    for (const petId of pets) {
      if (notifiedSet && notifiedSet.has(petId)) continue;
      const pet = CREATURES[petId];
      if (!pet) continue;
      await tgApi('sendMessage', {
        chat_id: targetChatId,
        text:
          `🎉 <b>Новый питомец разблокирован!</b>\n\n` +
          `${pet.icon} <b>${escapeHtml(pet.name)}</b> (<i>${escapeHtml(pet.type)}</i>)\n` +
          `✨ Способность: ${escapeHtml(pet.power)}`,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [[{ text: '🐾 Мои хранители', callback_data: 'creatures_view' }]],
        },
      }).catch(() => {});
      if (notifiedSet && st) {
        notifiedSet.add(petId);
        st.notifiedCreatures.push(petId);
      }
      sentPets.push(petId);
    }
    if (sentPets.length > 0 && st) scheduleSave();
    return sentPets;
  }

  async function checkAndRecoverUserEngine(userId, st, chatId = null) {
    if (!st) return null;
    const now = Date.now();
    const targetChatId = chatId || st.lastChatId || userId;
    const hasUserPuter = isValidPuterToken(st.puterAuthToken);

    if (
      hasUserPuter &&
      st.puterCooldownUntil > 0 &&
      st.puterCooldownUntil <= now &&
      (!st.puterSkipUntil || st.puterSkipUntil <= now)
    ) {
      st.puterCooldownUntil = 0;
      st.puterSkipUntil = 0;
      st.drawEngine = 'auto';
      st.cfRecoverPending = false;
      scheduleSave();
      if (targetChatId) {
        await tgApi('sendMessage', {
          chat_id: targetChatId,
          text:
            `✅ <b>Лимит Puter восстановился!</b>\n` +
            `Автоматически переключаю генерацию обратно на основной аккаунт <b>Puter</b>.`,
          parse_mode: 'HTML',
        }).catch(() => {});
      }
      return { userId, target: 'puter' };
    }

    if (st.drawEngine === 'weak_free' && st.cfCooldowns && typeof st.cfCooldowns === 'object') {
      const expiredCf = Object.entries(st.cfCooldowns).find(([, until]) => Number(until) > 0 && Number(until) <= now);
      if (expiredCf) {
        const [recoveredUrl] = expiredCf;
        delete st.cfCooldowns[recoveredUrl];
        if (!st.cfWorkerUrl || !st.cfCooldowns[st.cfWorkerUrl] || st.cfCooldowns[st.cfWorkerUrl] <= now) {
          st.cfWorkerUrl = recoveredUrl;
        }
        st.drawEngine = 'cf';
        st.cfRecoverPending = false;
        scheduleSave();
        if (targetChatId) {
          await tgApi('sendMessage', {
            chat_id: targetChatId,
            text:
              `✅ <b>Дневной лимит Cloudflare обновился!</b>\n` +
              `Автоматически переключаю генерацию обратно на <b>Cloudflare Workers AI</b> (10 000 Neurons).`,
            parse_mode: 'HTML',
          }).catch(() => {});
        }
        return { userId, target: 'cloudflare', workerUrl: recoveredUrl };
      }
    }
    return null;
  }

  async function checkAndRecoverAllUsers() {
    const recovered = [];
    for (const [uid, st] of users.entries()) {
      const res = await checkAndRecoverUserEngine(uid, st, st.lastChatId || uid);
      if (res) recovered.push(res);
    }
    return recovered;
  }

  async function handleCfWorkerUrlInput(chatId, userId, rawUrl) {
    const norm = normalizeCfWorkerUrl(rawUrl);
    if (!norm) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: '⚠ Неверный формат ссылки. Укажи адрес Cloudflare Worker вида <code>https://твой-воркер.workers.dev</code>.',
        parse_mode: 'HTML',
      });
      return true;
    }
    const st = getUserState(userId);
    st.lastChatId = chatId;
    if (!Array.isArray(st.cfWorkerUrls)) st.cfWorkerUrls = [];
    if (!st.cfWorkerUrls.includes(norm)) st.cfWorkerUrls.push(norm);
    st.cfWorkerUrl = norm;
    if (st.cfCooldowns && typeof st.cfCooldowns === 'object') {
      delete st.cfCooldowns[norm];
    }
    st.drawEngine = 'cf';
    st.awaitingCfUrl = false;
    const pending = st.pendingDraw;
    st.pendingDraw = null;
    scheduleSave();
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: `☁ <b>Cloudflare Worker подключён:</b>\n<code>${escapeHtml(norm)}</code>`,
      parse_mode: 'HTML',
    }).catch(() => {});
    if (pending?.prompt) {
      await generateIllustration(chatId, pending.prompt, userId, pending.placeId || null, { cfWorkerUrl: norm });
    } else {
      await sendDrawMenu(chatId, userId);
    }
    return true;
  }

  async function sendPuterAccountMenu(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    const hasPuter = isValidPuterToken(st.puterAuthToken);
    const urls = buildPuterConnectUrls(userId, chatId, { forceSwitch: hasPuter });
    const connectUrl = urls.serverConnectUrl || urls.miniAppConnectUrl;

    const rows = [
      [{ text: hasPuter ? '🔄 Сменить аккаунт Puter' : '🔑 Зарегистрироваться / Войти в Puter', url: connectUrl }],
    ];
    if (hasPuter) {
      rows.push([{ text: '🚪 Отключить мой Puter', callback_data: 'puter_logout' }]);
    }
    rows.push([
      { text: '🎨 В мастерскую открыток', callback_data: 'draw_menu' },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);

    const statusBlock = hasPuter
      ? `✅ <b>Аккаунт Puter подключён</b>${st.puterUsername ? `: <code>${escapeHtml(st.puterUsername)}</code>` : ''}\n` +
        `Твои открытки рисуются в экономном режиме через твой Puter (Z-Image-Turbo → FLUX.2 Klein 4B → Pruna P-Image).` +
        (st.puterSkipUntil > Date.now() ? `\n⚠️ <i>Месячный лимит Puter сейчас на паузе — временно работает бесплатный резерв HF / Cloudflare.</i>` : '')
      : `🔒 <b>Аккаунт Puter ещё не подключён</b>\n` +
        `Нажми кнопку ниже, чтобы войти или зарегистрироваться за 10 секунд — без банковской карты.`;

    await editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text:
        `🔑 <b>Личный аккаунт Puter</b>\n\n` +
        `${statusBlock}\n\n` +
        `<blockquote>Также можно привязать токен вручную командой <code>/puter ТОКЕН</code>.</blockquote>`,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    });
  }

  async function cancelPendingPuterAuth(chatId, userId, editMessageId = null, reasonText = '') {
    const st = getUserState(userId);
    const gateId = editMessageId || st.puterGateMsgId || null;
    st.pendingDraw = null;
    st.puterGateMsgId = null;
    st.chatMode = 'alice';
    scheduleSave();

    const text =
      reasonText ||
      `🚫 <b>Генерация отменена.</b>\nЧтобы создавать изображения в боте, нужна бесплатная регистрация в Puter.`;
    const markup = {
      inline_keyboard: [
        [
          { text: '🎨 Открытка ИИ', callback_data: 'draw_menu' },
          { text: '🏠 Главное меню', callback_data: 'home' },
        ],
      ],
    };
    await editOrSend(chatId, gateId, {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: markup,
    });
  }

  async function completeUserPuterLink(userId, chatId, token, username = '', source = 'web') {
    const cleanToken = String(token || '').trim();
    if (!isValidPuterToken(cleanToken)) {
      throw new Error('Некорректный токен Puter.');
    }
    const st = getUserState(userId);
    st.lastChatId = chatId || st.lastChatId;
    st.puterAuthToken = cleanToken;
    st.puterUsername = String(username || '').trim().slice(0, 80);
    st.puterConnectedAt = new Date().toISOString();
    st.puterSkipUntil = 0;
    st.puterCooldownUntil = 0;
    st.drawEngine = 'auto';
    st.cfRecoverPending = false;
    const pending = st.pendingDraw;
    const gateMsgId = st.puterGateMsgId;
    st.pendingDraw = null;
    st.puterGateMsgId = null;
    st.chatMode = 'alice';
    scheduleSave();

    const targetChatId = pending?.chatId || chatId || userId;
    if (gateMsgId) {
      await tgApi('editMessageText', {
        chat_id: targetChatId,
        message_id: gateMsgId,
        text: `✅ <b>Аккаунт Puter подключён!</b>${st.puterUsername ? ` (<code>${escapeHtml(st.puterUsername)}</code>)` : ''}`,
        parse_mode: 'HTML',
      }).catch(() => {});
    } else {
      await tgApi('sendMessage', {
        chat_id: targetChatId,
        text:
          `✅ <b>Аккаунт Puter подключён!</b>${st.puterUsername ? ` (<code>${escapeHtml(st.puterUsername)}</code>)` : ''}\n` +
          `Теперь генерация фото работает через твой личный Puter.`,
        parse_mode: 'HTML',
        ...(source === 'webapp' ? { reply_markup: { remove_keyboard: true } } : {}),
      }).catch(() => {});
    }

    const isFreshPending =
      pending?.prompt &&
      (!pending.createdAt || Date.now() - Number(pending.createdAt) < 30 * 60 * 1000);
    if (isFreshPending) {
      await generateIllustration(targetChatId, pending.prompt, userId, pending.placeId || null);
      return { startedDraw: true };
    }
    if (gateMsgId) {
      await sendDrawMenu(targetChatId, userId);
    }
    return { startedDraw: false };
  }

  async function sendBisonMenu(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    st.chatMode = 'bison';
    scheduleSave();
    const fact = BISON_FACTS[Math.floor(randomFn() * BISON_FACTS.length)] || BISON_FACTS[0];
    const payload = {
      chat_id: chatId,
      text:
        `🦬 <b>Спроси зубра · Беловежская пуща</b>\n\n` +
        `<blockquote>${escapeHtml(fact)}</blockquote>\n\n` +
        `Нажми кнопку ниже или напиши любой вопрос о зубрах и природе Беларуси:`,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🌲 Зачем зубр лесу?', callback_data: 'bison_q:forest' },
            { text: '🎲 Ещё факт', callback_data: 'bison_fact' },
          ],
          [
            { text: '🗼 Каменецкая башня', callback_data: 'place:kamenets' },
            { text: '📱 3D-зубр в Mini App', web_app: { url: buildSectionMiniAppUrl(normalizedUrl, 'collection') } },
          ],
          [
            { text: '💬 К гиду Алисе', callback_data: 'alice_menu' },
            { text: '🏠 Главное меню', callback_data: 'home' },
          ],
        ],
      },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendStats(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    await refreshUserSyncIfStale(userId, st);
    const unlockedCreatures = getUnlockedCreatures(st);
    const creatureLine = Array.from(unlockedCreatures)
      .map((cId) => CREATURES[cId]?.icon)
      .filter(Boolean)
      .join(' ');
    const totalPoints = getTotalPoints(st);
    const rank = getTravelerRank(totalPoints);
    const achievements = computeUserAchievements(st);
    const activePet = CREATURES[st.activeCreatureId] || CREATURES.stonewatch;
    const stamps = computeOblastStamps(st);
    const stampedCount = stamps.filter((s) => s.stamped).length;
    const bingoDone = countDetailBingo(st);
    const accObj = st.activeAccessory && PET_ACCESSORIES[st.activeAccessory] ? PET_ACCESSORIES[st.activeAccessory] : null;
    const moodObj = st.activeMood && PET_MOODS[st.activeMood] ? PET_MOODS[st.activeMood] : null;
    const nextHint = rank.next
      ? ` (до «${escapeHtml(rank.next.title)}»: ${rank.next.minPoints - totalPoints} очков)`
      : ' (максимальный ранг!)';

    const payload = {
      chat_id: chatId,
      text:
        `🏅 <b>Профиль исследователя: ${escapeHtml(st.name)}</b>\n` +
        `${rank.badge} Ранг: <b>${escapeHtml(rank.title)}</b>${nextHint}\n` +
        `<code>${renderProgressBar(st.viewedPlaces.length, PLACES.length, 10)}</code>\n\n` +
        `• ✨ Очки активности: <b>${totalPoints}</b>\n` +
        `• 🏛 Просмотрено мест: <b>${st.viewedPlaces.length} / ${PLACES.length}</b>\n` +
        `• ✅ Подтверждено на месте: <b>${(st.verifiedPlaces || []).length} / ${PLACES.length}</b>\n` +
        `• 🛂 Штампы областей: <b>${stampedCount} / 6</b>\n` +
        `• 🔍 Фото-бинго деталей: <b>${bingoDone}</b>\n` +
        `• ⭐ В избранном: <b>${st.favorites.length}</b>\n` +
        `• 📝 Полевые заметки: <b>${(st.reviews || []).length}</b>\n` +
        `• 🧠 Викторина: <b>${st.quizCorrect} / ${st.quizAnswered}</b> (серия: ${st.quizStreak})\n` +
        `• 🐾 Спутники (${unlockedCreatures.size}/8): ${creatureLine}\n` +
        `• ✦ Активный спутник: ${activePet.icon} <b>${escapeHtml(activePet.name)}</b>` +
        (accObj ? ` · ${accObj.icon} ${escapeHtml(accObj.name)}` : '') +
        (moodObj ? ` · ${moodObj.icon} ${escapeHtml(moodObj.name)}` : '') +
        `\n\n` +
        (achievements.length
          ? `<b>Достижения (${achievements.length}):</b>\n${achievements.map((a) => `  ${escapeHtml(a)}`).join('\n')}`
          : '<blockquote>Открывай карточки памятников и проходи викторину, чтобы получить первые бейджи!</blockquote>'),
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🪪 Паспорт путешественника', callback_data: 'passport_view' },
            { text: '🔍 Фото-бинго', callback_data: 'bingo_menu' },
          ],
          [
            { text: `🐾 Мои хранители (${unlockedCreatures.size}/8)`, callback_data: 'creatures_view' },
            { text: '🔄 Синхронизация с сайтом', callback_data: 'sync_menu' },
          ],
          [
            { text: '📱 Бестиарий в Mini App', web_app: { url: buildSyncedMiniAppUrl(st, userId, chatId, { section: 'collection' }) } },
            { text: '🧠 Викторина', callback_data: 'quiz_next' },
          ],
          [{ text: '🏠 Главное меню', callback_data: 'home' }],
        ],
      },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendCreaturesMenu(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    await refreshUserSyncIfStale(userId, st);
    const unlocked = getUnlockedCreatures(st);
    const activeId = unlocked.has(st.activeCreatureId) ? st.activeCreatureId : 'stonewatch';
    const { accessories, moods } = getUnlockedAccessoriesAndMoods(st);
    const lines = Object.values(CREATURES).map((c) => {
      const has = unlocked.has(c.id);
      const isCurrent = c.id === activeId;
      return `${has ? c.icon : '🔒'} <b>${escapeHtml(c.name)}</b>${isCurrent ? ' ✦' : ''} — ${
        has ? escapeHtml(c.power) : '<i>подтверди визит (фото + гео ≤ 2,5 км) у связанного памятника</i>'
      }`;
    });
    const pickButtons = Object.values(CREATURES)
      .filter((c) => unlocked.has(c.id))
      .map((c) => ({
        text: `${c.id === activeId ? '✅ ' : ''}${c.icon} ${c.name.split(' ')[0]}`,
        callback_data: `select_creature:${c.id}`,
      }));
    const pickRows = [];
    for (let i = 0; i < pickButtons.length; i += 2) {
      pickRows.push(pickButtons.slice(i, i + 2));
    }
    const accButtons = Array.from(accessories).map((accId) => {
      const acc = PET_ACCESSORIES[accId];
      return {
        text: `${st.activeAccessory === accId ? '✅ ' : ''}${acc.icon} ${acc.name}`,
        callback_data: `acc_pick:${accId}`,
      };
    });
    for (let i = 0; i < accButtons.length; i += 2) {
      pickRows.push(accButtons.slice(i, i + 2));
    }
    const moodButtons = Array.from(moods).map((moodId) => {
      const mood = PET_MOODS[moodId];
      return {
        text: `${st.activeMood === moodId ? '✅ ' : ''}${mood.icon} ${mood.name.split(' ')[0]}`,
        callback_data: `mood_pick:${moodId}`,
      };
    });
    for (let i = 0; i < moodButtons.length; i += 2) {
      pickRows.push(moodButtons.slice(i, i + 2));
    }

    const activeAcc = st.activeAccessory && PET_ACCESSORIES[st.activeAccessory] ? PET_ACCESSORIES[st.activeAccessory] : null;
    const activeMood = st.activeMood && PET_MOODS[st.activeMood] ? PET_MOODS[st.activeMood] : null;
    const gearSummary =
      `\n🎭 Аксессуар: <b>${activeAcc ? `${activeAcc.icon} ${escapeHtml(activeAcc.name)}` : 'не надет'}</b> (${accessories.size}/${Object.keys(PET_ACCESSORIES).length})` +
      `\n💫 Эмоция: <b>${activeMood ? `${activeMood.icon} ${escapeHtml(activeMood.name)}` : 'обычная'}</b> (${moods.size}/${Object.keys(PET_MOODS).length})`;

    const payload = {
      chat_id: chatId,
      text:
        `🐾 <b>Бестиарий хранителей (${unlocked.size} / 8)</b>\n\n` +
        `${lines.join('\n')}${gearSummary}\n\n` +
        `<blockquote>Выбери спутника, аксессуар или редкую эмоцию (открываются в 🔍 Фото-бинго деталей).</blockquote>`,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          ...pickRows,
          [
            { text: '🔍 Фото-бинго (открыть декор)', callback_data: 'bingo_menu' },
            { text: '🔄 Синхронизация с сайтом', callback_data: 'sync_menu' },
          ],
          [
            { text: '🏰 Открывать новые места', callback_data: 'regions' },
            { text: '⬅ К профилю', callback_data: 'stats_view' },
          ],
          [{ text: '🏠 Главное меню', callback_data: 'home' }],
        ],
      },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function sendPhotoSpotsMenu(chatId, placeId, editMessageId = null) {
    const place = PLACE_MAP.get(placeId);
    if (!place) return;
    const spots = getPlacePhotoSpots(placeId);
    const lines = spots.map(
      (sp, idx) =>
        `<b>${idx + 1}. ${escapeHtml(sp.title)}</b>\n` +
        `📍 <code>${sp.lat.toFixed(5)}, ${sp.lon.toFixed(5)}</code>\n` +
        `☀️ Лучший свет: <i>${escapeHtml(sp.bestTime)}</i>\n` +
        `💡 ${escapeHtml(sp.tip)}`,
    );
    const rows = spots.map((sp, idx) => [
      { text: `📍 Точка ${idx + 1} на карте`, callback_data: `spot_loc:${placeId}:${idx}` },
      { text: `🌐 Панорама ${idx + 1}`, url: buildYandexPanoramaUrl(sp.lat, sp.lon, place.name) },
    ]);
    rows.push([
      { text: '🎭 Радиоспектакль', callback_data: `audioquest:${placeId}` },
      { text: '🔍 Фото-бинго', callback_data: `bingo_place:${placeId}` },
    ]);
    rows.push([
      { text: '⬅ К карточке места', callback_data: `place:${placeId}` },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);
    await editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text:
        `📸 <b>Точки лучшего ракурса · ${escapeHtml(place.name)}</b>\n` +
        `<blockquote>Координаты и подсказки по свету для самых выразительных фотографий и живой панорамы:</blockquote>\n\n` +
        lines.join('\n\n'),
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    });
  }

  async function sendAudioQuestCard(chatId, userId, placeId, { autoPlayVoice = true } = {}) {
    const quest = getPlaceAudioQuest(placeId);
    const place = PLACE_MAP.get(placeId);
    if (!quest || !place) return;
    const st = getUserState(userId);
    if (!st.viewedPlaces.includes(placeId)) {
      st.viewedPlaces.push(placeId);
      scheduleSave();
    }
    const dialogHtml = quest.lines
      .map((line) => {
        const who = line.speaker === 'alice' ? '💬 <b>Алиса</b>' : `${quest.companion.icon} <b>${escapeHtml(quest.companion.name.split(' — ')[0])}</b>`;
        return `${who}: «${escapeHtml(line.text)}»`;
      })
      .join('\n\n');

    await tgApi('sendMessage', {
      chat_id: chatId,
      text:
        `🎭 <b>Аудиоквест-спектакль (~1 мин) · ${escapeHtml(place.name)}</b>\n` +
        `<i>${escapeHtml(quest.title)}</i>\n\n` +
        `${dialogHtml}`,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '📸 Лучшие ракурсы', callback_data: `spots:${placeId}` },
            { text: '🔍 Фото-бинго', callback_data: `bingo_place:${placeId}` },
          ],
          [
            { text: '🎧 Обычный аудиогид', callback_data: `audio:${placeId}` },
            { text: '⬅ К месту', callback_data: `place:${placeId}` },
          ],
        ],
      },
    });

    if (autoPlayVoice) {
      await tgApi('sendChatAction', { chat_id: chatId, action: 'record_voice' }).catch(() => {});
      try {
        const synth = await synthesizeHumanVoiceAudio(quest.speechText, { fetchFn, geminiApiKey, workerUrl });
        const ogg = await convertAudioToTelegramOgg(synth.bytes, synth.mimeType);
        const form = new FormData();
        form.append('chat_id', String(chatId));
        form.append('caption', `🎭 <i>${escapeHtml(quest.title)}</i>`);
        form.append('parse_mode', 'HTML');
        form.append('voice', new Blob([ogg.bytes], { type: ogg.mime }), ogg.filename);
        await tgApi('sendVoice', form);
      } catch {
        // Fallback already rendered as full dialogue text above
      }
    }
  }

  async function sendPlaceBingo(chatId, userId, placeId, editMessageId = null) {
    const place = PLACE_MAP.get(placeId);
    if (!place) return;
    const st = getUserState(userId);
    const items = getPlaceBingoItems(placeId);
    const doneIndices = new Set(Array.isArray(st.detailBingo?.[placeId]) ? st.detailBingo[placeId] : []);
    const lines = items.map((item, idx) => {
      const done = doneIndices.has(idx);
      const rewardLabel = item.accessoryId && PET_ACCESSORIES[item.accessoryId]
        ? `${PET_ACCESSORIES[item.accessoryId].icon} ${PET_ACCESSORIES[item.accessoryId].name}`
        : item.moodId && PET_MOODS[item.moodId]
          ? `${PET_MOODS[item.moodId].icon} ${PET_MOODS[item.moodId].name}`
          : '+15 очков';
      return `${done ? '✅' : '⬜'} <b>${escapeHtml(item.title)}</b>\n   <i>${escapeHtml(item.hint)}</i>\n   Награда: ${escapeHtml(rewardLabel)}`;
    });

    const rows = items.map((item, idx) => {
      const done = doneIndices.has(idx);
      const shortTitle = item.title.length > 26 ? `${item.title.slice(0, 24)}…` : item.title;
      return [
        { text: `${done ? '✅' : '📷'} Фото: ${shortTitle}`, callback_data: `bingo_photo:${placeId}:${idx}` },
        { text: done ? '✔ Найдено' : 'Отметить вручную', callback_data: `bingo_mark:${placeId}:${idx}` },
      ];
    });
    rows.push([
      { text: '🐾 Хранители и аксессуары', callback_data: 'creatures_view' },
      { text: '🔍 Все объекты бинго', callback_data: 'bingo_menu' },
    ]);
    rows.push([
      { text: '⬅ К месту', callback_data: `place:${placeId}` },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);

    await editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text:
        `🔍 <b>Охотник за деталями (Фото-бинго) · ${escapeHtml(place.name)}</b>\n` +
        `<blockquote>Находи редкие детали архитектуры на месте: нажми «📷 Фото», пришли снимок детали или отметь находку, чтобы открыть аксессуар или эмоцию питомца.</blockquote>\n\n` +
        lines.join('\n\n'),
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    });
  }

  async function sendBingoMenu(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    await refreshUserSyncIfStale(userId, st);
    const doneTotal = countDetailBingo(st);
    const { accessories, moods } = getUnlockedAccessoriesAndMoods(st);
    const featuredIds = ['mir', 'nesvizh', 'lida', 'kolozha', 'gervyaty', 'kossovo', 'kamenets', 'grodno'];
    const rows = [];
    for (let i = 0; i < featuredIds.length; i += 2) {
      rows.push(
        featuredIds.slice(i, i + 2).map((pid) => {
          const p = PLACE_MAP.get(pid);
          const got = Array.isArray(st.detailBingo?.[pid]) ? st.detailBingo[pid].length : 0;
          const total = getPlaceBingoItems(pid).length;
          return { text: `${p.icon} ${p.name.split(' ')[0]} (${got}/${total})`, callback_data: `bingo_place:${pid}` };
        }),
      );
    }
    rows.push([
      { text: '🐾 Аксессуары и эмоции', callback_data: 'creatures_view' },
      { text: '📱 Фото-бинго на сайте', web_app: { url: buildSyncedMiniAppUrl(st, userId, chatId, { section: 'collection' }) } },
    ]);
    rows.push([{ text: '🏠 Главное меню', callback_data: 'home' }]);

    await editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text:
        `🔍 <b>Охотник за деталями (Фото-бинго)</b>\n\n` +
        `• Найдено деталей: <b>${doneTotal}</b>\n` +
        `• Открыто аксессуаров: <b>${accessories.size} / ${Object.keys(PET_ACCESSORIES).length}</b>\n` +
        `• Редких эмоций: <b>${moods.size} / ${Object.keys(PET_MOODS).length}</b>\n\n` +
        `<blockquote>Выбери памятник, чтобы искать на фасадах гербы, бойницы, витражи, майолику и старинные фонари.</blockquote>`,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    });
  }

  async function sendEventsMenu(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    await refreshUserSyncIfStale(userId, st);
    const events = getUpcomingEvents(new Date()).slice(0, 6);
    const subOn = st.eventReminders !== false;
    const lines = events.map((ev) => {
      const whenLabel = ev.daysUntil <= 0 ? 'сегодня' : ev.daysUntil === 1 ? 'завтра' : `через ${ev.daysUntil} дн.`;
      return (
        `${ev.icon} <b>${escapeHtml(ev.title)}</b>\n` +
        `📅 <b>${escapeHtml(ev.dateIso)}</b> (${whenLabel}) · ${escapeHtml(ev.timeHint)}\n` +
        `🏰 ${escapeHtml(ev.placeName)} · <i>${escapeHtml(ev.category)}</i>`
      );
    });
    const rows = events.slice(0, 4).map((ev) => [
      { text: `${ev.icon} ${ev.placeName} (${ev.dateIso.slice(5)})`, callback_data: `place:${ev.placeId}` },
    ]);
    rows.push([
      {
        text: subOn ? '🔔 Напоминания за 2–3 дня: ВКЛ' : '🔕 Напоминания: ВЫКЛ',
        callback_data: 'events_sub_toggle',
      },
    ]);
    rows.push([
      { text: '📱 Календарь на сайте', web_app: { url: buildSyncedMiniAppUrl(st, userId, chatId, { section: 'events-section' }) } },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);

    await editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text:
        `🎭 <b>Афиша замков, турниров и реставраций</b>\n` +
        `<blockquote>Бот автоматически напоминает за 2–3 дня до ночных экскурсий, рыцарских турниров и новых экспозиций (подписка: <b>${subOn ? 'включена' : 'выключена'}</b>).</blockquote>\n\n` +
        lines.join('\n\n'),
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    });
  }

  async function sendTravelerPassport(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    await refreshUserSyncIfStale(userId, st);
    const totalPoints = getTotalPoints(st);
    const rank = getTravelerRank(totalPoints);
    const stamps = computeOblastStamps(st);
    const stampedCount = stamps.filter((s) => s.stamped).length;
    const activePet = CREATURES[st.activeCreatureId] || CREATURES.stonewatch;
    const accObj = st.activeAccessory && PET_ACCESSORIES[st.activeAccessory] ? PET_ACCESSORIES[st.activeAccessory] : null;
    const moodObj = st.activeMood && PET_MOODS[st.activeMood] ? PET_MOODS[st.activeMood] : null;
    const bingoDone = countDetailBingo(st);

    const token = encodePassportShareData({
      name: st.name,
      visited: (st.verifiedPlaces || []).filter((id) => PLACE_MAP.has(id)),
      verified: st.verifiedPlaces || [],
      activeCreatureId: st.activeCreatureId || 'stonewatch',
      activeAccessory: st.activeAccessory || '',
      activeMood: st.activeMood || '',
      bingoCount: bingoDone,
      points: totalPoints,
    });
    const shareUrl = new URL(normalizedUrl);
    shareUrl.searchParams.set('passport', token);

    const stampLines = stamps
      .map((s) => `${s.completed ? '🏅' : s.stamped ? '🛂' : '⬜'} <b>${escapeHtml(s.shortName)}</b> — ${s.visitedCount}/${s.totalCount}`)
      .join('\n');

    await editOrSend(chatId, editMessageId, {
      chat_id: chatId,
      text:
        `🪪 <b>Публичный паспорт путешественника</b>\n\n` +
        `👤 Владелец: <b>${escapeHtml(st.name)}</b>\n` +
        `🏅 Ранг: ${rank.badge} <b>${escapeHtml(rank.title)}</b> (${totalPoints} оч.)\n` +
        `🐾 Спутник: ${activePet.icon} <b>${escapeHtml(activePet.name)}</b>` +
        (accObj ? ` · ${accObj.icon} ${escapeHtml(accObj.name)}` : '') +
        (moodObj ? ` · ${moodObj.icon} ${escapeHtml(moodObj.name)}` : '') +
        `\n🔍 Фото-бинго деталей: <b>${bingoDone}</b>\n\n` +
        `<b>Штампы областей (${stampedCount}/6):</b>\n${stampLines}\n\n` +
        `🔗 Публичная ссылка для друзей и одноклассников:\n<code>${escapeHtml(shareUrl.toString())}</code>`,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [{ text: '🪪 Открыть карточку-паспорт в браузере', url: shareUrl.toString() }],
          [{ text: '📱 Редактировать / скачать PNG в Mini App', web_app: { url: buildSyncedMiniAppUrl(st, userId, chatId, { section: 'passport-section' }) } }],
          [
            { text: '⬅ К профилю', callback_data: 'stats_view' },
            { text: '🏠 Главное меню', callback_data: 'home' },
          ],
        ],
      },
    });
  }

  async function downloadTelegramFile(fileId) {
    if (!fileId) throw new Error('Missing Telegram file_id');
    if (fetchTelegramFile) {
      const custom = await fetchTelegramFile(fileId);
      if (custom?.bytes) return custom;
    }
    const fileInfo = await tgApi('getFile', { file_id: fileId });
    const filePath = String(fileInfo?.file_path || '').trim();
    const directUrl = fileInfo?.file_url || (botToken && filePath ? `https://api.telegram.org/file/bot${botToken}/${filePath}` : '');
    if (!directUrl) throw new Error('Telegram file URL unavailable');
    const res = await fetchFn(directUrl, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`File download HTTP ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    const mimeType = (res.headers.get('content-type') || (filePath.endsWith('.jpg') ? 'image/jpeg' : 'audio/ogg')).split(';')[0].trim();
    return { bytes, mimeType, filePath };
  }

  async function transcribeAudioBytes(bytes, mimeType = 'audio/ogg') {
    if (transcribeVoice) {
      const txt = await transcribeVoice(bytes, mimeType);
      if (txt) return String(txt).trim();
    }
    const base64Audio = Buffer.from(bytes).toString('base64');
    if (geminiApiKey) {
      const transcript = await callGeminiHydrogen(
        'Расшифруй русскоязычное голосовое сообщение максимально точно дословно. Верни ТОЛЬКО расшифрованный текст вопроса без комментариев и кавычек.',
        [
          {
            inlineData: {
              mimeType: mimeType || 'audio/ogg',
              data: base64Audio,
            },
          },
          { text: 'Расшифруй это голосовое сообщение на русском языке.' },
        ],
        { maxOutputTokens: 220, temperature: 0.1 },
      );
      if (transcript) return transcript.replace(/^["'«]+|["'»]+$/g, '').trim();
    }
    if (workerUrl && enableLiveSearch) {
      const res = await fetchFn(workerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Origin: 'https://alexandrpolish666-netizen.github.io',
        },
        body: JSON.stringify({
          mode: 'stt',
          audioBase64: base64Audio,
          mimeType: mimeType || 'audio/ogg',
        }),
        signal: AbortSignal.timeout(12000),
      }).catch(() => null);
      if (res?.ok) {
        const data = await res.json().catch(() => null);
        if (typeof data?.text === 'string' && data.text.trim()) {
          return data.text.trim();
        }
      }
    }
    return '';
  }

  async function verifyBingoPhotoWithAi(photoBytes, mimeType, placeId, detailItem) {
    const place = PLACE_MAP.get(placeId);
    const placeTitle = place ? `${place.name} (${place.town})` : placeId;
    const base64Img = Buffer.from(photoBytes).toString('base64');
    if (geminiApiKey) {
      const reply = await callGeminiHydrogen(
        'Ты проверяешь фото для туристического фото-бинго по архитектуре Беларуси. Отвечай строго в JSON: {"matched": boolean, "confidence": number, "reason": "коротко по-русски"}.',
        [
          { inlineData: { mimeType: mimeType || 'image/jpeg', data: base64Img } },
          { text: `Проверь, видна ли на фото деталь «${detailItem.title}» (${detailItem.hint}) у объекта «${placeTitle}» или характерная деталь старинной архитектуры.` },
        ],
        { maxOutputTokens: 160, temperature: 0.15 },
      );
      if (reply) {
        const match = reply.match(/\{[\s\S]*\}/);
        if (match) {
          try {
            const parsed = JSON.parse(match[0]);
            return {
              available: true,
              matched: Boolean(parsed.matched),
              reason: String(parsed.reason || '').trim(),
            };
          } catch {
            // ignore malformed JSON
          }
        }
      }
    }
    if (workerUrl && enableLiveSearch) {
      const res = await fetchFn(workerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Origin: 'https://alexandrpolish666-netizen.github.io',
        },
        body: JSON.stringify({
          mode: 'verify-detail',
          placeId,
          placeName: placeTitle,
          detailTitle: detailItem.title,
          detailHint: detailItem.hint,
          imageBase64: base64Img,
          mimeType: mimeType || 'image/jpeg',
        }),
        signal: AbortSignal.timeout(12000),
      }).catch(() => null);
      if (res?.ok) {
        const data = await res.json().catch(() => null);
        if (data && typeof data.matched === 'boolean') {
          return { available: true, matched: data.matched, reason: String(data.reason || '').trim() };
        }
      }
    }
    return { available: false, matched: false, reason: 'Не удалось связаться со зрением ИИ.' };
  }

  async function verifyVisitPhotoWithAi(photoBytes, mimeType, placeId) {
    const place = PLACE_MAP.get(placeId);
    const placeTitle = place ? `${place.name} (${place.town})` : placeId;
    const base64Img = Buffer.from(photoBytes).toString('base64');
    if (geminiApiKey) {
      const reply = await callGeminiHydrogen(
        'Ты строго проверяешь фото визита туриста к памятнику Беларуси. Отклоняй скриншоты, фото экрана монитора/телефона и рисунки. Отвечай строго в JSON: {"matches": boolean, "isScreenOrIllustration": boolean, "confidence": number, "reason": "коротко по-русски"}.',
        [
          { inlineData: { mimeType: mimeType || 'image/jpeg', data: base64Img } },
          { text: `Определи, является ли это реальным уличным фото памятника «${placeTitle}», а не скриншотом, картинкой или фото с экрана.` },
        ],
        { maxOutputTokens: 180, temperature: 0.1 },
      );
      if (reply) {
        const match = reply.match(/\{[\s\S]*\}/);
        if (match) {
          try {
            const parsed = JSON.parse(match[0]);
            return {
              available: true,
              matches: Boolean(parsed.matches),
              isScreenOrIllustration: Boolean(parsed.isScreenOrIllustration),
              confidence: Number(parsed.confidence) || 0,
              reason: String(parsed.reason || '').trim(),
            };
          } catch {
            // ignore malformed JSON
          }
        }
      }
    }
    if (workerUrl) {
      const res = await fetchFn(workerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Origin: 'https://alexandrpolish666-netizen.github.io',
        },
        body: JSON.stringify({
          mode: 'verify-visit',
          placeId,
          placeName: placeTitle,
          imageBase64: base64Img,
          mimeType: mimeType || 'image/jpeg',
        }),
        signal: AbortSignal.timeout(14000),
      }).catch(() => null);
      if (res?.ok) {
        const data = await res.json().catch(() => null);
        if (data && data.available !== false && typeof data.matches === 'boolean') {
          return {
            available: true,
            matches: Boolean(data.matches),
            isScreenOrIllustration: Boolean(data.isScreenOrIllustration),
            confidence: Number(data.confidence) || 0,
            reason: String(data.reason || '').trim(),
          };
        }
      }
    }
    return {
      available: false,
      matches: false,
      isScreenOrIllustration: false,
      confidence: 0,
      reason: 'Сервис ИИ-проверки фото временно недоступен.',
    };
  }

  async function handleVoiceMessage(chatId, userId, voiceObj) {
    const st = getUserState(userId);
    await tgApi('sendChatAction', { chat_id: chatId, action: 'typing' }).catch(() => {});
    try {
      const file = await downloadTelegramFile(voiceObj.file_id);
      const transcript = await transcribeAudioBytes(file.bytes, voiceObj.mime_type || file.mimeType || 'audio/ogg');
      if (!transcript) {
        await tgApi('sendMessage', {
          chat_id: chatId,
          text: '🎙 Не удалось разобрать голосовое сообщение — попробуй сказать чуть громче или напиши вопрос текстом.',
          reply_markup: { inline_keyboard: [[{ text: '🏠 Главное меню', callback_data: 'home' }]] },
        });
        return true;
      }
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: `🎙 <i>Услышала:</i> «${escapeHtml(transcript)}»`,
        parse_mode: 'HTML',
      }).catch(() => {});
      await answerWithAliceOrBison(chatId, userId, transcript, st.chatMode === 'bison' ? 'bison' : 'alice', {
        autoVoiceReply: true,
      });
      return true;
    } catch {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: '🎙 Не получилось загрузить голосовое сообщение — попробуй ещё раз или задай вопрос текстом.',
      }).catch(() => {});
      return true;
    }
  }

  async function handleBingoPhotoMessage(chatId, userId, photos) {
    const st = getUserState(userId);
    const target = st.pendingBingoTarget;
    if (!target || !PLACE_MAP.has(target.placeId)) return false;
    const item = getPlaceBingoItems(target.placeId)[target.detailIdx];
    if (!item) return false;
    const largest = Array.isArray(photos) ? photos[photos.length - 1] : null;
    if (!largest?.file_id) return false;

    await tgApi('sendChatAction', { chat_id: chatId, action: 'typing' }).catch(() => {});
    try {
      const file = await downloadTelegramFile(largest.file_id);
      const verdict = await verifyBingoPhotoWithAi(file.bytes, file.mimeType || 'image/jpeg', target.placeId, item);
      if (verdict.available && !verdict.matched) {
        await tgApi('sendMessage', {
          chat_id: chatId,
          text:
            `📷 Похоже, деталь «<b>${escapeHtml(item.title)}</b>» не попала в кадр.\n` +
            (verdict.reason ? `<i>${escapeHtml(verdict.reason)}</i>\n\n` : '\n') +
            `Пришли другое фото поближе или отметь находку вручную:`,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                { text: '✔ Отметить вручную', callback_data: `bingo_mark:${target.placeId}:${target.detailIdx}` },
                { text: '⬅ К бинго места', callback_data: `bingo_place:${target.placeId}` },
              ],
            ],
          },
        });
        return true;
      }

      st.pendingBingoTarget = null;
      const res = unlockBingoDetail(st, target.placeId, target.detailIdx);
      st.syncUpdatedAt = Date.now();
      st.lastCloudPullAt = Date.now();
      scheduleSave();
      syncWithCloudWorker(userId, st, { pushOnly: true }).catch(() => {});
      const place = PLACE_MAP.get(target.placeId);
      const rewardLine = res.rewardAccessory
        ? `\n🎁 Открыт аксессуар: <b>${res.rewardAccessory.icon} ${escapeHtml(res.rewardAccessory.name)}</b>`
        : res.rewardMood
          ? `\n💫 Открыта эмоция питомца: <b>${res.rewardMood.icon} ${escapeHtml(res.rewardMood.name)}</b>`
          : '';
      await tgApi('sendMessage', {
        chat_id: chatId,
        text:
          `✅ <b>Деталь засчитана в Фото-бинго!</b>\n` +
          `🏛 ${escapeHtml(place?.name || target.placeId)} · <b>${escapeHtml(item.title)}</b>` +
          (verdict.reason ? `\n<i>${escapeHtml(verdict.reason)}</i>` : '') +
          rewardLine +
          `\n✨ +15 очков исследователя!`,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [
              { text: '🐾 Примерить питомцу', callback_data: 'creatures_view' },
              { text: '🔍 Дальше к бинго', callback_data: `bingo_place:${target.placeId}` },
            ],
          ],
        },
      });
      return true;
    } catch {
      return false;
    }
  }

  async function handleVisitPhotoMessage(chatId, userId, fileId, mimeHint = 'image/jpeg') {
    const st = getUserState(userId);
    const target = st.pendingVisitTarget;
    if (!target || !PLACE_MAP.has(target.placeId)) return false;
    const place = PLACE_MAP.get(target.placeId);
    await tgApi('sendChatAction', { chat_id: chatId, action: 'typing' }).catch(() => {});
    try {
      const file = await downloadTelegramFile(fileId);
      const exif = extractExifFromBytes(file.bytes);
      const exifDistKm =
        exif && Number.isFinite(exif.lat) && Number.isFinite(exif.lon)
          ? haversineKm(exif.lat, exif.lon, place.coords[1], place.coords[0])
          : null;
      const freshLastLoc =
        st.lastLocation &&
        Number.isFinite(st.lastLocation.lat) &&
        Number.isFinite(st.lastLocation.lon) &&
        (!st.lastLocation.checkedAt || Date.now() - Number(st.lastLocation.checkedAt) <= 30 * 60 * 1000)
          ? st.lastLocation
          : null;
      const liveDistKm = freshLastLoc
        ? haversineKm(freshLastLoc.lat, freshLastLoc.lon, place.coords[1], place.coords[0])
        : null;
      const bestDistKm = [exifDistKm, liveDistKm].filter((d) => d !== null).sort((a, b) => a - b)[0] ?? null;
      const locOk = Boolean((exifDistKm !== null && exifDistKm <= 2.5) || (liveDistKm !== null && liveDistKm <= 2.5) || target.locationOk);

      const verdict = await verifyVisitPhotoWithAi(file.bytes, file.mimeType || mimeHint || 'image/jpeg', place.id);
      if (!verdict.available) {
        await tgApi('sendMessage', {
          chat_id: chatId,
          text:
            `⚠ <b>ИИ-проверка фото сейчас недоступна в боте.</b>\n` +
            `Открой подтверждение визита на сайте (в Mini App), где также работает локальная проверка фото.`,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [{ text: '📱 Подтвердить на сайте', web_app: { url: buildSyncedMiniAppUrl(st, userId, chatId, { section: 'map-route' }) } }],
              [{ text: '⬅ К месту', callback_data: `place:${place.id}` }],
            ],
          },
        });
        return true;
      }

      if (verdict.isScreenOrIllustration) {
        await tgApi('sendMessage', {
          chat_id: chatId,
          text:
            `🚫 <b>Визит отклонён: обнаружен экран или иллюстрация</b>\n` +
            `${escapeHtml(verdict.reason || 'Сделай реальное фото памятника прямо на месте, а не с экрана или рисунка.')}`,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [[{ text: '❌ Отмена проверки', callback_data: 'visit_cancel' }]],
          },
        });
        return true;
      }

      if (!verdict.matches) {
        await tgApi('sendMessage', {
          chat_id: chatId,
          text:
            `📷 <b>На фото не распознан объект «${escapeHtml(place.name)}»</b>\n` +
            `${escapeHtml(verdict.reason || 'Попробуй другой ракурс, где хорошо виден сам памятник.')}`,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [[{ text: '❌ Отмена проверки', callback_data: 'visit_cancel' }]],
          },
        });
        return true;
      }

      if (!locOk) {
        const distHint = bestDistKm !== null ? `Сейчас до объекта ~${bestDistKm.toFixed(1)} км (нужно ≤ 2,5 км).` : 'Нет подтверждения геопозиции ≤ 2,5 км.';
        await tgApi('sendMessage', {
          chat_id: chatId,
          text:
            `📍 <b>Фото похоже на «${escapeHtml(place.name)}», но не подтверждена геолокация!</b>\n` +
            `${escapeHtml(distHint)}\n\n` +
            `Отправь свою геопозицию кнопкой ниже <b>«📡 Отправить мою геолокацию»</b> или пришли оригинал снимка <b>как файл (без сжатия)</b> с GPS EXIF.`,
          parse_mode: 'HTML',
          reply_markup: buildLocationRequestKeyboard(),
        });
        return true;
      }

      st.pendingVisitTarget = null;
      const prevCreatures = getUnlockedCreatures(st);
      if (!st.verifiedPlaces.includes(place.id)) st.verifiedPlaces.push(place.id);
      if (!st.viewedPlaces.includes(place.id)) st.viewedPlaces.push(place.id);
      const nextCreatures = getUnlockedCreatures(st);
      const creature = CREATURES[place.creature];
      const unlockedJustNow = creature && nextCreatures.has(creature.id) && !prevCreatures.has(creature.id);
      if (unlockedJustNow && !Array.isArray(st.notifiedCreatures)) st.notifiedCreatures = [];
      if (unlockedJustNow && !st.notifiedCreatures.includes(creature.id)) st.notifiedCreatures.push(creature.id);
      st.syncUpdatedAt = Date.now();
      st.lastCloudPullAt = Date.now();
      scheduleSave();
      syncWithCloudWorker(userId, st, { pushOnly: true }).catch(() => {});

      const distLabel = Number.isFinite(bestDistKm) ? `${bestDistKm.toFixed(1)} км` : '≤ 2,5 км';
      await tgApi('sendMessage', {
        chat_id: chatId,
        text:
          `✅ <b>Посещение подтверждено!</b>\n` +
          `🏛 ${escapeHtml(place.name)} (${escapeHtml(distLabel)})\n` +
          `✨ +25 очков исследователя!` +
          (unlockedJustNow
            ? `\n\n🎉 <b>Новый питомец разблокирован:</b> ${creature.icon} <b>${escapeHtml(creature.name)}</b>!\n<i>${escapeHtml(creature.power)}</i>`
            : ''),
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [
              { text: '🐾 Мои хранители', callback_data: 'creatures_view' },
              { text: '⬅ К месту', callback_data: `place:${place.id}` },
            ],
            [{ text: '🏠 Главное меню', callback_data: 'home' }],
          ],
        },
      });
      return true;
    } catch {
      return false;
    }
  }

  async function checkAndNotifyUpcomingEvents(nowMs = Date.now()) {
    const events = getUpcomingEvents(new Date(nowMs)).filter((ev) => ev.daysUntil >= 0 && ev.daysUntil <= 3);
    if (!events.length) return 0;
    let sentCount = 0;
    for (const st of users.values()) {
      if (!st?.lastChatId || st.eventReminders === false) continue;
      if (!Array.isArray(st.notifiedEventKeys)) st.notifiedEventKeys = [];
      for (const ev of events) {
        const key = `${ev.id}:${ev.dateIso}`;
        if (st.notifiedEventKeys.includes(key)) continue;
        const whenText = ev.daysUntil === 0 ? 'уже сегодня' : ev.daysUntil === 1 ? 'завтра' : `через ${ev.daysUntil} дн.`;
        try {
          await tgApi('sendMessage', {
            chat_id: st.lastChatId,
            text:
              `🔔 <b>Напоминание о событии (${whenText})</b>\n\n` +
              `${ev.icon} <b>${escapeHtml(ev.title)}</b>\n` +
              `📅 ${escapeHtml(ev.dateIso)} · ${escapeHtml(ev.timeHint)}\n` +
              `🏰 ${escapeHtml(ev.placeName)} (${escapeHtml(ev.town)})\n` +
              `<blockquote>${escapeHtml(ev.description)}</blockquote>`,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [
                  { text: `🏰 Открыть ${ev.placeName}`, callback_data: `place:${ev.placeId}` },
                  { text: '🎭 Вся афиша', callback_data: 'events_menu' },
                ],
                [{ text: '🔕 Отключить напоминания', callback_data: 'events_sub_toggle' }],
              ],
            },
          });
          st.notifiedEventKeys = [...st.notifiedEventKeys, key].slice(-40);
          scheduleSave();
          sentCount += 1;
          break;
        } catch {
          // Non-fatal single-user send error
        }
      }
    }
    return sentCount;
  }

  async function sendSyncMenu(chatId, userId, editMessageId = null) {
    const st = getUserState(userId);
    await syncWithCloudWorker(userId, st);
    const unlocked = getUnlockedCreatures(st);
    const syncCode = getStateSyncCode(st);
    const cloudKey = `tg_${String(userId).replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const linkedRooms = (st.linkedSyncKeys || []).filter((k) => k && k !== cloudKey);
    const syncedSiteUrl = buildSyncedMiniAppUrl(st, userId, chatId, { section: 'collection' });
    const icons = Array.from(unlocked)
      .map((id) => CREATURES[id]?.icon)
      .filter(Boolean)
      .join(' ');

    const payload = {
      chat_id: chatId,
      text:
        `🔄 <b>Сквозная синхронизация: Бот ↔ Сайт ↔ Mini App</b>\n\n` +
        `🐾 Открыто спутников: <b>${unlocked.size}/8</b> ${icons}\n` +
        `⭐ В избранном: <b>${st.favorites.length}</b> · ✅ Подтверждено визитов: <b>${(st.verifiedPlaces || []).length}/${PLACES.length}</b>\n` +
        `☁ Ключ облака (для любого браузера): <code>${cloudKey}</code>` +
        (linkedRooms.length ? `\n🔗 Связано браузеров: <code>${linkedRooms.join(', ')}</code>` : '') +
        `\n\n<b>Как объединить устройства:</b>\n` +
        `1️⃣ Кнопка <b>«Открыть сайт»</b> сразу связывает сайт, Mini App и бота — избранное, питомцы, маршруты и бинго обновляются в обе стороны.\n` +
        `2️⃣ В обычном браузере открой на сайте блок синхронизации и вставь ключ <code>${cloudKey}</code> (или нажми «Связать с Telegram-ботом»).\n` +
        `3️⃣ Офлайн-код: <code>/sync ${syncCode}</code>`,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [{ text: '📱 Открыть Mini App (всё синхронизируется)', web_app: { url: syncedSiteUrl } }],
          [{ text: '🌐 Открыть сайт в браузере (связать)', url: syncedSiteUrl }],
          [
            { text: `⭐ Избранное (${st.favorites.length})`, callback_data: 'fav_list' },
            { text: `🐾 Хранители (${unlocked.size}/8)`, callback_data: 'creatures_view' },
          ],
          [{ text: '🏠 Главное меню', callback_data: 'home' }],
        ],
      },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function answerWithAliceOrBison(chatId, userId, query, mode = 'alice', options = {}) {
    const st = getUserState(userId);
    await tgApi('sendChatAction', { chat_id: chatId, action: 'typing' }).catch(() => {});
    const startedAt = Date.now();
    const phases =
      mode === 'bison'
        ? ['ищу факты о зубрах и Беловежской пуще…', 'сверяю детали по заповеднику…', 'формулирую короткий ответ…']
        : ['ищу проверенные факты…', 'сопоставляю с путеводителем…', 'формулирую ответ Алисы…'];
    const headerIcon = mode === 'bison' ? '🦬' : '💬';
    const headerTitle = mode === 'bison' ? 'Алиса о зубрах Беларуси' : 'Алиса';

    let statusMessageId = null;
    try {
      const sentStatus = await tgApi('sendMessage', {
        chat_id: chatId,
        text: `${headerIcon} <b>${headerTitle}</b>\n\n⠋ <i>${phases[0]} · ⏱ 0 с</i>`,
        parse_mode: 'HTML',
      });
      statusMessageId = sentStatus?.message_id ?? null;
    } catch {
      statusMessageId = null;
    }

    let phaseIdx = 0;
    let tickCount = 0;
    const chatSpinners = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    const thinkingTimer =
      statusMessageId
        ? setInterval(() => {
            tickCount += 1;
            if (tickCount % 2 === 0) phaseIdx = (phaseIdx + 1) % phases.length;
            const spin = chatSpinners[tickCount % chatSpinners.length];
            const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
            tgApi('editMessageText', {
              chat_id: chatId,
              message_id: statusMessageId,
              text: `${headerIcon} <b>${headerTitle}</b>\n\n${spin} <i>${phases[phaseIdx]} · ⏱ ${elapsedSec} с</i>`,
              parse_mode: 'HTML',
            }).catch(() => {});
            tgApi('sendChatAction', { chat_id: chatId, action: 'typing' }).catch(() => {});
          }, 1500)
        : null;
    thinkingTimer?.unref?.();

    const related = searchPlaces(query).slice(0, 2);
    const shouldWebSearch = query.trim().length >= 4 && (related.length === 0 || query.length > 24);
    const wikiInfo = shouldWebSearch ? await lookupWebKnowledge(query) : null;
    const searchSnippet = wikiInfo?.summary
      ? `Справка из поиска (${wikiInfo.sourceTitle || 'Википедия'}): ${wikiInfo.summary}\n\n`
      : '';
    const historySnippet = st.chatHistory.length
      ? `Контекст прошлых реплик:\n${st.chatHistory.slice(-4).map((h) => `${h.role === 'user' ? 'Пользователь' : 'Алиса'}: ${h.text}`).join('\n')}\n\n`
      : '';
    const promptPrefix =
      mode === 'bison'
        ? 'Ответь коротко и интересно по-русски от имени гида Алисы про европейского зубра и природу Беларуси (2–4 предложения): '
        : 'Ты Алиса — дружелюбный юный гид по архитектуре и достопримечательностям Беларуси и мира. Отвечай понятно, тепло и опирайся на реальные факты из справки, если она дана (2–5 предложений). ';

    try {
      const aiText = await callWorkerChat(`${promptPrefix}\n${searchSnippet}${historySnippet}Вопрос: ${query}`);
      if (thinkingTimer) clearInterval(thinkingTimer);
      st.chatHistory = [...st.chatHistory, { role: 'user', text: query.slice(0, 160) }, { role: 'alice', text: aiText.slice(0, 220) }].slice(-6);
      scheduleSave();

      voiceReplySeq += 1;
      const voiceId = `v${voiceReplySeq}`;
      if (pendingVoiceReplies.size >= MAX_VOICE_REPLIES) {
        const oldestKey = pendingVoiceReplies.keys().next().value;
        if (oldestKey !== undefined) pendingVoiceReplies.delete(oldestKey);
      }
      pendingVoiceReplies.set(voiceId, aiText);

      const buttons = related.map((p) => [{ text: `${p.icon} ${p.name}`, callback_data: `place:${p.id}` }]);
      buttons.push([{ text: '🔊 Послушать ответ', callback_data: `voice_reply:${voiceId}` }]);
      buttons.push([
        { text: mode === 'bison' ? '🎲 Ещё факт о зубре' : '💬 Ещё вопрос Алисе', callback_data: mode === 'bison' ? 'bison_fact' : 'alice_menu' },
        { text: '🏠 Главное меню', callback_data: 'home' },
      ]);
      const finalPayload = {
        chat_id: chatId,
        text: `${mode === 'bison' ? '🦬' : '💬'} <b>${mode === 'bison' ? 'О зубрах Беларуси' : 'Алиса'}</b>\n\n${escapeHtml(aiText)}`,
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: buttons },
      };
      await editOrSend(chatId, statusMessageId, finalPayload);
      if (options?.autoVoiceReply) {
        await tgApi('sendChatAction', { chat_id: chatId, action: 'record_voice' }).catch(() => {});
        try {
          const synth = await synthesizeHumanVoiceAudio(aiText, { fetchFn, geminiApiKey, workerUrl });
          const ogg = await convertAudioToTelegramOgg(synth.bytes, synth.mimeType);
          const form = new FormData();
          form.append('chat_id', String(chatId));
          form.append('caption', '🎙 <i>Голосовой ответ Алисы</i>');
          form.append('parse_mode', 'HTML');
          form.append('voice', new Blob([ogg.bytes], { type: ogg.mime }), ogg.filename);
          await tgApi('sendVoice', form);
        } catch {
          // Text reply already delivered
        }
      }
    } catch {
      if (thinkingTimer) clearInterval(thinkingTimer);
      const fallbackText = wikiInfo?.summary || localAliceFallback(query);
      const fallbackBody = wikiInfo?.summary
        ? `<b>${escapeHtml(wikiInfo.sourceTitle || 'Справка из поиска')}:</b>\n${escapeHtml(wikiInfo.summary)}`
        : localAliceFallback(query);
      await editOrSend(chatId, statusMessageId, {
        chat_id: chatId,
        text: `💬 <b>Алиса</b>\n\n${fallbackBody}`,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [[{ text: '🏰 Каталог мест', callback_data: 'regions' }, { text: '🏠 Главное меню', callback_data: 'home' }]],
        },
      });
      if (options?.autoVoiceReply && fallbackText) {
        try {
          const synth = await synthesizeHumanVoiceAudio(fallbackText, { fetchFn, geminiApiKey, workerUrl });
          const ogg = await convertAudioToTelegramOgg(synth.bytes, synth.mimeType);
          const form = new FormData();
          form.append('chat_id', String(chatId));
          form.append('voice', new Blob([ogg.bytes], { type: ogg.mime }), ogg.filename);
          await tgApi('sendVoice', form);
        } catch {
          // Fallback text reply already sent
        }
      }
    }
  }

  const GENERIC_ANCHOR_WORDS = new Set([
    'замок', 'замка', 'замке', 'замки', 'замковый', 'замковые',
    'башня', 'башни', 'башне', 'башню',
    'дворец', 'дворца', 'дворце', 'дворцовый', 'дворцово', 'парковый',
    'церковь', 'церкви', 'костёл', 'костел', 'костёла',
    'собор', 'собора', 'храм', 'храма', 'крепость', 'крепости',
    'усадьба', 'усадьбы', 'монастырь', 'монастырский', 'ратуша', 'ратуши',
    'улица', 'вокзал', 'железнодорожный', 'комплекс', 'ансамбль', 'предместье',
    'старый', 'новый', 'красный', 'красном', 'берег', 'береге',
    'троицкий', 'троицкое', 'святой', 'торговая', 'советская',
    'городская', 'посёлок', 'поселок', 'беларусь', 'беларуси',
  ]);

  function resolveAnchorPlaceId(cleanPrompt, placeId = null) {
    if (placeId && PLACE_VISUAL_PROMPTS[placeId]) return placeId;
    const lower = String(cleanPrompt || '').trim().toLocaleLowerCase('ru-RU');
    if (!lower) return null;
    const promptTokens = lower.split(/[^\p{L}\p{N}-]+/u).filter((t) => t.length >= 3);
    if (promptTokens.some((t) => /^(киев|новгород|москв|варшав|париж|праг|рим\p{L}{0,3}$|стамбул|берлин|лондон)/u.test(t))) {
      return null;
    }
    const matched = searchPlaces(cleanPrompt);
    for (const candidate of matched) {
      if (!PLACE_VISUAL_PROMPTS[candidate.id]) continue;
      if (lower.includes(candidate.name.toLocaleLowerCase('ru-RU'))) {
        return candidate.id;
      }
      if (candidate.id === 'mir' && promptTokens.some((t) => /^(мир|мире|миру|мирск\p{L}*)$/u.test(t))) {
        return 'mir';
      }
      if (candidate.id === 'lida' && promptTokens.some((t) => /^(лида|лиды|лиде|лиду|лидск\p{L}*)$/u.test(t))) {
        return 'lida';
      }
      if (candidate.id === 'krasnybereg' && (/красн\p{L}*\s+берег/u.test(lower) || promptTokens.some((t) => /^(козелл|поклев)/u.test(t)))) {
        return 'krasnybereg';
      }

      const properRoots = `${candidate.name} ${candidate.town}`
        .toLocaleLowerCase('ru-RU')
        .split(/[^\p{L}\p{N}-]+/u)
        .filter((w) => w.length >= 5 && !GENERIC_ANCHOR_WORDS.has(w))
        .map((w) => w.slice(0, Math.min(w.length, 6)));

      if (properRoots.some((root) => promptTokens.some((pt) => pt.startsWith(root)))) {
        return candidate.id;
      }
    }
    return null;
  }

  async function translatePromptToEnglish(cleanPrompt, extra = /** @type {any} */ ({})) {
    const factSnippet = extra?.factSummary ? `\nReference facts: ${String(extra.factSummary).slice(0, 360)}` : '';
    const userText = `${cleanPrompt}${factSnippet}`;
    const sysPrompt =
      'Translate the Russian image prompt into one concise, accurate English prompt for an image generation model (25-50 words). Preserve every exact subject, vehicle model, uniform, pose, landmark, animal, and style literally without inventing unwanted buildings or extra objects. Return ONLY the English prompt.';

    // 0. Google Gemini 4 Hydrogen prompt grounding (local GEMINI_API_KEY first, else Cloudflare Worker mode:'prompt')
    if (geminiApiKey) {
      const refPart = extra?.referenceImageUrl ? await fetchImageAsInlinePart(extra.referenceImageUrl) : null;
      const gParts = refPart
        ? [
            refPart,
            {
              text: `Look at this real reference photo and combine its authentic architectural shape, colors, and details with the user's Russian request to produce one concise 30-55 word English image prompt. Return ONLY the English prompt.\nUser request: ${userText}`,
            },
          ]
        : [{ text: userText }];
      const gRes = await callGeminiHydrogen(sysPrompt, gParts, { maxOutputTokens: 160, temperature: 0.25 });
      if (gRes && /[a-zA-Z]{6,}/.test(gRes) && !/[\u0400-\u04FF]{4,}/.test(gRes)) {
        return { text: gRes.replace(/^["'«]+|["'»]+$/g, '').trim(), visionGrounded: Boolean(refPart) };
      }
    }

    // 0b. Cloudflare Worker Gemini prompt proxy (when GEMINI_API_KEY lives on Cloudflare)
    const activePromptWorker = extra?.cfWorkerUrl || workerUrl;
    if (activePromptWorker && !extra?.skipCloudflare && extra?.drawEngine !== 'weak_free') {
      try {
        const wRes = await fetchFn(activePromptWorker, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Origin: 'https://alexandrpolish666-netizen.github.io',
          },
          body: JSON.stringify({
            mode: 'prompt',
            prompt: cleanPrompt,
            rawRussian: cleanPrompt,
            ...(extra?.factSummary ? { factSummary: String(extra.factSummary).slice(0, 400) } : {}),
            ...(extra?.referenceImageUrl ? { referenceImageUrl: extra.referenceImageUrl } : {}),
          }),
          signal: AbortSignal.timeout(7500),
        });
        if (wRes.ok) {
          const wData = await wRes.json().catch(() => null);
          const wPrompt = typeof wData?.prompt === 'string' ? wData.prompt.trim() : '';
          if (wPrompt && /[a-zA-Z]{6,}/.test(wPrompt) && !/[\u0400-\u04FF]{4,}/.test(wPrompt)) {
            return {
              text: wPrompt.replace(/^["'«]+|["'»]+$/g, '').trim(),
              visionGrounded: Boolean(wData?.usedReferencePhoto),
            };
          }
        }
      } catch {
        // Fall through to local/free translators
      }
    }

    // 1. NVIDIA Multimodal Vision grounding from real reference photo (skip fast if 401/403 phone-blocked)
    if (nvidiaApiKey && extra?.referenceImageUrl && !isNvidiaAuthBlocked()) {
      try {
        const res = await fetchFn('https://integrate.api.nvidia.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${nvidiaApiKey}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            model: 'meta/llama-3.2-11b-vision-instruct',
            messages: [
              {
                role: 'system',
                content:
                  'Look at the attached real reference photo of the subject and create one concise 30-55 word English visual prompt combining the exact authentic shape, materials, colors, and proportions seen in the photo with the user request. Return ONLY the English image prompt.',
              },
              {
                role: 'user',
                content: [
                  { type: 'text', text: `User request: ${userText}` },
                  { type: 'image_url', image_url: { url: extra.referenceImageUrl } },
                ],
              },
            ],
            max_tokens: 200,
            temperature: 0.2,
            stream: false,
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (res.status === 401 || res.status === 403) {
          lastImageMeta.nvidiaStatus = res.status;
        }
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (res.ok && text && /[a-zA-Z]{6,}/.test(text) && !/[\u0400-\u04FF]{4,}/.test(text)) {
          return { text: text.replace(/^["'«]+|["'»]+$/g, '').trim(), visionGrounded: true };
        }
      } catch {
        // Fall through to text translator
      }
    }

    if (nvidiaApiKey && !isNvidiaAuthBlocked()) {
      try {
        const res = await fetchFn('https://integrate.api.nvidia.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${nvidiaApiKey}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            model: 'meta/llama-3.1-8b-instruct',
            messages: [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: userText },
            ],
            max_tokens: 180,
            temperature: 0.2,
            stream: false,
          }),
          signal: AbortSignal.timeout(12000),
        });
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (res.ok && text && /[a-zA-Z]{4,}/.test(text) && !/[\u0400-\u04FF]{4,}/.test(text)) {
          return { text: text.replace(/^["'«]+|["'»]+$/g, '').trim(), visionGrounded: false };
        }
      } catch {
        // Fall through
      }
    }

    if (hfApiKey) {
      try {
        const res = await fetchFn('https://router.huggingface.co/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${hfApiKey}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            model: 'meta-llama/Llama-3.1-8B-Instruct:fastest',
            messages: [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: userText },
            ],
            max_tokens: 180,
            temperature: 0.2,
          }),
          signal: AbortSignal.timeout(12000),
        });
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (res.ok && text && /[a-zA-Z]{4,}/.test(text) && !/[\u0400-\u04FF]{4,}/.test(text)) {
          return { text: text.replace(/^["'«]+|["'»]+$/g, '').trim(), visionGrounded: false };
        }
      } catch {
        // Fall through
      }
    }

    try {
      const hfChat = await askHfChatSpaces(sysPrompt, userText, {
        fetchFn,
        hfApiKey,
        maxTokens: 140,
        temperature: 0.2,
        timeoutMs: 12000,
      });
      const text = hfChat?.text?.replace(/^["'«]+|["'»]+$/g, '').trim();
      if (text && /[a-zA-Z]{6,}/.test(text) && !/[\u0400-\u04FF]{4,}/.test(text)) {
        return { text, visionGrounded: false };
      }
    } catch {
      // Fall through to deterministic hints
    }

    return { text: '', visionGrounded: false };
  }

  async function buildEnglishImagePromptWithMeta(cleanPrompt, placeId = null, styleId = 'golden', searchMeta = {}) {
    const activeStyle = DRAW_STYLES.find((s) => s.id === styleId) || DRAW_STYLES[0];
    let subjectEn = '';
    let visionGrounded = false;
    const anchorPlaceId = resolveAnchorPlaceId(cleanPrompt, placeId);

    if (anchorPlaceId) {
      subjectEn = PLACE_VISUAL_PROMPTS[anchorPlaceId];
    }

    const hasCyrillic = /[\u0400-\u04FF]/.test(cleanPrompt);
    const isLongEnglishCustom = !hasCyrillic && !anchorPlaceId && cleanPrompt.split(/\s+/).length >= 10;
    if (isLongEnglishCustom) {
      return { prompt: `${cleanPrompt}, no text, no watermark`, visionGrounded: false };
    }

    const needsTranslation = hasCyrillic || cleanPrompt.split(/\s+/).length < 10;
    if (needsTranslation) {
      const translatedObj = await translatePromptToEnglish(cleanPrompt, searchMeta).catch(() => ({ text: '', visionGrounded: false }));
      const translated = translatedObj?.text || '';
      visionGrounded = Boolean(translatedObj?.visionGrounded);
      if (translated) {
        subjectEn = visionGrounded || !anchorPlaceId ? translated : `${subjectEn}, ${translated}`;
      }

      if (!subjectEn || (anchorPlaceId && subjectEn === PLACE_VISUAL_PROMPTS[anchorPlaceId] && cleanPrompt.split(/\s+/).length > 4)) {
        const lower = cleanPrompt.toLocaleLowerCase('ru-RU');
        const hints = [];
        if (/зубр/.test(lower)) {
          hints.push('shaggy brown European wisent bison (Bison bonasus) standing among sunlit oak trees in misty Bialowieza primeval forest, realistic wildlife photography');
        }
        if (/т-?34|танк/.test(lower)) {
          hints.push('authentic Soviet T-34 World War II medium tank with sloped green armor plates, turret, gun barrel and detailed metal tracks');
        }
        if (/солдат|боец|военн|красной армии/.test(lower)) {
          hints.push('historically accurate World War II Soviet Red Army soldier in olive wool uniform and steel helmet');
        }
        if (/рыцар/.test(lower)) hints.push('medieval European knight in polished steel plate armor');
        if (/зам(ок|ка)|крепост/.test(lower) && !anchorPlaceId) hints.push('historic Belarusian red-brick medieval castle with corner towers');
        if (/зимо|снег|мороз/.test(lower)) hints.push('fresh snow, winter twilight atmosphere');
        if (/ноч|зв[её]зд/.test(lower)) hints.push('starry cobalt night sky, warm glowing light');
        if (/закат|вечер/.test(lower)) hints.push('warm golden sunset lighting');
        if (/рассвет|туман|утро/.test(lower)) hints.push('soft morning mist at dawn');
        if (/осен/.test(lower)) hints.push('rich golden and amber autumn leaves');
        if (hints.length > 0) {
          subjectEn = anchorPlaceId ? `${subjectEn}, ${hints.join(', ')}` : hints.join(', ');
        } else if (!subjectEn) {
          subjectEn = cleanPrompt;
        }
      }
    } else if (!subjectEn) {
      subjectEn = cleanPrompt;
    }

    const styleSuffix = anchorPlaceId ? activeStyle.promptHint : activeStyle.generalHint || activeStyle.promptHint;
    return { prompt: `${subjectEn}, ${styleSuffix}`, visionGrounded };
  }

  async function buildEnglishImagePrompt(cleanPrompt, placeId = null, styleId = 'golden') {
    const res = await buildEnglishImagePromptWithMeta(cleanPrompt, placeId, styleId);
    return res.prompt;
  }

  function renderCanvasPreviewFrame(pct, frameIdx = 0) {
    return renderBotCanvasPreviewFrame(pct, frameIdx);
  }

  async function generateIllustration(chatId, prompt, userId = null, placeId = null, drawOpts = /** @type {any} */ ({})) {
    const cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) {
      await sendDrawMenu(chatId, userId ?? chatId);
      return;
    }
    const stPre = userId ? getUserState(userId) : null;
    const preferNanoBanana = Boolean(
      drawOpts?.preferNanoBanana || (stPre?.drawEngine === 'nano' && geminiApiKey),
    );
    const isWeakFree = Boolean(stPre?.drawEngine === 'weak_free');
    const isCfMode = Boolean(stPre?.drawEngine === 'cf');
    const useLightweightOpen = Boolean(drawOpts?.lightweightMode || isWeakFree || stPre?.drawEngine === 'eco');
    if (requireUserPuter && !preferNanoBanana && !useLightweightOpen && !isCfMode && stPre && !isValidPuterToken(stPre.puterAuthToken)) {
      const anchorPre = resolveAnchorPlaceId(cleanPrompt, placeId);
      stPre.pendingDraw = {
        prompt: cleanPrompt,
        placeId: anchorPre,
        chatId,
        createdAt: Date.now(),
      };
      scheduleSave();
      await sendPuterAuthGate(chatId, userId, cleanPrompt);
      return;
    }

    const drawKey = String(userId ?? chatId);
    if (activeDrawUsers.has(drawKey)) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: '⏳ Твоя открытка уже рисуется — подожди несколько секунд!',
      }).catch(() => {});
      return;
    }
    activeDrawUsers.add(drawKey);
    const navMarkup = {
      inline_keyboard: [
        [
          { text: '🎨 Нарисовать ещё', callback_data: 'draw_menu' },
          { text: '🏠 Главное меню', callback_data: 'home' },
        ],
      ],
    };

    const startedAt = Date.now();
    let progressMsgId = null;
    let progressTimer = null;
    let trailingTimer = null;
    let frameIdx = 0;
    let lastEditAt = 0;
    let cooldownUntil = 0;
    let stagePhase = 1;
    let stageStartedAt = startedAt;
    let lastShownPct = 6;
    let lastSentHtml = '';
    let pendingFlush = false;
    let isDone = false;
    let editChain = Promise.resolve();
    let currentRange = {
      min: 6,
      cap: 15,
      etaMs: 1500,
      queueWaitSec: null,
      label: 'Поиск реального фото и фактов…',
    };

    const computeTimedState = (pctOverride = null) => {
      const now = Date.now();
      const est = estimateStageProgress({
        phase: stagePhase,
        now,
        startedAt,
        stageStartedAt,
        etaMs: currentRange.etaMs,
        minPct: currentRange.min,
        capPct: currentRange.cap,
        lastPct: lastShownPct,
        queueWaitSec: currentRange.queueWaitSec,
      });
      const pct = pctOverride === null ? est.pct : Math.max(lastShownPct, Math.min(100, Math.round(pctOverride)));
      lastShownPct = pct;
      return {
        pct,
        elapsedSec: Math.max(0, Math.round((now - startedAt) / 1000)),
        etaText: est.etaText,
      };
    };

    const buildProgressText = (pctOverride = null) => {
      const { pct, elapsedSec, etaText } = computeTimedState(pctOverride);
      const spinners = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
      const brushIcons = ['🎨', '🖌️', '✨', '🖼️'];
      const spin = spinners[frameIdx % spinners.length];
      const icon = stagePhase >= 4 ? '🖼️' : brushIcons[frameIdx % brushIcons.length];
      const frame = renderCanvasPreviewFrame(pct, frameIdx, stagePhase);
      const step1 = stagePhase > 1 ? '✅ Эталонное фото и факты' : `${spin} Поиск фото и фактов…`;
      const step2 =
        stagePhase > 2
          ? '✅ Английский промт (Gemini)'
          : stagePhase === 2
            ? `${spin} ${escapeHtml(currentRange.label)}`
            : '⏳ Подготовка промта (Gemini)';
      const step3 =
        stagePhase >= 4
          ? `✅ ${escapeHtml(currentRange.label)}`
          : stagePhase === 3
            ? `${spin} ${escapeHtml(currentRange.label)}`
            : '⏳ Рендер на нейросети';
      const timingLine = etaText
        ? `⏱ <b>${elapsedSec} с</b> · <i>${escapeHtml(etaText)}</i>`
        : `⏱ <b>${elapsedSec} с</b>`;
      return (
        `${icon} <b>Алиса рисует открытку</b>\n` +
        `<i>«${escapeHtml(cleanPrompt.slice(0, 120))}»</i>\n\n` +
        `<pre>${frame.canvas}</pre>\n` +
        `<code>${frame.bar}</code> · ${timingLine}\n\n` +
        `${step1}\n${step2}\n${step3}`
      );
    };

    const minEditGapMs = 950;
    const performEditNow = async (pctOverride = null) => {
      if (!progressMsgId || isDone) return;
      frameIdx += 1;
      const html = buildProgressText(pctOverride);
      if (html === lastSentHtml) return;
      lastSentHtml = html;
      lastEditAt = Date.now();
      try {
        await tgApi('editMessageText', {
          chat_id: chatId,
          message_id: progressMsgId,
          text: html,
          parse_mode: 'HTML',
        });
      } catch (editErr) {
        const retryMatch = String(editErr?.message || '').match(/retry after\s+(\d+)/i);
        if (retryMatch) {
          cooldownUntil = Date.now() + Math.min(10, Number(retryMatch[1]) || 2) * 1000;
        }
      }
    };

    const flushProgressCard = (force = false, pctOverride = null) => {
      if (!progressMsgId || isDone) return Promise.resolve();
      const now = Date.now();
      const waitMs = Math.max(0, Math.max(cooldownUntil, lastEditAt + minEditGapMs) - now);
      if (!force && waitMs > 0) {
        pendingFlush = true;
        if (!trailingTimer) {
          trailingTimer = setTimeout(() => {
            trailingTimer = null;
            if (pendingFlush && !isDone) {
              pendingFlush = false;
              flushProgressCard(false).catch(() => {});
            }
          }, waitMs + 25);
          trailingTimer.unref?.();
        }
        return editChain;
      }
      pendingFlush = false;
      if (trailingTimer) {
        clearTimeout(trailingTimer);
        trailingTimer = null;
      }
      editChain = editChain.then(() => performEditNow(pctOverride)).catch(() => {});
      return editChain;
    };

    const enterStage = ({ phase = stagePhase, min, cap, etaMs, label, queueWaitSec = null, force = false }) => {
      const nextLabel = String(label || currentRange.label);
      const stageChanged = phase !== stagePhase || nextLabel !== currentRange.label;
      if (stageChanged) {
        stageStartedAt = Date.now();
      }
      stagePhase = phase;
      currentRange = {
        min: Math.max(lastShownPct, Number(min) || currentRange.min),
        cap: Math.max(lastShownPct, Number(cap) || currentRange.cap),
        etaMs: Math.max(1200, Number(etaMs) || currentRange.etaMs || 9500),
        queueWaitSec: queueWaitSec === undefined ? null : queueWaitSec,
        label: nextLabel,
      };
      if (force || stageChanged) {
        return flushProgressCard(force);
      }
      return undefined;
    };

    try {
      const st = userId ? getUserState(userId) : null;
      const styleId = st?.drawStyle || 'golden';
      const anchorPlaceId = resolveAnchorPlaceId(cleanPrompt, placeId);
      const anchorPlace = anchorPlaceId ? PLACE_MAP.get(anchorPlaceId) : null;

      await tgApi('sendChatAction', { chat_id: chatId, action: 'upload_photo' }).catch(() => {});
      try {
        const initText = buildProgressText(6);
        lastSentHtml = initText;
        const pMsg = await tgApi('sendMessage', {
          chat_id: chatId,
          text: initText,
          parse_mode: 'HTML',
        });
        progressMsgId = pMsg?.message_id ?? null;
        lastEditAt = Date.now();
      } catch {
        progressMsgId = null;
      }

      if (progressMsgId) {
        progressTimer = setInterval(() => {
          flushProgressCard(false).catch(() => {});
          tgApi('sendChatAction', { chat_id: chatId, action: 'upload_photo' }).catch(() => {});
        }, 980);
        progressTimer.unref?.();
      }

      const discoveredRef = anchorPlace ? null : await lookupWebKnowledge(cleanPrompt);
      const referenceImageUrl = anchorPlace
        ? commonsPhotoUrl(anchorPlace.photoFile, 768)
        : discoveredRef?.photoUrl || undefined;
      const factSummary = anchorPlace ? anchorPlace.history : discoveredRef?.summary || '';

      await enterStage({
        phase: 2,
        min: 15,
        cap: 28,
        etaMs: 2400,
        label: referenceImageUrl ? 'Gemini изучает фото-референс…' : 'Gemini пишет промт…',
        force: true,
      });
      const activeCfUrl = resolveActiveCfWorker(st);
      const skipCfForRequest = Boolean(drawOpts?.skipCloudflare || isWeakFree);
      const effectiveEngine = drawOpts?.skipCloudflare ? 'weak_free' : st?.drawEngine || 'auto';
      const promptBuilt = await buildEnglishImagePromptWithMeta(cleanPrompt, anchorPlaceId, styleId, {
        referenceImageUrl,
        factSummary,
        cfWorkerUrl: drawOpts?.cfWorkerUrl || activeCfUrl,
        skipCloudflare: skipCfForRequest,
        drawEngine: effectiveEngine,
      });

      const hasUserToken = Boolean(st && isValidPuterToken(st.puterAuthToken));
      const skipUserPuter = Boolean(
        (st && (st.puterSkipUntil > Date.now() || st.puterCooldownUntil > Date.now())) ||
          useLightweightOpen ||
          isCfMode ||
          drawOpts?.cfWorkerUrl,
      );
      const initEngineLabel = preferNanoBanana
        ? `Google Nano Banana · ${geminiImageModel}`
        : useLightweightOpen
          ? 'SanaSprint 0.6B · Лёгкая открытая модель'
          : (hasUserToken && !skipUserPuter) || puterTokenPool.tokens.length
            ? 'Puter.js · Z-Image-Turbo'
            : 'Hugging Face · SanaSprint 0.6B';
      await enterStage({
        phase: 3,
        min: 28,
        cap: 88,
        etaMs: preferNanoBanana ? 9000 : useLightweightOpen ? 6000 : 8500,
        label: initEngineLabel,
        force: true,
      });

      const generated = await callWorkerImageWithMeta(promptBuilt.prompt, {
        placeId: anchorPlaceId,
        anchorPlaceId,
        styleId,
        rawRussian: cleanPrompt,
        factSummary,
        referenceImageUrl,
        visionGrounded: promptBuilt.visionGrounded,
        preferNanoBanana,
        lightweightMode: useLightweightOpen,
        cfWorkerUrl: drawOpts?.cfWorkerUrl || activeCfUrl,
        skipCloudflare: skipCfForRequest,
        drawEngine: effectiveEngine,
        userPuterToken: hasUserToken ? st.puterAuthToken : '',
        skipUserPuter,
        onPuterSuccess: () => {
          if (st && (st.puterSkipUntil || st.puterCooldownUntil)) {
            st.puterSkipUntil = 0;
            st.puterCooldownUntil = 0;
            scheduleSave();
          }
        },
        onPuterFundsExhausted: () => {
          if (st) {
            st.puterSkipUntil = Date.now() + 10 * 60 * 1000;
            st.puterCooldownUntil = Date.now() + 10 * 60 * 1000;
            scheduleSave();
          }
        },
        onStage: (info) => {
          const nextLabel = info?.model ? `${info.provider} · ${info.model}` : String(info?.provider || 'Генерация…');
          return enterStage({
            phase: 3,
            min: Math.max(28, Number(info?.pctMin) || 30),
            cap: Math.min(97, Number(info?.pctCap) || 92),
            etaMs: Number(info?.etaMs) || 10500,
            queueWaitSec: info?.queueWaitSec ?? null,
            label: nextLabel,
            force: false,
          });
        },
      });

      if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
      }
      if (trailingTimer) {
        clearTimeout(trailingTimer);
        trailingTimer = null;
      }
      stagePhase = 4;
      if (lastShownPct < 90 && progressMsgId) {
        currentRange = { min: 95, cap: 96, etaMs: 500, queueWaitSec: null, label: 'Финальная проявка открытки…' };
        await flushProgressCard(true, 95);
        await new Promise((r) => setTimeout(r, 260));
      }
      currentRange = { min: 100, cap: 100, etaMs: 500, queueWaitSec: null, label: 'Готово! Отправляю открытку…' };
      await flushProgressCard(true, 100);
      isDone = true;

      const match = generated.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) throw new Error('Invalid image payload');
      const mime = match[1];
      const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
      const bytes = Buffer.from(match[2], 'base64');
      const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const photoTag = generated.usedReferencePhoto ? ' (по фото)' : '';
      const engineBadge = generated.provider
        ? `\n<i>Движок: ${escapeHtml(generated.model ? `${generated.provider} · ${generated.model}${photoTag}` : `${generated.provider}${photoTag}`)} · ${elapsedSec} с</i>`
        : '';
      const rawCaption = `🎨 <b>Открытка Алисы:</b> ${escapeHtml(cleanPrompt.slice(0, 200))}${engineBadge}`;
      const caption = rawCaption.length <= 1020 ? rawCaption : `${rawCaption.slice(0, 1015)}…`;
      const buildMediaForm = (field) => {
        const f = new FormData();
        f.append('chat_id', String(chatId));
        f.append('caption', caption);
        f.append('parse_mode', 'HTML');
        f.append('reply_markup', JSON.stringify(navMarkup));
        f.append(field, new Blob([bytes], { type: mime }), `alice-art.${ext}`);
        return f;
      };
      try {
        await tgApi('sendPhoto', buildMediaForm('photo'));
      } catch (photoErr) {
        const pMsg = photoErr instanceof Error ? photoErr.message : String(photoErr || '');
        if (/IMAGE_PROCESS_FAILED|PHOTO_INVALID_DIMENSIONS/i.test(pMsg)) {
          await tgApi('sendDocument', buildMediaForm('document'));
        } else {
          throw photoErr;
        }
      }
      if (progressMsgId) {
        await tgApi('deleteMessage', { chat_id: chatId, message_id: progressMsgId }).catch(() => {});
      }
    } catch (err) {
      isDone = true;
      if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
      }
      if (trailingTimer) {
        clearTimeout(trailingTimer);
        trailingTimer = null;
      }
      const msg = err instanceof Error ? err.message : String(err || '');
      if (/PUTER_USER_AUTH_EXPIRED/.test(msg) && userId) {
        const stExpired = getUserState(userId);
        stExpired.puterAuthToken = '';
        stExpired.puterUsername = '';
        stExpired.puterConnectedAt = null;
        stExpired.pendingDraw = {
          prompt: cleanPrompt,
          placeId: resolveAnchorPlaceId(cleanPrompt, placeId),
          chatId,
          createdAt: Date.now(),
        };
        scheduleSave();
        await sendPuterAuthGate(chatId, userId, cleanPrompt, progressMsgId);
        return;
      }
      if (/PUTER_USER_FUNDS_EXHAUSTED/.test(msg) && userId) {
        await sendPuterLimitChoice(chatId, userId, cleanPrompt, progressMsgId);
        return;
      }
      if (/CF_DAILY_LIMIT_EXHAUSTED/.test(msg) && userId) {
        await sendCfLimitChoice(
          chatId,
          userId,
          cleanPrompt,
          /** @type {any} */ (err)?.workerUrl || drawOpts?.cfWorkerUrl || resolveActiveCfWorker(stPre),
          progressMsgId,
        );
        return;
      }
      const isRateLimit = /429|rate\s*limit/i.test(msg);
      await editOrSend(chatId, progressMsgId, {
        chat_id: chatId,
        text: isRateLimit
          ? '⏳ Мастерская открыток сейчас достигла минутного лимита (5 рисунков в минуту). Подожди 30–60 секунд и нажми кнопку ещё раз!'
          : '🎨 Мастерская иллюстраций сейчас перегружена — попробуй выбрать другой сюжет или повторить позже.',
        reply_markup: navMarkup,
      });
    } finally {
      isDone = true;
      if (progressTimer) clearInterval(progressTimer);
      if (trailingTimer) clearTimeout(trailingTimer);
      activeDrawUsers.delete(drawKey);
    }
  }

  async function handleLocation(chatId, userId, location, label = 'твоей геопозиции', editMessageId = null) {
    if (userId) {
      const st = getUserState(userId);
      st.lastLocation = { lat: location.latitude, lon: location.longitude, label, checkedAt: Date.now() };
      if (st.pendingVisitTarget && PLACE_MAP.has(st.pendingVisitTarget.placeId)) {
        const targetPlace = PLACE_MAP.get(st.pendingVisitTarget.placeId);
        const distKm = haversineKm(location.latitude, location.longitude, targetPlace.coords[1], targetPlace.coords[0]);
        if (distKm <= 2.5) {
          st.pendingVisitTarget.locationOk = true;
          st.pendingVisitTarget.distanceKm = distKm;
          scheduleSave();
          await tgApi('sendMessage', {
            chat_id: chatId,
            text:
              `📍 <b>Геолокация подтверждена!</b>\n` +
              `До памятника «<b>${escapeHtml(targetPlace.name)}</b>» ~${distKm.toFixed(1)} км (в радиусе 2,5 км).\n\n` +
              `📷 Теперь пришли <b>реальное фото памятника</b> в этот чат, чтобы завершить проверку и открыть спутника.`,
            parse_mode: 'HTML',
            reply_markup: {
              remove_keyboard: true,
              inline_keyboard: [[{ text: '❌ Отмена проверки', callback_data: 'visit_cancel' }]],
            },
          });
          return;
        }
        st.pendingVisitTarget.locationOk = false;
        st.pendingVisitTarget.distanceKm = distKm;
        scheduleSave();
        await tgApi('sendMessage', {
          chat_id: chatId,
          text:
            `⚠ <b>Сейчас до «${escapeHtml(targetPlace.name)}» ~${distKm.toFixed(1)} км</b> (нужно ≤ 2,5 км).\n` +
            `Подойди ближе к памятнику или пришли оригинал снимка <b>как файл/документ</b> с GPS EXIF.`,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [{ text: '❌ Отмена проверки', callback_data: 'visit_cancel' }],
            ],
          },
        });
        return;
      }
      scheduleSave();
    }
    const nearest = findNearestPlaces(location.latitude, location.longitude, 4);
    const nearbyQuest = findNearbyAudioQuestPlace(location.latitude, location.longitude, 0.6);
    const lines = nearest
      .map((item, idx) => `${idx + 1}. ${item.place.icon} <b>${escapeHtml(item.place.name)}</b> (${escapeHtml(item.place.town)}) — <b>${Math.round(item.distanceKm)} км</b>`)
      .join('\n');
    const routeUrl = buildYandexRouteUrl([nearest[0].place.id], {
      lat: location.latitude,
      lon: location.longitude,
    });
    const rows = [];
    if (nearbyQuest) {
      rows.push([
        { text: `🎭 Включить радиоспектакль рядом (${nearbyQuest.place.name})`, callback_data: `audioquest:${nearbyQuest.place.id}` },
      ]);
    }
    for (const item of nearest) {
      rows.push([{ text: `${item.place.icon} ${item.place.name} (~${Math.round(item.distanceKm)} км)`, callback_data: `place:${item.place.id}` }]);
    }
    rows.push([{ text: `🚗 Маршрут до ближайшего (${nearest[0].place.name})`, url: routeUrl }]);
    rows.push([
      { text: '📍 Другой город', callback_data: 'near_menu' },
      { text: '🏠 Главное меню', callback_data: 'home' },
    ]);

    const questBanner = nearbyQuest
      ? `\n\n🎭 <b>Ты рядом с памятником «${escapeHtml(nearbyQuest.place.name)}»!</b> Можно сразу запустить аудиоквест-спектакль со спутником ${nearbyQuest.quest.companion.icon}.`
      : '';
    const payload = {
      chat_id: chatId,
      text: `📍 <b>Ближайшие достопримечательности (${escapeHtml(label)}):</b>\n\n${lines}${questBanner}`,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows },
    };
    await editOrSend(chatId, editMessageId, payload);
  }

  async function handleInlineQuery(inlineQuery) {
    const query = String(inlineQuery.query || '').trim();
    const matches = query ? searchPlaces(query).slice(0, 12) : PLACES.slice(0, 12);
    const results = matches.map((p) => ({
      type: 'article',
      id: p.id,
      title: `${p.icon} ${p.name}`,
      description: `${p.town} · ${p.region} — ${p.fact}`,
      thumbnail_url: commonsPhotoUrl(p.photoFile, 240),
      input_message_content: {
        message_text: formatPlaceCaption(p),
        parse_mode: 'HTML',
      },
      reply_markup: {
        inline_keyboard: [[{ text: '🗺 Показать в Яндекс Картах', url: buildYandexPlaceUrl(p) }]],
      },
    }));
    await tgApi('answerInlineQuery', {
      inline_query_id: inlineQuery.id,
      results,
      cache_time: 120,
    });
  }

  async function handleCallbackQuery(cq) {
    const chatId = cq.message?.chat?.id;
    const msgId = cq.message?.message_id;
    const userId = cq.from?.id ?? chatId;
    const firstName = cq.from?.first_name?.trim() || 'путешественник';
    const data = String(cq.data || '');

    if (data === 'noop') {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      return true;
    }

    getUserState(userId, firstName);
    const editableId = cq.message?.photo ? null : msgId;

    if (data === 'home' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      if (editableId) {
        await tgApi('deleteMessage', { chat_id: chatId, message_id: editableId }).catch(() => {});
      }
      await sendHome(chatId, userId, firstName);
      return true;
    }

    if (data === 'regions' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendRegionsMenu(chatId, editableId);
      return true;
    }

    if (data.startsWith('reg:') && chatId) {
      const [, selector, pageStr] = data.split(':');
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendRegionPlaces(chatId, selector, Number(pageStr) || 0, editableId);
      return true;
    }

    if (data.startsWith('place:') && chatId) {
      const placeId = data.slice(6);
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendPlaceCard(chatId, userId, placeId);
      return true;
    }

    if (data.startsWith('audio:') && chatId) {
      const placeId = data.slice(6);
      const place = PLACE_MAP.get(placeId);
      await tgApi('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: place ? `Загружаю аудиорассказ: ${place.name}` : 'Аудио не найдено',
      }).catch(() => {});
      if (place) {
        await tgApi('sendChatAction', { chat_id: chatId, action: 'upload_voice' }).catch(() => {});
        await sendResilientAudio(chatId, place);
      }
      return true;
    }

    if (data.startsWith('venue:') && chatId) {
      const place = PLACE_MAP.get(data.slice(6));
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      if (place) {
        await tgApi('sendVenue', {
          chat_id: chatId,
          latitude: place.coords[1],
          longitude: place.coords[0],
          title: place.name,
          address: `${place.town}, ${place.region}, Беларусь`,
        });
      }
      return true;
    }

    if (data.startsWith('visit_check:') && chatId) {
      const placeId = data.slice(12);
      const place = PLACE_MAP.get(placeId);
      const st = getUserState(userId, firstName);
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      if (!place) return true;
      if ((st.verifiedPlaces || []).includes(place.id)) {
        await tgApi('sendMessage', {
          chat_id: chatId,
          text: `✅ Посещение «<b>${escapeHtml(place.name)}</b>» уже подтверждено!`,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [[{ text: '🐾 Мои хранители', callback_data: 'creatures_view' }, { text: '⬅ К месту', callback_data: `place:${place.id}` }]],
          },
        });
        return true;
      }
      const freshLoc =
        st.lastLocation &&
        Number.isFinite(st.lastLocation.lat) &&
        Number.isFinite(st.lastLocation.lon) &&
        (!st.lastLocation.checkedAt || Date.now() - Number(st.lastLocation.checkedAt) <= 30 * 60 * 1000)
          ? st.lastLocation
          : null;
      const distKm = freshLoc ? haversineKm(freshLoc.lat, freshLoc.lon, place.coords[1], place.coords[0]) : null;
      const locOk = distKm !== null && distKm <= 2.5;
      st.pendingVisitTarget = {
        placeId: place.id,
        requestedAt: Date.now(),
        locationOk: locOk,
        distanceKm: distKm,
      };
      st.pendingBingoTarget = null;
      scheduleSave();
      const pet = CREATURES[place.creature];
      const step1Status = locOk
        ? `✅ 1. Геолокация подтверждена (${distKm.toFixed(1)} км ≤ 2,5 км)`
        : `1️⃣ Отправь <b>📍 геолокацию</b> кнопкой внизу (нужно ≤ 2,5 км от памятника) — или пришли оригинал фото <b>документом/файлом</b> с GPS EXIF.`;
      await tgApi('sendMessage', {
        chat_id: chatId,
        text:
          `📷 <b>Подтверждение визита · ${escapeHtml(place.name)}</b>\n` +
          (pet ? `🐾 Спутник места: ${pet.icon} <b>${escapeHtml(pet.name)}</b>\n\n` : '\n') +
          `${step1Status}\n` +
          `2️⃣ Пришли в этот чат <b>реальное фото памятника</b> (ИИ проверит снимок и заблокирует скриншоты).`,
        parse_mode: 'HTML',
        reply_markup: buildLocationRequestKeyboard(),
      });
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: 'Или пройди проверку прямо на странице объекта в Mini App:',
        reply_markup: {
          inline_keyboard: [
            [{ text: '📱 Подтвердить на сайте (Mini App)', web_app: { url: buildSyncedMiniAppUrl(st, userId, chatId, { section: 'map-route' }) } }],
            [{ text: '❌ Отмена проверки', callback_data: 'visit_cancel' }],
          ],
        },
      });
      return true;
    }

    if (data === 'visit_cancel' && chatId) {
      const st = getUserState(userId, firstName);
      st.pendingVisitTarget = null;
      scheduleSave();
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: 'Проверка визита отменена' }).catch(() => {});
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: 'Проверка визита отменена.',
        reply_markup: { remove_keyboard: true },
      }).catch(() => {});
      return true;
    }

    if (data.startsWith('fav:') && chatId) {
      const placeId = data.slice(4);
      const st = getUserState(userId, firstName);
      const added = applyFavoriteChange(st, placeId, !st.favorites.includes(placeId));
      scheduleSave();
      syncWithCloudWorker(userId, st, { pushOnly: true }).catch(() => {});
      const place = PLACE_MAP.get(placeId);
      await tgApi('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: added ? '⭐ Добавлено в избранное!' : 'Убрано из избранного',
      }).catch(() => {});
      if (place && msgId) {
        const syncedPlaceUrl = buildSyncedMiniAppUrl(st, userId, chatId, { placeId: place.id });
        const isVerified = (st.verifiedPlaces || []).includes(place.id);
        await tgApi('editMessageReplyMarkup', {
          chat_id: chatId,
          message_id: msgId,
          reply_markup: buildPlaceInlineKeyboard(place, normalizedUrl, added, null, syncedPlaceUrl, isVerified),
        }).catch(() => {});
      }
      return true;
    }

    if (data === 'fav_list' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendFavorites(chatId, userId, editableId);
      return true;
    }

    if (data === 'fav_clear' && chatId) {
      const st = getUserState(userId, firstName);
      clearUserFavorites(st);
      scheduleSave();
      syncWithCloudWorker(userId, st, { pushOnly: true }).catch(() => {});
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: 'Избранное очищено' }).catch(() => {});
      await sendFavorites(chatId, userId, msgId);
      return true;
    }

    if (data === 'routes_menu' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendRoutesMenu(chatId, editableId, userId);
      return true;
    }

    if (data.startsWith('route:') && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendRouteDetails(chatId, data.slice(6), editableId, userId);
      return true;
    }

    if (data === 'quiz_next' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendQuizQuestion(chatId, userId, editableId);
      return true;
    }

    if (data.startsWith('quiz_ans:') && chatId) {
      const [, qId, optIdx] = data.split(':');
      await handleQuizAnswer(chatId, userId, qId, optIdx, msgId, cq.id);
      return true;
    }

    if (data === 'random_place' && chatId) {
      const randomPlace = PLACES[Math.floor(randomFn() * PLACES.length)] || PLACES[0];
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendPlaceCard(chatId, userId, randomPlace.id);
      return true;
    }

    if (data === 'near_menu' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendNearMenu(chatId, editableId);
      return true;
    }

    if (data.startsWith('near_city:') && chatId) {
      const cityId = data.slice(10);
      const city = CITY_PRESETS.find((c) => c.id === cityId);
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      if (city) {
        await handleLocation(chatId, userId, { latitude: city.lat, longitude: city.lon }, `рядом с г. ${city.name}`, editableId);
      }
      return true;
    }

    if (data === 'near_gps' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: '📡 Нажми кнопку <b>«📡 Отправить мою геолокацию»</b> внизу экрана — я определю расстояние до замков и сразу уберу панель.',
        parse_mode: 'HTML',
        reply_markup: buildLocationRequestKeyboard(),
      });
      return true;
    }

    if (data === 'search_menu' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendSearchMenu(chatId, userId, editableId);
      return true;
    }

    if (data.startsWith('search_tag:') && chatId) {
      const tag = data.slice(11);
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      let list = PLACES;
      let label = 'Все объекты';
      if (tag === 'unesco') {
        list = PLACES.filter((p) => p.history.includes('ЮНЕСКО'));
        label = 'Объекты ЮНЕСКО';
      } else if (tag === 'castles') {
        list = PLACES.filter((p) => /замок|крепост|башн/i.test(`${p.kind} ${p.name}`));
        label = 'Замки, башни и крепости';
      } else if (tag === 'palaces') {
        list = PLACES.filter((p) => /дворец|усадьб/i.test(`${p.kind} ${p.name}`));
        label = 'Дворцы и усадьбы';
      } else if (tag === 'churches') {
        list = PLACES.filter((p) => /храм|собор|костёл|церк|монастыр/i.test(`${p.kind} ${p.name}`));
        label = 'Древние храмы и монастыри';
      }
      await sendSearchResults(chatId, label, list, editableId);
      return true;
    }

    if (data === 'weather_menu' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendWeatherMenu(chatId, editableId);
      return true;
    }

    if (data.startsWith('weather_city:') && chatId) {
      const city = CITY_PRESETS.find((c) => c.id === data.slice(13));
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      if (city) {
        await sendWeatherReport(chatId, city.lat, city.lon, `г. ${city.name}`, null, editableId);
      }
      return true;
    }

    if (data.startsWith('weather_place:') && chatId) {
      const place = PLACE_MAP.get(data.slice(14));
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      if (place) {
        await sendWeatherReport(chatId, place.coords[1], place.coords[0], `${place.name} (${place.town})`, place.id, editableId);
      }
      return true;
    }

    if (data === 'stats_view' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendStats(chatId, userId, editableId);
      return true;
    }

    if (data === 'creatures_view' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendCreaturesMenu(chatId, userId, editableId);
      return true;
    }

    if (data.startsWith('select_creature:') && chatId) {
      const creatureId = data.slice(16);
      const st = getUserState(userId, firstName);
      const unlocked = getUnlockedCreatures(st);
      if (unlocked.has(creatureId) && CREATURES[creatureId]) {
        st.activeCreatureId = creatureId;
        st.syncUpdatedAt = Date.now();
        st.lastCloudPullAt = Date.now();
        scheduleSave();
        syncWithCloudWorker(userId, st, { pushOnly: true }).catch(() => {});
        await tgApi('answerCallbackQuery', {
          callback_query_id: cq.id,
          text: `✦ Активный спутник: ${CREATURES[creatureId].name}`,
        }).catch(() => {});
        await sendCreaturesMenu(chatId, userId, editableId);
      } else {
        await tgApi('answerCallbackQuery', {
          callback_query_id: cq.id,
          text: 'Сначала подтверди визит к связанному памятнику (фото + гео ≤ 2,5 км)!',
        }).catch(() => {});
      }
      return true;
    }

    if (data === 'sync_menu' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendSyncMenu(chatId, userId, editableId);
      return true;
    }

    if (data === 'alice_menu' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendAlicePromptMenu(chatId, userId, editableId);
      return true;
    }

    if (data.startsWith('ask_place:') && chatId) {
      const place = PLACE_MAP.get(data.slice(10));
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      if (place) {
        await answerWithAliceOrBison(
          chatId,
          userId,
          `Расскажи интересную легенду, редкую архитектурную деталь и совет для лучшего фото о месте: ${place.name} (${place.town}).`,
          'alice',
        );
      }
      return true;
    }

    if (data === 'draw_menu' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendDrawMenu(chatId, userId, editableId);
      return true;
    }

    if (data === 'puter_menu' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendPuterAccountMenu(chatId, userId, editableId);
      return true;
    }

    if (data === 'puter_guest_lightweight' && chatId) {
      const st = getUserState(userId, firstName);
      const pending = st.pendingDraw;
      st.drawEngine = 'eco';
      st.pendingDraw = null;
      st.puterGateMsgId = null;
      scheduleSave();
      await tgApi('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: '⚡ Включён режим без входа (лёгкая модель)!',
      }).catch(() => {});
      if (pending?.prompt) {
        await editOrSend(chatId, editableId, {
          chat_id: chatId,
          text:
            `⚡ <b>Включён режим без входа</b>\n` +
            `Используются лёгкие открытые модели (<i>SanaSprint 0.6B · FLUX Klein · Dreamshaper</i>) — можно рисовать много без регистрации!\n\n` +
            `🎨 Рисую: <i>«${escapeHtml(String(pending.prompt).slice(0, 90))}»</i>`,
          parse_mode: 'HTML',
        }).catch(() => {});
        await generateIllustration(chatId, pending.prompt, userId, pending.placeId, { lightweightMode: true });
      } else {
        await sendDrawMenu(chatId, userId, editableId);
      }
      return true;
    }

    if (data === 'puter_decline' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: 'Генерация отменена' }).catch(() => {});
      await cancelPendingPuterAuth(chatId, userId, editableId);
      return true;
    }

    if (data === 'puter_logout' && chatId) {
      const st = getUserState(userId, firstName);
      st.puterAuthToken = '';
      st.puterUsername = '';
      st.puterConnectedAt = null;
      st.pendingDraw = null;
      scheduleSave();
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: 'Аккаунт Puter отключён' }).catch(() => {});
      await sendPuterAccountMenu(chatId, userId, editableId);
      return true;
    }

    if ((data === 'cf_connect_menu' || data === 'cf_switch_menu') && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendCloudflareConnectMenu(chatId, userId, editableId);
      return true;
    }

    if (data.startsWith('cf_use_idx:') && chatId) {
      const idx = Number(data.slice(11));
      const st = getUserState(userId, firstName);
      st.lastChatId = chatId;
      const list = Array.isArray(st.cfWorkerUrls) && st.cfWorkerUrls.length > 0
        ? st.cfWorkerUrls
        : (workerUrl ? [workerUrl] : []);
      const targetUrl = list[idx] || list[0] || workerUrl;
      await tgApi('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: targetUrl ? '☁ Подключён Cloudflare Worker' : 'Укажи ссылку на Worker (/cf URL)',
      }).catch(() => {});
      if (!targetUrl) {
        await sendCloudflareConnectMenu(chatId, userId, editableId);
        return true;
      }
      if (!st.cfWorkerUrls.includes(targetUrl)) st.cfWorkerUrls.push(targetUrl);
      st.cfWorkerUrl = targetUrl;
      st.drawEngine = 'cf';
      st.awaitingCfUrl = false;
      const pending = st.pendingDraw;
      st.pendingDraw = null;
      scheduleSave();
      if (pending?.prompt) {
        await generateIllustration(chatId, pending.prompt, userId, pending.placeId || null, { cfWorkerUrl: targetUrl });
      } else {
        await sendDrawMenu(chatId, userId, editableId);
      }
      return true;
    }

    if (data === 'cf_temp_weak_free' && chatId) {
      const st = getUserState(userId, firstName);
      st.lastChatId = chatId;
      st.drawEngine = 'weak_free';
      st.cfRecoverPending = true;
      st.awaitingCfUrl = false;
      const pending = st.pendingDraw;
      st.pendingDraw = null;
      scheduleSave();
      await tgApi('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: '⚡ Включён временный режим (не Cloudflare)',
      }).catch(() => {});
      if (pending?.prompt) {
        await generateIllustration(chatId, pending.prompt, userId, pending.placeId || null, {
          lightweightMode: true,
          skipCloudflare: true,
        });
      } else {
        await sendDrawMenu(chatId, userId, editableId);
      }
      return true;
    }

    if (data.startsWith('draw_engine:') && chatId) {
      const rawEngine = data.slice(12);
      const nextEngine = rawEngine === 'nano' ? 'nano' : rawEngine === 'eco' ? 'eco' : 'auto';
      const st = getUserState(userId, firstName);
      st.drawEngine = nextEngine;
      scheduleSave();
      await tgApi('answerCallbackQuery', {
        callback_query_id: cq.id,
        text:
          nextEngine === 'nano'
            ? 'Выбран Nano Banana (Gemini)'
            : nextEngine === 'eco'
              ? '⚡ Выбран режим без входа (лёгкие открытые модели)'
              : 'Выбран авторежим (Puter / по фото)',
      }).catch(() => {});
      await sendDrawMenu(chatId, userId, editableId);
      return true;
    }

    if (data.startsWith('draw_style:') && chatId) {
      const styleId = data.slice(11);
      const st = getUserState(userId, firstName);
      if (st.drawStyle === styleId) {
        await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: 'Этот стиль уже выбран!' }).catch(() => {});
        return true;
      }
      if (DRAW_STYLES.some((s) => s.id === styleId)) {
        st.drawStyle = styleId;
        scheduleSave();
      }
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: 'Стиль открытки обновлён!' }).catch(() => {});
      await sendDrawMenu(chatId, userId, editableId);
      return true;
    }

    if (data === 'draw_custom' && chatId) {
      const st = getUserState(userId, firstName);
      st.chatMode = 'draw';
      scheduleSave();
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: '✍ <b>Напиши, что нарисовать!</b>\n<blockquote>Например: «Мирский замок зимой в звёздную ночь» или «Зубр у старинной башни».</blockquote>',
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [[{ text: '❌ Отмена', callback_data: 'home' }]] },
      });
      return true;
    }

    if (data === 'bison_fact' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendBisonMenu(chatId, userId, editableId);
      return true;
    }

    if (data === 'bison_q:forest' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await answerWithAliceOrBison(chatId, userId, 'Зачем зубр нужен лесу и экосистеме Беловежской пущи?', 'bison');
      return true;
    }

    if (data.startsWith('alice_q:') && chatId) {
      const key = data.slice(8);
      const quickPrompts = {
        castles: 'Какие самые древние и известные замки стоит увидеть в Беларуси в первую очередь?',
        kolozha: 'Что необычного в архитектуре и акустике Коложской церкви XII века в Гродно?',
        weekend: 'Какой однодневный архитектурный маршрут лучше выбрать из Минска на выходные?',
      };
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await answerWithAliceOrBison(chatId, userId, quickPrompts[key] || quickPrompts.castles, 'alice');
      return true;
    }

    if (data.startsWith('voice_reply:') && chatId) {
      const voiceId = data.slice(12);
      const replyText = pendingVoiceReplies.get(voiceId);
      if (!replyText) {
        await tgApi('answerCallbackQuery', {
          callback_query_id: cq.id,
          text: 'Этот ответ уже устарел — задай вопрос заново!',
        }).catch(() => {});
        return true;
      }
      await tgApi('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: '🎙 Записываю голосовое сообщение…',
      }).catch(() => {});
      await tgApi('sendChatAction', { chat_id: chatId, action: 'record_voice' }).catch(() => {});
      try {
        const synth = await synthesizeHumanVoiceAudio(replyText, { fetchFn, geminiApiKey, workerUrl });
        const ogg = await convertAudioToTelegramOgg(synth.bytes, synth.mimeType);
        const form = new FormData();
        form.append('chat_id', String(chatId));
        form.append('caption', '🎙 <i>Голос гида Алисы</i>');
        form.append('parse_mode', 'HTML');
        form.append('voice', new Blob([ogg.bytes], { type: ogg.mime }), ogg.filename);
        await tgApi('sendVoice', form);
      } catch {
        await tgApi('sendMessage', {
          chat_id: chatId,
          text: '🎙 Не удалось озвучить этот ответ прямо сейчас — попробуй ещё раз чуть позже.',
        }).catch(() => {});
      }
      return true;
    }

    if (data.startsWith('draw_sample:') && chatId) {
      const sampleId = data.slice(12);
      const place =
        sampleId === 'random'
          ? PLACES[Math.floor(randomFn() * PLACES.length)] || PLACES[0]
          : PLACE_MAP.get(sampleId) || PLACE_MAP.get('mir');
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: `Рисую: ${place.name}` }).catch(() => {});
      await generateIllustration(chatId, `${place.name}, ${place.town}`, userId, place.id);
      return true;
    }

    if (data.startsWith('spots:') && chatId) {
      const placeId = data.slice(6);
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendPhotoSpotsMenu(chatId, placeId, editableId);
      return true;
    }

    if (data.startsWith('spot_loc:') && chatId) {
      const [, placeId, idxStr] = data.split(':');
      const place = PLACE_MAP.get(placeId);
      const spot = getPlacePhotoSpots(placeId)[Number(idxStr) || 0];
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      if (spot && place) {
        await tgApi('sendVenue', {
          chat_id: chatId,
          latitude: spot.lat,
          longitude: spot.lon,
          title: `📸 ${spot.title}`,
          address: `${place.name} · ${spot.bestTime}`,
        });
      }
      return true;
    }

    if (data.startsWith('audioquest:') && chatId) {
      const placeId = data.slice(11);
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: '🎭 Запускаю радиоспектакль…' }).catch(() => {});
      await sendAudioQuestCard(chatId, userId, placeId, { autoPlayVoice: true });
      return true;
    }

    if (data === 'bingo_menu' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendBingoMenu(chatId, userId, editableId);
      return true;
    }

    if (data.startsWith('bingo_place:') && chatId) {
      const placeId = data.slice(12);
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendPlaceBingo(chatId, userId, placeId, editableId);
      return true;
    }

    if (data.startsWith('bingo_photo:') && chatId) {
      const [, placeId, idxStr] = data.split(':');
      const detailIdx = Number(idxStr) || 0;
      const item = getPlaceBingoItems(placeId)[detailIdx];
      const st = getUserState(userId, firstName);
      if (item) {
        st.pendingBingoTarget = { placeId, detailIdx };
        scheduleSave();
        await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
        await tgApi('sendMessage', {
          chat_id: chatId,
          text:
            `📷 <b>Охотник за деталями · ${escapeHtml(item.title)}</b>\n` +
            `<blockquote>Пришли фотографию этой детали архитектуры прямо в чат — ИИ проверит кадр и сразу откроет награду для питомца!</blockquote>\n` +
            `💡 Подсказка: <i>${escapeHtml(item.hint)}</i>`,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [[{ text: '✔ Отметить вручную', callback_data: `bingo_mark:${placeId}:${detailIdx}` }, { text: '⬅ Назад', callback_data: `bingo_place:${placeId}` }]],
          },
        });
      }
      return true;
    }

    if (data.startsWith('bingo_mark:') && chatId) {
      const [, placeId, idxStr] = data.split(':');
      const detailIdx = Number(idxStr) || 0;
      const st = getUserState(userId, firstName);
      const res = unlockBingoDetail(st, placeId, detailIdx);
      if (res.ok) {
        st.pendingBingoTarget = null;
        st.syncUpdatedAt = Date.now();
        st.lastCloudPullAt = Date.now();
        scheduleSave();
        syncWithCloudWorker(userId, st, { pushOnly: true }).catch(() => {});
        const rewardText = res.rewardAccessory
          ? `🎁 Открыт аксессуар: ${res.rewardAccessory.icon} ${res.rewardAccessory.name}`
          : res.rewardMood
            ? `💫 Открыта эмоция: ${res.rewardMood.icon} ${res.rewardMood.name}`
            : 'Деталь отмечена (+15 очков)!';
        await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: rewardText, show_alert: true }).catch(() => {});
        await sendPlaceBingo(chatId, userId, placeId, editableId);
      } else {
        await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      }
      return true;
    }

    if (data.startsWith('acc_pick:') && chatId) {
      const accId = data.slice(9);
      const st = getUserState(userId, firstName);
      const { accessories } = getUnlockedAccessoriesAndMoods(st);
      if (accessories.has(accId)) {
        st.activeAccessory = st.activeAccessory === accId ? '' : accId;
        st.syncUpdatedAt = Date.now();
        st.lastCloudPullAt = Date.now();
        scheduleSave();
        syncWithCloudWorker(userId, st, { pushOnly: true }).catch(() => {});
        await tgApi('answerCallbackQuery', {
          callback_query_id: cq.id,
          text: st.activeAccessory ? `Надет аксессуар: ${PET_ACCESSORIES[accId]?.name}` : 'Аксессуар снят',
        }).catch(() => {});
      } else {
        await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: 'Открой в Фото-бинго деталей!' }).catch(() => {});
      }
      await sendCreaturesMenu(chatId, userId, editableId);
      return true;
    }

    if (data.startsWith('mood_pick:') && chatId) {
      const moodId = data.slice(10);
      const st = getUserState(userId, firstName);
      const { moods } = getUnlockedAccessoriesAndMoods(st);
      if (moods.has(moodId)) {
        st.activeMood = st.activeMood === moodId ? '' : moodId;
        st.syncUpdatedAt = Date.now();
        st.lastCloudPullAt = Date.now();
        scheduleSave();
        syncWithCloudWorker(userId, st, { pushOnly: true }).catch(() => {});
        await tgApi('answerCallbackQuery', {
          callback_query_id: cq.id,
          text: st.activeMood ? `Эмоция: ${PET_MOODS[moodId]?.name}` : 'Обычная эмоция',
        }).catch(() => {});
      } else {
        await tgApi('answerCallbackQuery', { callback_query_id: cq.id, text: 'Открой в Фото-бинго деталей!' }).catch(() => {});
      }
      await sendCreaturesMenu(chatId, userId, editableId);
      return true;
    }

    if (data === 'events_menu' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendEventsMenu(chatId, userId, editableId);
      return true;
    }

    if (data === 'events_sub_toggle' && chatId) {
      const st = getUserState(userId, firstName);
      st.eventReminders = st.eventReminders === false;
      st.syncUpdatedAt = Date.now();
      st.lastCloudPullAt = Date.now();
      scheduleSave();
      syncWithCloudWorker(userId, st, { pushOnly: true }).catch(() => {});
      await tgApi('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: st.eventReminders ? '🔔 Напоминания о событиях включены' : '🔕 Напоминания выключены',
      }).catch(() => {});
      await sendEventsMenu(chatId, userId, editableId);
      return true;
    }

    if (data === 'passport_view' && chatId) {
      await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      await sendTravelerPassport(chatId, userId, editableId);
      return true;
    }

    await tgApi('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
    return false;
  }

  async function handleUpdate(update) {
    if (!update || typeof update !== 'object') return false;

    if (update.inline_query) {
      await handleInlineQuery(update.inline_query);
      return true;
    }

    if (update.callback_query) {
      return handleCallbackQuery(update.callback_query);
    }

    const msg = update.message ?? update.edited_message;
    if (!msg?.chat?.id) return false;
    const chatId = msg.chat.id;
    const userId = msg.from?.id ?? chatId;
    const firstName = msg.from?.first_name?.trim() || 'путешественник';
    const st = getUserState(userId, firstName);
    if (st.lastChatId !== chatId) {
      st.lastChatId = chatId;
      scheduleSave();
    }

    if (msg.web_app_data?.data) {
      try {
        const webPayload = JSON.parse(String(msg.web_app_data.data));
        if (webPayload?.type === 'puter_decline') {
          await tgApi('sendMessage', {
            chat_id: chatId,
            text: '⏳',
            reply_markup: { remove_keyboard: true },
          })
            .then((m) => (m?.message_id ? tgApi('deleteMessage', { chat_id: chatId, message_id: m.message_id }).catch(() => {}) : null))
            .catch(() => {});
          await cancelPendingPuterAuth(chatId, userId);
          return true;
        }
        if (webPayload?.type === 'puter_auth' && isValidPuterToken(webPayload.token)) {
          await completeUserPuterLink(userId, chatId, webPayload.token, webPayload.username || '', 'webapp');
          return true;
        }
        if (webPayload?.type === 'site_sync') {
          if (webPayload.room) linkUserSyncKey(st, webPayload.room);
          const { addedVisited, newlyUnlockedPets } = mergeBotSyncState(st, webPayload);
          scheduleSave();
          syncWithCloudWorker(userId, st).catch(() => {});
          const unlockedIcons = newlyUnlockedPets
            .map((id) => (CREATURES[id] ? `${CREATURES[id].icon} ${CREATURES[id].name}` : id))
            .join(', ');
          await tgApi('sendMessage', {
            chat_id: chatId,
            text:
              `🔄 <b>Синхронизация с сайтом выполнена!</b>\n` +
              (newlyUnlockedPets.length
                ? `🎉 Открыты новые спутники в боте: <b>${escapeHtml(unlockedIcons)}</b>\n`
                : '') +
              (addedVisited.length ? `🏛 Новых мест перенесено: <b>${addedVisited.length}</b>\n` : '') +
              `⭐ Избранное: <b>${st.favorites.length}</b> · 🐾 Хранители: <b>${getUnlockedCreatures(st).size}/8</b>`,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [
                  { text: '🐾 Мои хранители', callback_data: 'creatures_view' },
                  { text: '🏠 Главное меню', callback_data: 'home' },
                ],
              ],
            },
          });
          return true;
        }
      } catch {
        // Ignore malformed web_app_data
      }
      return true;
    }

    if (msg.location && Number.isFinite(msg.location.latitude) && Number.isFinite(msg.location.longitude)) {
      await handleLocation(chatId, userId, msg.location);
      return true;
    }

    if (msg.voice || msg.audio) {
      return handleVoiceMessage(chatId, userId, msg.voice || msg.audio);
    }

    if (Array.isArray(msg.photo) && msg.photo.length > 0 && st.pendingVisitTarget) {
      const largest = msg.photo[msg.photo.length - 1];
      if (largest?.file_id) {
        const handled = await handleVisitPhotoMessage(chatId, userId, largest.file_id, 'image/jpeg');
        if (handled) return true;
      }
    }

    if (
      msg.document?.file_id &&
      st.pendingVisitTarget &&
      (/image\//i.test(String(msg.document.mime_type || '')) || /\.(?:jpe?g|png|webp)$/i.test(String(msg.document.file_name || '')))
    ) {
      const handled = await handleVisitPhotoMessage(chatId, userId, msg.document.file_id, msg.document.mime_type || 'image/jpeg');
      if (handled) return true;
    }

    if (Array.isArray(msg.photo) && msg.photo.length > 0 && st.pendingBingoTarget) {
      const handled = await handleBingoPhotoMessage(chatId, userId, msg.photo);
      if (handled) return true;
    }

    const rawText = typeof msg.text === 'string' ? msg.text.trim() : '';
    if (!rawText) return false;

    // 1. Slash commands (also power Telegram's Menu button)
    const cmdMatch = rawText.match(/^\/([a-z0-9_]+)(?:@[A-Za-z0-9_]+)?(?:\s+([\s\S]*))?$/i);
    if (cmdMatch) {
      const cmd = cmdMatch[1].toLowerCase();
      const arg = (cmdMatch[2] || '').trim();

      if (cmd === 'start') {
        const linkedRoom = arg.startsWith('link_') ? linkUserSyncKey(st, arg) : '';
        if (linkedRoom) {
          await syncWithCloudWorker(userId, st);
          const syncedSiteUrl = buildSyncedMiniAppUrl(st, userId, chatId, { section: 'collection' });
          await tgApi('sendMessage', {
            chat_id: chatId,
            text:
              `🔗 <b>Браузер и Telegram-бот связаны!</b>\n\n` +
              `☁ Облачная комната: <code>${escapeHtml(linkedRoom)}</code>\n` +
              `⭐ Избранное: <b>${st.favorites.length}</b> · ✅ Визиты: <b>${(st.verifiedPlaces || []).length}/${PLACES.length}</b> · 🐾 <b>${getUnlockedCreatures(st).size}/8</b>\n\n` +
              `Теперь избранное, маршруты, заметки, бинго и питомцы автоматически синхронизируются между ботом, сайтом и Mini App.`,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [{ text: '🌐 Открыть сайт (с автосинхронизацией)', url: syncedSiteUrl }],
                [
                  { text: `⭐ Избранное (${st.favorites.length})`, callback_data: 'fav_list' },
                  { text: '🏠 Главное меню', callback_data: 'home' },
                ],
              ],
            },
          });
          return true;
        }
        if (arg.startsWith('sync_')) {
          const decoded = decodeSiteBotSyncCode(arg);
          if (decoded) {
            const { addedVisited, newlyUnlockedPets } = mergeBotSyncState(st, decoded);
            scheduleSave();
            syncWithCloudWorker(userId, st).catch(() => {});
            const unlockedText = newlyUnlockedPets.length
              ? `🎉 Открыты новые питомцы с сайта: <b>${escapeHtml(
                  newlyUnlockedPets.map((id) => (CREATURES[id] ? `${CREATURES[id].icon} ${CREATURES[id].name}` : id)).join(', '),
                )}</b>\n`
              : '';
            await tgApi('sendMessage', {
              chat_id: chatId,
              text:
                `🔄 <b>Прогресс с сайта синхронизирован!</b>\n` +
                unlockedText +
                (addedVisited.length ? `✅ Мест перенесено: <b>${addedVisited.length}</b>\n` : '') +
                `🐾 Хранители: <b>${getUnlockedCreatures(st).size}/8</b>`,
              parse_mode: 'HTML',
              reply_markup: {
                inline_keyboard: [
                  [
                    { text: '🐾 Мои хранители', callback_data: 'creatures_view' },
                    { text: '📱 Открыть сайт', web_app: { url: buildSyncedMiniAppUrl(st, userId, chatId, { section: 'collection' }) } },
                  ],
                  [{ text: '🏠 Главное меню', callback_data: 'home' }],
                ],
              },
            });
            return true;
          }
        }
        const deepPlaceId = arg.startsWith('place_') ? arg.slice(6) : arg;
        if (deepPlaceId && PLACE_MAP.has(deepPlaceId)) {
          await sendPlaceCard(chatId, userId, deepPlaceId);
          return true;
        }
        try {
          const cleanupMsg = await tgApi('sendMessage', {
            chat_id: chatId,
            text: '✨',
            reply_markup: { remove_keyboard: true },
          });
          if (cleanupMsg?.message_id) {
            await tgApi('deleteMessage', { chat_id: chatId, message_id: cleanupMsg.message_id }).catch(() => {});
          }
        } catch {
          // Non-fatal cleanup
        }
        await sendHome(chatId, userId, firstName);
        return true;
      }
      if (cmd === 'menu' || cmd === 'help') {
        await sendHome(chatId, userId, firstName);
        return true;
      }
      if (cmd === 'hide') {
        await tgApi('sendMessage', {
          chat_id: chatId,
          text: 'Панель скрыта. Всё управление — кнопками под сообщениями.',
          reply_markup: { remove_keyboard: true },
        });
        return true;
      }
      if (cmd === 'search') {
        if (arg) {
          await sendSearchResults(chatId, arg, searchPlaces(arg));
          return true;
        }
        await sendSearchMenu(chatId, userId);
        return true;
      }
      if (cmd === 'weather') {
        const target = arg ? findWeatherTarget(arg) : null;
        if (target) {
          await sendWeatherReport(chatId, target.lat, target.lon, target.title, target.placeId);
          return true;
        }
        await sendWeatherMenu(chatId);
        return true;
      }
      if (cmd === 'daily') {
        await sendPlaceCard(chatId, userId, getDailyPlace().id);
        return true;
      }
      if (cmd === 'places' || cmd === 'regions') {
        if (arg) {
          const found = searchPlaces(arg);
          if (found.length) {
            await sendPlaceCard(chatId, userId, found[0].id);
            return true;
          }
        }
        await sendRegionsMenu(chatId);
        return true;
      }
      if (cmd === 'place') {
        const target = PLACE_MAP.get(arg) || searchPlaces(arg)[0];
        if (target) await sendPlaceCard(chatId, userId, target.id);
        else await sendRegionsMenu(chatId);
        return true;
      }
      if (cmd === 'routes' || cmd === 'route') {
        await sendRoutesMenu(chatId, null, userId);
        return true;
      }
      if (cmd === 'quiz') {
        await sendQuizQuestion(chatId, userId);
        return true;
      }
      if (cmd === 'random') {
        const pick = PLACES[Math.floor(randomFn() * PLACES.length)] || PLACES[0];
        await sendPlaceCard(chatId, userId, pick.id);
        return true;
      }
      if (cmd === 'favorites' || cmd === 'fav') {
        await sendFavorites(chatId, userId);
        return true;
      }
      if (cmd === 'near') {
        await sendNearMenu(chatId);
        return true;
      }
      if (cmd === 'bison') {
        st.chatMode = 'bison';
        scheduleSave();
        if (arg) {
          await answerWithAliceOrBison(chatId, userId, arg, 'bison');
        } else {
          await sendBisonMenu(chatId, userId);
        }
        return true;
      }
      if (cmd === 'alice') {
        st.chatMode = 'alice';
        scheduleSave();
        if (arg) {
          await answerWithAliceOrBison(chatId, userId, arg, 'alice');
        } else {
          await sendAlicePromptMenu(chatId, userId);
        }
        return true;
      }
      if (cmd === 'draw') {
        if (arg) await generateIllustration(chatId, arg, userId);
        else await sendDrawMenu(chatId, userId);
        return true;
      }
      if (cmd === 'nano') {
        if (arg) await generateIllustration(chatId, arg, userId, null, { preferNanoBanana: true });
        else await sendDrawMenu(chatId, userId);
        return true;
      }
      if (cmd === 'puter' || cmd === 'puter_logout') {
        if (cmd === 'puter_logout' || /^(?:logout|exit|off|disconnect|удалить|выйти)$/i.test(arg)) {
          st.puterAuthToken = '';
          st.puterUsername = '';
          st.puterConnectedAt = null;
          st.pendingDraw = null;
          scheduleSave();
          await tgApi('sendMessage', {
            chat_id: chatId,
            text: '🚪 Аккаунт Puter отключён.',
          });
          return true;
        }
        if (arg && isValidPuterToken(arg)) {
          await completeUserPuterLink(userId, chatId, arg, '', 'command');
          return true;
        }
        if (arg) {
          await tgApi('sendMessage', {
            chat_id: chatId,
            text: '⚠ Это не похоже на токен Puter (нужно от 12 символов без пробелов). Лучше нажми кнопку входа в меню /puter.',
          });
          return true;
        }
        await sendPuterAccountMenu(chatId, userId);
        return true;
      }
      if (cmd === 'cf' || cmd === 'cloudflare') {
        if (arg) {
          return handleCfWorkerUrlInput(chatId, userId, arg);
        }
        await sendCloudflareConnectMenu(chatId, userId);
        return true;
      }
      if (cmd === 'sync') {
        if (arg) {
          const roomKey = linkUserSyncKey(st, arg);
          if (roomKey) {
            await syncWithCloudWorker(userId, st);
            const syncedSiteUrl = buildSyncedMiniAppUrl(st, userId, chatId, { section: 'collection' });
            await tgApi('sendMessage', {
              chat_id: chatId,
              text:
                `🔗 <b>Сквозная синхронизация подключена!</b>\n` +
                `☁ Комната: <code>${escapeHtml(roomKey)}</code>\n` +
                `⭐ Избранное: <b>${st.favorites.length}</b> · ✅ Визиты: <b>${(st.verifiedPlaces || []).length}/${PLACES.length}</b> · 🐾 <b>${getUnlockedCreatures(st).size}/8</b>`,
              parse_mode: 'HTML',
              reply_markup: {
                inline_keyboard: [
                  [{ text: '🌐 Открыть сайт', url: syncedSiteUrl }],
                  [
                    { text: `⭐ Избранное (${st.favorites.length})`, callback_data: 'fav_list' },
                    { text: '🏠 Главное меню', callback_data: 'home' },
                  ],
                ],
              },
            });
            return true;
          }
          const decoded = decodeSiteBotSyncCode(arg);
          if (!decoded) {
            await tgApi('sendMessage', {
              chat_id: chatId,
              text: '⚠ Не удалось прочитать код синхронизации. Вставь код <code>sync_...</code> или ключ облачной комнаты <code>room_...</code> со страницы сайта.',
              parse_mode: 'HTML',
            });
            return true;
          }
          const { addedVisited, newlyUnlockedPets } = mergeBotSyncState(st, decoded);
          scheduleSave();
          syncWithCloudWorker(userId, st).catch(() => {});
          const unlockedText = newlyUnlockedPets.length
            ? `🎉 Открыты новые питомцы: <b>${escapeHtml(
                newlyUnlockedPets.map((id) => (CREATURES[id] ? `${CREATURES[id].icon} ${CREATURES[id].name}` : id)).join(', '),
              )}</b>\n`
            : '';
          await tgApi('sendMessage', {
            chat_id: chatId,
            text:
              `🔄 <b>Синхронизация завершена!</b>\n` +
              unlockedText +
              (addedVisited.length ? `🏛 Добавлено мест: <b>${addedVisited.length}</b>\n` : '') +
              `🐾 Хранители: <b>${getUnlockedCreatures(st).size}/8</b>\n\n` +
              `Твой актуальный код для обратного переноса на сайт:\n<code>${getStateSyncCode(st)}</code>`,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [
                  { text: '🐾 Мои хранители', callback_data: 'creatures_view' },
                  { text: '🏠 Главное меню', callback_data: 'home' },
                ],
              ],
            },
          });
          return true;
        }
        await sendSyncMenu(chatId, userId);
        return true;
      }
      if (cmd === 'creatures' || cmd === 'pets') {
        await sendCreaturesMenu(chatId, userId);
        return true;
      }
      if (cmd === 'events' || cmd === 'festivals') {
        await sendEventsMenu(chatId, userId);
        return true;
      }
      if (cmd === 'bingo') {
        if (arg && PLACE_MAP.has(arg)) {
          await sendPlaceBingo(chatId, userId, arg);
        } else {
          await sendBingoMenu(chatId, userId);
        }
        return true;
      }
      if (cmd === 'passport') {
        await sendTravelerPassport(chatId, userId);
        return true;
      }
      if (cmd === 'stats' || cmd === 'profile') {
        await sendStats(chatId, userId);
        return true;
      }
    }

    // 2. ReplyKeyboard fallback labels (including one-time GPS & Puter gate cancel)
    if (rawText === '❌ Нет, не сейчас' || rawText === '❌ Отмена регистрации Puter') {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: '⏳',
        reply_markup: { remove_keyboard: true },
      })
        .then((m) => (m?.message_id ? tgApi('deleteMessage', { chat_id: chatId, message_id: m.message_id }).catch(() => {}) : null))
        .catch(() => {});
      await cancelPendingPuterAuth(chatId, userId);
      return true;
    }
    if (rawText === '❌ Закрыть панель геолокации') {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: 'Ок, панель скрыта.',
        reply_markup: { remove_keyboard: true },
      });
      await sendHome(chatId, userId, firstName);
      return true;
    }
    if (rawText === '🏰 Места по областям') {
      await sendRegionsMenu(chatId);
      return true;
    }
    if (rawText === '🗺 Маршруты') {
      await sendRoutesMenu(chatId, null, userId);
      return true;
    }
    if (rawText === '🎲 Случайное место') {
      const pick = PLACES[Math.floor(randomFn() * PLACES.length)] || PLACES[0];
      await sendPlaceCard(chatId, userId, pick.id);
      return true;
    }
    if (rawText === '🧠 Викторина') {
      await sendQuizQuestion(chatId, userId);
      return true;
    }
    if (rawText === '⭐ Избранное') {
      await sendFavorites(chatId, userId);
      return true;
    }
    if (rawText === '💬 Спросить Алису') {
      await sendAlicePromptMenu(chatId, userId);
      return true;
    }

    if (st.awaitingCfUrl) {
      if (/^(?:отмена|cancel|назад|стоп)[.! ]*$/i.test(rawText)) {
        st.awaitingCfUrl = false;
        scheduleSave();
        await sendDrawMenu(chatId, userId);
        return true;
      }
      return handleCfWorkerUrlInput(chatId, userId, rawText);
    }

    // 3. Draw custom mode -> next message draws illustration without needing /draw (unless canceled)
    if (st.chatMode === 'draw') {
      st.chatMode = 'alice';
      scheduleSave();
      if (/^(?:отмена|cancel|назад|стоп)[.! ]*$/i.test(rawText)) {
        await sendHome(chatId, userId, firstName);
        return true;
      }
      await generateIllustration(chatId, rawText, userId);
      return true;
    }

    // 4. Search custom mode -> handle catalog lookup, or exit to natural chat/weather/draw if phrased as a question or command
    if (st.chatMode === 'search') {
      const searchBreakout =
        rawText.includes('?') ||
        /^(?:алиса|почему|зачем|как|когда|кто|что|где|сколько|какой|какая|какие|расскажи|объясни|посоветуй|подскажи|нарисуй|сгенерируй|генерируй|погода)\b/i.test(
          rawText,
        );
      st.chatMode = 'alice';
      scheduleSave();
      if (!searchBreakout) {
        await sendSearchResults(chatId, rawText, searchPlaces(rawText));
        return true;
      }
    }

    // 4b. Natural-language Russian weather queries ("погода", "погода минск", "погода сейчас в бресте")
    const weatherMatch = rawText.match(
      /^(?:[🌤☀️🌧❄️⛈⛅🌫]+\s*)?(?:какая\s+)?погод[аеуы](?:\s+(?:сейчас|сегодня|там))?(?:\s+(?:в|во|у|для|рядом\s+с|около))?(?:\s+([\s\S]+))?$/i,
    );
    if (weatherMatch) {
      const target = findWeatherTarget(weatherMatch[1] || '');
      if (target) {
        await sendWeatherReport(chatId, target.lat, target.lon, target.title, target.placeId);
        return true;
      }
      await sendWeatherMenu(chatId);
      return true;
    }

    // 5. Natural-language illustration request ("нарисуй Мирский замок", "сгенерируй фото ...")
    const naturalDrawMatch = rawText.match(
      /^(?:алиса[,\s]+)?(?:нарисуй|сгенерируй|генерируй|изобрази|(?:создай|сделай|покажи)\s+(?:мне\s+)?(?:фото|картину|картинку|изображение|иллюстрацию|рисунок|открытку))\s+([\s\S]+)$/i,
    );
    if (naturalDrawMatch && st.chatMode !== 'search') {
      const subject = naturalDrawMatch[1]
        .replace(/^(?:мне\s+)?(?:фото|картину|картинку|изображение|иллюстрацию|рисунок|открытку)\s+/i, '')
        .trim();
      if (subject) {
        await generateIllustration(chatId, subject, userId);
        return true;
      }
    }

    // 6. Natural language short place search OR AI Alice/Bison conversation
    const directMatches = rawText.length <= 36 ? searchPlaces(rawText) : [];
    const wordCount = rawText.split(/\s+/).filter(Boolean).length;
    const looksLikeQuestion =
      rawText.includes('?') ||
      /^(?:почему|зачем|как|когда|кто|что|где|сколько|какой|какая|какие|расскажи|объясни|посоветуй|подскажи|алиса|привет|здравствуй)/i.test(rawText);
    const exactLike = !looksLikeQuestion && directMatches.length > 0 && wordCount <= 3;
    if (exactLike && st.chatMode !== 'bison') {
      await sendPlaceCard(chatId, userId, directMatches[0].id);
      return true;
    }

    await answerWithAliceOrBison(chatId, userId, rawText, st.chatMode === 'bison' ? 'bison' : 'alice');
    return true;
  }

  function renderPuterConnectHtml({ uid, cid, exp, sig, forceSwitch = false }) {
    const safeCfg = JSON.stringify({ uid, cid, exp, sig, forceSwitch }).replace(/</g, '\\u003c');
    return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Подключение Puter · Путеводитель по Беларуси</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <script src="https://js.puter.com/v2/"></script>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 20px;
      background: linear-gradient(135deg, #c28344, #f0d199 48%, #c98648);
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      color: #402311;
    }
    .card {
      width: min(440px, 100%);
      padding: 28px 24px 24px;
      border-radius: 20px;
      border: 1.5px solid #c27117;
      background: linear-gradient(180deg, #f9e8c5 0%, #ecc585 100%);
      box-shadow: 0 24px 60px rgba(32, 16, 6, 0.35);
      text-align: center;
    }
    .badge {
      display: inline-block;
      margin-bottom: 10px;
      padding: 4px 10px;
      border-radius: 8px;
      background: rgba(113, 55, 19, 0.12);
      color: #713713;
      font-size: 12px;
      font-weight: 700;
    }
    h1 {
      margin: 0 0 10px;
      font: 700 22px/1.25 Georgia, "Times New Roman", serif;
    }
    p {
      margin: 0 0 18px;
      font-size: 14px;
      line-height: 1.5;
      color: #533018;
    }
    .status {
      min-height: 20px;
      margin: 0 0 14px;
      font-size: 13px;
      font-weight: 600;
      color: #713713;
    }
    .status.error { color: #8b2e1f; }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      justify-content: center;
    }
    button, a.btn {
      flex: 1 1 170px;
      padding: 12px 16px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      text-decoration: none;
      box-sizing: border-box;
    }
    .primary {
      border: 1px solid #5c2b10;
      background: linear-gradient(135deg, #713713, #9e4f1e);
      color: #fff6e5;
    }
    .secondary {
      border: 1px solid rgba(113, 55, 19, 0.36);
      background: rgba(255, 249, 237, 0.85);
      color: #402311;
    }
    button:disabled { opacity: 0.65; cursor: wait; }
  </style>
</head>
<body>
  <main class="card">
    <div class="badge">БЕСПЛАТНАЯ ГЕНЕРАЦИЯ · TELEGRAM БОТ</div>
    <h1>Вход в Puter для генерации фото</h1>
    <p>Один раз войди или зарегистрируйся в Puter через Google, Apple, Microsoft или почту — после этого Алиса в боте сразу начнёт рисовать открытку.</p>
    <div id="status" class="status"></div>
    <div class="actions" id="actions">
      <button id="btn-auth" class="primary" type="button">Зарегистрироваться / Войти</button>
      <button id="btn-cancel" class="secondary" type="button">Нет, не сейчас</button>
    </div>
  </main>
  <script>
    (function () {
      var CFG = ${safeCfg};
      var statusEl = document.getElementById('status');
      var authBtn = document.getElementById('btn-auth');
      var cancelBtn = document.getElementById('btn-cancel');
      var actionsEl = document.getElementById('actions');
      var tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
      if (tg && typeof tg.ready === 'function') tg.ready();

      function setStatus(txt, isErr) {
        statusEl.textContent = txt || '';
        statusEl.className = isErr ? 'status error' : 'status';
      }

      async function sendResult(payload) {
        var res = await fetch('/api/puter-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({ uid: CFG.uid, cid: CFG.cid, exp: CFG.exp, sig: CFG.sig }, payload))
        });
        var data = await res.json().catch(function () { return null; });
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || 'Не удалось передать авторизацию боту.');
        }
        return data;
      }

      authBtn.addEventListener('click', async function () {
        if (!window.puter || !window.puter.auth || typeof window.puter.auth.signIn !== 'function') {
          setStatus('Не удалось загрузить Puter SDK. Проверь интернет или обнови страницу.', true);
          return;
        }
        authBtn.disabled = true;
        cancelBtn.disabled = true;
        setStatus('Открываю окно регистрации / входа Puter…', false);
        try {
          if (CFG.forceSwitch && typeof window.puter.auth.signOut === 'function') {
            await window.puter.auth.signOut().catch(function () {});
          }
          var authRes = await window.puter.auth.signIn();
          var token = String((authRes && authRes.token) || window.puter.authToken || localStorage.getItem('puter.auth.token') || '').trim();
          if (!token || !window.puter.auth.isSignedIn || !window.puter.auth.isSignedIn()) {
            setStatus('Вход не завершён. Без регистрации генерация в боте не запустится.', true);
            authBtn.disabled = false;
            cancelBtn.disabled = false;
            return;
          }
          var userInfo = typeof window.puter.auth.getUser === 'function'
            ? await window.puter.auth.getUser().catch(function () { return null; })
            : null;
          setStatus('Привязываю аккаунт к боту…', false);
          var linked = await sendResult({
            token: token,
            username: (userInfo && userInfo.username) || ''
          });
          setStatus(linked.startedDraw ? 'Готово! Возвращайся в Telegram — открытка уже рисуется.' : 'Аккаунт подключён! Можешь вернуться в Telegram.', false);
          actionsEl.innerHTML = '<a class="btn primary" href="tg://resolve">Вернуться в Telegram</a>';
          if (tg && typeof tg.close === 'function') {
            setTimeout(function () { tg.close(); }, 900);
          }
        } catch (err) {
          setStatus((err && err.message) || 'Окно входа закрыто или отменено.', true);
          authBtn.disabled = false;
          cancelBtn.disabled = false;
        }
      });

      cancelBtn.addEventListener('click', async function () {
        authBtn.disabled = true;
        cancelBtn.disabled = true;
        setStatus('Отменяю генерацию…', false);
        try {
          await sendResult({ declined: true });
        } catch (e) {}
        setStatus('Генерация отменена. Можно вернуться в Telegram.', false);
        actionsEl.innerHTML = '<a class="btn secondary" href="tg://resolve">Вернуться в Telegram</a>';
        if (tg && typeof tg.close === 'function') {
          setTimeout(function () { tg.close(); }, 600);
        }
      });
    })();
  </script>
</body>
</html>`;
  }

  async function handlePuterLinkSubmission(body) {
    const uid = String(body?.uid || '').trim();
    const cid = String(body?.cid || uid || '').trim();
    const exp = String(body?.exp || '').trim();
    const sig = String(body?.sig || '').trim();
    if (!verifyPuterLinkPayload(uid, cid, exp, sig)) {
      return { status: 403, body: { ok: false, error: 'Ссылка устарела или подпись недействительна.' } };
    }
    const userIdNum = Number(uid);
    const chatIdNum = Number(cid);
    const targetUserId = Number.isFinite(userIdNum) ? userIdNum : uid;
    const targetChatId = Number.isFinite(chatIdNum) ? chatIdNum : cid;

    if (body?.declined) {
      await cancelPendingPuterAuth(targetChatId, targetUserId);
      return { status: 200, body: { ok: true, declined: true } };
    }

    const token = String(body?.token || '').trim();
    if (!isValidPuterToken(token)) {
      return { status: 400, body: { ok: false, error: 'Не передан корректный токен Puter.' } };
    }
    const st = getUserState(targetUserId);
    const willDraw = Boolean(
      st.pendingDraw?.prompt && (!st.pendingDraw.createdAt || Date.now() - Number(st.pendingDraw.createdAt) < 30 * 60 * 1000),
    );
    completeUserPuterLink(targetUserId, targetChatId, token, String(body?.username || ''), 'web').catch(() => {});
    return { status: 200, body: { ok: true, startedDraw: willDraw } };
  }

  async function readHttpJsonBody(req, maxBytes = 32768) {
    if (req?.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return req.body;
    }
    if (typeof req?.body === 'string' && req.body.trim()) {
      return JSON.parse(req.body);
    }
    if (typeof req?.on !== 'function') {
      return {};
    }
    const chunks = [];
    let total = 0;
    let aborted = false;
    await new Promise((resolve) => {
      req.on('data', (chunk) => {
        total += chunk.length;
        if (total > maxBytes) {
          aborted = true;
          req.destroy?.();
          resolve();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', resolve);
      req.on('error', () => {
        aborted = true;
        resolve();
      });
    });
    if (aborted) {
      const err = new Error('Payload too large');
      /** @type {any} */ (err).statusCode = 413;
      throw err;
    }
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    return raw ? JSON.parse(raw) : {};
  }

  async function handleHttpRequest(req, res) {
    const parsed = new URL(req.url || '/', 'http://127.0.0.1');
    const reqPath = parsed.pathname;
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (req.method === 'OPTIONS' && (reqPath === '/api/puter-link' || reqPath === '/api/sync')) {
      res.writeHead(204, corsHeaders);
      res.end();
      return true;
    }

    if (req.method === 'GET' && reqPath === '/api/sync') {
      const uid = parsed.searchParams.get('uid') || '';
      const cid = parsed.searchParams.get('cid') || uid;
      const exp = parsed.searchParams.get('exp') || '';
      const sig = parsed.searchParams.get('sig') || '';
      if (!verifyPuterLinkPayload(uid, cid, exp, sig)) {
        res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders });
        res.end(JSON.stringify({ ok: false, error: 'Недействительная или устаревшая подпись синхронизации.' }));
        return true;
      }
      const st = getUserState(uid);
      await refreshUserSyncIfStale(uid, st);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders });
      res.end(
        JSON.stringify({
          ok: true,
          state: {
            ...buildUserSyncPayload(st),
            unlockedCreatures: Array.from(getUnlockedCreatures(st)),
            linkedSyncKeys: st.linkedSyncKeys || [],
            syncCode: getStateSyncCode(st),
          },
        }),
      );
      return true;
    }

    if (req.method === 'POST' && reqPath === '/api/sync') {
      try {
        const body = await readHttpJsonBody(req, 65536);
        const uid = String(body?.uid || '');
        const cid = String(body?.cid || uid);
        const exp = String(body?.exp || '');
        const sig = String(body?.sig || '');
        if (!verifyPuterLinkPayload(uid, cid, exp, sig)) {
          res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders });
          res.end(JSON.stringify({ ok: false, error: 'Подпись синхронизации недействительна.' }));
          return true;
        }
        const st = getUserState(uid);
        if (body?.room) linkUserSyncKey(st, body.room);
        const targetChatId = st.lastChatId || cid || uid;
        if (!st.lastChatId && cid) st.lastChatId = cid;
        const { newlyUnlockedPets } = mergeBotSyncState(st, body);
        if (newlyUnlockedPets.length > 0) {
          await notifyNewlyUnlockedPets(targetChatId, newlyUnlockedPets, st);
        }
        scheduleSave();
        syncWithCloudWorker(uid, st).catch(() => {});
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders });
        res.end(
          JSON.stringify({
            ok: true,
            newlyUnlockedPets,
            state: {
              ...buildUserSyncPayload(st),
              unlockedCreatures: Array.from(getUnlockedCreatures(st)),
              linkedSyncKeys: st.linkedSyncKeys || [],
              syncCode: getStateSyncCode(st),
            },
          }),
        );
      } catch (err) {
        const status = /** @type {any} */ (err)?.statusCode === 413 ? 413 : 400;
        res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders });
        res.end(JSON.stringify({ ok: false, error: status === 413 ? 'Payload too large' : 'Invalid JSON' }));
      }
      return true;
    }

    if (req.method === 'GET' && reqPath === '/puter-connect') {
      const uid = parsed.searchParams.get('uid') || '';
      const cid = parsed.searchParams.get('cid') || uid;
      const exp = parsed.searchParams.get('exp') || '';
      const sig = parsed.searchParams.get('sig') || '';
      const forceSwitch = parsed.searchParams.get('force') === '1';
      if (!verifyPuterLinkPayload(uid, cid, exp, sig)) {
        res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<!doctype html><html lang="ru"><body style="font-family:sans-serif;padding:32px;text-align:center"><h2>Ссылка устарела или недействительна</h2><p>Вернитесь в Telegram-бота и запросите вход в Puter заново.</p></body></html>');
        return true;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(renderPuterConnectHtml({ uid, cid, exp, sig, forceSwitch }));
      return true;
    }

    if (req.method === 'POST' && reqPath === '/api/puter-link') {
      try {
        const body = await readHttpJsonBody(req, 16384);
        const result = await handlePuterLinkSubmission(body);
        res.writeHead(result.status, { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders });
        res.end(JSON.stringify(result.body));
      } catch (err) {
        const status = /** @type {any} */ (err)?.statusCode === 413 ? 413 : 400;
        res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders });
        res.end(JSON.stringify({ ok: false, error: status === 413 ? 'Payload too large' : 'Invalid JSON' }));
      }
      return true;
    }

    return false;
  }

  return {
    handleUpdate,
    handleHttpRequest,
    handlePuterLinkSubmission,
    buildPuterConnectUrls,
    buildSyncedMiniAppUrl,
    checkAndRecoverUserEngine,
    checkAndRecoverAllUsers,
    checkAndNotifyUpcomingEvents,
    getStateSyncCode: (uid) => getStateSyncCode(getUserState(uid)),
    setBotUsername: (name) => {
      resolvedBotUsername = String(name || '').replace(/^@/, '').trim();
    },
    getUserState,
    saveStateNow,
    getImageDiagnostics: () => ({ ...lastImageMeta }),
    users,
    miniAppUrl: normalizedUrl,
  };
}

export async function registerTelegramBotProfile(tgApi, miniAppUrl) {
  const cleanUrl = normalizeMiniAppUrl(miniAppUrl);
  await tgApi('setMyCommands', { commands: BOT_COMMANDS });
  await tgApi('setChatMenuButton', {
    menu_button: {
      type: 'web_app',
      text: 'Путеводитель',
      web_app: { url: cleanUrl },
    },
  });
}

function loadLocalEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  try {
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch {
    // Non-fatal .env load failure
  }
}

// --- Standalone entrypoint: works on Render.com (PORT healthcheck + polling/webhook) and locally ---

const isEntrypoint =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  const entryDir = path.dirname(path.resolve(process.argv[1]));
  loadLocalEnvFile(path.join(entryDir, '.env'));
  loadLocalEnvFile(path.resolve(entryDir, '..', '.env'));

  const BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const BOT_USERNAME = (process.env.TELEGRAM_BOT_USERNAME || DEFAULT_BOT_USERNAME).replace(/^@/, '').trim();
  const RAW_MINI_APP_URL = (process.env.MINI_APP_URL || DEFAULT_MINI_APP_URL).trim();
  const MINI_APP_URL = normalizeMiniAppUrl(RAW_MINI_APP_URL);
  const WORKER_URL = (process.env.ALICE_WORKER_URL || DEFAULT_WORKER_URL).trim();
  const NVIDIA_API_KEY = (process.env.NVIDIA_API_KEY || '').trim();
  const HF_API_KEYS = parseHfTokensPool(process.env);
  const HF_API_KEY = HF_API_KEYS[0] || '';
  const HF_IMAGE_MODEL = (process.env.HF_IMAGE_MODEL || 'black-forest-labs/FLUX.2-dev').trim();
  const PUTER_TOKENS = parsePuterTokensPool(process.env);
  const PUTER_TOKEN = PUTER_TOKENS[0] || '';
  const ZHIPU_API_KEY = (process.env.ZHIPU_API_KEY || process.env.BIGMODEL_API_KEY || '').trim();
  const G4F_API_URL = (process.env.G4F_API_URL || '').trim();
  const G4F_API_KEY = (process.env.G4F_API_KEY || '').trim();
  const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
  const RAW_GEMINI_IMAGE_MODEL = (process.env.GEMINI_IMAGE_MODEL || '').trim();
  const GEMINI_IMAGE_MODEL = /^(?:models\/)?gemini-[a-z0-9.-]{3,60}$/i.test(RAW_GEMINI_IMAGE_MODEL)
    ? RAW_GEMINI_IMAGE_MODEL.replace(/^models\//i, '')
    : 'gemini-3.1-flash-lite-image';
  const TOGETHER_API_KEY = (process.env.TOGETHER_API_KEY || '').trim();
  const DEAPI_API_KEY = (process.env.DEAPI_API_KEY || '').trim();
  const FAL_KEY = (process.env.FAL_KEY || '').trim();
  const REPLICATE_API_TOKEN = (process.env.REPLICATE_API_TOKEN || '').trim();
  const DEEPINFRA_API_KEY = (process.env.DEEPINFRA_API_KEY || '').trim();
  const MODELSCOPE_API_KEY = (
    process.env.MODELSCOPE_API_KEY ||
    process.env.MODELSCOPE_API_TOKEN ||
    process.env.MODELSCOPE_SDK_TOKEN ||
    ''
  ).trim();
  const SILICONFLOW_API_KEY = (process.env.SILICONFLOW_API_KEY || '').trim();
  const USE_WEBHOOK = process.env.TELEGRAM_USE_WEBHOOK === 'true';
  const WEBHOOK_SECRET = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
  const EXTERNAL_URL = (
    process.env.TELEGRAM_WEBHOOK_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    (process.env.SPACE_HOST ? `https://${process.env.SPACE_HOST}` : '')
  )
    .trim()
    .replace(/\/+$/, '');
  const HTTP_PORT = Number(
    process.env.PORT ||
      process.env.BOT_HTTP_PORT ||
      (process.env.SPACE_ID || process.env.HF_SPACE_ID ? 7860 : process.env.RENDER ? 10000 : 0),
  );

  if (!/^\d{5,}:[A-Za-z0-9_-]{20,}$/.test(BOT_TOKEN)) {
    console.error('Error: set a valid TELEGRAM_BOT_TOKEN in environment variables or .env');
    process.exit(1);
  }
  if (!/^https:\/\//i.test(MINI_APP_URL)) {
    console.error('Error: MINI_APP_URL must start with https://');
    process.exit(1);
  }

  process.on('unhandledRejection', (err) => {
    console.error('Unhandled rejection:', err instanceof Error ? err.message : err);
  });
  process.on('uncaughtException', (err) => {
    console.error('Uncaught exception:', err instanceof Error ? err.message : err);
  });

  const tgApi = async (method, body, attempt = 0) => {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: isForm ? undefined : { 'Content-Type': 'application/json' },
      body: isForm ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(35000),
    });
    const rawText = await res.text();
    let data = null;
    try {
      data = JSON.parse(rawText);
    } catch {
      const err = new Error(`Telegram HTTP ${res.status}`);
      /** @type {any} */ (err).statusCode = res.status;
      throw err;
    }
    if (!res.ok || !data?.ok) {
      const code = data?.error_code || res.status;
      if (code === 429 && method !== 'getUpdates' && attempt < 2) {
        const retrySec = Number(data?.parameters?.retry_after || 1);
        const waitMs = Math.min(Math.max(retrySec, 1), 5) * 1000 + Math.floor(Math.random() * 250);
        await new Promise((r) => setTimeout(r, waitMs));
        return tgApi(method, body, attempt + 1);
      }
      const err = new Error(data?.description || `Telegram API error ${res.status}`);
      /** @type {any} */ (err).statusCode = code;
      throw err;
    }
    return data.result;
  };

  const stateFile = path.resolve(entryDir, '.bot-state.json');
  const engine = createBotEngine({
    tgApi,
    botToken: BOT_TOKEN,
    miniAppUrl: MINI_APP_URL,
    workerUrl: WORKER_URL,
    nvidiaApiKey: NVIDIA_API_KEY,
    hfApiKey: HF_API_KEY,
    hfApiKeys: HF_API_KEYS,
    hfImageModel: HF_IMAGE_MODEL,
    puterToken: PUTER_TOKEN,
    puterTokens: PUTER_TOKENS,
    zhipuApiKey: ZHIPU_API_KEY,
    g4fApiUrl: G4F_API_URL,
    g4fApiKey: G4F_API_KEY,
    geminiApiKey: GEMINI_API_KEY,
    geminiImageModel: GEMINI_IMAGE_MODEL,
    togetherApiKey: TOGETHER_API_KEY,
    deapiApiKey: DEAPI_API_KEY,
    falKey: FAL_KEY,
    replicateToken: REPLICATE_API_TOKEN,
    deepinfraKey: DEEPINFRA_API_KEY,
    modelscopeApiKey: MODELSCOPE_API_KEY,
    siliconflowApiKey: SILICONFLOW_API_KEY,
    externalUrl: EXTERNAL_URL,
    botUsername: BOT_USERNAME,
    authSecret: WEBHOOK_SECRET || BOT_TOKEN,
    requireUserPuter: process.env.BOT_REQUIRE_USER_PUTER !== 'false',
    persistPath: stateFile,
  });

  const startedAt = Date.now();
  const MAX_WEBHOOK_BYTES = 512 * 1024;
  let stopped = false;
  /** @type {http.Server | null} */
  let httpServer = null;

  if (HTTP_PORT > 0) {
    httpServer = http.createServer(async (req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      if (req.method === 'GET' && (reqPath === '/' || reqPath === '/health' || reqPath === '/api/health')) {
        const primaryImageProvider = HF_API_KEYS.length
          ? `hf-spaces-pool(${HF_API_KEYS.length})${ZHIPU_API_KEY ? '+zhipu-cogview-3-flash' : ''}`
          : ZHIPU_API_KEY
            ? 'hf-spaces-public+zhipu-cogview-3-flash'
            : 'hf-spaces-public+cloudflare-workers-ai';
        const diag = engine.getImageDiagnostics();
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(
          JSON.stringify({
            ok: true,
            botVersion: BOT_VERSION,
            mode: USE_WEBHOOK && EXTERNAL_URL ? 'webhook' : 'polling',
            primaryImageProvider,
            lastImageProvider: diag.provider,
            lastImageModel: diag.model,
            lastNvidiaStatus: diag.nvidiaStatus,
            lastUsedReferencePhoto: diag.usedReferencePhoto,
            lastImageAt: diag.at,
            usersCount: engine.users.size,
            uptimeSec: Math.round((Date.now() - startedAt) / 1000),
            rssMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
          }),
        );
        return;
      }

      if (await engine.handleHttpRequest(req, res)) {
        return;
      }

      if (req.method === 'POST' && (reqPath === '/webhook' || reqPath === '/api/telegram/webhook')) {
        if (WEBHOOK_SECRET && req.headers['x-telegram-bot-api-secret-token'] !== WEBHOOK_SECRET) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'Forbidden' }));
          return;
        }
        const chunks = [];
        let totalBytes = 0;
        let tooLarge = false;
        req.on('error', () => {
          if (!res.headersSent) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: 'Request error' }));
          }
        });
        req.on('data', (chunk) => {
          totalBytes += chunk.length;
          if (totalBytes > MAX_WEBHOOK_BYTES) {
            tooLarge = true;
            if (!res.headersSent) {
              res.writeHead(413, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: false, error: 'Payload too large' }));
            }
            req.destroy();
            return;
          }
          chunks.push(chunk);
        });
        req.on('end', () => {
          if (tooLarge) return;
          try {
            const update = JSON.parse(Buffer.concat(chunks).toString('utf8'));
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true }));
            engine.handleUpdate(update).catch((err) => {
              console.error('Webhook update error:', err.message);
            });
          } catch {
            if (!res.headersSent) {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: false, error: 'Invalid JSON' }));
            }
          }
        });
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Not found' }));
    });

    httpServer.listen(HTTP_PORT, '0.0.0.0', () => {
      console.log(`Health server listening on http://0.0.0.0:${HTTP_PORT}/api/health`);
    });
  }

  const recoveryTimer = setInterval(() => {
    engine.checkAndRecoverAllUsers().catch(() => {});
    engine.checkAndNotifyUpcomingEvents().catch(() => {});
  }, 30000);
  if (typeof recoveryTimer.unref === 'function') recoveryTimer.unref();

  const shutdown = () => {
    if (stopped) return;
    stopped = true;
    clearInterval(recoveryTimer);
    engine.saveStateNow();
    if (httpServer) {
      httpServer.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 2000).unref();
    } else {
      process.exit(0);
    }
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await tgApi('getMe')
    .then((me) => {
      if (me?.username) engine.setBotUsername(me.username);
    })
    .catch(() => {});

  await registerTelegramBotProfile(tgApi, MINI_APP_URL).catch((err) => {
    console.warn('Warning: could not set commands/menu button:', err.message);
  });

  if (USE_WEBHOOK && EXTERNAL_URL) {
    const webhookUrl = `${EXTERNAL_URL}/api/telegram/webhook`;
    await tgApi('setWebhook', {
      url: webhookUrl,
      allowed_updates: ['message', 'edited_message', 'callback_query', 'inline_query'],
      ...(WEBHOOK_SECRET ? { secret_token: WEBHOOK_SECRET } : {}),
    });
    console.log(`Belarus Travel Bot started (webhook: ${webhookUrl}). Mini App: ${MINI_APP_URL}`);
  } else {
    await tgApi('deleteWebhook', { drop_pending_updates: false }).catch(() => {});
    console.log(`Belarus Travel Bot started (long polling, v${BOT_VERSION}). Mini App: ${MINI_APP_URL}`);

    let offset = 0;
    while (!stopped) {
      try {
        const updates = await tgApi('getUpdates', {
          offset,
          timeout: 25,
          allowed_updates: ['message', 'edited_message', 'callback_query', 'inline_query'],
        });
        for (const update of updates) {
          offset = Math.max(offset, update.update_id + 1);
          engine.handleUpdate(update).catch((err) => {
            console.error('Update handler error:', err.message);
          });
        }
      } catch (err) {
        if (stopped) break;
        const statusCode = /** @type {any} */ (err)?.statusCode;
        if (statusCode === 409) {
          console.warn('409 Conflict during polling (likely deploy overlap) — waiting 4s...');
          await new Promise((r) => setTimeout(r, 4000));
        } else {
          console.error('Polling error:', err instanceof Error ? err.message : err);
          await new Promise((r) => setTimeout(r, 3000));
        }
      }
    }
  }
}
