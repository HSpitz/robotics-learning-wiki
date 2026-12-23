#!/usr/bin/env python3
"""Check every link in the built site and, on request, write a backlink report.

    python scripts/check_site.py site                          # validate only
    python scripts/check_site.py site --report-dir link-report # validate and write the report

Run after `zensical build --clean`. Standard library only and no network access. Every href, src and roadmap
preview URL is checked, including fragments. Root-absolute URLs (used by 404.html) must start with the path of
`site_url` from zensical.toml, so the site works under a project subpath. Absolute URLs that point at this wiki
(see WIKI_BASES) are checked against the local build; other absolute URLs are only listed.

Exit code: 0 when there are no problems, 1 when there are (a requested report is still written), 2 for bad arguments.
The report files are described in project/ARCHITECTURE.md ("Link checks and backlink report").
"""
import argparse, csv, json, posixpath, re, sys, tomllib
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
# Addresses where this wiki is published. The configured site_url and any --base-url are added to these. They are
# listed here because the Cloudflare build rewrites site_url, and links to the public site must still be recognised.
WIKI_BASES = ('https://hspitz.github.io/robotics-learning-wiki/',
              'https://robotics-learning-wiki.spitzer-l-hunter.workers.dev/')
GENERATED = ('<!-- generated:roadmap:start -->', '<!-- generated:roadmap:end -->')
# Kinds that repeat on every page or only point at their own page. They are validated like the rest but
# reported in site-links.csv, so backlinks.csv stays readable.
SITE_KINDS = ('navigation', 'page-contents', 'heading-permalink', 'code-line', 'metadata')


class Page(HTMLParser):
    """Collect ids and (kind, link, card id, HTML line) for each reference in one built page."""

    def __init__(self):
        super().__init__(); self.refs = []; self.ids = set(); self.bad = []; self.articles = 0; self.card = ''

    def handle_starttag(self, tag, attrs):
        a = dict(attrs); classes = (a.get('class') or '').split()
        if tag == 'article': self.articles += 1
        if a.get('id'): self.ids.add(a['id'])
        if tag == 'a' and a.get('name'): self.ids.add(a['name'])
        if 'rlw-node' in classes: self.card = a.get('id') or ''
        for k in ('href', 'src'):
            if a.get(k): self.add(self.kind(tag, a, classes), a[k])
        if a.get('data-rlw-preview'): self.preview(a['data-rlw-preview'])

    def handle_endtag(self, tag):
        if tag == 'article': self.articles -= 1

    def add(self, kind, link):
        self.refs.append((kind, link, self.card if kind.startswith('roadmap-') else '', self.getpos()[0]))

    def kind(self, tag, a, classes):
        if tag in ('link', 'script'): return 'metadata'
        if 'headerlink' in classes: return 'heading-permalink'
        if tag == 'a' and (a.get('href') or '').startswith('#__codelineno'): return 'code-line'
        if 'rlw-node-link' in classes: return 'roadmap-card'
        if 'data-node' in a: return 'roadmap-prerequisite'
        if self.articles: return 'content'
        return 'page-contents' if (a.get('href') or '').startswith('#') else 'navigation'

    def preview(self, text):
        try:
            p = json.loads(text)
            links = [('open', p['url'])] + [(k, x['url']) for k in ('prerequisites', 'next', 'related') for x in p.get(k, [])]
        except (ValueError, KeyError, TypeError, AttributeError) as e:
            self.bad.append((self.card, self.getpos()[0], f'unreadable roadmap preview data ({type(e).__name__})')); return
        for k, link in links: self.add('roadmap-preview-' + k, link)


def origin(u):
    """(host, port) of an http(s) or scheme-relative URL. http and https count as the same site."""
    port = u.port
    return (u.hostname or '').rstrip('.'), None if port in (None, 80, 443) else port


class Resolver:
    """Turn a link found on a page into ('page' | 'other', path, fragment), ('external', url, '') and so on."""

    def __init__(self, site, site_url, bases):
        self.site = site
        self.prefix = (urlsplit(site_url).path.rstrip('/') if site_url else '') + '/'
        self.bases = []
        for b in dict.fromkeys([site_url, *bases]):
            if not b: continue
            u = urlsplit(b)
            if u.scheme not in ('http', 'https') or not u.hostname: raise ValueError(f'not an http(s) base URL: {b}')
            self.bases.append((origin(u), unquote(u.path).rstrip('/') + '/'))

    def resolve(self, page, link):
        """Return (type, destination, fragment, problem). Destinations are paths from the wiki's own root."""
        link = link.strip()
        try:
            u = urlsplit(link); where = origin(u)
        except ValueError:
            return 'invalid', link, '', 'invalid URL'
        fragment = unquote(u.fragment).split(':~:', 1)[0]  # ':~:' starts a browser text fragment, not an anchor
        if u.scheme and u.scheme not in ('http', 'https'): return 'other-scheme', link, '', ''
        if u.netloc:
            path = unquote(urljoin('http://x/', '.' + (u.path or '/'))[len('http://x'):])  # urljoin removes ../ steps
            for base, prefix in self.bases:
                if where == base and (path.startswith(prefix) or path + '/' == prefix):  # other projects share the github.io host
                    return self.target('/' + path[len(prefix):], fragment)
            return 'external', link, '', ''
        if u.scheme: return 'invalid', link, '', 'absolute URL without a host'
        if not u.path: return self.target(page, fragment)
        path = unquote(urljoin(self.prefix + page.lstrip('/'), u.path))
        if not path.startswith(self.prefix): return 'invalid', path, fragment, f'outside the site prefix {self.prefix}'
        return self.target('/' + path[len(self.prefix):], fragment)

    def target(self, path, fragment):
        file = path + 'index.html' if path.endswith('/') else path
        shown = canonical(file); kind = 'page' if file.endswith('.html') else 'asset'
        if (self.site / file.lstrip('/')).is_file(): return kind, shown, fragment, ''
        if (self.site / file.lstrip('/') / 'index.html').is_file(): return 'page', shown, fragment, 'missing target (add a trailing slash)'
        return kind, shown, fragment, 'missing target'


def canonical(file):
    """/a/index.html and /a/ are the same page; report both as /a/."""
    return file[:-len('index.html')] if posixpath.basename(file) == 'index.html' else file


def markdown_source(docs, path):
    """The docs/ file that a built page came from, or None (for example 404.html)."""
    if not path.endswith('/'): return None
    stem = path.strip('/')
    for name in ([stem + '.md'] if stem else []) + [posixpath.join(stem, 'index.md')]:
        if (docs / name).is_file(): return name
    return None


def markdown_links(docs, name):
    """Yield (line, generated, link, output_link) for links written in a Markdown file, skipping code and comments."""
    fence = None; generated = name == 'programming/roadmap.md'
    for number, line in enumerate((docs / name).read_text(encoding='utf-8').splitlines(), 1):
        if line.strip() == GENERATED[0]: generated = True
        if line.strip() == GENERATED[1]: generated = False
        mark = re.match(r'\s*(`{3,}|~{3,})', line)
        if fence:
            if mark and mark[1].startswith(fence) and not line.strip().strip(fence[0]): fence = None
            continue
        if mark: fence = mark[1]; continue
        line = re.sub(r'(`+).+?\1|<!--.*?-->', '', line)
        for m in re.finditer(r'\]\(\s*<?([^)\s>]+)|^\s*\[[^\]]+\]:\s*<?([^\s>]+)|<(https?://[^>\s]+)>|\b(?:href|src)="([^"]+)"', line):
            yield number, generated, next(g for g in m.groups() if g).replace('&amp;', '&')


def source_lines(docs, name, resolver):
    """Map (type, destination, fragment) to the Markdown lines that link there. Best effort: unmatched links stay blank."""
    found = defaultdict(list)
    here = '/' + name
    for number, generated, link in markdown_links(docs, name):
        try: u = urlsplit(link)
        except ValueError: continue
        page = canonical_page(here)
        if not u.scheme and not u.netloc and u.path and not u.path.startswith('/'):
            path = urljoin(here, u.path)  # Markdown links are relative to the source file
            link = resolver.prefix.rstrip('/') + (canonical_page(path) if path.endswith('.md') else path) + ('#' + u.fragment if u.fragment else '')
        kind, dest, fragment, _ = resolver.resolve(page, link)
        found[dest, fragment].append((number, generated))
    return found


def canonical_page(md):
    """Built address of a Markdown path: /a/index.md is /a/, /a/b.md is /a/b/."""
    stem = md[:-len('.md')]
    return stem[:-len('index')] if posixpath.basename(stem) == 'index' else stem + '/'


FIELDS = {
    'backlinks.csv': ('destination', 'fragment', 'destination_type', 'destination_source', 'referring_page', 'referring_anchor',
                      'referring_source', 'source_lines', 'origin', 'kind', 'link', 'occurrences', 'status'),
    'site-links.csv': ('destination', 'fragment', 'destination_type', 'kind', 'referring_pages', 'occurrences', 'example_page', 'example_link', 'status'),
    'external-links.csv': ('url', 'type', 'referring_page', 'referring_source', 'source_lines', 'kind', 'referring_pages', 'occurrences'),
    'link-errors.csv': ('referring_page', 'referring_anchor', 'referring_source', 'source_lines', 'built_html_line', 'kind', 'link',
                        'destination', 'fragment', 'problem', 'occurrences'),
}


def scan(site, site_url, bases=(), docs=None):
    """Check a built site. Returns {'summary': {...}, 'backlinks.csv': [rows], ...}; the result does not depend on file order."""
    resolver = Resolver(site, site_url, bases); pages = {}
    for f in sorted(site.rglob('*.html')):
        p = Page(); p.feed(f.read_text(encoding='utf-8')); p.close(); pages['/' + f.relative_to(site).as_posix()] = p
    groups = {}; checked = 0; kinds = Counter()
    for file, p in pages.items():
        page = canonical(file)
        for card, line, problem in p.bad:
            groups[page, card, 'roadmap-preview', '', 'invalid', '', '', problem] = [1, line]
        for kind, link, card, line in p.refs:
            type_, dest, fragment, problem = resolver.resolve(page, link)
            if type_ in ('page', 'asset', 'invalid'): checked += 1
            if type_ == 'page' and not problem and fragment:
                target = pages[dest + 'index.html' if dest.endswith('/') else dest]
                if fragment not in target.ids and fragment.lower() != 'top': problem = 'missing anchor'
            if type_ == 'other-scheme' and link.strip().lower().startswith('data:'): link = dest = link.strip().split(',')[0] + ',...'
            kinds[kind] += 1
            groups.setdefault((page, card, kind, link, type_, dest, fragment, problem), [0, line])[0] += 1
    sources = {}; lines = {}
    for page in {canonical(f) for f in pages}:
        name = markdown_source(docs, page) if docs else None
        sources[page] = 'docs/' + name if name else ''
        lines[page] = source_lines(docs, name, resolver) if name else {}
    report = {name: [] for name in FIELDS}; site_groups = {}; seen = {}
    for (page, card, kind, link, type_, dest, fragment, problem), (count, html_line) in sorted(groups.items()):
        found = [] if kind in SITE_KINDS or card else lines[page].get((dest, fragment), [])
        row = {'referring_page': page, 'referring_anchor': card, 'referring_source': '' if kind in SITE_KINDS else sources[page],
               'source_lines': ' '.join(str(n) for n in sorted({n for n, _ in found})), 'kind': kind, 'link': link, 'occurrences': count,
               'destination': dest, 'fragment': fragment, 'destination_type': type_, 'destination_source': sources.get(dest, ''),
               'origin': 'generated' if kind.startswith('roadmap-') else '/'.join(sorted({'generated' if g else 'authored' for _, g in found})),
               'status': problem or 'ok', 'problem': problem, 'built_html_line': html_line, 'url': link, 'type': type_}
        if problem: report['link-errors.csv'].append(row)
        name = 'external-links.csv' if type_ in ('external', 'other-scheme') else 'site-links.csv' if kind in SITE_KINDS else 'backlinks.csv'
        if kind in SITE_KINDS:  # one row per destination; the page shown is the first of referring_pages
            key = (name, dest, fragment, type_, kind, problem)
            if key not in site_groups:
                site_groups[key] = {**row, 'occurrences': 0, 'referring_pages': 0, 'example_page': page, 'example_link': link}; seen[key] = set()
                report[name].append(site_groups[key])
            seen[key].add(page); site_groups[key]['occurrences'] += count; site_groups[key]['referring_pages'] = len(seen[key])
        else: report[name].append({**row, 'referring_pages': 1})
    for name, fields in FIELDS.items():
        rows = [{k: r[k] for k in fields} for r in report[name]]
        report[name] = sorted(rows, key=lambda r: [(v, '') if isinstance(v, int) else (0, v) for v in r.values()])
    linked = {r['destination'] for r in report['backlinks.csv'] if r['referring_page'] != r['destination']}
    report['summary'] = {
        'pages': len(pages), 'local_references_checked': checked, 'problems': sum(r['occurrences'] for r in report['link-errors.csv']),
        'references_by_kind': dict(sorted(kinds.items())),
        'rows': {name: len(report[name]) for name in FIELDS},
        'external_urls': len({r['url'] for r in report['external-links.csv'] if r['type'] == 'external'}),
        'pages_without_content_backlinks': sorted({canonical(f) for f in pages} - linked),
    }
    return report


def write_report(report, folder):
    folder.mkdir(parents=True, exist_ok=True)
    for name, fields in FIELDS.items():
        with (folder / name).open('w', encoding='utf-8', newline='') as f:
            w = csv.DictWriter(f, fields, lineterminator='\n'); w.writeheader(); w.writerows(report[name])
    (folder / 'link-index.json').write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    s = report['summary']
    text = ['# Wiki link index', '', 'Generated by `scripts/check_site.py` from a clean build. Do not edit.', '',
            f"- Pages: {s['pages']}", f"- Local references checked: {s['local_references_checked']}", f"- **Problems: {s['problems']}**",
            f"- External URLs (listed, not opened): {s['external_urls']}", '', '| File | Rows | Use it to |', '|---|---|---|']
    uses = {'backlinks.csv': 'see which pages and roadmap cards link to a page, anchor or image', 'site-links.csv': 'see menu, page contents, heading, code line and page setup links, grouped by destination',
            'external-links.csv': 'review links to other sites', 'link-errors.csv': 'find and fix broken links'}
    text += [f"| `{n}` | {s['rows'][n]} | {uses[n]} |" for n in FIELDS]
    text += ['', '`link-index.json` holds the same rows for scripts.', '', '## References by kind', ''] + [f'- {k}: {n}' for k, n in s['references_by_kind'].items()]
    text += ['', '## Pages with no content backlinks', '', 'Reachable from the menu only.', ''] + ([f'- `{p}`' for p in s['pages_without_content_backlinks']] or ['None.'])
    text += ['', '## Problems', '']
    text += [f"- `{r['referring_page']}`{' (' + r['referring_source'] + ')' if r['referring_source'] else ''}: {r['problem']}: `{r['link']}`" for r in report['link-errors.csv']] or ['None.']
    (folder / 'SUMMARY.md').write_text('\n'.join(text) + '\n', encoding='utf-8')


def main(argv, root=ROOT):
    parser = argparse.ArgumentParser(description='Check links in the built site and optionally write a backlink report.')
    parser.add_argument('site', nargs='?', default=root / 'site', type=Path)
    parser.add_argument('--report-dir', type=Path, help='write CSV, JSON and Markdown reports to this folder (outside the site)')
    parser.add_argument('--base-url', action='append', default=[], help='another address of this wiki, such as a preview; may be repeated')
    args = parser.parse_args(argv[1:])
    site = args.site.resolve()
    if args.report_dir and args.report_dir.resolve().is_relative_to(site): parser.error('--report-dir must be outside the built site, or it would be published')
    site_url = tomllib.loads((root / 'zensical.toml').read_text(encoding='utf-8'))['project'].get('site_url', '')
    try: report = scan(site, site_url, [*WIKI_BASES, *args.base_url], root / 'docs')
    except ValueError as e: parser.error(str(e))
    s = report['summary']
    if not s['pages']: print(f'No HTML pages found in {site}. Build the site first.'); return 1
    if args.report_dir: write_report(report, args.report_dir)
    print(f"Checked {s['pages']} pages, {s['local_references_checked']} local references; {s['problems']} problem(s).")
    errors = report['link-errors.csv']
    for r in errors[:50]: print(f"  {r['referring_page']}: {r['problem']}: {r['link']}" + (f" ({r['referring_source']}{':' + r['source_lines'].split()[0] if r['source_lines'] else ''})" if r['referring_source'] else ''))
    if len(errors) > 50: print(f'  ... and {len(errors) - 50} more; use --report-dir for the full list.')
    if args.report_dir: print(f"Report: {args.report_dir} ({s['rows']['backlinks.csv']} content backlinks, {s['external_urls']} external URLs)")
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
