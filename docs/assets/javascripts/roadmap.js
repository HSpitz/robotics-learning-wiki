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
    const close=element('button','Close','rlw-close'); close.type='button';close.addEventListener('click',()=>dialog.close());body.append(close);
    body.append(element('p',p.label));const h=element('h2',p.title); h.id='rlw-preview-title';body.append(h);
    if(p.status==='outline')body.append(element('p','Under development — planned topics only.'));
    if(p.status==='draft')body.append(element('p','Draft lesson — currently being reviewed.'));
    body.append(element('h3','What you’ll learn'));const ul=element('ul');p.topics.forEach(t=>ul.append(element('li',t)));body.append(ul);
    for(const [label,links] of [['Recommended first',p.prerequisites],['Possible next skills',p.next],['Related skills',p.related]]) {
      if(!links.length)continue;body.append(element('h3',label));const list=element('ul');links.forEach(x=>{const li=element('li'),a=element('a',x.name);a.href=x.url;li.append(a);list.append(li);});body.append(list);
    }
    const open=element('a','Open article','rlw-open');open.href=anchor.href;body.append(open);
    dialog.addEventListener('close',()=>anchor.focus(),{once:true});dialog.showModal();close.focus();return true;
  }
  document.addEventListener('click',e=>{ const a=e.target.closest?.('a[data-rlw-preview]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;if(showPreview(a))e.preventDefault(); });
  function init(){ const graphs=document.querySelectorAll('.rlw-graph');if(!graphs.length)return; graphs.forEach(g=>draw(g)); if('ResizeObserver' in window) { const observer=new ResizeObserver(entries=>entries.forEach(e=>draw(e.target))); graphs.forEach(g=>observer.observe(g)); } }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
