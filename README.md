# Capital City: Big Tech’s finances, floor by floor

A free, public website that shows how big tech companies make and spend their money, year by year, as a living 3D city. Every tower is a pile of money: the taller it is, the more dollars.

The site shows each company as a small city with two streets:

- **Where revenue goes:** revenue, cost of revenue, R&D, sales & admin, operating profit and net income.
- **Where cash goes:** operating cash flow, capex, free cash flow, buybacks, stock-based pay, dividends and acquisitions.

A switch under the time machine shows every tower either in **dollars** or **per $100 of sales**. Per $100 puts every company on the same scale (sales are always $100, full height), so you can compare them directly: Nvidia keeps $56 of every $100 as profit while Tesla keeps $4, and Microsoft and Meta now put around $35 of every $100 into data centers and other buildings. The link in the address bar keeps the choice (`&v=100`).

Every building's height is a real dollar figure from the company's SEC filings, and each company's buildings take on its own colours and architectural style. Press play and the city grows and shrinks through the years or quarters. Tap a building to see the exact number, its history, plain-English explanations built from the data (including how it compares with the other companies), and a link to the filing it came from.

**Status:** Version 1, plus quarterly data, automatic explanations and all 20 companies, from 2015 (or from when each company started reporting), by year or by quarter:

- **Downtown Bay (tech giants):** Apple, Microsoft, Alphabet, Amazon, Meta
- **Foundry Row (chip makers):** Nvidia, Broadcom, AMD, Intel, Micron
- **Cloud Heights (software & AI):** Oracle, Salesforce, Adobe, Palantir, Anthropic. They sell software, cloud and AI to businesses and governments.
- **Launch Point (consumer & space):** Netflix, Uber, Airbnb, Tesla, SpaceX. Brands people pay directly (SpaceX mostly through Starlink internet), plus the rockets.

Each district has five companies, so the comparisons between neighbours are fair: a company is grouped with the ones whose money works the same way. Each neighborhood button has its own plain black icon (`site/public/icons/`) and a coloured tag naming the kind of company, under a "Neighborhoods" heading (the companies row has a "Companies" heading too), and a card names the neighborhood while the camera flies there.

Some histories are shorter: Broadcom from 2018 (when today's Broadcom Inc. started filing), Uber from 2019, Palantir from 2020, Airbnb from 2021, and Anthropic and SpaceX from 2023 (see below). The time machine only plays through the years the chosen company has numbers for. Still to come: a compare view, the rising/falling board, and category and big-picture insights. See [the build plan](#roadmap).

---

## Where the data comes from

All numbers come from **SEC EDGAR's free structured data** (the "companyfacts" XBRL API at `data.sec.gov`). Companies tag every number in their filings with standard labels ("XBRL tags"). The pipeline reads those tags from each company's **10-K annual reports**.

Rules the pipeline follows:

- **Never estimate.** If a figure can't be found reliably, it stays blank and is flagged. The site shows it as "n/a" (an empty lot in the city).
- **Tag fallbacks.** Companies use different tags for the same item. [`pipeline/config/metrics.json`](pipeline/config/metrics.json) lists the tags to try for each metric, in order. The tag actually used for every company and year is logged in [`DATA_QUALITY.md`](DATA_QUALITY.md).
- **Derived values are labelled.** Some values are simple arithmetic on reported numbers, and the site says so:
  - "Sales & admin" for companies that report sales & marketing and G&A separately (the two are added together, including Amazon and Netflix, which tag the first part as "marketing").
  - "Free cash flow": operating cash flow minus capex.
  - "Other costs": revenue minus the listed costs minus operating profit. It is still calculated and logged in the data, but no longer has a tower (for most companies it was empty in most years).
- **Restatements.** When a number appears in several filings, the most recently filed version is used. So when a later annual report restated a whole year (Microsoft's and Salesforce's 2016, after a 2018 change in how sales are counted), the year shows the restated total while its quarters keep the figures from the original quarterly reports, and the four quarters add up to a different number than the year.
- **Fiscal years.** Each company keeps its own fiscal year (shown on the site, e.g. "FY2025: Jan 2024 – Jan 2025"). For lining companies up in time, a fiscal year counts toward the calendar year it ends in, **unless it ends in January–March**, in which case it counts toward the year before. So Nvidia's FY2025, which ends in January 2025, appears under 2024.

**Quarters.** Quarterly reports (10-Q) often give *year-to-date* totals, always for cash flow. So a quarter's value is its 3-month figure where one is reported; otherwise this quarter's year-to-date total minus the previous quarter's. Q4 is the full year minus the first nine months. If any piece is missing, the quarter stays blank. So does a worked-out quarter that comes out below zero for an amount that can't be negative (sales, costs, cash paid out): that happens when a later filing restated the year, so the pieces don't fit together, and the gap is shown rather than a made-up figure. Each fiscal quarter is placed in the calendar quarter containing its middle day; for example, Nvidia's Q4 FY2025 (Nov 2024 – Jan 2025) appears as Q4 2024.

**Custom tags.** Some companies file certain items under their own custom tags, and the SEC's free structured data doesn't include those. These were read from the cash flow statements in the 10-K filings themselves and entered in [`pipeline/manual/manual_data.json`](pipeline/manual/manual_data.json), each with a link to its filing:

- Microsoft's and Meta's acquisition spending (every year).
- Nvidia's capex before 2021.

**Newly public companies.** Anthropic and SpaceX went public in 2026, so they haven't filed an annual report (10-K) yet. Their 2023–2025 years come from their IPO prospectuses (the final 424B4 filings, which contain the audited statements of operations and cash flows) and are entered by hand the same way, each linked to its prospectus:

- **SpaceX:** every item, since it reports the usual cost lines.
- **Anthropic:** sales, operating and final profit, and all of the cash row. It splits its costs differently (compute, people, sales & partnerships) rather than into cost of revenue, R&D and sales & admin, so those three towers are blank rather than guessed. Its 2025 net loss of $42B is mostly an accounting charge for the rising value of convertible notes and similar instruments, not cash spent; its cash from operations that year was −$2.6B.

Their quarters come from the 10-Qs filed since going public (SpaceX has two so far, each with the same quarter a year earlier; Anthropic has none yet, so its Quarter button is off). A quarter whose year-to-date starting point was only in the prospectus (such as SpaceX's Q2 cash flow) stays blank.

Hand-entered numbers only fill gaps (SEC data always wins), and the site says when a number was entered by hand. They cover years only, so Microsoft's and Meta's acquisitions are still blank in the quarterly view.

## How the explanations are made

These are made by fixed rules, with no AI and nothing paid involved. [`pipeline/insights.py`](pipeline/insights.py) runs after the data step and writes plain-English notes for every building, company and period. The notes cover:

- the change from a year earlier (and from the quarter before)
- the share of revenue or profit margin, and the share of operating cash
- money returned to shareholders
- streaks, records and reversals
- what drove operating profit
- the long view: how an item's share of revenue (or a margin) has moved since the first year in the data, e.g. "Since 2015, capex as a share of revenue has gone from 14% to 35%"
- stock-based pay next to buybacks (how much of the buying back just matched the new shares given to employees)
- how much cash was left after capex
- how the company ranks against the other companies tracked

Each note stores the exact numbers it is based on, and the site shows them under "Numbers behind this". A rule is skipped if any number it needs is missing, so a note never states a number that isn't in the data.

**Where unusual profits came from.** Sometimes final profit is far above what the everyday business made (operating profit), because of a one-time gain or tax benefit. For those periods (final profit more than 1.4 times operating profit, and at least $3B above it), the "Final profit" details open with a short reason and a link to the filing it comes from. These are kept in [`content/profit-reasons.json`](content/profit-reasons.json), and were written with AI help by reading the filings, not by the rules above.

**Written context** (reasons that can't be read from the numbers, like a product launch) can be kept in [`content/written-insights.json`](content/written-insights.json) with source links. The pipeline still copies it to `written.json`, but the site no longer shows it: each building's details stick to what the numbers show.

## How it works

```
SEC EDGAR  ──►  pipeline/ (Python)  ──►  site/public/data/*.json  ──►  site/ (React + Three.js)  ──►  GitHub Pages
```

| Folder | What's in it |
|---|---|
| `pipeline/` | Python scripts (standard library only, nothing to install). Run `build.py` to fetch, clean and write the data. `quarterly.py` derives single quarters, `insights.py` writes the explanations. |
| `content/` | Written notes: `profit-reasons.json` (shown on the site) and `written-insights.json` (not shown). |
| `pipeline/config/` | The company list with each company's building style and colours (`companies.json`), and the XBRL tag map (`metrics.json`). |
| `pipeline/manual/` | Hand-entered, sourced numbers for gaps (e.g. pre-IPO years from an S-1). |
| `site/` | The website: Vite + React, with the 3D city in React Three Fiber. |
| `site/public/data/` | Output of the pipeline: `index.json` (companies and periods), one file per company, `insights/` (explanations, downloaded only when a building is opened), `written.json`, `quality.json`. |
| `DATA_QUALITY.md` | Generated report of tags used and gaps, for spot-checking against filings. |

### The website, briefly

- `src/three/`: the 3D city, a coastal city on a sunny afternoon with **four districts**, one per category (listed as `DISTRICTS` in `src/theme.js`): Downtown Bay (tech giants), Foundry Row (chip makers), Cloud Heights (software & AI) and Launch Point (consumer & space). Picking a district or a company from another district flies the camera over the island to it, looking down as it goes; the district you leave stays drawn until you land, so nothing vanishes in front of you. Switching company, the towers sink in the old company's colours, change while they are down (once the new numbers have downloaded, which starts as soon as you hover or touch a button), and rise again in a wave; in a flight they sink before it and rise as it lands. Otherwise only the district you are in is drawn; everything further away fades into a soft haze, which keeps the towers the main show and keeps phones fast.
  - `Scene.jsx`: the sun, reflections and the camera (which glides in on arrival, flies to whatever you tap, and flies between districts). The view holds still however tall the towers get: it aims low, so the foot of every tower stays above the bar at the bottom, and only slides up if you tilt or zoom so far that a tower's foot would drop behind that bar. The very tallest towers may run off the top; zoom out to see them. `SkyDome.jsx` paints the sky, fading into the same colour as the distant haze so there is no line at the horizon (it reads the haze colour the same way three.js does each frame, since that depends on where it is drawing).
  - `Building.jsx`: one glass skyscraper (same design for every company, in the company's colours, with a gold $ emblem over the entrance).
  - `Flag.jsx`: the flag on each tower's roof with the amount (in its row's colour) and its plain name. It is part of the 3D city, so it stays put as you turn the camera; where a tower hides a flag, the flag shows faintly through it. Tapping the tower or its flag opens the explanation.
  - Each row has its own colour (`ROW_COLORS` / `ROW_TINTS` in `src/theme.js`): blue for where revenue goes, green for where cash goes, used for the tower foundations, the paving under each row, the flags and the row plaques. The direction flags and signs face is `HOME_DIR` in `src/three/layout.js`.
  - `cityPlan.js`: the map: where the roads, park belts, coast, train loop, landmark areas (`ZONES`) and outer blocks go, plus small helpers for paths.
  - `Surroundings.jsx`: the district's core: the towers stand on a low hill (`HILL` in `layout.js`, shape in `hill.js`) with grassy banks, stone steps at each end and a promenade between the rows, inside the paving, ring road and lamps. Under each row is solid paving in the row's colour, and each row ends in a plaque lying flat on the ground, face up, with the row's name. Both rows run the full width of the hilltop: a row with fewer towers spaces them further apart (`lot()` in `layout.js`), so the plaques line up at the right-hand end. Landmark ground stops at the kerb of any street beside it (`groundOf()` in `cityPlan.js`), and the bare land between streets and landmarks is grass. Plaques show faintly through towers, so they are never hidden. It also brings in `Landmarks.jsx` (the port, chip factories and cooling towers in Foundry Row; data centres, lake and telecom tower in Cloud Heights; solar farm, wind turbines, stadium and rocket in Launch Point), `Grounds.jsx` (the life around those landmarks: car parks, lawns and trees, people, delivery trucks, a crowd watching the rocket and its vapour, fans in the stadium, farm fields and a farmyard under the turbines, boats on the lake), `Nature.jsx` (three kinds of tree, the park belt with fountain and pond), `Outskirts.jsx` (the street grid and ordinary buildings), `Transit.jsx` (the elevated train, Capital Central station, subway entrances), `Coast.jsx` (beach, boardwalk, sea, pier with the big wheel, lighthouse, boats) and `Traffic.jsx` (cars, taxis, buses and people).
  - To keep flat surfaces from flickering, no two of them sit at the same height (the row paving, grass, roads and paths each have their own small gap, with a depth offset on the thinnest ones), and the camera's near limit is 0.5 rather than 0.1, which makes depth far more precise. `textures.js` draws the glass walls, coin, roads, water ripples, sand, boards and signs. `layout.js` says where each tower stands. `flagLayout.js` keeps the flags from covering each other on phones: they fly left and right in turn, and get a taller pole where two would still overlap.
- `src/components/`: the 2D parts (company picker, the big period readout with the company you are looking at in its own colour beside it, the dock: one slim box with the headline over the time machine, and the Dollars / Per $100 and Year / Quarter switches under it, the numbers panel, and the notices shown instead of the city when motion is turned off or 3D is unavailable). `src/lib/headline.js` writes the one-line headline for each period, only from the data, comparing with a year earlier: a swing between profit and loss comes first; otherwise it picks the change that is big both in dollars (against the company's sales) and in percent, leaning towards sales, profit, building and research.
- Plain English: `src/theme.js` gives every item a plain name, a short explanation, an everyday comparison and what usually makes it go up or down (no numbers). Each company's one-line description lives in `pipeline/config/companies.json`. Wrapping a phrase in `**double asterisks**` (there or in `theme.js`) highlights it on the site.
- The font (Josefin Sans) is bundled with the site, so no outside font service is contacted.
- `src/theme.js` and `src/styles.css`: **all colors and styling**. Restyle the site by editing these two files.
- The 3D code loads *after* the page, so numbers appear instantly. Phones and weaker devices use smaller shadow maps. (There used to be an extra shading and glow layer on stronger devices; it made the haze look different from everywhere else and slowed the city down, so it was removed: every device now shows the same colours.) Phones draw at up to 2x sharpness so the writing on the flags stays readable on their small screens; computers at up to 1.5x. A browser drawing 3D without a graphics chip (hardware acceleration off) starts with no shadows at 1x. If the frame rate drops, the scene backs off one step at a time: the sharpness down to 1x, then the shadows, then (weaker devices only) 0.75x. Once it has run smoothly for about 8 seconds it steps back up; a step that turns out too heavy twice isn't tried again. The site is a moving city, so if the visitor's device is set to **reduce motion** it shows a short page asking them to turn that off (with where to find it on each kind of device) and opens by itself once they do. A browser without 3D graphics (WebGL) gets a similar page; there is no 2D version. On tall phone screens the city turns so its streets run away from the viewer and fill the screen.
- The address bar keeps the current view (e.g. `?c=NVDA&y=2024`), so any view can be shared as a link.

## Run it on your computer

You need [Node.js](https://nodejs.org) (v20+) and [Python](https://python.org) (3.10+).

**1. Refresh the data** (optional, since the data is already in the repo). The SEC asks every program to identify itself with a name and email. Set this once:

```powershell
[Environment]::SetEnvironmentVariable("SEC_USER_AGENT", "Your Name you@example.com", "User")
```

Then open a new terminal and run:

```powershell
python pipeline/build.py
```

**2. Run the website:**

```powershell
cd site
npm install
npm run dev
```

Then open http://localhost:5173.

## Deploy

The site is a plain static website, hosted free on **GitHub Pages**. GitHub Pages was chosen over Vercel because the code, the data and the automatic weekly data refresh (Version 3) all live in one GitHub repository, with no second service or account.

**Weekly updates.** Every Saturday, [`update-data.yml`](.github/workflows/update-data.yml) fetches the latest numbers from the SEC, checks them with [`check_update.py`](pipeline/check_update.py), and publishes them if anything changed. If the new data looks broken (a company or period vanished, or more than 10 numbers went blank or changed by more than half), it stops, leaves the live site alone, and GitHub emails the owner. It needs a repository secret called `SEC_USER_AGENT`: a name and email, which the SEC asks every program to send. It never appears in the code or the logs. The written reasons for unusual profits (`profit-reasons.json`) are not updated automatically.

Deployment is automatic. Every push to the `main` branch runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which builds the site and publishes it. One-time setup: in the repository on GitHub, go to **Settings → Pages → Source** and choose **GitHub Actions**.

## Roadmap

1. **Version 1 (done):** pipeline for 5 companies (annual), company view, year time machine, 3D foundation. Also done early: quarterly data, the year/quarter switch, and automatic company-level explanations.
2. **Version 2:** all 20 companies (done), a compare view, and automatic insights at the company and category level.
3. **Version 3:** quarterly data (10-Q year-to-date figures converted to single quarters; Q4 = annual minus Q1–Q3), the rising/falling board, big-picture insights, and weekly auto-updates via GitHub Actions (done).
4. **Version 4:** hand-written insights, polish, and the final design pass.

Not investment advice. Numbers come straight from SEC filings; check [`DATA_QUALITY.md`](DATA_QUALITY.md) and the linked filings before relying on any figure.
