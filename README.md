# 🔥 Letters Cost Calculator

A small web app that calculates the price of a **fire letters show** — a burning inscription (names, words,
hearts) for events — and checks whether the inscription can be assembled from the letters available in stock.

▶️ **Live demo:** https://girgen2019.github.io/Calculate-the-cost-of-letters-V2/

![Calculator with the inscription "Мама❤"](docs/screenshot.png)

## Features

- **Instant price** while typing, in the same style as the letters check: two price cards (without / with
  pyrotechnics, USD and BYN), a collapsible **price breakdown** (the inscription with the discount applied, options,
  pyrotechnics; internal steps such as rounding are not shown), the whole inscription, the number of units (letters + hearts) and the letters as tiles.
  The result block fits the window; on short screens only the inscription part scrolls.
- **Two prices at once:** without pyrotechnics and with pyrotechnics, in **USD and BYN**.
- **Live exchange rate:** the official USD rate is loaded from the National Bank of Belarus API
  (`https://api.nbrb.by/exrates/rates/431`) and shown in the header.
- **Weather at the venue:** forecast for **Robinson Club** (Minsk District, shore of the Minsk Sea,
  fixed coordinates `53.9508, 27.3387`) from [Open-Meteo](https://open-meteo.com/). Pick any date from today
  up to 15 days ahead — the weather for that day is shown at once: weather icon (hover for the conditions),
  min/max temperature and max wind. The rate and the weather are shown as two matching chips in the header.
- **Options:**
  - ❤ button — adds a heart to the inscription;
  - **Robinson club** — venue surcharge (on by default);
  - **Double fountains** — extra pyrotechnic fountains.
- **Price / Letters switch:** "Price" is the calculator; "Letters" opens the letters check — a dialog in the calculator style: type a word and see which letters can be taken from
  the physical set in stock and which ones are missing, shown as letter tiles with counters. It opens and closes
  with a fade/scale animation; close with ✕, Esc or a click outside, and the switch slides back to "Price".
- Fullscreen video background and responsive layout (5 breakpoints, down to 399 px).

## How the price is calculated

Spaces are ignored; every other character is one unit. The whole quote (prices, breakdown, the counts text for
Telegram) comes from one pure function, `calculateQuote()` in `domain/quote.js`.

```
base         = ceil( (letters × 15 + hearts × 25 − 30) / 2 + 30 + fountains )
pyrotechnics = ceil( (letters × 15 + hearts × 25 − 30) / 2 + 30 + (letters + hearts) × 8 + fountains )

fountains    = 16 USD if "Double fountains" is checked, otherwise 0
total        = base or pyrotechnics + 5 USD if "Robinson club" is checked
BYN          = ceil( base or pyrotechnics × rate ) + round( 5 × rate if "Robinson club" is checked )
               rate = official NBRB rate; no rate yet -> "BYN n/a"
```

**Example — "Мама❤"** (4 letters + 1 heart, Robinson club on):

| | Calculation | Result |
|---|---|---|
| Without pyrotechnics | (60 + 25 − 30) / 2 + 30 = 57.5 → 58, + 5 | **63 USD** |
| With pyrotechnics | 57.5 + 5 × 8 = 97.5 → 98, + 5 | **103 USD** |

## Checking letters

The stock is a fixed set of physical letters (for example `е` × 5, `н` × 3, `я` × 3, `б` × 1).
The checker takes letters from the set one by one, so a word that needs more copies of a letter than are
available shows the extra ones as **NOT Found**.

## Tech stack

`HTML5` `CSS3` (Flexbox, media queries) `JavaScript (ES6, no frameworks)` `Fetch API`
`REST API (NBRB, Open-Meteo)` `GitHub Pages`

## Run locally

No build step is needed:

```bash
git clone https://github.com/girgen2019/Calculate-the-cost-of-letters-V2.git
cd Calculate-the-cost-of-letters-V2
```

The script is an ES module, so open the page through any local server, not by double-clicking `index.html`
(browsers block modules on `file://`): for example `npx serve` or **Open with Live Server** in VS Code.
An internet connection is needed for the exchange rate, the weather forecast and Google Fonts.

## Tests

```bash
npm test
```

Node's built-in test runner, no dependencies and no browser: the tests import the pure logic from `domain/`.
Now covered: `domain/inscription.js` (letters, hearts, spaces, upper case) and `domain/letters-stock.js`
(letters in stock / missing, extra copies of a letter), `lib/text.js` (plural forms, dates, track names), `domain/weather.js` (weather line for a date), `domain/quote.js` (prices for every option combination, no rate, the Telegram counts text, breakdown rows that add up to the totals).
`lib/store.js` (set, subscribe, watch, a value counted inside a listener) and `tests/quote-store.test.js` (the quote in the
store follows the text, the options and the rate, and is not counted again for other fields).
`tests/quote-formula.test.js` checks `calculateQuote()` against the formula above on 500 random inscriptions,
option sets and rates (a fixed seed, so a failure can be repeated), and that a price never goes down when a letter,
a heart or an option is added.

## Project structure

```
index.html            page layout: input, options, result block, video background
js_App-calc.js        page logic: result, options, NBRB rate and Open-Meteo weather; imports the modules below
config.js             prices, limits, addresses, layout sizes and timings in one place
domain/pricing.js     the price formula (pure, no page code)
domain/quote.js       calculateQuote(): the whole quote for an inscription and options (pure)
domain/inscription.js text -> characters, letters, hearts (pure, no page code)
domain/letters-stock.js which letters of a word are in stock and which are missing (pure)
domain/weather.js     weather line for a date from the Open-Meteo forecast (pure)
lib/dom.js            el(): creates a page element with a class and text
lib/text.js           ruPlural, isoDate, trackName: small text helpers (pure)
api/relay.js          requests to the Telegram relay (Google Apps Script), file type and base64
ui/letters-dialog.js  the "Letters" dialog: which letters of a word are in stock
ui/mode-switch.js     the Price | Letters switch
ui/send-dialog.js     the "Send to Telegram" dialog: options, date, music, file, sending
ui/upload-toast.js    background upload of a track or picture with a status toast
lib/store.js          createStore(): app data with set / subscribe / watch
state.js              the page elements and the app store with all its fields
tests/                npm test
scripts/              npm run bump: new file versions in index.html
style-calc.css        styles and responsive breakpoints
telegram-relay/       Google Apps Script that sends requests to Telegram
assets/               background video (webm + mp4), icons, favicon
docs/screenshot.png   screenshot for this README
```

GitHub Pages lets browsers cache files for 10 minutes, so every file is loaded with a version query
(`config.js?v=202612091702`). The modules import each other by plain paths (`../config.js`); the versions live in
one place, the import map in `index.html`. **After changing the CSS or JS run `npm run bump`**: it writes a new
version for every module, `style-calc.css` and the main script.

## App data (store)

All the app data is one object in `store` (`state.js`). The page works in two layers:

- **events only write**: typing, the options, ❤ and ✕, the calendar, the NBRB and Open-Meteo answers call
  `store.set({ ... })` with the changed fields;
- **`store.watch` only shows**: the fields, the ✕ / ➤ buttons, the rate and weather chips, the result block.

| Field | What it is | Written by |
|---|---|---|
| `text`, `robinson`, `fountains` | the inscription and both options | the input, the checkboxes, ❤, ✕, the send dialog |
| `rate`, `rateDate`, `rateStatus` | NBRB rate; `loading` / `ok` / `error` | the NBRB request |
| `forecast`, `forecastStatus` | Open-Meteo daily forecast; `loading` / `ok` / `error` | the Open-Meteo request |
| `weatherDay` | the day picked in the weather chip, `YYYY-MM-DD` | the calendar |
| `quote` | `calculateQuote()` for the text, options and rate | `keepQuoteCounted()` in `domain/quote.js` |
| `breakdownOpen` | "Price breakdown" open or closed | the breakdown toggle |

To add a field: give it a start value in `state.js`, change it with `store.set()`, and draw it with
`store.watch((s) => s.field, draw)`, which runs at once and then on every change. A `store.set()` made inside a
listener (like the quote) runs after the current round, so every listener sees the same data.

## Exchange rate handling

- The rate and its date are read from the NBRB response **by field name** (`Cur_OfficialRate`, `Date`), so new
  fields in the API response do not break the label.
- If the API is unavailable, the page says so and shows `BYN n/a` instead of `NaN`; USD prices still work.
- If the rate arrives after the user has already typed, the prices are recalculated automatically
  (the quote in the store follows the rate).

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).
