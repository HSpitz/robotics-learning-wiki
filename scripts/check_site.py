#!/usr/bin/env python3
"""Check the built site (default: site/) for broken local links, missing anchors and bad roadmap preview URLs.

Run after `zensical build --clean`. Standard library only. Root-absolute URLs (used by 404.html) must
start with the path of `site_url` from zensical.toml, so the site works under a project subpath.
"""
import json, os, sys, tomllib
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.refs = []; self.ids = set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'): self.ids.add(a['id'])
        for k in ('href', 'src'):
            if a.get(k): self.refs.append(a[k])
        if a.get('data-rlw-preview'):
            p = json.loads(a['data-rlw-preview'])
            self.refs.append(p['url'])
            self.refs += [x['url'] for k in ('prerequisites', 'next', 'related') for x in p.get(k, [])]


def main(argv):
    site = Path(argv[1] if len(argv) > 1 else ROOT / 'site').resolve()
    site_url = tomllib.loads((ROOT / 'zensical.toml').read_text(encoding='utf-8'))['project'].get('site_url', '')
    prefix = urlparse(site_url).path if site_url else '/'
    pages = {}
    for f in site.rglob('*.html'):
        p = Page(); p.feed(f.read_text(encoding='utf-8')); pages['/' + f.relative_to(site).as_posix()] = p
    errors, checked = [], 0
    for page, p in pages.items():
        base = page[:-len('index.html')] if page.endswith('index.html') else page
        for ref in p.refs:
            u = urlparse(ref)
            if u.scheme or ref.startswith(('mailto:', 'tel:', 'data:', 'javascript:', '//')): continue
            if u.path.startswith('/'):
                if not u.path.startswith(prefix): errors.append(f'{page}: root-absolute URL outside site prefix {prefix}: {ref}'); continue
                target = '/' + u.path[len(prefix):]
            else:
                target = urljoin(base, u.path) if u.path else page
            checked += 1
            cand = target + 'index.html' if target.endswith('/') else target
            if not (site / cand.lstrip('/')).is_file(): errors.append(f'{page}: missing target {ref}'); continue
            if u.fragment and cand in pages and u.fragment not in pages[cand].ids: errors.append(f'{page}: missing anchor {ref}')
    print(f'Checked {len(pages)} pages, {checked} local references; {len(errors)} problem(s).')
    for e in errors[:50]: print('  ' + e)
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
