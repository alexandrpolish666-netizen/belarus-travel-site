---
name: orthoepy-stress
description: >-
  Orthoepy, phonetic stress-placement (U+0301), ё-restoration, and spoken-prosody
  preparation skill for Russian (Moscow/Minsk literary norm) and Belarusian
  (Minsk literary norm) heritage guide narration and TTS synthesis.
---

# Orthoepy & Stress Placement Skill (RU / BE TTS)

Prepare Russian and Belarusian historical/architectural texts for natural
neural text-to-speech synthesis without altering facts or meaning.

## 1. Strict Stress-Mark Mechanics (`U+0301`)

1. Insert Unicode combining acute accent `U+0301` (`\u0301`) **immediately AFTER the stressed vowel letter** (`Не́свиж`, `за́мок`, `Белару́сь`, `малако́`).
2. Place stress on **every multisyllabic word** (2+ vowel letters), except:
   - Words containing the letter **`ё`** (`костёл`, `ещё`, `Нёман`, `Могилёв`, `трёхъярусный`, `вёска`, `сёння`) — **`ё` is ALWAYS stressed**; never add `U+0301` onto `ё` (unless it is a rare compound word where secondary stress precedes `ё`, e.g. `дво́рцо́во` has no `ё`; never write `ё́`).
   - Single-vowel monosyllabic prepositions, conjunctions, and particles (`в`, `с`, `к`, `на`, `под`, `и`, `а`, `но`, `же`, `ли`, `бы`, `ў`, `ці`, `што`, `бо`).
3. **NEVER place `U+0301` after a consonant, `й`, `ў`, `ь`, or `ъ`**. In Belarusian, **`ў` is a non-syllabic bilabial glide `[w]`, NOT a vowel** — never accent `ў` (`Пусло́ўскі`, `Брэ́сцкі`, `Бра́слаў`, `Ту́раў`).
4. Keep **only ONE primary stress per word** (compound hyphenated adjectives take one stress per root component only if clearly rhythmic, e.g. `дворцо́во-па́рковый`, `бело-ка́менный`).

## 2. Mandatory `ё` Restoration (`е` -> `ё`)

Always restore mandatory `ё` in Russian and Belarusian words before leaving `ё` unaccented:
- **Russian:** `костёл`, `ещё`, `Нёман`, `Могилёв`, `трёх-`, `четырёх-`, `возведён`, `включён`, `посвящён`, `окружён`, `укра́шен` (no ё!), `укреплён`, `пришёл`, `ушёл`, `провёл`, `нанёс`, `зелёный`, `берёза`, `озёра`, `звёзды`, `жёсткий`, `чёрный`, `жёлтый`, `шёпот`, `учёный`, `причём`, `отчётливый`, `надёжный`.
- **Belarusian:** `вёска`, `сёння`, `сваё`, `маё`, `жыццё`, `адчуццё`, `звёзды`, `азёры`, `бервяны́` (no ё), `бяро́за`, `зялёны`, `чорны` (after ж/ч/ш write о in BE!), `жоўты` (о in BE!), `Нёман`, `Магілёў`, `пяцёра`, `чацвёра`, `трэ́цяга` (э in BE!).

## 3. Contextual Homograph Disambiguation

Choose stress strictly from sentence meaning:
- **за́мок / за́мка / за́мки / за́мке** (fortress/palace) vs **замо́к / замка́** (door lock) — in architectural heritage texts, fortress/palace is `за́мок` (`Ми́рский за́мок`, `Ли́дский за́мок`, `за́мка Радзиви́ллов`); similarly Belarusian **`за́мак` / `за́мка` / `за́мкі`** vs `замо́к`.
- **стои́т / стоя́т** (stands, is located: `за́мок стои́т на берегу́`) vs **сто́ит / сто́ят** (costs, is worth: `экску́рсия сто́ит`, `сюда́ сто́ит прие́хать`).
- **ве́ка** (gen. sg.: `XII ве́ка` -> `двена́дцатого ве́ка`) vs **века́** (nom./acc. pl.: `до́лгие века́`, `через века́`).
- **го́рода** (gen. sg.: `центр го́рода`, `основа́ние го́рода`) vs **города́** (pl.: `дре́вние города́`).
- **до́ма** (adv. / gen. sg.: `у до́ма`, `вы́йти из до́ма`) vs **дома́** (pl.: `ста́рые дома́`).
- **сте́ны** (pl.: `кирпи́чные сте́ны`) vs **стены́** (gen. sg.: `у стены́`).
- **на бе́реге / бе́рега** (`у бе́рега`, `на высо́ком бе́реге`) vs **на берегу́** (`на берегу́ Сви́слочи`).
- **белору́сский / Белару́сь** vs **му́ка / мука́** (`му́ка` torment vs `мука́` flour).
- **чу́дный / чу́дные** (wonderful) vs **чудно́й / чудны́е** (odd).
- **Belarusian contrasts:** `го́рад` / `го́рада` vs `гарады́`; `стаго́ддзя` (gen. sg.) vs `стаго́ддзі` (pl.); `сце́ны` (pl.) vs `сцяны́` (gen. sg.); `во́зера` (sg.) vs `азёры` (pl.); `рака́` / `ракі́` (sg.) vs `рэ́кі` (pl.); `ду́хі` vs `духі́`.

## 4. Belarusian & Regional Heritage Proper Nouns

Always use authoritative Belarusian/Russian pronunciation stress:
- **Places:** `Не́свиж` (`Нясві́ж`), `Ми́рский за́мок` (`Мі́рскі за́мак`), `Гервя́ты` (`Гервя́ты`), `Ружа́ны` (`Ружа́ны`), `Ко́ложа` / `Ко́ложская це́рковь` (`Кало́жа` / `Кало́жская ца́рква`), `Го́мель` (`Го́мель`), `Гро́дно` (`Гро́дна`), `По́лоцк` (`По́лацк`), `Ви́тебск` (`Ві́цебск`), `Могилёв` (`Магілёў`), `Новогру́док` (`Навагру́дак`), `Ка́менец` (`Камяне́ц`), `Ко́ссово` (`Ко́сава`, `Ко́саў`), `Жи́личи` (`Жы́лічы`), `Кра́сный Бе́рег` (`Чырво́ны Бе́раг`), `Тро́ицкое предме́стье` (`Трае́цкае прадме́сце`), `Спа́со-Евфроси́ниевский монасты́рь` (`Спа́са-Еўфрасі́ннеўскі манасты́р`), `Софи́йский собо́р` (`Сафі́йскі сабо́р`), `Белове́жская пу́ща` (`Белаве́жская пу́шча`), `Засла́вль` (`Засла́ўе`), `Кре́во` / `Кре́вский за́мок` (`Крэ́ўскі за́мак`), `Гольша́ны` (`Гальша́ны`), `Бра́слав` (`Бра́слаў`), `Ту́ров` (`Ту́раў`), `Ли́да` (`Лі́да`), `Сви́слочь` (`Сві́слач`), `При́пять` (`Пры́пяць`), `Березина́` (`Бярэ́зіна`), `За́падная Двина́` (`Захо́дняя Дзвіна́`), `Сож`, `Му́хавец`.
- **People & Dynasties:** `Радзиви́ллы` (`Радзіві́лы`), `Пусло́вские` (`Пусло́ўскія`), `Сапе́ги`, `Булга́ки`, `Козе́лл-Покле́вские` (`Казе́л-Пакле́ўскія`), `Гедими́н` (`Гедзімі́н`), `Бато́рий`, `Таде́уш Костю́шко` (`Тадэ́вуш Касцю́шка`), `Ян Глау́биц`, `Евге́ний Шре́тер`, `Игна́тий Булга́к`, `Оле́г Ви́кторович Нови́цкий` (`Але́г Ві́ктаравіч Наві́цкі`).
- **Architectural & Museum Terms:** `неого́тика`, `неоготи́ческий`, `псевдого́тика`, `баро́кко`, `ви́ленское баро́кко`, `классици́зм`, `неоклассици́зм`, `ренесса́нс`, `моде́рн`, `донжо́н`, `бестиа́рий`, `по́ртик`, `э́ркер`, `зво́нница`, `колоко́льня`, `усы́пальница`, `анса́мбль`, `пли́нфа`, `майо́лика`, `голо́сники`, `бастио́н`, `арка́да`, `бра́ма`, `контрфо́рс`, `шпиль`, `сво́ды`, `витражи́`, `фре́ски`, `фронто́н`, `пиля́стра`, `капите́ль`, `рото́нда`, `бельведе́р`, `музе́й`, `достопримеча́тельность`, `путеводи́тель`, `экску́рсия`, `звоня́т`, `краси́вее`.

## 5. Spoken Numbers, Dates, Initials, & Purity

- Expand any numerals, Roman centuries, measurements, and abbreviations into **grammatically inflected full spoken words** (`XIV–XVI веков` -> `четы́рнадцатого — шестна́дцатого веко́в`, `61 метр` -> `шестьдеся́т оди́н ме́тр`).
- Expand **`О. В.` / `А. В.` / `О. В. Новицкого`** cleanly into full name, patronymic, and surname (`Оле́га Ви́кторовича Нови́цкого` / `Але́га Ві́ктаравіча Наві́цкага`).
- For Belarusian (`be`), keep authentic literary Belarusian lexis and orthography (`ў`, `і`, `дз`, `ц`, `ч`) strictly distinct from Ukrainian (`и`, `ї`, `є`, `ґ`) and Russian.
- Output **ONLY** the final stressed spoken text — zero explanations, quotes, or Markdown.
