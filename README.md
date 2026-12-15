# Where Big Tech Spends

A free, public website that shows how big tech companies make and spend their money, year by year, as a living 3D city.

The site shows each company as a small city with two streets:

- **Where revenue goes:** revenue, cost of revenue, R&D, sales & admin, other costs, operating profit and net income.
- **Where cash goes:** operating cash flow, capex, buybacks, dividends and acquisitions.

Every building's height is a real dollar figure from the company's SEC filings. Press play and the city grows and shrinks through the years. Tap a building to see the exact number, how it changed, and a link to the filing it came from.

**Status: Version 1.** It covers Apple, Microsoft, Meta, Nvidia and Tesla, annual data from 2015, the company view, and the year-by-year time machine. Later versions add all 20 companies, a compare view, quarterly data, and automatic and written insights. See [the build plan](#roadmap).

---

## Where the data comes from

All numbers come from **SEC EDGAR's free structured data** (the "companyfacts" XBRL API at `data.sec.gov`). Companies tag every number in their filings with standard labels ("XBRL tags"). The pipeline reads those tags from each company's **10-K annual reports**.

Rules the pipeline follows:

- **Never estimate.** If a figure can't be found reliably, it stays blank and is flagged. The site shows it as "n/a" (an empty lot in the city).
- **Tag fallbacks.** Companies use different tags for the same item. [`pipeline/config/metrics.json`](pipeline/config/metrics.json) lists the tags to try for each metric, in order. The tag actually used for every company and year is logged in [`DATA_QUALITY.md`](DATA_QUALITY.md).
- **Derived values are labelled.** Two values are simple arithmetic on reported numbers, and the site says so:
  - "Sales & admin" for companies that report sales & marketing and G&A separately (the two are added together).
  - "Other costs": revenue minus the listed costs minus operating profit.
- **Restatements.** When a number appears in several filings, the most recently filed version is used.
- **Fiscal years.** Each company keeps its own fiscal year (shown on the site, e.g. "FY2025: Jan 2024 – Jan 2025"). For lining companies up in time, a fiscal year counts toward the calendar year it ends in, **unless it ends in January–March**, in which case it counts toward the year before. So Nvidia's FY2025, which ends in January 2025, appears under 2024.

**Known gaps (as of Version 1).** Some companies file certain items under their own custom tags, and the SEC's free structured data doesn't include those. These items are blank:

- Microsoft's and Meta's acquisition spending.
- Nvidia's capex before 2021.

They can be filled in by hand from the 10-K filings using [`pipeline/manual/manual_data.json`](pipeline/manual/manual_data.json). Every hand-entered number must include a link to its source.

## How it works

```
SEC EDGAR  ──►  pipeline/ (Python)  ──►  site/public/data/*.json  ──►  site/ (React + Three.js)  ──►  GitHub Pages
```

| Folder | What's in it |
|---|---|
| `pipeline/` | Python scripts (standard library only, nothing to install). Run `build.py` to fetch, clean and write the data. |
| `pipeline/config/` | The company list (`companies.json`) and the XBRL tag map (`metrics.json`). |
| `pipeline/manual/` | Hand-entered, sourced numbers for gaps (e.g. pre-IPO years from an S-1). |
| `site/` | The website: Vite + React, with the 3D city in React Three Fiber. |
| `site/public/data/` | Output of the pipeline: `index.json` (companies and periods), one file per company, `quality.json`. |
| `DATA_QUALITY.md` | Generated report of tags used and gaps, for spot-checking against filings. |

### The website, briefly

- `src/three/`: the 3D city. `Scene.jsx` sets up the city, `Building.jsx` is one animated building, `Labels.jsx` handles the floating labels.
- `src/components/`: the 2D parts (company picker, time machine, numbers panel, and a 2D fallback city for devices without 3D).
- `src/theme.js` and `src/styles.css`: **all colors and styling**. Restyle the site by editing these two files.
- The 3D code loads *after* the page, so numbers appear instantly. Phones and weaker devices get a lighter version (no shadows or window textures, lower resolution), and the scene lowers its resolution further if the frame rate drops. If the visitor's device is set to **reduce motion**, nothing animates.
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

Deployment is automatic. Every push to the `main` branch runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which builds the site and publishes it. One-time setup: in the repository on GitHub, go to **Settings → Pages → Source** and choose **GitHub Actions**.

## Roadmap

1. **Version 1 (this one):** pipeline for 5 companies (annual), company view, year time machine, 3D foundation.
2. **Version 2:** all 20 companies, a compare view, and automatic insights at the company and category level.
3. **Version 3:** quarterly data (10-Q year-to-date figures converted to single quarters; Q4 = annual minus Q1–Q3), the rising/falling board, big-picture insights, and weekly auto-updates via GitHub Actions.
4. **Version 4:** hand-written insights, polish, and the final design pass.

Not investment advice. Numbers come straight from SEC filings; check [`DATA_QUALITY.md`](DATA_QUALITY.md) and the linked filings before relying on any figure.
