"""Compare freshly built data with the version last saved in git, before it goes live.

  python pipeline/check_update.py

Run by the weekly job (.github/workflows/update-data.yml) after build.py. It stops the
update (exit code 1) if the new data looks broken: a company or period has vanished, or
many numbers have gone blank or changed a lot. A few such changes are normal, because
companies do restate old figures. It also lists what is new, and says whether anything
changed at all, so the job doesn't publish an identical site every week.
"""

import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FOLDER = "site/public/data/companies"
MAX_BLANKED = 10  # numbers that had a value and now have none
MAX_JUMPED = 10   # numbers that changed by more than half


def saved(path):
    """A file as last saved in git."""
    out = subprocess.run(["git", "show", f"HEAD:{path}"], cwd=ROOT, capture_output=True, check=True)
    return json.loads(out.stdout.decode("utf-8"))


def values(company):
    """{(mode, period, metric): value} for every number of one company."""
    return {(mode, row["key"], m): e.get("value")
            for mode in ("annual", "quarterly") for row in company[mode] for m, e in row["metrics"].items()}


def compare(old, new):
    """(problems, news, changed): old and new are {ticker: company}."""
    problems, news, blanked, jumped, changed = [], [], [], [], old != new
    for ticker in old:
        if ticker not in new:
            problems.append(f"{ticker} is missing")
            continue
        a, b = values(old[ticker]), values(new[ticker])
        before, after = {k[:2] for k in a}, {k[:2] for k in b}
        problems += [f"{ticker} {period} is missing" for _, period in sorted(before - after)]
        news += [f"{ticker}: new report for {period}" for _, period in sorted(after - before)]
        for key, was in a.items():
            now = b.get(key)
            if was is None or key[:2] not in after:
                continue
            name = f"{ticker} {key[1]} {key[2]}: {was:,} -> {'blank' if now is None else f'{now:,}'}"
            if now is None:
                blanked.append(name)
            elif abs(now - was) > abs(was) / 2:
                jumped.append(name)
    for found, limit, what in ((blanked, MAX_BLANKED, "went blank"), (jumped, MAX_JUMPED, "changed by more than half")):
        news += [f"{x} ({what})" for x in found[:limit]]
        if len(found) > limit:
            problems.append(f"{len(found)} numbers {what}, e.g. {found[0]}")
    return problems, news, changed


def main():
    listed = subprocess.run(["git", "ls-tree", "--name-only", "HEAD", FOLDER + "/"], cwd=ROOT, capture_output=True, text=True, check=True)
    old = {Path(p).stem: saved(p) for p in listed.stdout.split()}
    new = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in (ROOT / FOLDER).glob("*.json")}
    problems, news, changed = compare(old, new)

    lines = [f"- {x}" for x in news] or ["- No new reports." if not changed else "- Small corrections only."]
    if problems:
        lines = ["**Stopped: the new data looks wrong, so the live site was left as it is.**"] + [f"- {x}" for x in problems] + lines
    print("\n".join(lines))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("\n".join(lines) + "\n")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
            f.write(f"changed={'true' if changed else 'false'}\n")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
