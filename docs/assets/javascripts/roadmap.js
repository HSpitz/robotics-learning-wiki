/* Local roadmap edges and accessible click-to-preview. Links work without JS. */
(() => {
  'use strict';
  const svgNS = 'http://www.w3.org/2000/svg';
  function draw(graph) {
    const svg=graph.querySelector('.rlw-edges'); if(!svg) return;
    svg.replaceChildren();
    const nodes=[...graph.querySelectorAll('.rlw-node')];
    const ids=new Map(nodes.map(n=>[n.dataset.id,n]));
    const bounds=graph.getBoundingClientRect();
    function connect(from,to) {
      const a=from.getBoundingClientRect(), b=to.getBoundingClientRect();
      // Cross-section and non-forward edges are represented by prerequisite links, not false lines.
      if(b.top<a.bottom) return;
      const x=a.left+a.width/2-bounds.left,y=a.bottom-bounds.top;
      const x2=b.left+b.width/2-bounds.left,y2=b.top-bounds.top;
      const mid=(y+y2)/2;
      const path=document.createElementNS(svgNS,'path');
      path.setAttribute('d',`M ${x} ${y} V ${mid} H ${x2} V ${y2}`); svg.append(path);
    }
    if(graph.dataset.graph==='core') nodes.slice(1).forEach((n,i)=>connect(nodes[i],n));
    else nodes.forEach(n=>n.dataset.prereqs.split(' ').filter(Boolean).forEach(id=>{ if(ids.has(id)) connect(ids.get(id),n); }));
  }
  function element(tag,text,cls) { const el=document.createElement(tag); if(text) el.textContent=text; if(cls) el.className=cls; return el; }
  function showPreview(anchor) {
    const dialog=document.getElementById('rlw-preview'); if(!dialog||typeof dialog.showModal!=='function') return false;
    const p=JSON.parse(anchor.dataset.rlwPreview); const body=document.getElementById('rlw-preview-body'); body.replaceChildren();
    // Three regions: fixed top bar (Close), independently scrolling content, fixed bottom bar (Open article).
    const top=element('div',null,'rlw-pv-top'); top.append(element('span',p.label,'rlw-pv-label'));
    const close=element('button',null,'rlw-close'); close.type='button'; close.append(element('span','×','rlw-close-x'),'Close'); close.firstChild.setAttribute('aria-hidden','true');
    close.addEventListener('click',()=>dialog.close()); top.append(close);
    const content=element('div',null,'rlw-pv-content'); content.tabIndex=0; content.setAttribute('role','region'); content.setAttribute('aria-labelledby','rlw-preview-title');
    const h=element('h2',p.title); h.id='rlw-preview-title';content.append(h);
    if(p.status==='outline')content.append(element('p','Under development — planned topics only.'));
    if(p.status==='draft')content.append(element('p','Draft lesson — currently being reviewed.'));
    content.append(element('h3','What you’ll learn'));const ul=element('ul');p.topics.forEach(t=>ul.append(element('li',t)));content.append(ul);
    for(const [label,links] of [['Recommended first',p.prerequisites],['Possible next skills',p.next],['Related skills',p.related]]) {
      if(!links.length)continue;content.append(element('h3',label));const list=element('ul');links.forEach(x=>{const li=element('li'),a=element('a',x.name);a.href=x.url;li.append(a);list.append(li);});content.append(list);
    }
    const foot=element('div',null,'rlw-pv-foot'); const open=element('a','Open article','rlw-open');open.href=anchor.href;foot.append(open);
    body.append(top,content,foot);
    dialog.addEventListener('close',()=>anchor.focus(),{once:true});dialog.showModal();content.scrollTop=0;close.focus();return true;
  }
  document.addEventListener('click',e=>{ const a=e.target.closest?.('a[data-rlw-preview]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;if(showPreview(a))e.preventDefault(); });
  function init(){ const graphs=document.querySelectorAll('.rlw-graph');if(!graphs.length)return; graphs.forEach(g=>draw(g)); if('ResizeObserver' in window) { const observer=new ResizeObserver(entries=>entries.forEach(e=>draw(e.target))); graphs.forEach(g=>observer.observe(g)); } }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
