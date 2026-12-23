"""Link checker and backlink report, tested on small sites built in a temporary folder."""
import contextlib, csv, html, importlib.util, io, json, re, subprocess, sys, tempfile, tomllib, unittest
from pathlib import Path
from urllib.error import HTTPError, URLError
ROOT=Path(__file__).resolve().parents[1]
def load(name):
    spec=importlib.util.spec_from_file_location(name,ROOT/f'scripts/{name}.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
check=load('check_site');audit=load('audit_external_links')
PAGES='https://hspitz.github.io/robotics-learning-wiki/';CLOUD='https://robotics-learning-wiki.spitzer-l-hunter.workers.dev/';ROOTED='https://robotics-learning-wiki.invalid/'
def page(body,nav=''):return f'<!doctype html><head><link rel="stylesheet" href="{{up}}style.css"></head><body><nav>{nav}</nav><article class="md-content__inner"><h1 id="top-title">T</h1>{body}</article></body>'
class LinkTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory();self.addCleanup(tmp.cleanup);self.root=Path(tmp.name);self.site=self.root/'site';self.docs=self.root/'docs'
        self.write('site/style.css','');self.write('site/img/a b.svg','<svg/>')
        self.html('index.html','<a href="guide/">Guide</a>','')
        self.html('guide/index.html','<h2 id="setup">S</h2><h2 id="é ok">E</h2><dl><dd id="term-x">X</dd></dl>','../')
    def write(self,name,text):p=self.root/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(text,encoding='utf-8');return p
    def html(self,name,body,up,nav=''):return self.write('site/'+name,page(body,nav).replace('{up}',up))
    def scan(self,site_url=PAGES,extra=()):return check.scan(self.site,site_url,[*check.WIKI_BASES,*extra],self.docs)
    def link(self,href,site_url=PAGES,extra=()):
        """Resolve one link placed on /guide/other/ and return (type, destination, fragment, status)."""
        self.html('guide/other/index.html',f'<a href="{html.escape(href)}">x</a>','../../');r=self.scan(site_url,extra)
        rows=[x for x in r['backlinks.csv'] if x['referring_page']=='/guide/other/']
        if rows:return tuple(rows[0][k] for k in('destination_type','destination','fragment','status'))
        return tuple([x for x in r['external-links.csv'] if x['referring_page']=='/guide/other/'][0][k] for k in('type','url'))
    def test_relative_links(self):
        ok=('page','/guide/','','ok')
        for site_url in(PAGES,ROOTED):
            for href in('../','../index.html','../../guide/','../?q=1','./..//'.replace('//','/')):self.assertEqual(self.link(href,site_url),ok,href)
            self.assertEqual(self.link('../#setup',site_url),('page','/guide/','setup','ok'))
            self.assertEqual(self.link('../#%C3%A9%20ok',site_url),('page','/guide/','é ok','ok'))
            self.assertEqual(self.link('../#nope',site_url),('page','/guide/','nope','missing anchor'))
            self.assertEqual(self.link('../gone/',site_url),('page','/guide/gone/','','missing target'))
            self.assertEqual(self.link('../../guide',site_url)[3],'missing target (add a trailing slash)')
            self.assertEqual(self.link('../../img/a%20b.svg#icon',site_url),('asset','/img/a b.svg','icon','ok'))
            self.assertEqual(self.link('../../img/no.svg',site_url),('asset','/img/no.svg','','missing target'))
            self.assertEqual(self.link('#top-title',site_url),('page','/guide/other/','top-title','ok'))
            self.assertEqual(self.link('#Top',site_url)[3],'ok');self.assertEqual(self.link('#gone',site_url)[3],'missing anchor')
    def test_absolute_links_to_this_wiki(self):
        for site_url in(PAGES,ROOTED):  # the Cloudflare build rewrites site_url to a root placeholder
            for base in(PAGES,CLOUD,site_url,PAGES.replace('https:','http:'),PAGES.replace('https:',''),PAGES.replace('hspitz','HSpitz')):
                self.assertEqual(self.link(base+'guide/#setup',site_url),('page','/guide/','setup','ok'),base)
                self.assertEqual(self.link(base+'guide/#gone',site_url)[3],'missing anchor',base)
                self.assertEqual(self.link(base+'gone/',site_url)[3],'missing target',base)
                self.assertEqual(self.link(base.rstrip('/'),site_url),('page','/','','ok'),base)
        preview='https://my-branch.example.dev/'
        self.assertEqual(self.link(preview+'gone/')[0],'external')
        self.assertEqual(self.link(preview+'gone/',extra=[preview])[3],'missing target')
    def test_other_sites_are_external(self):
        for href in('https://hspitz.github.io/other-project/','https://hspitz.github.io/','https://hspitz.github.io/robotics-learning-wiki-2/','https://hspitz.github.io/robotics-learning-wiki/../other/',
                    'https://hspitz.github.io:8443/robotics-learning-wiki/','https://api.vex.com/v5/home/cpp/','https://other.workers.dev/guide/','//example.org/guide/'):
            for site_url in(PAGES,ROOTED):self.assertEqual(self.link(href,site_url),('external',href))
        for href in('mailto:a@example.org','tel:123','javascript:void(0)'):self.assertEqual(self.link(href),('other-scheme',href))
        self.assertEqual(self.link('data:text/plain;base64,AAAA'),('other-scheme','data:text/plain;base64,...'))
        self.assertEqual(self.link('http://[bad/')[3],'invalid URL')
    def test_root_absolute_prefix(self):
        self.assertEqual(self.link('/robotics-learning-wiki/guide/'),('page','/guide/','','ok'))
        for bad in('/guide/','/robotics-learning-wiki-2/guide/','../../../guide/'):self.assertIn('outside the site prefix',self.link(bad)[3],bad)
        self.assertEqual(self.link('/guide/',ROOTED),('page','/guide/','','ok'));self.assertEqual(self.link('/robotics-learning-wiki/guide/',ROOTED)[3],'missing target')
    def test_displayed_code_is_not_a_link(self):
        self.html('guide/index.html','<pre><code>&lt;a href="gone/"&gt;</code></pre><!-- <a href="gone/">x</a> --><h2 id="setup">S</h2>','../')
        self.assertEqual(self.scan()['link-errors.csv'],[])
    def preview(self,**kw):return html.escape(json.dumps({'url':'../guide/','prerequisites':[],'next':[],'related':[],**kw}))
    def test_roadmap_previews(self):
        def card(data):self.html('map/index.html',f'<div class="rlw-node" id="roadmap-p1"><a class="rlw-node-link" href="../guide/" data-rlw-preview="{data}">P1</a></div>','../')
        card(self.preview(next=[{'name':'x','url':'../guide/other/'}],related=[{'name':'h','url':'../'}]));self.html('guide/other/index.html','','../../')
        r=self.scan();self.assertEqual(r['link-errors.csv'],[])
        self.assertEqual({(x['kind'],x['destination'],x['referring_anchor'],x['origin']) for x in r['backlinks.csv'] if x['referring_page']=='/map/'},
            {('roadmap-card','/guide/','roadmap-p1','generated'),('roadmap-preview-open','/guide/','roadmap-p1','generated'),('roadmap-preview-next','/guide/other/','roadmap-p1','generated'),('roadmap-preview-related','/','roadmap-p1','generated')})
        card(self.preview(prerequisites=[{'name':'x','url':'../gone/'}]));e=self.scan()['link-errors.csv']
        self.assertEqual([(x['kind'],x['link'],x['problem']) for x in e],[('roadmap-preview-prerequisites','../gone/','missing target')])
        for bad in('{oops',html.escape('{"next":[]}')):
            card(bad);self.assertIn('unreadable roadmap preview data',self.scan()['link-errors.csv'][0]['problem'])
    def test_content_and_navigation_are_separate(self):
        nav='<a href="{up}guide/">Guide</a><a href="#top-title">T</a><a href="https://example.org/">E</a>'
        self.html('index.html','<a href="guide/">1</a><a href="guide/">2</a><a href="guide/index.html">3</a><h2 id="z">Z<a class="headerlink" href="#z">¶</a></h2><a href="#__codelineno-0-1" id="__codelineno-0-1"></a>','',nav)
        self.html('guide/index.html','','../',nav);r=self.scan()
        rows=[x for x in r['backlinks.csv'] if x['destination']=='/guide/']
        self.assertEqual([(x['referring_page'],x['link'],x['occurrences']) for x in rows],[('/','guide/',2),('/','guide/index.html',1)])
        self.assertEqual({x['kind'] for x in r['backlinks.csv']},{'content'})
        menu=[x for x in r['site-links.csv'] if x['kind']=='navigation'];self.assertEqual([(x['destination'],x['referring_pages'],x['occurrences']) for x in menu],[('/guide/',2,2)])
        self.assertEqual({x['kind'] for x in r['site-links.csv']},{'navigation','page-contents','heading-permalink','code-line','metadata'})
        self.assertEqual([(x['url'],x['referring_pages']) for x in r['external-links.csv']],[('https://example.org/',2)])
        self.assertEqual(r['summary']['local_references_checked'],3+1+1+2+2+2)
    def test_markdown_source_lines(self):
        self.write('docs/index.md','# T\n\n[Guide](guide.md) and [again](guide.md#setup)\n\n```md\n[code](guide.md)\n```\n\n`[inline](guide.md)`\n\n<!-- generated:roadmap:start -->\n<a href="guide.md">G</a>\n<!-- generated:roadmap:end -->\n\n[site]: '+PAGES+'guide/\n')
        self.write('docs/guide.md','[Home](index.md)\n')
        self.html('index.html',f'<a href="guide/">1</a><a href="guide/#setup">2</a><a href="{PAGES}guide/">3</a><a href="guide/#term-x">4</a>','')
        r=self.scan();got={x['link']:(x['referring_source'],x['source_lines'],x['origin'],x['destination_source']) for x in r['backlinks.csv']}
        self.assertEqual(got['guide/'],('docs/index.md','3 12 15','authored/generated','docs/guide.md'))
        self.assertEqual(got['guide/#setup'][1:3],('3','authored'));self.assertEqual(got['guide/#term-x'][1:3],('',''),'unmatched links claim no line')
    def test_report_is_deterministic(self):
        self.html('guide/other/index.html','<a href="../">x</a><a href="../../">y</a><a href="https://example.org/b">z</a><a href="https://example.org/a">z</a>','../../')
        out=[]
        for i in range(2):check.write_report(self.scan(),self.root/f'r{i}');out.append({p.name:p.read_bytes() for p in(self.root/f'r{i}').iterdir()})
        self.assertEqual(out[0],out[1]);self.assertEqual(set(out[0]),{*check.FIELDS,'link-index.json','SUMMARY.md'})
        rows=list(csv.DictReader(io.StringIO(out[0]['backlinks.csv'].decode())));self.assertEqual(rows,sorted(rows,key=lambda r:(r['destination'],r['fragment'])))
        self.assertEqual(json.loads(out[0]['link-index.json'])['summary']['rows']['backlinks.csv'],len(rows));self.assertNotIn(str(self.root).encode(),b''.join(out[0].values()))
    def run_main(self,*args):
        self.write('zensical.toml',f'[project]\nsite_url = "{PAGES}"\n');buf=io.StringIO()
        with contextlib.redirect_stdout(buf),contextlib.redirect_stderr(buf):
            try:code=check.main(['check_site.py',str(self.site),*map(str,args)],self.root)
            except SystemExit as e:code=e.code
        return code,buf.getvalue()
    def test_exit_codes_and_failure_report(self):
        self.write('docs/index.md','Start\n\n[Guide](guide/index.md)\n');self.write('docs/guide/index.md','# G\n');rep=self.root/'report'
        code,out=self.run_main();self.assertEqual(code,0);self.assertRegex(out,r'^Checked 2 pages, \d+ local references; 0 problem\(s\)\.\n$');self.assertFalse(rep.exists())
        good=(self.site/'index.html').read_text()
        # Break one page link and one anchor on purpose: both must be reported with the page they are on.
        self.write('docs/index.md','Start\n\n[Guide](gone.md)\n\n[Setup](guide/index.md#gone)\n')
        (self.site/'index.html').write_text(good.replace('href="guide/"','href="gone/"').replace('</article>','<a href="guide/#gone">x</a></article>'))
        code,out=self.run_main('--report-dir',rep);self.assertEqual(code,1);self.assertIn('2 problem(s)',out);self.assertIn('/: missing target: gone/ (docs/index.md:3)',out);self.assertIn('/: missing anchor: guide/#gone (docs/index.md:5)',out)
        errors=list(csv.DictReader(io.StringIO((rep/'link-errors.csv').read_text())));self.assertEqual([(e['referring_page'],e['referring_source'],e['source_lines'],e['link'],e['problem']) for e in errors],
            [('/','docs/index.md','3','gone/','missing target'),('/','docs/index.md','5','guide/#gone','missing anchor')])
        self.assertIn('**Problems: 2**',(rep/'SUMMARY.md').read_text())
        (self.site/'index.html').write_text(good);self.assertEqual(self.run_main('--report-dir',rep)[0],0);self.assertEqual(len((rep/'link-errors.csv').read_text().splitlines()),1)
        self.assertEqual(self.run_main('--report-dir',self.site/'report')[0],2,'a report inside the site would be published')
        self.assertEqual(self.run_main('--base-url','not-a-url')[0],2)
    def test_empty_site_fails(self):
        r=subprocess.run([sys.executable,str(ROOT/'scripts/check_site.py'),str(self.root/'nothing')],capture_output=True,text=True);self.assertEqual(r.returncode,1);self.assertIn('Build the site first',r.stdout)
    def test_known_bases_match_the_project(self):
        self.assertEqual(tomllib.loads((ROOT/'zensical.toml').read_text())['project']['site_url'],check.WIKI_BASES[0])
        name=re.search(r'"name": "([^"]+)"',(ROOT/'wrangler.jsonc').read_text())[1];self.assertTrue(check.WIKI_BASES[1].startswith(f'https://{name}.'))
    def test_external_audit_is_never_conclusive_about_blocked_sites(self):
        def fail(e):
            def opener(*a,**k):raise e
            return opener
        for code,want in((404,'broken'),(410,'broken'),(403,'inconclusive'),(429,'inconclusive'),(503,'inconclusive')):
            self.assertTrue(audit.status('https://x.test/',fail(HTTPError('https://x.test/',code,'',{},None))).startswith(want),code)
        for e in(URLError('blocked'),TimeoutError()):self.assertTrue(audit.status('https://x.test/',fail(e)).startswith('inconclusive'))
if __name__=='__main__':unittest.main()
