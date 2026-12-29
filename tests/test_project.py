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
    def test_first_competition_route(self):
        # Approved in issues #11 and #15: eight recommended lessons, motors before variables; every other node stays available exactly once as an optional skill.
        core=self.data['core'];self.assertEqual(core,['P1','R1','P2','A1','A3','R2','R3','R4'])
        placed=[i for s in self.data['sections'] for row in s['rows'] for i in row]
        self.assertEqual((len(self.by),len(placed),len(set(placed))),(64,56,56));self.assertFalse(set(core)&set(placed))
        want={'P1':[],'R1':['P1'],'P2':['R1'],'A1':['R1','P2'],'A3':['A1','R1'],'R2':['R1'],'R3':['R1','R2'],'R4':['A1','R2','R3'],'P5':['P1','P2'],'D2':['D1','R1'],'D3':['D1','P2'],'T1':['P5'],'R5':['R2'],'R6':['A1','P4']}
        self.assertEqual({i:self.by[i]['prerequisites'] for i in want},want)
        self.assertEqual([i for i in self.by if 'R6' in self.by[i]['related']],['M6'])  # slew rate is an autonomous skill, not a driving one
        rows={s['id']:s['rows'] for s in self.data['sections']}
        self.assertEqual(rows['foundations'],[['P3','P5'],['P4','P6']]);self.assertEqual(rows['driver'],[['R5','R7']]);self.assertEqual(rows['auton'],[['A2','R6'],['A4'],['A5','A6'],['A7']]);self.assertEqual(rows['debug'],[['D1'],['D2','D3']])
        self.assertEqual([i for i in self.by if self.by[i]['status']!='outline'],['P1'])
        text=(sync.DOCS/'programming/roadmap.md').read_text()
        self.assertEqual(text.count('Recommended step '),8);self.assertEqual(text.count('Optional path'),56);self.assertIn('id="autonomous-extensions"',text)
        for i,n in self.by.items():
            if n['status']=='outline':self.assertIn('Recommended beginner path' if i in core else 'Optional path',(sync.DOCS/n['page']).read_text(),i)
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
        self.assertEqual(self.by['P1']['status'],'published')
    def test_lesson_and_outline_headers(self):
        p1=self.by['P1'];head=sync.lesson_header(p1)
        self.assertIn('\n# First Robot Program\n',head);self.assertIn('../roadmap.md#roadmap-p1',head)
        self.assertIn('<li>Start Programming</li><li aria-current="page">First Robot Program</li>',head)
        for gone in('Level:','Topics covered','Before you start','Continue learning','Recommended beginner path'):self.assertNotIn(gone,head)
        self.assertNotIn('Draft',head);self.assertIn('Draft, under review',sync.lesson_header({**p1,'status':'draft'}))
        for n in self.data['nodes']:
            text=(sync.DOCS/n['page']).read_text()
            if n['status']=='outline':
                for kept in('Under development','**Level:**','## Planned topics','## Before you start','## Continue learning'):self.assertIn(kept,text,n['id'])
                self.assertFalse(text.startswith('---'),n['id'])
            else:self.assertTrue(text.startswith(sync.LESSON_FRONT));self.assertIn(sync.lesson_header(n),text)
    def test_front_matter_is_idempotent(self):
        once=sync.set_front('body',True)
        self.assertEqual(sync.set_front(once,True),once);self.assertEqual(sync.set_front(once,False),'body')
        with self.assertRaises(AssertionError):sync.set_front('---\ntitle: x\n---\n',True)
    def test_sync_is_stable(self):
        import subprocess, sys
        for _ in range(2):
            r=subprocess.run([sys.executable,str(ROOT/'scripts/sync.py'),'--check'],capture_output=True,text=True)
            self.assertEqual(r.returncode,0,r.stdout+r.stderr)
    def test_roadmap_anchors(self):
        import re
        ids=re.findall(r' id="(roadmap-[^"]+)" data-id="([^"]+)"',(sync.DOCS/'programming/roadmap.md').read_text())
        self.assertCountEqual(ids,[('roadmap-'+i.lower(),i) for i in self.by])
    def test_palettes(self):
        pal=tomllib.loads(sync.CONFIG.read_text())['project']['theme']['palette']
        # The theme saves the index and clamps it to the list: light must stay first and dark last.
        self.assertEqual([(p['scheme'],p['accent']) for p in pal],[('default','blue'),('slate','light blue')])
    def test_token_contrast(self):
        """WCAG 2.2 AA contrast of the shared colour tokens for every palette (text 4.5:1, essential graphics 3:1)."""
        import re
        css=(sync.DOCS/'assets/stylesheets/wiki.css').read_text()
        def tokens(sel):
            body=css.split('\n'+sel+' {',1)[1].split('}',1)[0]
            return dict(re.findall(r'--rlw-([a-z-]+):(#[0-9a-f]{6})',body))
        light=tokens('body');dark={**light,**tokens('body[data-md-color-scheme="slate"]')}
        self.assertNotIn('graphite"',css)
        def lum(c):
            v=[int(c[i:i+2],16)/255 for i in(1,3,5)];v=[x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in v]
            return .2126*v[0]+.7152*v[1]+.0722*v[2]
        def ratio(x,y):hi,lo=sorted((lum(x),lum(y)),reverse=True);return(hi+.05)/(lo+.05)
        base=('page','surface','card')
        text=[(t,g) for t in('title','heading','subheading','ink','muted','link','green','ok','bad','accent') for g in base]
        text+=[(t,'surface') for t in light if t.startswith('code-')]+[('code-function','page'),('code-function','active')]+[(t,'page') for t in light if t.startswith('code-')]+[(t,'active') for t in('code-keyword','code-comment')]
        text+=[('ink',g) for g in('active','plan','done','green-bg')]+[('muted','plan'),('muted','green-bg'),('green','green-bg'),('on-link','link'),('active-edge','active')]
        graphic=[(t,g) for t in('edge','link','ok','bad','accent') for g in base]+[('active-edge','page'),('link','plan'),('bad','plan'),('ok','plan')]
        for name,p in(('light',light),('dark',dark)):
            for pairs,need in((text,4.5),(graphic,3)):
                for fg,bg in pairs:
                    with self.subTest(palette=name,fg=fg,bg=bg):self.assertGreaterEqual(ratio(p[fg],p[bg]),need,round(ratio(p[fg],p[bg]),2))
        self.assertEqual(tuple(dark[k] for k in('page','surface','title','heading','ink','muted','link')),('#181818','#252525','#dedede','#d0d0d0','#c3c3c3','#a6a6a6','#8ebcf5'))
    def test_p1_generated_project(self):
        """The full project is the owner's VEXcode export, unchanged; the focused and filled views are derived from it."""
        import hashlib, re
        text=(sync.DOCS/'programming/topics/p1.md').read_text();views=text[text.index('data-widget="code-views"'):]
        full,empty,filled=re.findall(r'```cpp[^\n]*\n(.*?)\n```',views,re.S)[:3]
        self.assertEqual(hashlib.sha256(full.encode()).hexdigest(),'22db9a4c9671390df6faef104331001919a7b5f581be541566af4b8530ca0c9e')
        self.assertTrue(full.endswith(empty));self.assertTrue(empty.startswith('int main() {'))
        program='Motor1.spin(forward, 20, percent);\nwait(2, seconds);\nMotor1.stop();'
        self.assertEqual(filled,empty.replace('code\n  \n','code\n'+''.join('  '+l+'\n' for l in program.split('\n'))))
        first,last=map(int,re.search(r'hl_lines="(\d+)-(\d+)"',views).groups())
        self.assertEqual('\n'.join(full.split('\n')[first-1:last]),empty)
        self.assertGreaterEqual(text.count(program),2)
        # The excerpts keep the project's line numbers, and exactly the added lines are highlighted and labelled.
        self.assertEqual(re.findall(r'--rlw-line-start:(\d+)',views),[str(first-1)]*2)
        a,b=map(int,re.findall(r'hl_lines="(\d+)-(\d+)"',views)[1])
        self.assertEqual([l.strip() for l in filled.split('\n')[a-1:b]],program.split('\n'))
        self.assertIn(f'Added instructions: lines {first-1+a} to {first-1+b}</p>',views)
        self.assertNotRegex(re.sub(r'<svg.*?</svg>','',text,flags=re.S),r'\b25\b')
    def test_p1_structure(self):
        import re
        text=(sync.DOCS/'programming/topics/p1.md').read_text()
        self.assertEqual(re.findall(r'^## (.+)$',text,re.M),["What you'll learn",'Your first robot program','Motor Program Explorer','Understanding the code','From writing code to running a robot','Find and fix mistakes','Write your own program','Check your understanding','Quick reference',"What's next?"])
        terms=re.findall(r'<dt>([^<]+)</dt>',text[text.index('rlw-glossary'):])
        self.assertEqual(len(terms),15);self.assertEqual(terms,sorted(terms,key=str.lower))
        # Every choice question has one right answer and an explanation for every option.
        blocks=re.findall(r'<ol class="rlw-q-options"[^>]*>.*?</ol>',text,re.S);self.assertEqual(len(blocks),text.count('rlw-q-options'))
        for block in blocks:
            self.assertEqual(block.count('data-correct'),1);self.assertEqual(block.count('<li'),block.count('rlw-fb'))
        # A wrong option gives a clue first and keeps its stronger help apart; it never names the right option.
        for item in re.findall(r'<li( data-correct)?>(.*?)</li>',''.join(blocks),re.S):
            self.assertEqual('rlw-more' in item[1],not item[0],item[1])
            if not item[0]:
                self.assertNotRegex(item[1].split('rlw-fb',1)[1],r'(?i)other way around|correct answer|answer is|option [abc]')
                self.assertIn('?',item[1].split('rlw-more')[0].split('rlw-fb')[1],item[1])
        # Anchors shared from the first preview still resolve.
        for old in('topics-covered','make-a-motor-move-with-code','read-your-first-instructions'):self.assertIn(f'id="{old}"',text)
    @unittest.skipUnless(__import__('shutil').which('node'),'node not installed')
    def test_lesson_widget_logic(self):
        import subprocess
        r=subprocess.run(['node',str(ROOT/'tests/js/lesson_widgets.test.js')],capture_output=True,text=True)
        self.assertEqual(r.returncode,0,r.stdout+r.stderr)
    def test_edit_preservation(self):
        old='pre\n'+sync.START+'\nold\n'+sync.END+'\nstudent-facing prose\n'
        self.assertEqual(sync.replace_block(old,sync.START,sync.END,'new'),'pre\n'+sync.START+'\nnew\n'+sync.END+'\nstudent-facing prose\n')
if __name__=='__main__':unittest.main()
