import importlib.util, json, unittest, tomllib
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('sync',ROOT/'scripts/sync.py'); sync=importlib.util.module_from_spec(spec);spec.loader.exec_module(sync)
class Links(HTMLParser):
    def __init__(self):super().__init__();self.nodes=[];self.hrefs=[];self.previews=[]
    def handle_starttag(self,tag,attrs):
        d=dict(attrs)
        if 'data-id' in d:self.nodes.append(d['data-id'])
        if tag=='a' and 'href' in d:self.hrefs.append(d['href'])
        if 'data-rlw-preview' in d:self.previews.append(json.loads(d['data-rlw-preview']))
class ProjectTests(unittest.TestCase):
    def setUp(self):self.data=json.loads(sync.DATA.read_text());self.by=sync.validate(self.data)
    def test_graph(self):
        self.assertEqual(len(self.by),len(self.data['nodes']));self.assertTrue(self.data['core'])
        for n in self.data['nodes']:self.assertTrue((sync.DOCS/n['page']).is_file())
    def test_roadmap_links(self):
        p=Links();p.feed((sync.DOCS/'programming/roadmap.md').read_text())
        self.assertCountEqual(p.nodes,self.by.keys());self.assertEqual(len(p.previews),len(self.by))
        # Raw-HTML hrefs are rewritten by Zensical like Markdown links, so they must be source-relative .md paths.
        topic_hrefs=[h for h in p.hrefs if h.startswith('topics/')]
        self.assertGreaterEqual(len(topic_hrefs),len(self.by))
        for href in topic_hrefs:self.assertTrue((sync.DOCS/'programming'/href).is_file(),href)
        self.assertFalse([h for h in p.hrefs if h.startswith('../topics/')],'output-relative hrefs would be rewritten wrongly')
        # Preview JSON is not rewritten, so its URLs are output-relative to /programming/roadmap/.
        for pv in p.previews:
            for u in [pv['url']]+[x['url'] for k in('prerequisites','next','related') for x in pv[k]]:
                self.assertTrue((sync.DOCS/'programming/topics'/(u.rstrip('/').rsplit('/',1)[-1]+'.md')).is_file(),u)
    def test_navigation(self):
        cfg=tomllib.loads(sync.CONFIG.read_text())
        def walk(items):
            for entry in items:
                for val in entry.values():
                    if isinstance(val,list):walk(val)
                    else:self.assertTrue((sync.DOCS/val).is_file(),val)
        walk(cfg['project']['nav'])
    def test_registered_assets_exist(self):
        cfg=tomllib.loads(sync.CONFIG.read_text())['project']
        for path in cfg.get('extra_css',[])+cfg.get('extra_javascript',[]):self.assertTrue((sync.DOCS/path).is_file(),path)
        self.assertIn('assets/javascripts/search-close.js',cfg['extra_javascript'])
    def test_p1_lesson_references(self):
        # Every term popup must point at a glossary definition on the same page (single definition source),
        # and every widget used by the page must be registered by a local script.
        import re, shutil, subprocess
        text=(sync.DOCS/'programming/topics/p1.md').read_text()
        terms=set(re.findall(r'data-term="([a-z-]+)"',text))
        ids=set(re.findall(r'<dd id="term-([a-z-]+)"',text))
        self.assertTrue(terms) ; self.assertLessEqual(terms,ids)
        for href in re.findall(r'class="rlw-term"[^>]*href="#([^"]+)"',text):self.assertIn(href.removeprefix('term-'),ids)
        js=''.join(p.read_text() for p in (sync.DOCS/'assets/javascripts').glob('*.js'))
        for w in set(re.findall(r'data-widget="([a-z-]+)"',text)):self.assertIn("'%s'"%w,js,w)
        self.assertEqual(self.by['P1']['status'],'draft')
    @unittest.skipUnless(__import__('shutil').which('node'),'node not installed')
    def test_lesson_widget_logic(self):
        import subprocess
        r=subprocess.run(['node',str(ROOT/'tests/js/lesson_widgets.test.js')],capture_output=True,text=True)
        self.assertEqual(r.returncode,0,r.stdout+r.stderr)
    def test_edit_preservation(self):
        old='pre\n'+sync.START+'\nold\n'+sync.END+'\nstudent-facing prose\n'
        self.assertEqual(sync.replace_block(old,sync.START,sync.END,'new'),'pre\n'+sync.START+'\nnew\n'+sync.END+'\nstudent-facing prose\n')
if __name__=='__main__':unittest.main()
