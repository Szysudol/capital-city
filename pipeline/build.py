"""Run the whole data pipeline:  python pipeline/build.py  [--refresh]

Reads config/, downloads SEC data, and writes the clean JSON the website reads:
  site/public/data/index.json                  companies, periods, metric labels
  site/public/data/companies/XXX.json          one file per company (years + quarters)
  site/public/data/insights/XXX-annual.json    automatic explanations, per year
  site/public/data/insights/XXX-quarterly.json automatic explanations, per quarter
  site/public/data/written.json                hand-written context (content/written-insights.json)
  site/public/data/quality.json                data-quality details (also DATA_QUALITY.md)
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from fetch import fetch_company_facts
from insights import build_insights
from normalize import apply_manual_entries, fiscal_year_end_text, normalize_company
from quality import company_report, markdown
from quarterly import normalize_quarters

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "pipeline" / "config"
OUT = ROOT / "site" / "public" / "data"
START_YEAR = 2015


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")


def main():
    refresh = "--refresh" in sys.argv
    companies = load(CONFIG / "companies.json")
    metrics = load(CONFIG / "metrics.json")["metrics"]
    manual = load(ROOT / "pipeline" / "manual" / "manual_data.json")["entries"]
    written = load(ROOT / "content" / "written-insights.json")
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    # 1. Fetch and clean every company
    clean = {}
    for c in companies["companies"]:
        print(f"{c['ticker']:5} reading SEC data...", flush=True)
        facts = fetch_company_facts(c["cik"], refresh=refresh)
        years = normalize_company(facts, metrics, START_YEAR)
        apply_manual_entries(c["ticker"], years, manual, metrics)
        quarters = normalize_quarters(facts, metrics, START_YEAR)
        clean[c["ticker"]] = {"config": c, "name": c["name"], "annual": years, "quarterly": quarters}
        print(f"      {len(years)} years, {len(quarters)} quarters "
              f"({quarters[0]['key'] if quarters else '-'} to {quarters[-1]['key'] if quarters else '-'})")

    # 2. Automatic explanations (need every company, to compare them)
    notes = {mode: build_insights(clean, mode) for mode in ("annual", "quarterly")}

    # Reasons from the filings, for profits that didn't come from the everyday business
    for r in load(ROOT / "content" / "profit-reasons.json")["entries"]:
        note = {"kind": "reason", "text": r["text"], "source": r["source"], "form": r["form"], "basis": []}
        notes[r["mode"]][r["ticker"]][r["period"]]["netIncome"].insert(0, note)

    # 3. Write everything
    index_companies, reports = [], []
    periods = {"annual": set(), "quarterly": set()}
    for ticker, d in clean.items():
        c, fye = d["config"], fiscal_year_end_text(d["annual"])
        write(OUT / "companies" / f"{ticker}.json", {
            "ticker": ticker, "name": c["name"], "cik": c["cik"], "fiscalYearEnd": fye,
            "annual": d["annual"], "quarterly": d["quarterly"],
        })
        for mode in ("annual", "quarterly"):
            write(OUT / "insights" / f"{ticker}-{mode}.json", notes[mode][ticker])
            periods[mode].update(r["key"] for r in d[mode])
        index_companies.append({**c, "fiscalYearEnd": fye,
                                "annual": [r["key"] for r in d["annual"]],
                                "quarterly": [r["key"] for r in d["quarterly"]]})
        reports.append(company_report(ticker, c["name"], d["annual"], d["quarterly"], metrics))

    write(OUT / "index.json", {
        "generatedAt": generated_at,
        "categories": companies["categories"],
        "companies": index_companies,
        "periods": {k: sorted(v) for k, v in periods.items()},
        "metrics": {k: {"label": v["label"], "group": v["group"]} for k, v in metrics.items()}
                   | {"otherOperating": {"label": "Other operating costs", "group": "income"},
                      "freeCashFlow": {"label": "Free cash flow", "group": "cash"}},
    })
    write(OUT / "written.json", written)
    write(OUT / "quality.json", {"generatedAt": generated_at, "companies": reports})
    (ROOT / "DATA_QUALITY.md").write_text(markdown(reports, generated_at), encoding="utf-8")
    print("Done. Wrote site/public/data/ and DATA_QUALITY.md")


if __name__ == "__main__":
    main()
