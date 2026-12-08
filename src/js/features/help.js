// ---------- Help (歯車 → ヘルプ) ----------
// The pages are static markup (markup/help.html). This builds the grouped table of contents, the search,
// the "try it" buttons (data-run="tool:<name>" or "#<button id>") and the command list.
function openHelp(pageId){
 const dlg=$('help-dialog');
 if(!dlg.open)dlg.showModal();
 if(pageId)showHelpPage(pageId);
}
function showHelpPage(id){
 const content=$('help-content');
 for(const a of content.querySelectorAll('article'))a.hidden=a.id!==id;
 for(const b of document.querySelectorAll('#help-nav button'))b.setAttribute('aria-current',String(b.dataset.page===id));
 content.scrollTop=0;
 try{localStorage.setItem('atelier-help-page',id);}catch{}
}
(function installHelp(){
 const dlg=$('help-dialog'),nav=$('help-nav'),content=$('help-content'),search=$('help-search');
 const articles=[...content.querySelectorAll('article')];
 // table of contents, grouped
 let group=null;
 for(const a of articles){
  if(a.dataset.group!==group){group=a.dataset.group;const h=document.createElement('div');h.className='help-nav-group';h.textContent=group;nav.append(h);}
  const b=document.createElement('button');b.type='button';b.dataset.page=a.id;b.textContent=a.querySelector('h3').textContent;b.onclick=()=>{search.value='';filter();showHelpPage(a.id);};nav.append(b);
 }
 // command list from the command line's own definitions, so it always matches
 const seen=new Set(),rows=commandDefinitions().filter(([cmd,label])=>{if(seen.has(label))return false;seen.add(label);return true;});
 const tbody=$('help-command-table').tBodies[0];
 for(let i=0;i<rows.length;i+=2){const tr=document.createElement('tr');for(const r of rows.slice(i,i+2)){const k=document.createElement('td'),l=document.createElement('td');const c=document.createElement('code');c.textContent=r[0];k.append(c);l.textContent=r[1];tr.append(k,l);}tbody.append(tr);}
 // search: hiragana finds katakana too
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60)).replace(/\s+/g,'');
 function filter(){
  const q=norm(search.value);let first=null,titled=null;
  for(const b of nav.querySelectorAll('button')){const a=$(b.dataset.page);a.dataset.hay??=norm(a.textContent+searchReadings(a.textContent));const hit=!q||a.dataset.hay.includes(q);b.hidden=!hit;if(hit&&!first)first=a.id;if(hit&&!titled&&q&&norm(b.textContent+searchReadings(b.textContent)).includes(q))titled=a.id;}
  first=titled||first;
  for(const h of nav.querySelectorAll('.help-nav-group')){let n=h.nextElementSibling,any=false;while(n&&n.tagName==='BUTTON'){if(!n.hidden)any=true;n=n.nextElementSibling;}h.hidden=!any;}
  $('help-empty').hidden=!!first;
  if(first)showHelpPage(first);else for(const a of articles)a.hidden=true;
 }
 search.addEventListener('input',filter);
 search.addEventListener('keydown',e=>e.stopPropagation());
 // "try it" buttons close the help and open the tool or dialog
 content.addEventListener('click',e=>{const b=e.target.closest('[data-run]');if(!b)return;const run=b.dataset.run;dlg.close();
  setTimeout(()=>{(run.startsWith('tool:')?document.querySelector(`[data-tool="${run.slice(5)}"]`):$(run.slice(1)))?.click();},0);});
 $('help-open').onclick=()=>{let page=articles[0].id;try{page=localStorage.getItem('atelier-help-page')||page;}catch{}if(!$(page))page=articles[0].id;openHelp(page);};
 $('help-close').onclick=()=>dlg.close();
 showHelpPage(articles[0].id);
})();
