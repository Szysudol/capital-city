"""Step 1: download each company's "companyfacts" file from SEC EDGAR.

The SEC publishes every number companies tag in their filings (XBRL data) as one
JSON file per company, free, at data.sec.gov. The SEC asks every program to
identify itself with a name and email in the User-Agent header, which we read
from the SEC_USER_AGENT environment variable (it is never stored in the code).

Downloads are cached in pipeline/raw/ for 24 hours so re-running is quick.
"""

import gzip
import json
import os
import sys
import time
import urllib.request
from pathlib import Path

RAW_DIR = Path(__file__).parent / "raw"
URL = "https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json"
CACHE_HOURS = 24


def user_agent():
    ua = os.environ.get("SEC_USER_AGENT", "").strip()
    if "@" not in ua:
        sys.exit(
            "Please set SEC_USER_AGENT to your name and email, e.g.\n"
            '  PowerShell:  $env:SEC_USER_AGENT = "Jane Doe jane@example.com"\n'
            '  bash:        export SEC_USER_AGENT="Jane Doe jane@example.com"'
        )
    return ua


def fetch_company_facts(cik, refresh=False):
    """Return the parsed companyfacts JSON for one company (cached on disk)."""
    RAW_DIR.mkdir(exist_ok=True)
    path = RAW_DIR / f"CIK{cik:010d}.json"
    fresh = path.exists() and (time.time() - path.stat().st_mtime) < CACHE_HOURS * 3600
    if fresh and not refresh:
        return json.loads(path.read_text(encoding="utf-8"))

    request = urllib.request.Request(
        URL.format(cik=cik),
        headers={"User-Agent": user_agent(), "Accept-Encoding": "gzip"},
    )
    for wait in (5, 20, None):  # the SEC is sometimes briefly unavailable: try three times
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                body = response.read()
                if response.headers.get("Content-Encoding") == "gzip":
                    body = gzip.decompress(body)
            break
        except OSError:
            if wait is None:
                raise
            time.sleep(wait)
    path.write_bytes(body)
    time.sleep(0.2)  # stay well under the SEC's limit of 10 requests per second
    return json.loads(body)
