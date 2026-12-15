"""Automatic, data-backed explanations for every building (metric), company and
period. Rules-based: no AI, and every sentence is built only from numbers in the
data. Each note stores the exact numbers it is based on ("basis"), so the site
can show them. If a number a rule needs is missing, that rule is skipped.

Rules: change vs the year before (and vs the previous quarter), share of
revenue / margin, share of operating cash, shareholder returns, streaks,
records, reversals, what drove profit, the long-run shift in each share of
revenue, stock pay vs buybacks, cash left after capex, and how the company
ranks against the other companies tracked.
"""

NAMES = {
    "revenue": "Revenue", "costOfRevenue": "Cost of revenue", "rnd": "R&D spending",
    "sga": "Sales & admin spending", "otherOperating": "Other operating costs",
    "operatingIncome": "Operating profit", "netIncome": "Net income",
    "operatingCashFlow": "Operating cash flow", "capex": "Capex", "buybacks": "Buyback spending",
    "dividends": "Dividend spending", "acquisitions": "Acquisition spending",
    "freeCashFlow": "Free cash flow", "stockComp": "Stock-based pay",
}
SPENDING = ["costOfRevenue", "rnd", "sga", "otherOperating", "capex", "buybacks", "dividends", "acquisitions", "stockComp"]
CASH_USES = ["capex", "buybacks", "dividends", "acquisitions"]
# How each item is named in "... as a share of revenue"
SHARE_NAMES = {"costOfRevenue": "cost of revenue", "rnd": "R&D", "sga": "sales & admin", "otherOperating": "other costs",
               "capex": "capex", "buybacks": "buybacks", "dividends": "dividends", "acquisitions": "acquisitions",
               "stockComp": "stock-based pay"}
MARGINS = {"operatingIncome": "operating margin", "netIncome": "net margin", "freeCashFlow": "free cash flow margin"}


# ---------- formatting (matches the website's formatting) ----------
def money(v):
    a, s = abs(v), "−" if v < 0 else ""
    if a >= 1e12: return f"{s}${a / 1e12:.2f}T"
    if a >= 1e9: return f"{s}${a / 1e9:.0f}B" if a >= 1e11 else f"{s}${a / 1e9:.1f}B"
    if a >= 1e6: return f"{s}${a / 1e6:.0f}M"
    return f"{s}${a:,.0f}"


def pct(f):
    return f"{f * 100:.1f}%" if abs(f) < 0.1 else f"{f * 100:.0f}%"


def ordinal(n):
    return {1: "highest", 2: "2nd highest", 3: "3rd highest"}.get(n, f"{n}th highest")


# ---------- period helpers ----------
def yoy_key(mode, key):
    return str(int(key) - 1) if mode == "annual" else f"{int(key[:4]) - 1}{key[4:]}"


def prev_key(mode, key):
    if mode == "annual":
        return str(int(key) - 1)
    y, q = int(key[:4]), int(key[-1])
    return f"{y - 1}-Q4" if q == 1 else f"{y}-Q{q - 1}"


def label(mode, key):
    return key if mode == "annual" else f"Q{key[-1]} {key[:4]}"


def unit(mode, n=2):
    return ("years" if n != 1 else "year") if mode == "annual" else ("quarters" if n != 1 else "quarter")


def build_insights(companies, mode):
    """companies: {ticker: {"name":..., mode: [records]}} -> {ticker: {key: {metric: [notes]}}}"""
    data = {t: {r["key"]: r for r in c[mode]} for t, c in companies.items()}
    names = {t: c["name"] for t, c in companies.items()}

    def val(t, key, m):
        r = data[t].get(key)
        return r["metrics"].get(m, {}).get("value") if r else None

    def basis(*items):
        return [{"ticker": t, "metric": m, "period": k, "value": val(t, k, m)} for t, m, k in items]

    out = {}
    for t in data:
        out[t] = {}
        keys = sorted(data[t])
        for key in keys:
            notes = {}
            for m in NAMES:
                n = []
                cur = val(t, key, m)
                if cur is None:
                    continue
                name = NAMES[m]
                yk = yoy_key(mode, key)
                prev = val(t, yk, m)
                vs = "a year earlier" if mode == "annual" else f"in {label(mode, yk)}"

                # 1. Change vs a year earlier
                if prev is not None and prev != 0:
                    if prev > 0 and cur > 0:
                        ch = (cur - prev) / prev
                        word = "rose" if ch > 0 else "fell" if ch < 0 else "was flat"
                        txt = f"{name} {word} {pct(abs(ch))} to {money(cur)}, from {money(prev)} {vs}." if ch else f"{name} was unchanged at {money(cur)}."
                    else:
                        txt = f"{name} went from {money(prev)} {vs} to {money(cur)}."
                    n.append({"kind": "change", "text": txt, "basis": basis((t, m, key), (t, m, yk))})

                # 2. Quarter over quarter
                if mode == "quarterly":
                    pk = prev_key(mode, key)
                    p = val(t, pk, m)
                    if p and p > 0 and cur > 0:
                        ch = (cur - p) / p
                        if abs(ch) >= 0.005:
                            n.append({"kind": "qoq", "text": f"Compared with the quarter before ({label(mode, pk)}), it was {'up' if ch > 0 else 'down'} {pct(abs(ch))}.",
                                      "basis": basis((t, m, key), (t, m, pk))})

                # 3. Share of revenue / margin
                rev, prev_rev = val(t, key, "revenue"), val(t, yk, "revenue")
                if m != "revenue" and m != "operatingCashFlow" and rev:
                    share = cur / rev
                    what = f"Its {MARGINS[m]} was {pct(share)}" if m in MARGINS else f"That's {pct(share)} of revenue"
                    extra, b = "", [(t, m, key), (t, "revenue", key)]
                    if prev is not None and prev_rev:
                        ps = prev / prev_rev
                        if abs(share - ps) >= 0.005:
                            extra = f", {'up' if share > ps else 'down'} from {pct(ps)} {vs}"
                            b += [(t, m, yk), (t, "revenue", yk)]
                    n.append({"kind": "share", "text": what + extra + ".", "basis": basis(*b)})

                # 4. Share of operating cash
                ocf = val(t, key, "operatingCashFlow")
                if m in CASH_USES and ocf and ocf > 0:
                    n.append({"kind": "cash_share", "text": f"It used {pct(cur / ocf)} of the {money(ocf)} in cash the business generated.",
                              "basis": basis((t, m, key), (t, "operatingCashFlow", key))})
                if m in ("buybacks", "dividends") and ocf and ocf > 0:
                    bb, dv = val(t, key, "buybacks"), val(t, key, "dividends")
                    if bb is not None and dv is not None:
                        n.append({"kind": "returns", "text": f"Buybacks and dividends together returned {money(bb + dv)} to shareholders, {pct((bb + dv) / ocf)} of operating cash flow.",
                                  "basis": basis((t, "buybacks", key), (t, "dividends", key), (t, "operatingCashFlow", key))})

                # 4b. Stock pay next to buybacks: how much of the buying back just
                # matched the new shares handed to employees
                if m in ("stockComp", "buybacks"):
                    sc, bb = val(t, key, "stockComp"), val(t, key, "buybacks")
                    if sc and bb and sc > 0 and bb > 0:
                        n.append({"kind": "dilution", "text": f"It paid employees {money(sc)} in stock, equal to {pct(sc / bb)} of the {money(bb)} it spent buying back shares.",
                                  "basis": basis((t, "stockComp", key), (t, "buybacks", key))})
                    elif m == "stockComp" and sc and sc > 0 and bb is not None and bb == 0:
                        n.append({"kind": "dilution", "text": f"It paid employees {money(sc)} in stock and spent nothing buying back shares.",
                                  "basis": basis((t, "stockComp", key), (t, "buybacks", key))})

                # 4c. Free cash flow: how much of the cash made was left after capex
                if m == "freeCashFlow" and ocf and ocf > 0:
                    n.append({"kind": "cash_share", "text": f"After paying for buildings and equipment, {pct(cur / ocf) if cur >= 0 else 'none'} of the {money(ocf)} the business made was left over.",
                              "basis": basis((t, m, key), (t, "operatingCashFlow", key), (t, "capex", key))})

                # 5. Streaks, reversals and records
                series = [(k, val(t, k, m)) for k in keys if k <= key]
                series = [(k, v) for k, v in series if v is not None]
                step = lambda k: prev_key(mode, k)
                ups = downs = 0
                k, chain = key, [key]
                while True:
                    pk = step(k)
                    a, b_ = val(t, k, m), val(t, pk, m)
                    if a is None or b_ is None:
                        break
                    if a > b_ and downs == 0: ups += 1
                    elif a < b_ and ups == 0: downs += 1
                    else: break
                    k = pk
                    chain.append(pk)
                per = "" if mode == "annual" else " (vs the quarter before)"
                if ups >= 3:
                    n.append({"kind": "streak", "text": f"{name} has risen {ups} {unit(mode)} in a row{per}.", "basis": basis(*[(t, m, c) for c in chain])})
                elif downs >= 3:
                    n.append({"kind": "streak", "text": f"{name} has fallen {downs} {unit(mode)} in a row{per}.", "basis": basis(*[(t, m, c) for c in chain])})
                elif downs == 1 and m != "otherOperating":
                    # reversal: fell now after rising at least 3 times in a row before
                    run, k, chain = 0, step(key), [key, step(key)]
                    while val(t, k, m) is not None and val(t, step(k), m) is not None and val(t, k, m) > val(t, step(k), m):
                        run += 1
                        k = step(k)
                        chain.append(k)
                    if run >= 3:
                        n.append({"kind": "reversal", "text": f"This ends a run of {run} straight {unit(mode)} of increases{per}.", "basis": basis(*[(t, m, c) for c in chain])})
                earlier = [v for k2, v in series if k2 < key]
                if len(earlier) >= 4 and cur > 0 and cur > max(earlier):
                    best_k = max(((k2, v) for k2, v in series if k2 < key), key=lambda x: x[1])[0]
                    n.append({"kind": "record", "text": f"The highest {'R&D spending' if m == 'rnd' else name.lower()} in the data, which goes back to {label(mode, series[0][0])}. The previous high was {label(mode, best_k)}.",
                              "basis": basis((t, m, key), (t, m, best_k))})

                # 6. What drove operating profit
                if m == "operatingIncome" and prev and prev > 0 and cur > 0 and rev and prev_rev:
                    costs, pcosts = rev - cur, prev_rev - prev
                    if pcosts > 0:
                        rc, cc, oc = (rev - prev_rev) / prev_rev, (costs - pcosts) / pcosts, (cur - prev) / prev
                        faster = "faster" if oc > rc else "slower"
                        n.append({"kind": "driver", "text": f"Revenue {'rose' if rc >= 0 else 'fell'} {pct(abs(rc))} while total operating costs {'rose' if cc >= 0 else 'fell'} {pct(abs(cc))}, so operating profit grew {faster} than revenue." if oc >= 0 else
                                  f"Revenue {'rose' if rc >= 0 else 'fell'} {pct(abs(rc))} while total operating costs {'rose' if cc >= 0 else 'fell'} {pct(abs(cc))}, so operating profit fell.",
                                  "basis": basis((t, "revenue", key), (t, "revenue", yk), (t, m, key), (t, m, yk))})

                # 6b. The long view: how this item's share of revenue has moved since
                # the first year in the data (only when it moved by 5 points or more)
                first = keys[0]
                if mode == "annual" and m != "revenue" and m != "operatingCashFlow" and key != first and rev:
                    f_v, f_rev = val(t, first, m), val(t, first, "revenue")
                    if f_v is not None and f_rev:
                        a_, b2 = f_v / f_rev, cur / rev
                        if abs(b2 - a_) >= 0.05:
                            what = f"its {MARGINS[m]}" if m in MARGINS else f"{SHARE_NAMES[m]} as a share of revenue"
                            n.append({"kind": "longrun", "text": f"Since {first}, {what} has gone from {pct(a_)} to {pct(b2)}.",
                                      "basis": basis((t, m, first), (t, "revenue", first), (t, m, key), (t, "revenue", key))})

                # 7. How it compares with the other companies tracked
                peers = []
                for p in data:
                    pv = val(p, key, m)
                    if pv is None:
                        continue
                    if m in SPENDING or m in MARGINS:
                        pr = val(p, key, "revenue")
                        if pr:
                            peers.append((p, pv / pr, [(p, m, key), (p, "revenue", key)]))
                    else:
                        pp = val(p, yoy_key(mode, key), m)
                        if pp and pp > 0 and pv > 0:
                            peers.append((p, (pv - pp) / pp, [(p, m, key), (p, m, yoy_key(mode, key))]))
                if len(peers) >= 3 and any(p == t for p, _, _ in peers):
                    peers.sort(key=lambda x: -x[1])
                    rank = [p for p, _, _ in peers].index(t) + 1
                    top_t, top_v, _ = peers[0]
                    measure = (MARGINS[m] if m in MARGINS else f"{SHARE_NAMES[m]} as a share of revenue") if (m in SPENDING or m in MARGINS) else f"{name.lower()} growth"
                    fmt = (lambda x: pct(x)) if (m in SPENDING or m in MARGINS) else (lambda x: ("+" if x > 0 else "−") + pct(abs(x)))
                    txt = f"Among the {len(peers)} companies tracked, {names[t]} had the {ordinal(rank)} {measure} ({fmt(dict((p, v) for p, v, _ in peers)[t])})"
                    txt += "." if rank == 1 else f"; {names[top_t]} led at {fmt(top_v)}."
                    b = [x for _, _, items in peers for x in items]
                    n.append({"kind": "peers", "text": txt, "basis": basis(*b)})

                if n:
                    notes[m] = n
            out[t][key] = notes
    return out
