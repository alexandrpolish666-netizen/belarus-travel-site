---
name: orthoepy-stress
description: >-
  Orthoepy, phonetic stress-placement (U+0301), ё-restoration, and spoken-prosody
  preparation skill for Russian (Moscow/Minsk literary norm), Belarusian
  (Minsk literary norm), Polish (Warsaw standard penultimate stress), and
  multilingual heritage guide narration and TTS synthesis.
---

# Orthoepy & Stress Placement Skill (RU / BE / PL / Global TTS)

Prepare Russian, Belarusian, Polish, and international historical/architectural
texts for natural unified neural text-to-speech synthesis without altering facts
or meaning.

## 1. Strict Stress-Mark Mechanics (`U+0301`) for RU / BE

1. Insert Unicode combining acute accent `U+0301` (`\u0301`) **immediately AFTER the stressed vowel letter** (`Не́свиж`, `за́мок`, `Белару́сь`, `прывіта́нне`, `Алі́са`, `малако́`).
2. Place stress on **every multisyllabic word** (2+ vowel letters), except:
   - Words containing the letter **`ё`** (`костёл`, `ещё`, `Нёман`, `Могилёв`, `трёхъярусный`, `вёска`, `сёння`) — **`ё` is ALWAYS stressed**; never add `U+0301` onto `ё` (never write `ё́`).
   - Single-vowel monosyllabic prepositions, conjunctions, and particles (`в`, `с`, `к`, `на`, `под`, `и`, `а`, `но`, `же`, `ли`, `бы`, `ў`, `ці`, `што`, `бо`, `да`).
3. **NEVER place `U+0301` after a consonant, `й`, `ў`, `ь`, or `ъ`**. In Belarusian, **`ў` is a non-syllabic bilabial glide `[w]`, NOT a vowel** — never accent `ў` (`Пусло́ўскі`, `Брэ́сцкі`, `Бра́слаў`, `Ту́раў`).
4. Keep **only ONE primary stress per word** (compound hyphenated adjectives take one stress per root component only if rhythmic, e.g. `дворцо́во-па́рковый`).

## 2. Mandatory `ё` Restoration (`е` -> `ё`)

Always restore mandatory `ё` in Russian and Belarusian words before leaving `ё` unaccented:
- **Russian:** `костёл`, `ещё`, `Нёман`, `Могилёв`, `трёх-`, `четырёх-`, `возведён`, `включён`, `посвящён`, `окружён`, `укреплён`, `пришёл`, `ушёл`, `провёл`, `нанёс`, `зелёный`, `берёза`, `озёра`, `звёзды`, `жёсткий`, `чёрный`, `жёлтый`, `шёпот`, `учёный`, `причём`, `отчётливый`, `надёжный`.
- **Belarusian:** `вёска`, `сёння`, `сваё`, `маё`, `жыццё`, `адчуццё`, `звёзды`, `азёры`, `бяро́за`, `зялёны`, `чорны` (after ж/ч/ш write `о` in BE!), `жоўты` (`о` in BE!), `Нёман`, `Магілёў`, `пяцёра`, `чацвёра`, `трэ́цяга`.

## 3. Contextual Homograph Disambiguation

Choose stress strictly from sentence meaning:
- **за́мок / за́мка / за́мки / за́мке** (fortress/palace) vs **замо́к / замка́** (door lock) — in architectural heritage texts, fortress/palace is `за́мок` (`Ми́рский за́мок`, `Ли́дский за́мок`, `за́мка Радзиви́ллов`); similarly Belarusian **`за́мак` / `за́мка` / `за́мкі`** vs `замо́к`.
- **стои́т / стоя́т** (stands, is located: `за́мок стои́т на берегу́`) vs **сто́ит / сто́ят** (costs, is worth: `экску́рсия сто́ит`, `сюда́ сто́ит прие́хать`).
- **ве́ка** (gen. sg.: `двенадцатого ве́ка`) vs **века́** (nom./acc. pl.: `через века́`).
- **го́рода** (gen. sg.: `центр го́рода`) vs **города́** (pl.: `дре́вние города́`).
- **до́ма** (adv. / gen. sg.: `у до́ма`, `вы́йти из до́ма`) vs **дома́** (pl.: `ста́рые дома́`).
- **сте́ны** (pl.: `кирпи́чные сте́ны`) vs **стены́** (gen. sg.: `у стены́`).
- **на бе́реге / бе́рега** (`на высо́ком бе́реге`) vs **на берегу́** (`на берегу́ Сви́слочи`).
- **Belarusian contrasts:** `го́рад` / `го́рада` vs `гарады́`; `стаго́ддзя` (gen. sg.) vs `стаго́ддзі` (pl.); `сце́ны` (pl.) vs `сцяны́` (gen. sg.); `во́зера` (sg.) vs `азёры` (pl.); `рака́` / `ракі́` (sg.) vs `рэ́кі` (pl.).

## 4. Alice Guide Identity, Conversational Core & Regional Proper Nouns

- **Belarusian greeting & persona (`be`):** `прывіта́нне` (`pry-vi-TA-nnye`, strictly `-а́-` with short unstressed `-ві-`, NEVER elongate `-і-`), `віта́ю`, `до́бры дзень`, `до́брай ра́ніцы`, `Алі́са` / `Алі́сы` / `Алі́се` / `Алі́су` / `Алі́сай` (strictly `-і́-`), `вучані́ца`, `шко́льніца`, `гімна́зія` / `гімна́зіі`, `Мі́нск` / `мі́нскі`, `Белару́сь` / `Белару́сі` / `белару́скі`, `ну́мар два`, `імя́ Але́га Ві́ктаравіча Наві́цкага`, `падаро́жжа`, `славу́тасць` / `славу́тасці`, `экску́рсія`, `апавяда́нне`, `прыгажо́сць`, `архітэкту́ра`, `дзя́куй`, `калі́ ла́ска`, `вядо́ма`, `напры́клад`, `бу́ду ра́да дапамагчы́`, `праве́рыла`, `знайшла́`, `падрыхтава́ла`, `сёння`.
- **Russian greeting & persona (`ru`):** `приве́т`, `здра́вствуйте`, `Али́са` / `Али́сы` / `Али́се` / `Али́су` / `Али́сой` (strictly `-и́-`), `учени́ца`, `гимна́зия` / `гимна́зии`, `Белару́сь` / `Белару́си`, `белору́сский`, `но́мер два`, `и́мени Оле́га Ви́кторовича Нови́цкого`, `путеше́ствие`, `достопримеча́тельность`, `экску́рсия`, `спаси́бо`, `пожа́луйста`, `бу́ду ра́да помо́чь`, `соста́вила`, `покажу́`, `расскажу́`.
- **Places:** `Не́свиж` (`Нясві́ж`), `Ми́рский за́мок` (`Мі́рскі за́мак`), `Гервя́ты` (`Гервя́ты`), `Ружа́ны` (`Ружа́ны`), `Ко́ложа` / `Ко́ложская це́рковь` (`Кало́жа` / `Кало́жская ца́рква`), `Го́мель` (`Го́мель`), `Гро́дно` (`Гро́дна`), `По́лоцк` (`По́лацк`), `Ви́тебск` (`Ві́цебск`), `Могилёв` (`Магілёў`), `Новогру́док` (`Навагру́дак`), `Ка́менец` (`Камяне́ц`), `Ко́ссово` (`Ко́сава`), `Жи́личи` (`Жы́лічы`), `Кра́сный Бе́рег` (`Чырво́ны Бе́раг`), `Тро́ицкое предме́стье` (`Трае́цкае прадме́сце`), `Спа́со-Евфроси́ниевский монасты́рь` (`Спа́са-Еўфрасі́ннеўскі манасты́р`), `Софи́йский собо́р` (`Сафі́йскі сабо́р`), `Белове́жская пу́ща` (`Белаве́жская пу́шча`), `Засла́вль` (`Засла́ўе`), `Кре́во` / `Кре́вский за́мок` (`Крэ́ўскі за́мак`), `Гольша́ны` (`Гальша́ны`), `Бра́слав` (`Бра́слаў`), `Ту́ров` (`Ту́раў`), `Ли́да` (`Лі́да`), `Сви́слочь` (`Сві́слач`), `При́пять` (`Пры́пяць`), `Березина́` (`Бярэ́зіна`).
- **People & Dynasties:** `Радзиви́ллы` (`Радзіві́лы`), `Пусло́вские` (`Пусло́ўскія`), `Сапе́ги`, `Булга́ки`, `Козе́лл-Покле́вские` (`Казе́л-Пакле́ўскія`), `Гедими́н` (`Гедзімі́н`), `Бато́рий`, `Таде́уш Костю́шко` (`Тадэ́вуш Касцю́шка`), `Ян Глау́биц`, `Евге́ний Шре́тер`, `Оле́г Ви́кторович Нови́цкий` (`Але́г Ві́ктаравіч Наві́цкі`).
- **Architectural & Museum Terms:** `неого́тика`, `неоготи́ческий`, `баро́кко`, `ви́ленское баро́кко`, `классици́зм`, `ренесса́нс`, `донжо́н`, `бестиа́рий`, `по́ртик`, `э́ркер`, `зво́нница`, `колоко́льня`, `усы́пальница`, `анса́мбль`, `майо́лика`, `бастио́н`, `арка́да`, `бра́ма`, `контрфо́рс`, `музе́й`, `достопримеча́тельность`, `путеводи́тель`, `экску́рсия`, `звоня́т`, `краси́вее`.

## 5. Polish (`pl`) & Multilingual Native Pronunciation Rules

- **NEVER add `U+0301` combining accents to Polish or other Latin-script words** (Polish `ó` is `[u]`, `ć, ś, ź, ń` are palatal consonants; inserting synthetic combining acute marks corrupts spelling and vowel quality).
- Keep strict standard Polish penultimate stress across native Polish words (`Alicja` `a-LI-cja` `[aˈlit͡sja]` stressed on `-li-`, `gimnazjum` `gim-NA-zjum`, `uczennica` `u-czen-NI-ca`, `przewodniczka` `prze-wod-NICZ-ka`, `Białoruś`, `Nieśwież`, `Mińsk`, `Gierwiaty`, `Nowogródek`, `Kamieniec`, `Żylicze`, `Różana`) and authentic antepenultimate loanwords (`architektura` / `uniwersytet` / `-ika` / `-yka` per Polish standard, e.g. `gotyka`, `republika`).
- Expand Polish abbreviations & numerals into full inflected words before synthesis:
  - `nr 2` -> `numer dwa`, `im.` -> `imienia`, `O. W. Nowickiego` -> `Olega Wiktorowicza Nowickiego`, `r.` -> `roku`, `w.` -> `wieku`, `ok.` -> `około`, `tys.` -> `tysięcy`, `mln` -> `milionów`, `godz.` -> `godzin`, `min` -> `minut`, `km` -> `kilometrów`, `m` -> `metrów`, `ul.` -> `ulica`, `pl.` -> `plac`, `św.` -> `świętego` / `świętej`, `tzw.` -> `tak zwany`, `itd.` -> `i tak dalej`, `itp.` -> `i tym podobne`, `tj.` -> `to jest`, `tzn.` -> `to znaczy`.
- For all other languages (`en`, `de`, `fr`, `es`, `it`, `pt`, `nl`, `cs`, `sk`, `lt`, `lv`, `ja`, `ko`, `zh`, `ar`, etc.), pass exact BCP-47 `language` config + native orthoepy `speech_metadata` on unified female voice `Kore` (and a style direction prompt on Gemini 2.5 fallback) and expand numerals, ordinals, centuries, measurements, and `O. V. Novitsky` / `№ 2` into native spoken words.

## 6. Spoken Output Purity

- Output **ONLY** the final stressed/normalized spoken text — zero explanations, quotes, or Markdown.

