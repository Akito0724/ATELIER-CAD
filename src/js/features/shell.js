// ---------- v0.61: new application shell (top bar / tool bar / context bar / inspector / status bar) ----------
// Existing controls are MOVED into the new layout, never re-created, so every handler keeps working.
(function installShell60(){
 const q=s=>document.querySelector(s);
 const make=(tag,attrs={},html='')=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else e.setAttribute(k,v);}if(html)e.innerHTML=html;return e;};
 const ICON={
  file:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  export:'<path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 15v5h16v-5"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  more:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  star:'<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
  caret:'<path d="M7 10l5 5 5-5"/>',
  snap:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="3"/>'
 };
 const svg=(k,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
 const html=document.documentElement;html.classList.add('shell60');
 const header=q('body>header'),ribbon=q('nav.ribbon'),workspace=$('cad-workspace'),footer=q('body>footer');
 const findTool=t=>t.startsWith('#')?$(t.slice(1)):document.querySelector(`[data-tool="${t}"]`);

 // ---------- popover menus ----------
 const menus=[];
 function closeMenus(except){for(const m of menus)if(m!==except&&!m.panel.hidden){m.panel.hidden=true;m.button.setAttribute('aria-expanded','false');}}
 function menu(button,panel){const m={button,panel};menus.push(m);panel.hidden=true;button.setAttribute('aria-haspopup','true');button.setAttribute('aria-expanded','false');
  button.addEventListener('click',e=>{e.stopPropagation();const open=panel.hidden;closeMenus(m);panel.hidden=!open;button.setAttribute('aria-expanded',String(open));if(open)place(button,panel);});
  panel.addEventListener('click',e=>{if(e.target.closest('button:not([data-keep-open]),a'))setTimeout(()=>closeMenus(),0);});return m;}
 function place(button,panel){const r=button.getBoundingClientRect(),W=innerWidth;panel.style.top=Math.round(r.bottom+6)+'px';const width=panel.offsetWidth||280;let left=panel.dataset.align==='right'?r.right-width:r.left;left=Math.max(8,Math.min(W-width-8,left));panel.style.left=Math.round(left)+'px';}
 document.addEventListener('click',e=>{if(!e.target.closest('.menu60'))closeMenus();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus();},true);
 const menuPanel=(id,label,align)=>{const p=make('div',{id,class:'menu60',role:'menu','aria-label':label});if(align)p.dataset.align=align;document.body.append(p);return p;};
 // A menu row wraps an existing button: keep the button, restyle it, add a sub line.
 function row(btn,label,sub){if(!btn)return null;btn.classList.add('row60');btn.classList.remove('tool-tile','file-icon');btn.setAttribute('role','menuitem');
  const ico=btn.querySelector('svg');btn.innerHTML='';if(ico){ico.setAttribute('width','18');ico.setAttribute('height','18');btn.append(make('span',{class:'row60-icon'}),'');btn.firstChild.append(ico);}else btn.append(make('span',{class:'row60-icon'}));
  btn.append(make('span',{class:'row60-text'},`<span class="row60-label"></span>${sub?'<span class="row60-sub"></span>':''}`));btn.querySelector('.row60-label').textContent=label;if(sub)btn.querySelector('.row60-sub').textContent=sub;btn.hidden=false;return btn;}
 const section=(panel,title)=>{const s=make('div',{class:'menu60-section'});if(title)s.append(make('div',{class:'menu60-title'},title));panel.append(s);return s;};

 // ---------- top bar ----------
 const files=header.querySelector('.files'),docbar=header.querySelector('.documentbar');
 header.classList.add('topbar60');
 const brand=make('div',{class:'brand60'},`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20L12 4l8 16"/><path d="M7.5 13h9"/></svg><span>ATELIER</span>`);
 const fileBtn=make('button',{type:'button',id:'file-menu60',class:'top60-btn'},`ファイル${svg('caret',14)}`);
 const right=make('div',{class:'top60-right'});
 const searchBtn=make('button',{type:'button',id:'search60',class:'search60','aria-label':'機能・コマンドを検索（Ctrl+K）'},`${svg('search',15)}<span>機能・コマンドを検索</span><kbd>Ctrl K</kbd>`);
 const exportBtn=make('button',{type:'button',id:'export60',class:'primary export60'},`${svg('export',16)}<span>書き出す</span>`);
 const gearBtn=make('button',{type:'button',id:'settings60',class:'icon60','aria-label':'設定・ヘルプ',title:'設定・ヘルプ'},svg('gear',19));
 const undo=$('undo'),redo=$('redo');undo.classList.add('icon60');redo.classList.add('icon60');
 right.append(undo,redo,searchBtn,exportBtn,gearBtn);
 header.prepend(brand,fileBtn);header.append(right);
 if(docbar)fileBtn.after(docbar);
 files.hidden=true;

 // file menu
 const fileMenu=menuPanel('file-menu-panel60','ファイル');
 const fs=section(fileMenu);
 row($('new'),'新規図面','Ctrl+N');row($('open'),'図面を開く','Ctrl+O');row($('import-dxf'),'DXFを読み込む','ほかのCADの図面');row($('save'),'保存','Ctrl+S');
 fs.append($('new'),$('open'),$('import-dxf'),$('save'));
 const fs2=section(fileMenu);fs2.append(row($('samples-open56'),'サンプル図面','穴あけテンプレート・棚板'));
 menu(fileBtn,fileMenu);

 // export menu
 const exportMenu=menuPanel('export-menu-panel60','書き出す','right');
 const es=section(exportMenu);
 for(const [id,label,sub] of [['menu-print','印刷・PDF','実寸（1:1）で印刷・PDFに保存'],['menu-dxf','DXF','ほかのCADとやり取りする'],['svg-open56','SVG（レーザー加工）','実寸mm・極細線・レイヤー色で切断と彫刻を分ける'],['png-open49','PNG画像','共有・資料用の画像'],['nest-open59','板取り図・カットリスト','鋸刃の厚さを考慮して合板に配置'],['menu-save','図面ファイルとして保存','あとで編集できる形式（Ctrl+S）']])es.append(row($(id),label,sub));
 for(const id of ['print-drawing','export-dxf','layout-print'])if($(id))$(id).hidden=true;
 menu(exportBtn,exportMenu);

 // settings menu
 const setMenu=menuPanel('settings-menu-panel60','設定・ヘルプ','right');
 const sv=section(setMenu,'表示');
 const themeLabel=$('theme-select').closest('label'),scaleLabel=$('ui-scale56').closest('label');
 themeLabel.classList.add('field60');scaleLabel.classList.add('field60');sv.append(themeLabel,scaleLabel);
 for(const [id,label] of [['grid48','グリッド表示'],['layout-border','外周の図枠を表示'],['layout-title','表題欄を表示'],['paper-view','用紙全体を表示']])sv.append(row($(id),label));
 const sp=section(setMenu,'用紙・表題欄');
 for(const [id,label] of [['toggle-paper','用紙の設定'],['layout-title-edit','表題欄を編集'],['paper-origin','図枠を原点に合わせる']])sp.append(row($(id),label));
 const sh=section(setMenu,'ヘルプ');
 for(const [id,label] of [['guide-open56','はじめてガイド'],['help48','ヘルプ'],['about-open','このアプリについて']])sh.append(row($(id),label));
 const so=section(setMenu,'その他');
 const cmdLabel=$('command-always56').closest('label');cmdLabel.classList.add('check60');so.append(cmdLabel);
 for(const [id,label,sub] of [['toggle-aids','スナップの詳細設定',''],['backup-open','自動復元','保存前の図面を取り戻す'],['diag-logs58','診断ログ','起動の記録を開く'],['diag-compat58','互換起動','表示が乱れるときにGPUを使わず再起動']])if($(id))so.append(row($(id),label,sub));
 for(const b of [$('diag-logs58'),$('diag-compat58')])if(b){const sync=()=>{b.style.display=b.hasAttribute('hidden')?'none':'';};new MutationObserver(sync).observe(b,{attributes:true,attributeFilter:['hidden']});sync();}
 const labelsSetting=$('show-labels44')?.closest('label');if(labelsSetting)labelsSetting.hidden=true;
 if($('toggle-properties'))$('toggle-properties').hidden=true;
 menu(gearBtn,setMenu);
 for(const p of [themeLabel,scaleLabel,cmdLabel])p.addEventListener('click',e=>e.stopPropagation());

 // ---------- tool bar ----------
 const bar=make('div',{id:'toolbar60',role:'toolbar','aria-label':'ツール'});
 const SHORT={'選択した図形からブロックを作成':'ブロック作成','ブロック一覧を開く':'ブロック一覧','選択したブロックを解除':'ブロック解除','ブロック編集':'ブロック編集','水平補助線を配置':'水平補助線','垂直補助線を配置':'垂直補助線','角度補助線を配置':'角度補助線','補助線をすべて削除':'補助線を全削除','スマート寸法':'寸法','ポリライン':'折れ線','フィレット':'フィレット','オフセット':'オフセット','ハッチング':'ハッチ'};
 const GROUPS=[
  {name:'選択',main:['select']},
  {name:'作図',main:['line','centerline','rect','circle','arc','polyline','hatch'],more:['point','ellipse','polygon','spline','centermark','guide-horizontal','guide-vertical','guide-angle','#clear-construction']},
  {name:'寸法・文字',main:['dimension','pointdimension','text','leader'],more:['chaindimension','#match48','#balloon42']},
  {name:'編集',main:['move','copy','rotate','mirror','trim','extend','offset','fillet'],more:['scale','stretch','chamfer','rectpattern','circlepattern','#delete','measure','#filter-open','#overlap42','#copy-base42','#repeat-command42','#once-snap42']},
  {name:'部品',main:['hole56','#bolt-open60','#block-create','#block-library','#bom42'],more:['#block-explode','#block-session-open']}];
 const labelOf=b=>{const n=b.querySelector('.tool-name')?.textContent?.trim()||b.getAttribute('aria-label')||'';return SHORT[b.getAttribute('aria-label')]||SHORT[n]||n;};
 const allTools=[];
 for(const g of GROUPS){
  const grp=make('div',{class:'tb60-group',role:'group','aria-label':g.name}),btns=make('div',{class:'tb60-buttons'}),foot=make('div',{class:'tb60-name'});
  foot.append(make('span',{},g.name));
  for(const t of g.main){const b=findTool(t);if(!b)continue;const label=labelOf(b);b.classList.add('tb60-btn');b.classList.remove('tool-tile');b.querySelector('.tool-name')?.remove();b.append(make('span',{class:'tb60-label'},''));b.lastChild.textContent=label;b.hidden=false;btns.append(b);allTools.push({b,label,group:g.name});}
  if(g.more){const moreBtn=make('button',{type:'button',class:'tb60-more','aria-label':g.name+'のその他のツール',title:g.name+'のその他のツール'},svg('caret',12));foot.append(moreBtn);
   const panel=menuPanel('more60-'+GROUPS.indexOf(g),g.name+'のその他のツール');const sec=section(panel,g.name+'：その他');
   for(const t of g.more){const b=findTool(t);if(!b)continue;const label=labelOf(b);row(b,label,b.dataset.tipCommand?b.dataset.tipCommand+' → Enter':'');sec.append(b);allTools.push({b,label,group:g.name});}
   menu(moreBtn,panel);}
  grp.append(btns,foot);bar.append(grp);
 }
 const favBtn=make('button',{type:'button',class:'tb60-side',id:'fav60'},`${svg('star',19)}<span>お気に入り</span>`);
 const favPanel=menuPanel('fav-panel60','お気に入り','right');const favSec=section(favPanel,'お気に入り');
 const favGrid=$('favorite-buttons'),favEmpty=$('favorite-empty');if(favGrid){favSec.append(favGrid);}if(favEmpty)favSec.append(favEmpty);
 menu(favBtn,favPanel);
 const allBtn=make('button',{type:'button',class:'tb60-side',id:'all60',title:'すべての機能（Ctrl+K）'},`${svg('more',19)}<span>すべての機能</span>`);
 bar.append(make('div',{class:'tb60-spacer'}),favBtn,allBtn);
 header.after(bar);

 // ---------- context bar ----------
 const ctxBar=make('div',{id:'context60'});
 const chip=make('div',{class:'ctx60-tool'},'<span class="ctx60-icon"></span><b class="ctx60-name"></b>');
 const guide=$('operation-guide'),statusEl=$('status');
 const creation=$('creation-settings'),angleBox=$('guide-angle-box');
 ctxBar.append(chip,make('div',{class:'ctx60-divider'}),guide,angleBox||'',make('div',{class:'ctx60-spacer'}),statusEl,creation);
 bar.after(ctxBar);
 const syncChip=()=>{const a=document.querySelector('.tb60-btn.active, .row60.active');const src=a||findTool('select');const ic=src?.querySelector('svg')?.cloneNode(true);const holder=chip.querySelector('.ctx60-icon');holder.innerHTML='';if(ic){ic.setAttribute('width','18');ic.setAttribute('height','18');holder.append(ic);}chip.querySelector('.ctx60-name').textContent=$('tool-label')?.textContent||labelOf(src);};
 new MutationObserver(syncChip).observe(document.body,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});syncChip();
 ribbon.hidden=true;ribbon.classList.add('retired60');

 // ---------- body: canvas + inspector ----------
 const row60=make('div',{id:'body60'});workspace.before(row60);row60.append(workspace);
 const insp=make('aside',{id:'inspector60','aria-label':'インスペクター'});
 const tabs=make('div',{class:'insp60-tabs',role:'tablist'}),paneBox=make('div',{class:'insp60-body'});
 insp.append(tabs,paneBox);row60.append(insp);
 const PANES=[['props','プロパティ','properties'],['layers','レイヤー','layer-panel'],['blocks','ブロック','block-panel'],['bom','部品表','bom-panel42']];
 let active='props';const paneEls={};
 for(const [key,label,id] of PANES){const el=$(id);if(!el)continue;paneEls[key]=el;el.classList.add('insp60-pane');paneBox.append(el);
  const t=make('button',{type:'button',role:'tab',id:'insp-tab-'+key,'aria-selected':'false'},label);t.onclick=()=>activate(key,true);tabs.append(t);}
 let guard=false;
 function activate(key,user){guard=true;active=key;for(const [k,el] of Object.entries(paneEls)){el.hidden=k!==key;$('insp-tab-'+k).setAttribute('aria-selected',String(k===key));}
  if(user&&key==='bom'&&$('bom42')&&!window.__bomOpened60){window.__bomOpened60=true;}guard=false;}
 // The app opens/closes these panes itself (layer button, block list, BOM): follow it by switching tabs.
 for(const [key,el] of Object.entries(paneEls))new MutationObserver(()=>{if(guard)return;if(!el.hidden&&key!==active)activate(key);else if(el.hidden&&key===active)activate(key==='props'?'props':'props');}).observe(el,{attributes:true,attributeFilter:['hidden']});
 activate('props');
 // Buttons that used to open floating panes now just switch the tab (and still run their own logic).
 for(const [id,key] of [['toggle-layers','layers'],['block-library','blocks'],['bom42','bom']]){const b=$(id);if(b)b.addEventListener('click',()=>setTimeout(()=>activate(key),0));}
 if($('floating-layers'))$('floating-layers').classList.add('retired60');

 // ---------- status bar ----------
 footer.classList.add('status60');
 const snapBox=make('div',{class:'snap60',role:'group','aria-label':'スナップ'},'<span class="snap60-title">スナップ</span>');
 const SNAPS=[['snap-endpoint','端点'],['snap-midpoint','中点'],['snap-center','中心'],['snap-intersection','交点'],['snap-tangent','接線'],['ortho','直交'],['grid-snap','グリッド']];
 const chips=[];
 for(const [id,label] of SNAPS){const cb=$(id);if(!cb)continue;const c=make('button',{type:'button',class:'snap60-chip','aria-pressed':String(cb.checked),title:label+'スナップの切り替え'},label);c.onclick=()=>{cb.click();sync();};chips.push([c,cb]);snapBox.append(c);}
 const more=make('button',{type:'button',class:'snap60-chip snap60-gear','aria-label':'スナップの詳細設定',title:'スナップの詳細設定'},svg('gear',14));more.onclick=()=>$('toggle-aids')?.click();snapBox.append(more);
 const sync=()=>{for(const [c,cb] of chips)c.setAttribute('aria-pressed',String(cb.checked));};
 $('aid-settings')?.addEventListener('change',sync);setInterval(sync,800);
 {const as=$('aid-settings');if(as&&!as.hidden)(as.querySelector('.pane-close')||$('close-aids'))?.click();}
 const viewtools=q('.viewtools');
 footer.prepend(snapBox);
 const opStatus=footer.querySelector('.operation-status');if(opStatus)opStatus.hidden=true;
 if(viewtools){viewtools.classList.add('zoom60');footer.append(viewtools);}
 document.body.append(footer);

 // ---------- command palette (Ctrl+K) ----------
 const pal=make('div',{id:'palette60',hidden:''},`<div class="pal60-box" role="dialog" aria-modal="true" aria-label="機能・コマンドを検索"><div class="pal60-input">${svg('search',18)}<input id="palette-input60" type="text" placeholder="機能名を入力（例：ボルト、寸法、トリム、書き出し）" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div><div id="palette-list60" role="listbox"></div></div>`);
 document.body.append(pal);
 const kata=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60)).replace(/\s+/g,'');
 function entries(){const seen=new Set(),out=[];const add=(b,label,where)=>{if(!b||seen.has(b))return;seen.add(b);label=(label||b.getAttribute('aria-label')||b.textContent||'').trim();if(!label)return;out.push({b,label,where,key:b.dataset.tipCommand||'',hay:kata(label+' '+(b.title||'')+' '+(b.getAttribute('aria-label')||'')+' '+(b.dataset.tipDetail||''))});};
  for(const t of allTools)add(t.b,t.label,t.group);
  for(const [panel,where] of [[fileMenu,'ファイル'],[exportMenu,'書き出す'],[setMenu,'設定']])for(const b of panel.querySelectorAll('button.row60'))add(b,b.querySelector('.row60-label')?.textContent,where);
  for(const b of document.querySelectorAll('#favorite-buttons button'))add(b,null,'お気に入り');return out;}
 let list=[],sel=0;
 const input=$('palette-input60'),box=$('palette-list60');
 function render(){const qv=kata(input.value);const all=entries();list=qv?all.map(e=>({e,s:e.hay.indexOf(qv)})).filter(x=>x.s>=0).sort((a,b)=>(kata(a.e.label).startsWith(qv)?0:1)-(kata(b.e.label).startsWith(qv)?0:1)||a.s-b.s).map(x=>x.e).slice(0,40):all.slice(0,40);
  sel=Math.min(sel,Math.max(0,list.length-1));
  box.innerHTML='';list.forEach((e,i)=>{const r=make('div',{class:'pal60-row'+(i===sel?' sel':''),role:'option','aria-selected':String(i===sel)});const ic=e.b.querySelector('svg')?.cloneNode(true);const holder=make('span',{class:'pal60-icon'});if(ic){ic.setAttribute('width','16');ic.setAttribute('height','16');holder.append(ic);}r.append(holder,make('span',{class:'pal60-label'}),make('span',{class:'pal60-where'}),make('span',{class:'pal60-key'}));r.children[1].textContent=e.label;r.children[2].textContent=e.where;r.children[3].textContent=e.key;r.onmousemove=()=>{if(sel!==i){sel=i;mark();}};r.onclick=()=>run(i);box.append(r);});
  if(!list.length)box.append(make('div',{class:'pal60-empty'},'見つかりません。別の言葉で試してください（ひらがなでも探せます）。'));}
 const mark=()=>[...box.children].forEach((r,i)=>{r.classList.toggle('sel',i===sel);r.setAttribute('aria-selected',String(i===sel));});
 function run(i){const e=list[i];if(!e)return;closePalette();setTimeout(()=>e.b.click(),0);}
 function openPalette(){closeMenus();pal.hidden=false;input.value='';sel=0;render();input.focus();}
 function closePalette(){pal.hidden=true;}
 window.openPalette60=openPalette;
 input.addEventListener('input',()=>{sel=0;render();});
 input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){sel=Math.min(list.length-1,sel+1);mark();box.children[sel]?.scrollIntoView({block:'nearest'});e.preventDefault();}else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);mark();box.children[sel]?.scrollIntoView({block:'nearest'});e.preventDefault();}else if(e.key==='Enter'){run(sel);e.preventDefault();}else if(e.key==='Escape'){closePalette();e.preventDefault();}e.stopPropagation();});
 pal.addEventListener('mousedown',e=>{if(e.target===pal)closePalette();});
 searchBtn.onclick=openPalette;allBtn.onclick=openPalette;
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pal.hidden){closePalette();e.preventDefault();e.stopImmediatePropagation();return;}if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();e.stopImmediatePropagation();pal.hidden?openPalette():closePalette();}},true);

 // ---------- theme: light (default) / dark / follow OS ----------
 const sel60=$('theme-select');
 sel60.innerHTML='<option value="paper">ライト（標準）</option><option value="dark">ダーク</option><option value="system">OSの設定に合わせる</option>';
 sel60.closest('label').firstChild.textContent='テーマ';
 const mq=matchMedia('(prefers-color-scheme: dark)');
 let pref='paper';try{pref=localStorage.getItem('atelier-cad-theme-pref60')||(localStorage.getItem('atelier-cad-theme')==='dark'?'dark':'paper');}catch{}
 const effective=()=>pref==='system'?(mq.matches?'dark':'paper'):pref;
 const applyPref=()=>{applyTheme(effective());sel60.value=pref;};
 sel60.onchange=()=>{pref=sel60.value;try{localStorage.setItem('atelier-cad-theme-pref60',pref);}catch{}applyPref();};
 mq.addEventListener?.('change',()=>{if(pref==='system')applyPref();});
 sel60.setAttribute('autocomplete','off');applyPref();
 addEventListener('load',()=>{sel60.value=pref;});requestAnimationFrame(()=>{sel60.value=pref;});

 // ---------- keep the canvas sized to its new box ----------
 window.dispatchEvent(new Event('resize'));
 setTimeout(()=>window.dispatchEvent(new Event('resize')),50);
})();

