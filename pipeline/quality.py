"""Step 3: write a short data-quality report so numbers can be spot-checked.

For each company it lists which XBRL tag supplied each metric (and for which
years), which years are missing, and which values were derived by arithmetic.
"""

from collections import defaultdict


def company_report(ticker, name, years, metric_config):
    rows = []
    for metric, cfg in list(metric_config.items()) + [("otherOperating", {"label": "Other operating costs (derived)"})]:
        tags = defaultdict(list)
        missing, not_reported = [], []
        for y in years:
            e = y["metrics"].get(metric, {})
            if e.get("value") is not None:
                tags[e["tag"]].append(y["key"])
            elif e.get("flag") == "not_reported":
                not_reported.append(y["key"])
            else:
                missing.append(y["key"])
        rows.append({
            "metric": metric, "label": cfg["label"],
            "tags": [{"tag": t, "years": ys} for t, ys in tags.items()],
            "missing": missing, "notReported": not_reported,
        })
    return {"ticker": ticker, "name": name, "years": [y["key"] for y in years], "metrics": rows}


def _span(keys):
    """['2015','2016','2017','2020'] -> '2015–2017, 2020'"""
    years = sorted(int(k) for k in keys)
    runs, start = [], None
    for i, y in enumerate(years):
        start = y if start is None else start
        if i == len(years) - 1 or years[i + 1] != y + 1:
            runs.append(str(y) if y == start else f"{start}–{y}")
            start = None
    return ", ".join(runs)


def markdown(reports, generated_at):
    lines = [
        "# Data quality report",
        "",
        f"Generated {generated_at} by `pipeline/build.py`. Do not edit by hand.",
        "",
        "- **Tag used**: the XBRL tag each number came from, and for which calendar years.",
        "- **Missing**: the company reports this item in other years, but no full-year value was found for these years. Left blank on the site.",
        "- **Not reported**: the company never reports this item (e.g. it pays no dividends). Left blank on the site.",
        "- Values marked *derived* are simple arithmetic on reported numbers (e.g. sales & marketing + G&A).",
        "",
    ]
    for r in reports:
        lines += [f"## {r['name']} ({r['ticker']})", "", f"Years: {_span(r['years'])}", "",
                  "| Metric | Tag used (years) | Missing | Not reported |", "|---|---|---|---|"]
        for m in r["metrics"]:
            tags = "<br>".join(f"`{t['tag']}` ({_span(t['years'])})" for t in m["tags"]) or "—"
            lines.append(f"| {m['label']} | {tags} | {', '.join(m['missing']) or '—'} | "
                         f"{'all years' if m['notReported'] and len(m['notReported']) == len(r['years']) else ', '.join(m['notReported']) or '—'} |")
        lines.append("")
    return "\n".join(lines)
