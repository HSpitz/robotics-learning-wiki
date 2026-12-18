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
        if 'data-preview' in d:self.previews.append(json.loads(d['data-preview']))
class ProjectTests(unittest.TestCase):
    def setUp(self):self.data=json.loads(sync.DATA.read_text());self.by=sync.validate(self.data)
    def test_graph(self):
        self.assertEqual(len(self.by),len(self.data['nodes']));self.assertTrue(self.data['core'])
        for n in self.data['nodes']:self.assertTrue((sync.DOCS/n['page']).is_file())
    def test_roadmap_links(self):
        p=Links();p.feed((sync.DOCS/'programming/roadmap.md').read_text())
        self.assertCountEqual(p.nodes,self.by.keys());self.assertEqual(len(p.previews),len(self.by))
        for href in p.hrefs:
            if href.startswith('../topics/'):
                slug=href.rstrip('/').rsplit('/',1)[-1];self.assertTrue((sync.DOCS/'programming/topics'/f'{slug}.md').exists(),href)
    def test_navigation(self):
        cfg=tomllib.loads(sync.CONFIG.read_text())
        def walk(items):
            for entry in items:
                for val in entry.values():
                    if isinstance(val,list):walk(val)
                    else:self.assertTrue((sync.DOCS/val).is_file(),val)
        walk(cfg['project']['nav'])
    def test_edit_preservation(self):
        old='pre\n'+sync.START+'\nold\n'+sync.END+'\nstudent-facing prose\n'
        self.assertEqual(sync.replace_block(old,sync.START,sync.END,'new'),'pre\n'+sync.START+'\nnew\n'+sync.END+'\nstudent-facing prose\n')
if __name__=='__main__':unittest.main()
