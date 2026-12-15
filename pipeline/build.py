"""Run the whole data pipeline:  python pipeline/build.py  [--refresh]

Reads config/, downloads SEC data, and writes the clean JSON the website reads:
  site/public/data/index.json          list of companies, periods, metric labels
  site/public/data/companies/XXX.json  one file per company (loaded on demand)
  site/public/data/quality.json        data-quality details (also DATA_QUALITY.md)
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from fetch import fetch_company_facts
from normalize import apply_manual_entries, fiscal_year_end_text, normalize_company
from quality import company_report, markdown

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "pipeline" / "config"
OUT = ROOT / "site" / "public" / "data"
START_YEAR = 2015


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False), encoding="utf-8")


def main():
    refresh = "--refresh" in sys.argv
    companies = load(CONFIG / "companies.json")
    metrics = load(CONFIG / "metrics.json")["metrics"]
    manual = load(ROOT / "pipeline" / "manual" / "manual_data.json")["entries"]
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    index_companies, reports, all_years = [], [], set()
    for c in companies["companies"]:
        print(f"{c['ticker']:5} downloading / reading SEC data...", flush=True)
        facts = fetch_company_facts(c["cik"], refresh=refresh)
        years = normalize_company(facts, metrics, START_YEAR)
        apply_manual_entries(c["ticker"], years, manual)

        write(OUT / "companies" / f"{c['ticker']}.json", {
            "ticker": c["ticker"], "name": c["name"], "cik": c["cik"],
            "fiscalYearEnd": fiscal_year_end_text(years),
            "annual": years,
            "quarterly": [],  # filled in Version 3
        })
        keys = [y["key"] for y in years]
        all_years.update(keys)
        index_companies.append({**c, "fiscalYearEnd": fiscal_year_end_text(years), "annual": keys})
        reports.append(company_report(c["ticker"], c["name"], years, metrics))
        print(f"      {len(years)} years ({keys[0] if keys else '-'}–{keys[-1] if keys else '-'})")

    write(OUT / "index.json", {
        "generatedAt": generated_at,
        "categories": companies["categories"],
        "companies": index_companies,
        "periods": {"annual": sorted(all_years), "quarterly": []},
        "metrics": {k: {"label": v["label"], "group": v["group"]} for k, v in metrics.items()}
                   | {"otherOperating": {"label": "Other operating costs", "group": "income"}},
    })
    write(OUT / "quality.json", {"generatedAt": generated_at, "companies": reports})
    (ROOT / "DATA_QUALITY.md").write_text(markdown(reports, generated_at), encoding="utf-8")
    print("Done. Wrote site/public/data/ and DATA_QUALITY.md")


if __name__ == "__main__":
    main()
