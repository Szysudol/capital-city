"""Step 2: turn a raw companyfacts file into clean yearly numbers.

How it works, in plain terms:
1. Find the company's fiscal years. Each annual report (10-K) covers one year;
   the latest end date of any number in a 10-K is that report's fiscal year end.
2. For each metric and each fiscal year, try the XBRL tags from
   config/metrics.json in order and take the first one with a full-year value.
3. If the same number was reported more than once (later reports repeat earlier
   years for comparison, sometimes restated), keep the most recently filed one.
4. Anything not found stays empty (None) with a flag. Nothing is ever estimated.

Note: the "fy" field inside SEC data describes the *filing*, not the period a
number covers, so we match on actual start/end dates instead.
"""

from datetime import date

ANNUAL_FORMS = {"10-K", "10-K/A", "10-KT", "10-KT/A"}
MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]


def _d(text):
    return date.fromisoformat(text)


def _is_full_year(fact):
    if "start" not in fact:
        return False
    days = (_d(fact["end"]) - _d(fact["start"])).days
    return 340 <= days <= 380


def calendar_year_for(end):
    """Which calendar year a fiscal year counts toward on the site.

    Rule: the calendar year it ends in, unless it ends in January-March, in
    which case the year before (e.g. Nvidia's FY2025 ends Jan 2025 -> 2024).
    """
    end = _d(end)
    return end.year - 1 if end.month <= 3 else end.year


def usd_facts(companyfacts, tag):
    """All USD facts for a us-gaap tag (empty list if the company never used it)."""
    concept = companyfacts.get("facts", {}).get("us-gaap", {}).get(tag)
    if not concept:
        return []
    return concept.get("units", {}).get("USD", [])


def fiscal_year_ends(companyfacts):
    """End dates of every fiscal year covered by an annual report."""
    latest_end_per_filing = {}
    for concept in companyfacts.get("facts", {}).get("us-gaap", {}).values():
        for facts in concept.get("units", {}).values():
            for f in facts:
                if f.get("form") in ANNUAL_FORMS and _is_full_year(f):
                    accn = f["accn"]
                    if f["end"] > latest_end_per_filing.get(accn, ""):
                        latest_end_per_filing[accn] = f["end"]
    return sorted(set(latest_end_per_filing.values()))


def annual_values(companyfacts, tag):
    """{fiscal year end date: best fact} for one tag, full-year values only."""
    best = {}
    for f in usd_facts(companyfacts, tag):
        if f.get("form") not in ANNUAL_FORMS or not _is_full_year(f):
            continue
        current = best.get(f["end"])
        if current is None or f["filed"] > current["filed"]:
            best[f["end"]] = f
    return best


def _source(fact, tag):
    return {"tag": tag, "form": fact["form"], "accn": fact["accn"], "filed": fact["filed"]}


def all_tags(cfg):
    """Every tag a metric can come from, including the ones only used in sums."""
    return cfg["tags"] + [t for tags in cfg.get("sum_of", []) for t in tags]


def normalize_company(companyfacts, metric_config, start_year):
    """Return (list of year records, set of tags that exist for this company)."""
    ends = fiscal_year_ends(companyfacts)
    by_tag = {}  # cache: tag -> {end: fact}

    def values(tag):
        if tag not in by_tag:
            by_tag[tag] = annual_values(companyfacts, tag)
        return by_tag[tag]

    years = []
    seen_calendar_years = set()
    for end in ends:
        cal = calendar_year_for(end)
        if cal < start_year or cal in seen_calendar_years:
            continue
        seen_calendar_years.add(cal)
        record = {"key": str(cal), "fiscalLabel": f"FY{_d(end).year}",
                  "start": None, "end": end, "metrics": {}}

        for name, cfg in metric_config.items():
            entry = None
            for tag in cfg["tags"]:
                fact = values(tag).get(end)
                if fact:
                    entry = {"value": fact["val"], **_source(fact, tag)}
                    record["start"] = record["start"] or fact["start"]
                    break
            for tags in cfg.get("sum_of", []):
                if entry is not None:
                    break
                parts = [values(t).get(end) for t in tags]
                if all(parts):
                    entry = {"value": sum(p["val"] for p in parts),
                             "tag": " + ".join(tags), "derived": True,
                             "form": parts[0]["form"], "accn": parts[0]["accn"],
                             "filed": max(p["filed"] for p in parts)}
            if entry is None:
                used_ever = any(values(t) for t in all_tags(cfg))
                entry = {"value": None, "flag": "missing" if used_ever else "not_reported"}
            record["metrics"][name] = entry

        add_derived(record)
        years.append(record)
    return years


def add_derived(record):
    """The numbers we calculate from reported ones (each clearly marked as derived)."""
    add_other_operating_costs(record)
    add_free_cash_flow(record)


def add_free_cash_flow(record):
    """Operating cash flow minus capex: the cash left after keeping the business
    running and growing. The number analysts watch most; only computed when both
    inputs exist."""
    m = record["metrics"]
    ocf, capex = m.get("operatingCashFlow", {}).get("value"), m.get("capex", {}).get("value")
    if ocf is not None and capex is not None:
        m["freeCashFlow"] = {"value": ocf - capex, "derived": True, "tag": "operatingCashFlow - capex"}
    else:
        m["freeCashFlow"] = {"value": None, "flag": "missing_inputs"}


def add_other_operating_costs(record):
    """Revenue minus the listed costs minus operating profit.

    Lets the money flow add up honestly (e.g. restructuring charges, amortization
    or legal settlements that aren't in the three main cost lines). Only computed
    when every input exists; clearly marked as derived.
    """
    m = record["metrics"]
    needed = ["revenue", "costOfRevenue", "rnd", "sga", "operatingIncome"]
    if all(m[k].get("value") is not None for k in needed):
        value = (m["revenue"]["value"] - m["costOfRevenue"]["value"] - m["rnd"]["value"]
                 - m["sga"]["value"] - m["operatingIncome"]["value"])
        m["otherOperating"] = {"value": value, "derived": True,
                               "tag": "revenue - costOfRevenue - rnd - sga - operatingIncome"}
    else:
        m["otherOperating"] = {"value": None, "flag": "missing_inputs"}


def fiscal_year_end_text(years):
    if not years:
        return ""
    return f"Fiscal year ends in {MONTHS[_d(years[-1]['end']).month - 1]}"


def apply_manual_entries(ticker, years, entries, metric_names=()):
    """Fill gaps (never overwrite SEC data) with hand-entered, sourced numbers.

    A year the SEC data doesn't have at all (e.g. the years before a company
    went public, taken from its IPO prospectus) is created; every item not
    entered for it is marked as not reported."""
    for e in entries:
        if e["ticker"] != ticker:
            continue
        if not any(y["end"] == e["fiscalYearEnd"] for y in years):
            years.append({"key": str(calendar_year_for(e["fiscalYearEnd"])), "fiscalLabel": f"FY{_d(e['fiscalYearEnd']).year}",
                          "start": e["fiscalYearStart"], "end": e["fiscalYearEnd"],
                          "metrics": {m: {"value": None, "flag": "not_reported"} for m in metric_names}})
            years.sort(key=lambda y: y["key"])
        for y in years:
            if y["end"] == e["fiscalYearEnd"]:
                current = y["metrics"].get(e["metric"], {})
                if current.get("value") is None:
                    y["metrics"][e["metric"]] = {"value": e["value"], "tag": "manual",
                                                 "source": e["source"]}
                    add_derived(y)  # a filled-in number can complete a calculated one
