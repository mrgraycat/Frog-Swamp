# UI copy style: words, titles and numbers

The house style for every word the player reads — in the game and on the live
site. Follow it in every future update: a new button, label, tip, goal, card or
message is written to these rules before it is committed.

## Case

- **Controls and labels are Title Case**: every button, pill, tab, screen title,
  card heading, menu item, dialog title, section label, stat label and row
  label. Example: `Start Hunting`, `Watch Ad`, `Wear It`, `No Thanks`,
  `Replay Tutorial`, `How to Play`, `Daily Swamp`, `Your Frog`, `Tutorial`,
  `Challenge`, `Spend Gems`, `Longer Reach`, `Best Score`, `Level 50 Reached`,
  `New Best`, `New Skin`, `HUD Displays On`, `Tutorial Off`.
- **Prose is sentence case**, with a capital first letter and normal
  punctuation: tips, lesson lines, how-to body text, challenge goals, quest
  lines, empty-state sentences and notes. Example: `Eat bugs to heal.`,
  `Follow the gold arrow and lash the boss frog to grow`,
  `Every morph in the swamp is yours`,
  `A white lily heals you. On your last life, the golden lily gives a life back.`
- **Title Case rules** (Microsoft style guide, the same as Apple's button
  guidance): capitalise the first and last words; don't capitalise *a, an, the*;
  don't capitalise prepositions of four or fewer letters (*on, to, in, up, down,
  of, for*); don't capitalise *and, but, or, nor, yet, so*; capitalise every
  other word, including the word after a colon.
- **ALL CAPS only as a designed badge**: the two ribbon captions over the
  reveal and gift cards, `MORPH UNLOCKED` and `ALL 150 UNLOCKED` (built from
  `MORPHS.length`). Everything else is Title Case or sentence case.
- **Input placeholders are sentence case** (`Search name or number`), while the
  field's accessibility label is Title Case (`Search Morphs by Name or
  Number`).

## Buttons and actions

- Start with a verb and name what happens: `Start Hunting`, `Watch Ad`, `Wear
  It`, `Replay Tutorial`, `Restart`, `Cancel`, `Start Screen`, `Come Back
  Tomorrow`, `Clear`.
- A button that shows a detail keeps a colon and Title Case after it:
  `Watch Ad: Special Morph Gift`, `Watch Ad: Start Next Run with 20 Gems`,
  `Watch Ad: 30 Bonus Gems`, `Shop Maxed: On`.
- The trailing ellipsis `…` means the action is working or asking for more
  input: `Watching Ad…`. Never use it as decoration.
- No full stop at the end of a button or label.
- Answering a question uses the plain word for the choice (`Restart`,
  `Cancel`, `Start Screen`, `No Thanks`), and a question keeps normal
  sentence punctuation (`Restart the run?`).

## Words for things (one name everywhere)

| Use | Not | Notes |
|---|---|---|
| **Boss Frog** (label) / the boss frog (prose) | bullfrog in player-facing text | code, comments and internal names can stay `bullfrog` |
| **Morphs** / a morph | colouring, skin for the 150 | a skin is one of the six rank skins |
| **Skins** / **Your Frog** | colour, coat | title picker |
| **Daily Swamp** | daily, the daily | title, HUD and the how-to |
| **Records** · **History** · **How to Play** · **Morphs** | lower-case variants | screens and buttons |
| **Watch Ad** (label) / watch an ad (prose) | watch ad, watch the ad where "an ad" is meant | every reward pill |
| **Bonus Gems** (label) / bonus gems (prose) | bonus gems in a label | title pill and rewards |
| **Gems** · **Eaten** · **Time** · **Score** | lower-case stat labels | records and run summary |
| **Lv** (compact badges only: `Lv 50`) | Level in a badge | `Level 50` everywhere it fits |
| **Gator** | croc, crocodile | the how-to, goals and summaries |
| **Golden lily** | gold lily | the last-life lily |

Rank names are Title Case as names (`Tadpole` … `Swamp King`, `Swamp Boss`) and
are drawn without `toUpperCase()`. Skin and morph names are Title Case too
(`Red-Eye Canopy`, `Swamp Deity`). `No. 087 · Special` keeps Title Case for the
tag.

## Numbers and units

- Scores and totals carry commas through `toLocaleString('en-US')`: `Best
  67,738`, `12,345`, `1,234`, and the score in the HUD and run summary.
- Units stay lowercase after a number: `25 gems`, `100 gems`, `12 gems`,
  `Worth 5 gems`, `Level 50`, `3 lives`, `No. 087`, `×3`, `368/368`,
  `Boss 294 / 294`, `Lv 50`, `5h 12m`.
- Time survived is `m:ss` (`0:14`, `8:23`) everywhere, in the summary, records
  and history alike.
- Percentages, multipliers and counts keep their symbols: `×5`, `+30 gems`.

## Punctuation and voice

- Straight apostrophes as the code uses (`Today's`, `don't`, `it's`); curly
  quotes only around a typed search term (`No morph matches “x”`).
- Em dash is ` — ` with spaces; ellipsis is the single character `…`.
- Second person, present tense, short sentences; buttons say what happens next.
- No double punctuation and no shouting: the only capitals are the ribbon
  badges and proper names.
- Hints that name controls are prose: `Tap to wear · drag to scroll`,
  `Drag or use arrow keys · Enter wears · Esc closes`, `Touch: drag the pad to
  move. Keyboard: arrow keys or WASD.`

## Wording checked against the game

- The how-to, tips, goals and lesson lines must match the code: the Boss Frog's
  behaviour and levels, the predators' habits, the gem drops, the upgrade costs
  and levels, the controls and keys. When a rule changes, its words change in
  the same commit.
- Strings the code compares (for example `startsWith('Starting at Level')` or a
  cached label) are updated wherever the words change.

## Before committing a word

- New or changed text follows this file: Title Case for controls and labels,
  sentence case for prose, the glossary above, commas on numbers, units
  lowercase after the number.
- Every rewritten label is measured in the preview and fits its pill or card
  with the shrink-to-fit logic, at 404×690, 440×956, 690×404, 956×440 and
  1280×800: no clipped words, no overlap, nothing outside the safe area.
- `Frog Swamp` and `swampbossfrog-site` (published as `mrgraycat/swampbossfrog`)
  stay in step: shared files are copied byte-for-byte, site-only files get the
  same words.
