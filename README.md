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
- **Send to Telegram (➤):** the inscription, the price, the event date, music and an MP3 or a picture go to the
  team as a personal Telegram message — see [Sending a request to Telegram](#sending-a-request-to-telegram).
- Fullscreen video background and responsive layout (5 breakpoints, down to 399 px).

## How the price is calculated

Spaces are ignored; every other character is one unit. **Hearts:** ❤ (the button) and ❤️ (typed on a phone)
are the same heart. Any other emoji (😍, ♥, ❤️‍🔥) is one unit priced as a letter. The whole quote (prices, breakdown, the counts text for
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

## Changing prices and letters

Everything the owner may want to change is in **`config.js`**; the code reads it from there.

| What | Where in `config.js` |
|---|---|
| Letter, heart, pyrotechnics, Double fountains, Robinson club prices; the discount threshold | `PRICE` |
| The physical letters in stock (one entry per letter, repeat a letter for every copy) | `STOCK_LETTERS` |
| Time between two sends, file size limits, music length, upload retries | `SEND_COOLDOWN_MS`, `MAX_AUDIO_MB`, `MAX_IMAGE_MB`, `MAX_MUSIC_LENGTH`, `UPLOAD_*` |
| The Telegram relay address | `TELEGRAM_RELAY_URL` |
| Venue coordinates and forecast length | `ROBINSON_CLUB`, `FORECAST_DAYS` |
| Page sizes: gap under the header, gap at the bottom of the result, the smallest result height, the window height from which the price breakdown starts open | `LAYOUT` (`HEADER_GAP`, `RESULT_BOTTOM_GAP`, `RESULT_MIN_HEIGHT`, `BREAKDOWN_OPEN_MIN_HEIGHT`) |

After changing a price, also update the formula and the example above and the expected numbers in
`tests/quote.test.js` and `tests/quote-formula.test.js`: the tests keep the formula written separately on purpose,
so `npm test` fails until they are updated. The relay has its own copy of the limits (`MAX_AUDIO_MB`, `MAX_IMAGE_MB`,
`MAX_MUSIC_LENGTH` at the top of `telegram-relay/Code.gs`): change both and publish a new relay version.

After changing a size in `LAYOUT`, update the expected pixels in `tests/layout.test.js` (for example `584px` for
a 900 px window, `68px` under a 56 px header): they are written out on purpose, so a changed size is noticed.
The sizes are used only in `ui/layout.js`; the page needs `npm run bump` like after any other change.

## Checking letters

The stock is a fixed set of physical letters (for example `е` × 5, `н` × 3, `я` × 3, `б` × 1).
The checker takes letters from the set one by one, so a word that needs more copies of a letter than are
available shows the extra ones as **NOT Found**.

## Sending a request to Telegram

The **➤** button appears as soon as there is an inscription. It opens the **Send to Telegram** dialog, and the
request arrives as a personal message from the bot to everyone in the relay's recipient list.

```
Calculator ➤ → api/relay.js → Google Apps Script (telegram-relay/Code.gs) → Telegram bot → personal messages
```

**In the dialog**

- **Event date** — typed as `DD.MM.YYYY` or picked in the calendar. A past or impossible date is refused. If a
  future day is picked in the weather chip, it is filled in; today is never filled in, so the wrong date is not sent
  by accident.
- **Weather** for that day is shown under the date (the same 16-day forecast as in the header).
- **Double fountains** and **With pyrotechnics** switches; the total updates at once. The fountains switch is the
  same option as on the page, so the page prices change too.
- **Music** — a track name or a link (optional, up to 200 characters).
- **File** — an MP3 or other audio (up to 20 MB) or a picture (up to 10 MB): drop it or click to choose, with a
  preview. An audio file name such as `Shaman - Ты Моя_ef6b968a-….mp3` fills the Music field as `Shaman - Ты Моя`.

**What the recipients get**

```
🔥 Заявка на шоу
📅 Дата мероприятия: 15.06.2027
✍️ Надпись: Мама❤ (4 буквы + 1 сердце)
🎆 Double fountains: нет
🏝 Robinson club: да
💥 Пиротехника: нет
💰 Итого без пиротехники: 63 USD / 191 BYN
🎵 Музыка: не указана
💱 Курс НБРБ на 12.12.2026: 3.0228
🌦 Погода: 🌨️ Snow, -5…-2°C, wind 18 km/h
```

Only one total is sent: with pyrotechnics if that switch was on, otherwise without. Without a rate the BYN part
and the rate line are left out.

**Files and a weak connection**

- The text message is sent first and the dialog closes. The file is uploaded in the background with a status toast,
  so a big track does not hold the dialog.
- When the file arrives, the relay replaces the text message with the file and the same text as its caption:
  each recipient gets one message.
- A failed upload is retried automatically: 4 attempts, after 2, 5 and 10 seconds, waiting while the device is
  offline or the tab is hidden. If it still fails, the toast stays with a **Retry** button.

**Limits and errors**

| Situation | What the user sees |
|---|---|
| No connection | `❌ Not sent: no connection`; the dialog stays open, nothing is lost |
| The relay refused the request | `❌ Not sent:` and the reason (for example `Event date is in the past`) |
| Sent again within 30 s on the same device | `Please wait N s before sending again` |
| More than 40 requests per hour in total | `❌ Not sent: Too many requests, try again later` (protects the chat from spam; a send with a file counts as 2) |

A hidden field catches simple bots. The relay checks every request again (inscription, date, prices, lengths, file
type and size), so a broken or changed page cannot send an empty inscription, a past date or an oversized file.

**Setup and updates**

- Setting up the bot and the script, step by step: [`telegram-relay/README.md`](telegram-relay/README.md).
- The page uses the web app URL from `TELEGRAM_RELAY_URL` in `config.js`. Leave it empty and the ➤ button is hidden.
- After changing `telegram-relay/Code.gs`, paste it into the Apps Script project and publish it:
  **Deploy → Manage deployments → Edit → Version: New version → Deploy**. The URL stays the same. Open the URL
  in a browser to check which code is live: it answers `{"ok":true,…,"version":10}` (`RELAY_VERSION` in `Code.gs`).

## Tech stack

- **Page:** `HTML5`, `CSS3` (Flexbox, media queries), `JavaScript` ES modules without frameworks or a build step;
  an **import map** in `index.html` keeps the file versions.
- **Data:** `Fetch API`; REST APIs of the **NBRB** (exchange rate) and **Open-Meteo** (weather).
- **App state:** a small store of its own (`lib/store.js`, about 50 lines) with `set` / `subscribe` / `watch`.
- **Telegram:** a **Google Apps Script** web app as the relay, so the bot token never reaches the page.
- **Tests:** the built-in **Node.js test runner** (`node --test`), no dependencies.
- **Hosting:** **GitHub Pages**.

## Run locally

No build step and no dependencies. **Node.js 21 or newer** is needed only for the tests and `npm run bump`
(the test command uses a `**` file pattern).

```bash
git clone https://github.com/girgen2019/Calculate-the-cost-of-letters-V2.git
cd Calculate-the-cost-of-letters-V2
npx serve            # or "Open with Live Server" in VS Code
```

Open the page through a local server, not by double-clicking `index.html`: browsers block ES modules on `file://`.
An internet connection is needed for the exchange rate, the weather forecast and Google Fonts.

| Command | What it does |
|---|---|
| `npm test` | runs all the tests (well under a second) |
| `npm run bump` | writes new file versions into `index.html`; **run it after every change of the CSS or JS** |

GitHub Pages lets browsers cache files for 10 minutes, so every file is loaded with a version query
(`config.js?v=202612091702`). The modules import each other by plain paths (`../config.js`); the versions live in
one place, the import map in `index.html`. Without `npm run bump` visitors may keep the old files.

## Tests

```bash
npm test
```

63 tests, no browser: they import the pure logic from `domain/` and `lib/`, and `ui/layout.js` with stand-in
page elements (plain objects with only the fields it reads and writes).

| Test file | Tests | What it checks |
|---|---|---|
| `tests/quote.test.js` | 11 | prices for every option combination, no rate, the Telegram counts text, breakdown rows that add up to the totals, ❤️ and emoji prices |
| `tests/quote-formula.test.js` | 2 | `calculateQuote()` against the formula above on 500 random inscriptions, option sets and rates (a fixed seed, so a failure can be repeated); a price never goes down when a letter, a heart or an option is added |
| `tests/quote-store.test.js` | 5 | the quote in the store follows the text, the options and the rate, and is not counted again for other fields |
| `tests/layout.test.js` | 14 | the result height down to the window bottom and no limit under 260 px, the gap under the header, the breakdown open from 900 px, one resize handler, the breakdown following the store (no loop, nothing breaks before the first quote), the cursor back in the field after leaving fullscreen |
| `tests/store.test.js` | 6 | `set`, `subscribe`, `watch`, no call without a real change, a value counted inside a listener |
| `tests/inscription.test.js` | 9 | letters, hearts, spaces, upper case, a phone heart ❤️, emoji as one unit |
| `tests/letters-stock.test.js` | 8 | letters in stock / missing, extra copies of a letter, ❤️ and emoji as one tile |
| `tests/weather.test.js` | 5 | the weather line for a date from the Open-Meteo forecast |
| `tests/text.test.js` | 3 | plural forms, dates, track names |

## Making changes

1. Change the code (prices and limits: `config.js`, see above).
2. `npm test` — all tests pass.
3. `npm run bump` — new file versions in `index.html`.
4. Check the page through a local server: prices with and without the options, the rate and the weather chips,
   the send dialog. To try sending without real Telegram messages, block `script.google.com` in the browser
   DevTools (**Network → Block request URL**): the dialog shows `❌ Not sent: no connection` and keeps everything.
5. Commit one logical step at a time with a clear message, then push to `master`. GitHub Pages publishes the site in
   about a minute; reload the live demo to check it.

## Project structure

```
index.html              page layout: input, options, result block, video background; the import map
js_App-calc.js          the main script: connects the fields, the result, the rate and the weather to the store
state.js                the page elements and the app store with all its fields
config.js               prices, letters in stock, limits, addresses, layout sizes and timings in one place

domain/                 pure logic, no page code (covered by the tests)
  pricing.js            the price formula
  quote.js              calculateQuote(): the whole quote; keepQuoteCounted(): the quote in the store
  inscription.js        text -> characters, letters, hearts
  letters-stock.js      which letters of a word are in stock and which are missing
  weather.js            weather line for a date from the Open-Meteo forecast

lib/                    small helpers
  store.js              createStore(): app data with set / subscribe / watch
  dom.js                el(): creates a page element with a class and text
  text.js               ruPlural, isoDate, trackName

api/
  relay.js              requests to the Telegram relay, file type and base64

ui/                     parts of the page
  layout.js             page sizes: the form under the fixed header, the result height down to the window
                        bottom, the breakdown open or closed, the cursor back in the field after fullscreen
                        (takes the page elements as arguments, so it is covered by the tests)
  send-dialog.js        the "Send to Telegram" dialog: options, date, music, file, sending
  upload-toast.js       background upload of a track or picture with a status toast and retries
  letters-dialog.js     the "Letters" dialog: which letters of a word are in stock
  mode-switch.js        the Price | Letters switch

telegram-relay/         Google Apps Script that sends the requests to Telegram, with its setup guide
tests/                  npm test
scripts/                npm run bump
style-calc.css          styles and responsive breakpoints
assets/                 background video (webm + mp4), icons, favicon
docs/screenshot.png     screenshot for this README
```

## How the app works

```
 typing, options, ❤ ✕, calendar       NBRB API            Open-Meteo API
               │                         │                       │
               └──────────── store.set({ ... }) ─────────────────┘
                                         ▼
      store (state.js): text · robinson · fountains · rate · forecast · weatherDay · breakdownOpen
                        quote = calculateQuote(text, options, rate)   ← keepQuoteCounted()
                                         │
                                   store.watch
                                         ▼
      fields · ✕ / ➤ buttons · rate chip · weather chip · price cards · breakdown · letter tiles
                                         │
                                         ➤
                                         ▼
      send dialog → api/relay.js → Google Apps Script → Telegram bot → personal messages

 window resize · header taller or lower (rate / weather loaded) · new quote · breakdown opened
                                         │
                                   ui/layout.js
                                         ▼
      form padding under the header (+12 px) · result height down to the window bottom (−16 px;
      no limit under 260 px, the page scrolls) · breakdown follows store.breakdownOpen
```

The price formula lives only in `domain/` (no page code, covered by the tests); the page only shows its result.
The page sizes live only in `ui/layout.js`: the main script hands it the header, the form and the result block once.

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
| `breakdownOpen` | "Price breakdown" open or closed | start: `breakdownStartsOpen()` (open on windows at least 900 px tall); then the breakdown toggle |

To add a field: give it a start value in `state.js`, change it with `store.set()`, and draw it with
`store.watch((s) => s.field, draw)`, which runs at once and then on every change. A `store.set()` made inside a
listener (like the quote) runs after the current round, so every listener sees the same data.

## Exchange rate handling

- The rate and its date are read from the NBRB response **by field name** (`Cur_OfficialRate`, `Date`), so new
  fields in the API response do not break the label.
- If the API is unavailable, the page says so and shows `BYN n/a` instead of `NaN`; USD prices still work.
- If the rate arrives after the user has already typed, the prices are recalculated automatically
  (the quote in the store follows the rate).

## Known limitations

- **Weather** is available only for today and the next 15 days. For a later event date the dialog says
  `No forecast for this date yet` and the request is sent without the weather line. The forecast is always for the
  Robinson Club coordinates, also when the "Robinson club" option is off.
- **The rate** is loaded once, when the page opens: a page left open overnight keeps the previous day's rate until
  it is reloaded.
- **The 30-second pause** between sends is kept in the browser (`localStorage`), so it works per device; the
  relay's limit of 40 requests per hour is shared by everyone.
- **The relay** runs the version that was last published in Apps Script, not the one in this repository: after
  changing `Code.gs`, publish a new version (see [Setup and updates](#sending-a-request-to-telegram)).
- **The letters in stock** are a fixed list in `config.js`; it does not know which letters are already booked
  for another event.

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).
