#!/usr/bin/env python3
"""Open each external URL listed in a link report and print what happened. Run by hand now and then; never part of CI.

    python scripts/check_site.py site --report-dir link-report
    python scripts/audit_external_links.py link-report/external-links.csv

A site can block scripts, limit requests or time out, so "inconclusive" does not mean broken. Open those links in
a browser. Always exits 0, because the result depends on other sites.
"""
import csv, sys, time
from urllib.error import HTTPError
from urllib.request import Request, urlopen


def status(url, opener=urlopen):
    try:
        with opener(Request(url, headers={'User-Agent': 'Mozilla/5.0 (link check)'}), timeout=15) as r:
            return 'ok' if r.geturl().rstrip('/') == url.split('#')[0].rstrip('/') else f'ok, redirects to {r.geturl()}'
    except HTTPError as e:
        return f'broken (HTTP {e.code})' if e.code in (404, 410) else f'inconclusive (HTTP {e.code})'
    except (OSError, ValueError) as e:
        return f'inconclusive ({getattr(e, "reason", None) or type(e).__name__})'


def main(argv):
    with open(argv[1], encoding='utf-8', newline='') as f: rows = [r for r in csv.DictReader(f) if r['type'] == 'external']
    for i, url in enumerate(sorted({r['url'] for r in rows})):
        if i: time.sleep(1)
        print(f"{status('https:' + url if url.startswith('//') else url)}: {url}")
        for page in sorted({r['referring_page'] for r in rows if r['url'] == url}): print(f'    linked from {page}')
    return 0


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    sys.exit(main(sys.argv))
