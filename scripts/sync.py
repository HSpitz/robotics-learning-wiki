"""Validate roadmap data and sync generated article blocks, roadmap and navigation.
Only the marked generated blocks of articles are replaced. Never deletes pages.
Run from any directory with Python 3.11+; no third-party dependencies.
"""
import argparse, html, json, re, sys, tomllib
from pathlib import Path
from collections import Counter
ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
DATA = DOCS / 'assets/data/roadmap.json'
CONFIG = ROOT / 'zensical.toml'
START = '<!-- generated:roadmap:start -->'
END = '<!-- generated:roadmap:end -->'
NAV_START = '# generated:nav:start'
NAV_END = '# generated:nav:end'

def validate(d):
    ns=d['nodes']; ids=[n['id'] for n in ns]; lookup={n['id']:n for n in ns}
    assert len(ids)==len(set(ids)), 'Duplicate IDs'
    pages=[n['page'] for n in ns]
    assert len(pages)==len(set(pages)), 'Duplicate pages'
    for n in ns:
        assert re.fullmatch(r'[A-Z][0-9]+',n['id']), n['id']
        assert re.fullmatch(r'programming/topics/[a-z0-9-]+\.md',n['page']), n['page']
        assert n['status'] in ('outline','draft','published'), n['id']
        for key in ('prerequisites','related'):
            assert all(i in lookup and i!=n['id'] for i in n[key]), (n['id'],key)
            assert len(n[key])==len(set(n[key])), (n['id'],key,'duplicate')
    core=d['core']; assert len(set(core))==len(core)
    for i,n in enumerate(core):
        assert n in lookup
        assert set(lookup[n]['prerequisites']) <= set(core[:i]), ('Beginner order',n)
    sections=d['sections']; assert len({s['id'] for s in sections})==len(sections)
    placed=core+[n for s in sections for row in s['rows'] for n in row]
    assert Counter(placed)==Counter(ids), 'Every node must be placed exactly once'
    for s in sections:
        assert re.fullmatch(r'[a-z0-9-]+',s['id'])
        assert all(1<=len(row)<=2 for row in s['rows']), 'Use one or two nodes per row'
    seen=set(); active=set()
    def visit(i):
        assert i not in active, ('Cycle',i)
        if i in seen:return
        active.add(i)
        for j in lookup[i]['prerequisites']:visit(j)
        active.remove(i);seen.add(i)
    for i in ids:visit(i)
    return lookup

def replace_block(old, start, end, new):
    assert old.count(start)==1 and old.count(end)==1, f'Missing or repeated marker: {start}'
    before,rest=old.split(start,1); _,after=rest.split(end,1)
    return before+start+'\n'+new.rstrip()+'\n'+end+after

def esc(x):return html.escape(str(x),quote=True)
def title(n):return n['name']+': '+n['description'][0].upper()+n['description'][1:]
def url(n):return '../topics/'+Path(n['page']).stem+'/'
def src_href(n):return 'topics/'+Path(n['page']).name  # source-relative .md: Zensical rewrites raw-HTML hrefs like Markdown links
def mdlink(n):return f"[{n['name']}]({Path(n['page']).name})"
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true',help='Fail if generated files differ; do not write');args=parser.parse_args()
    d=json.loads(DATA.read_text(encoding='utf-8')); by=validate(d); core=d['core']; nodes=d['nodes']; changes=[]
    def write(p,content):
        if not p.exists() or p.read_text(encoding='utf-8')!=content:
            changes.append(str(p.relative_to(ROOT)))
            if not args.check:p.parent.mkdir(parents=True,exist_ok=True);p.write_text(content,encoding='utf-8')
    def next_ids(id):return [n['id'] for n in nodes if id in n['prerequisites']]
    def itemlinks(ids):return ' · '.join(mdlink(by[i]) for i in ids) if ids else 'None — start here.'
    for n in nodes:
        p=DOCS/n['page']; id=n['id']; label=title(n)
        info=f'# {label}\n\n{n["description"].capitalize()}.\n\n'
        if n['status']=='outline':info+='> **Under development:** This page currently contains the planned learning topics, not a completed lesson.\n\n'
        elif n['status']=='draft':info+='> **Draft lesson:** Content is being reviewed.\n\n'
        info+=f'**Level:** {n["level"]}'+(' · Recommended beginner path' if id in core else '')+'\n\n'
        info+='## '+('Planned topics' if n['status']=='outline' else 'Topics covered')+'\n\n'+''.join('- '+t+'\n' for t in n['topics'])+'\n'
        info+='## Before you start\n\n'+itemlinks(n['prerequisites'])+'\n\n'
        if id in core and core.index(id)+1<len(core):info+='**Next on the beginner path:** '+mdlink(by[core[core.index(id)+1]])+'\n\n'
        ni=next_ids(id); info+='## Continue learning\n\n'+(itemlinks(ni) if ni else 'Explore another related topic.')+'\n\n'
        if n['related']:info+='**Related topics:** '+itemlinks(n['related'])+'\n\n'
        info+='[Return to the roadmap](../roadmap.md)'
        old=p.read_text(encoding='utf-8') if p.exists() else START+'\n'+END+'\n\n<!-- Write lesson content below this line. Do not edit the generated block. -->\n'
        write(p,replace_block(old,START,END,info))
    def link(id):return f'<a href="{esc(src_href(by[id]))}" data-node="{id}">{esc(by[id]["name"])}</a>'
    def card(id, step=None):
        n=by[id]; req=n['prerequisites']; label=' · '.join([n['level'],f'Beginner step {step}' if step else 'Optional path'])
        preview={'title':title(n),'description':n['description'],'label':label,'topics':n['topics'],'status':n['status'],'url':url(n),'prerequisites':[{'name':by[x]['name'],'url':url(by[x])} for x in req],'related':[{'name':by[x]['name'],'url':url(by[x])} for x in n['related']], 'next':[{'name':by[x]['name'],'url':url(by[x])} for x in next_ids(id)]}
        payload=esc(json.dumps(preview,ensure_ascii=False,separators=(',',':')))
        markup=f'<div class="rlw-node{" rlw-core" if step else ""}" data-id="{id}" data-prereqs="{esc(" ".join(req))}"><a class="rlw-node-link" href="{esc(src_href(n))}" data-rlw-preview="{payload}">'
        if step:markup+=f'<span class="rlw-step">{step:02}</span>'
        markup+=f'<span><strong>{esc(n["name"])}</strong><small>{esc(n["description"])}</small></span><span class="rlw-arrow" aria-hidden="true">›</span></a>'
        if req and not step:markup+='<div class="rlw-req">Recommended first: '+', '.join(link(x) for x in req)+'</div>'
        return markup+'</div>'
    def graph(rows,beginner=False):
        chunks=['<div class="rlw-graph'+(' rlw-beginner' if beginner else '')+'" data-graph="'+('core' if beginner else 'branch')+'">','<svg class="rlw-edges" aria-hidden="true"></svg>']
        for i,row in enumerate(rows):chunks.append('<div class="rlw-row'+(' rlw-single' if len(row)==1 else '')+'">'+''.join(card(id,i+1 if beginner else None) for id in row)+'</div>')
        chunks.append('</div>');return '\n'.join(chunks)
    roadmap=['# VEX V5 C++ Roadmap','Learn to program a competition robot, from your first line of C++ to advanced motion control.','> **Development preview:** All topics are visible; most articles are outlines. Nothing is locked.','**Start here:** follow the recommended beginner sequence. Explore any other skills when you need them.','<div class="rlw-legend"><span class="rlw-key rlw-key-core"></span> Beginner path <span class="rlw-key"></span> Optional skill · Lines show local recommended progression; linked prerequisites connect other sections.</div>','## Beginner path',graph([[i] for i in core],True),'## Explore other skills','These sections group related capabilities. Only the connecting lines and recommended prerequisites indicate learning relationships. Independent skills can be learned in any order.']
    for s in d['sections']:roadmap.extend(['### '+s['title'],s['description'],graph(s['rows'])])
    roadmap.append('<dialog id="rlw-preview" class="rlw-dialog" aria-labelledby="rlw-preview-title"><div id="rlw-preview-body"></div></dialog>')
    write(DOCS/'programming/roadmap.md','\n\n'.join(roadmap)+'\n')
    # Explicit nav generated from same data, no third-party TOML dependency.
    def q(s):return json.dumps(s,ensure_ascii=False)
    def table(name,val):return '{ '+q(name)+' = '+val+' }'
    def seq(items):return '[ '+', '.join(items)+' ]'
    def navlink(name,path):return table(name,q(path))
    prog=[navlink('Roadmap','programming/roadmap.md'),navlink('Programming overview','programming/index.md')]
    for g in dict.fromkeys(n['group'] for n in nodes):
        prog.append(table(g,seq([navlink(n['name'],n['page']) for n in nodes if n['group']==g])))
    items=[navlink('Home','index.md'),navlink('Start Here','start-here/index.md'),table('Programming',seq(prog))]
    for name,folder in [('Mechanical & Design','mechanical'),('Electronics','electronics'),('Strategy','strategy'),('Testing & Engineering','engineering'),('Competition & Team Operations','competition')]:items.append(navlink(name,folder+'/index.md'))
    items.append(table('Reference',seq([navlink('Overview','reference/index.md'),navlink('Robotics Mathematics','reference/math.md'),navlink('C++ & VEX Commands','reference/cpp.md'),navlink('Troubleshooting','reference/troubleshooting.md'),navlink('Legacy Sensors','reference/legacy-sensors.md')])))
    nav='nav = [\n'+''.join('  '+item+',\n' for item in items)+']'
    cfg=replace_block(CONFIG.read_text(encoding='utf-8'),NAV_START,NAV_END,nav); tomllib.loads(cfg);write(CONFIG,cfg)
    print(f'Validated {len(nodes)} nodes, {len(core)} beginner steps, {len(d["sections"])} sections; no cycles.')
    if changes:print(('Out of sync: ' if args.check else 'Updated: ')+', '.join(changes))
    if args.check and changes:sys.exit(1)
if __name__=='__main__':main()
