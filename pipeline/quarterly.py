"""Turn raw companyfacts into clean numbers for each single quarter.

The tricky part: quarterly reports (10-Q) often give *year-to-date* totals
instead of the quarter on its own (always for cash flow, sometimes for the
income statement). So for each quarter we:
  1. use a reported 3-month figure if there is one, otherwise
  2. take this quarter's year-to-date total minus last quarter's
     (e.g. Q3 = 9-month total - 6-month total), and
  3. get Q4 from the annual report: full year - 9-month total.
Values made by subtraction are marked as derived. If any piece is missing the
quarter stays blank; nothing is estimated.

Each fiscal quarter is placed in the calendar quarter that contains its middle
day, e.g. Nvidia's Q4 FY2025 (Nov 2024 - Jan 2025) -> 2024-Q4.
"""

from datetime import date, timedelta

from normalize import ANNUAL_FORMS, add_derived, all_tags, fiscal_year_ends, usd_facts

QUARTERLY_FORMS = {"10-Q", "10-Q/A"}
ALL_FORMS = ANNUAL_FORMS | QUARTERLY_FORMS


def _d(text):
    return date.fromisoformat(text)


def _close(a, b, days=4):
    return abs((_d(a) - _d(b)).days) <= days


def quarter_ends(companyfacts):
    """End dates of every quarter covered by a 10-Q (each 10-Q's latest end date)."""
    latest = {}
    for concept in companyfacts.get("facts", {}).get("us-gaap", {}).values():
        for facts in concept.get("units", {}).values():
            for f in facts:
                if f.get("form") in QUARTERLY_FORMS and "start" in f:
                    if f["end"] > latest.get(f["accn"], ""):
                        latest[f["accn"]] = f["end"]
    return sorted(set(latest.values()))


def fiscal_years(companyfacts):
    """[(start, end)] for every fiscal year, plus the current unfinished one (end=None)."""
    ends = fiscal_year_ends(companyfacts)
    frames = []
    for i, end in enumerate(ends):
        start = (_d(ends[i - 1]) + timedelta(days=1)).isoformat() if i else None
        if start is None:  # first year: find its start from any full-year fact
            for concept in companyfacts["facts"]["us-gaap"].values():
                for facts in concept.get("units", {}).values():
                    for f in facts:
                        if f["end"] == end and "start" in f and 340 <= (_d(end) - _d(f["start"])).days <= 380:
                            start = f["start"]
                            break
                    if start:
                        break
                if start:
                    break
        if start:
            frames.append((start, end))
    if ends:
        frames.append(((_d(ends[-1]) + timedelta(days=1)).isoformat(), None))
    return frames


def interim_only_frames(companyfacts):
    """For a company that hasn't filed an annual report yet (it only just went
    public): its fiscal years, read from where the year-to-date totals in its
    10-Qs start, and the end of every period its 10-Qs cover (including the
    same quarters a year earlier, which 10-Qs show for comparison)."""
    periods = set()
    for concept in companyfacts.get("facts", {}).get("us-gaap", {}).values():
        for facts in concept.get("units", {}).values():
            for f in facts:
                if f.get("form") in QUARTERLY_FORMS and "start" in f:
                    periods.add((f["start"], f["end"]))
    days = lambda p: (_d(p[1]) - _d(p[0])).days
    starts = {s for s, e in periods if 150 <= days((s, e)) <= 280}
    # only real quarter ends: three-month periods, or year-to-date totals (odd stub periods are skipped)
    ends = {e for s, e in periods if 75 <= days((s, e)) <= 105 or s in starts}
    return [(s, None) for s in sorted(starts)], sorted(ends)


def three_month_starts(companyfacts):
    """{end date: start date} of every three-month period reported in a 10-Q."""
    out = {}
    for concept in companyfacts.get("facts", {}).get("us-gaap", {}).values():
        for facts in concept.get("units", {}).values():
            for f in facts:
                if f.get("form") in QUARTERLY_FORMS and "start" in f and 75 <= (_d(f["end"]) - _d(f["start"])).days <= 105:
                    out.setdefault(f["end"], f["start"])
    return out


def duration_index(companyfacts, tag):
    """{end date: [facts]} for one tag, keeping the latest-filed fact per (start, end)."""
    best = {}
    for f in usd_facts(companyfacts, tag):
        if f.get("form") not in ALL_FORMS or "start" not in f:
            continue
        key = (f["start"], f["end"])
        if key not in best or f["filed"] > best[key]["filed"]:
            best[key] = f
    index = {}
    for f in best.values():
        index.setdefault(f["end"], []).append(f)
    return index


def _find(index, start, end):
    for f in index.get(end, []):
        if _close(f["start"], start):
            return f
    return None


# Amounts that can never be below zero (sales, costs and cash paid out). A quarter
# worked out by subtraction that comes out negative means the filings disagree.
NEVER_NEGATIVE = {"revenue", "costOfRevenue", "rnd", "sga", "capex", "buybacks", "dividends", "stockComp", "acquisitions"}


def quarter_value(index, fy_start, q_start, q_end, prev_end):
    """(value, source dict) for one quarter from one tag, or (None, None)."""
    direct = _find(index, q_start, q_end)
    if direct and 75 <= (_d(q_end) - _d(direct["start"])).days <= 105:
        return direct["val"], {"form": direct["form"], "accn": direct["accn"], "filed": direct["filed"]}
    if prev_end is None:
        return None, None
    ytd_now, ytd_prev = _find(index, fy_start, q_end), _find(index, fy_start, prev_end)
    if ytd_now and ytd_prev:
        return ytd_now["val"] - ytd_prev["val"], {
            "form": ytd_now["form"], "accn": ytd_now["accn"], "filed": ytd_now["filed"],
            "derived": True, "method": "year-to-date difference"}
    return None, None


def calendar_quarter(start, end):
    mid = _d(start) + (_d(end) - _d(start)) / 2
    return f"{mid.year}-Q{(mid.month - 1) // 3 + 1}"


def normalize_quarters(companyfacts, metric_config, start_year):
    q_ends = quarter_ends(companyfacts)
    indexes = {}

    def index(tag):
        if tag not in indexes:
            indexes[tag] = duration_index(companyfacts, tag)
        return indexes[tag]

    frames = fiscal_years(companyfacts)
    if not frames:  # no annual report yet: work from the 10-Qs alone
        frames, q_ends = interim_only_frames(companyfacts)
    three_month = three_month_starts(companyfacts)

    records, seen = [], set()
    for fy_start, fy_end in frames:
        fy_label = (_d(fy_end).year if fy_end else (_d(fy_start) + timedelta(days=364)).year)
        inside = [e for e in q_ends if e > fy_start and (fy_end is None or e < fy_end)]
        # Number quarters by how far into the year they end (robust to a missing 10-Q).
        quarters = {}
        for e in inside:
            n = round((_d(e) - _d(fy_start)).days / 91.3)
            if 1 <= n <= 3:
                quarters[n] = e
        if fy_end:
            quarters[4] = fy_end

        for n in sorted(quarters):
            q_end = quarters[n]
            prev_end = quarters.get(n - 1) if n > 1 else None
            q_start = fy_start if n == 1 else (
                (_d(prev_end) + timedelta(days=1)).isoformat() if prev_end else three_month.get(q_end))
            if q_start is None:
                continue
            key = calendar_quarter(q_start, q_end)
            if int(key[:4]) < start_year or key in seen:
                continue
            seen.add(key)
            rec = {"key": key, "fiscalLabel": f"Q{n} FY{fy_label}", "start": q_start, "end": q_end, "metrics": {}}

            for name, cfg in metric_config.items():
                entry = None
                for tag in cfg["tags"]:
                    val, src = quarter_value(index(tag), fy_start, q_start, q_end, prev_end)
                    if val is not None:
                        entry = {"value": val, "tag": tag, **src}
                        break
                if entry is None and cfg.get("mix_tags"):
                    merged = {}  # all the tags together, the preferred ones first
                    for tag in cfg["tags"]:
                        for end, facts in index(tag).items():
                            merged.setdefault(end, []).extend({**f, "tag": tag} for f in facts)
                    val, src = quarter_value(merged, fy_start, q_start, q_end, prev_end)
                    if val is not None:
                        entry = {"value": val, "tag": _find(merged, fy_start, q_end)["tag"], **src}
                for tags in cfg.get("sum_of", []):
                    if entry is not None:
                        break
                    parts = [quarter_value(index(t), fy_start, q_start, q_end, prev_end) for t in tags]
                    if all(v is not None for v, _ in parts):
                        entry = {"value": sum(v for v, _ in parts), "tag": " + ".join(tags),
                                 **parts[0][1], "derived": True}
                if entry is None:
                    used = any(index(t) for t in all_tags(cfg))
                    entry = {"value": None, "flag": "missing" if used else "not_reported"}
                elif entry.get("derived") and entry["value"] < 0 and name in NEVER_NEGATIVE:
                    # e.g. a later filing restated the full year below the first nine months:
                    # the two figures don't fit together, so show nothing rather than a made-up quarter
                    entry = {"value": None, "flag": "inconsistent", "tag": entry["tag"], "note": "year-to-date figures don't add up (negative difference)"}
                rec["metrics"][name] = entry

            add_derived(rec)
            if any(m.get("value") is not None for m in rec["metrics"].values()):  # skip a quarter with nothing in it
                records.append(rec)
    records.sort(key=lambda r: r["key"])
    return records
