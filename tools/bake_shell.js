// One-off migration: lays the old ribbon markup out into the 0.61 shell structure (the same moves shell.js did
// at runtime), then writes the result back as static markup files. Run once; afterwards the markup is source.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SRC=path.join(__dirname,'../src');
const read=p=>fs.readFileSync(path.join(SRC,p),'utf8');
const body=['markup/header.html','markup/ribbon.html','markup/workspace.html','markup/footer.html','markup/dialogs.html'].map(read).join('');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage();
 await p.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body>'+body+'</body></html>');
 const out=await p.evaluate(()=>{
  const $=id=>document.getElementById(id),q=s=>document.querySelector(s);
  const make=(tag,attrs={},html='')=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else e.setAttribute(k,v);}if(html)e.innerHTML=html;return e;};
  const ICON={search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',export:'<path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 15v5h16v-5"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',more:'<path d="M4 6h16M4 12h16M4 18h16"/>',star:'<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',caret:'<path d="M7 10l5 5 5-5"/>'};
  const svg=(k,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const findTool=t=>t.startsWith('#')?$(t.slice(1)):document.querySelector(`[data-tool="${t}"]`);
  const menus=[];
  const menuPanel=(id,label,align)=>{const p=make('div',{id,class:'menu60',role:'menu','aria-label':label,hidden:''});if(align)p.dataset.align=align;menus.push(p);document.body.append(p);return p;};
  const opener=(btn,panel)=>{btn.dataset.menu60=panel.id;btn.setAttribute('aria-haspopup','true');btn.setAttribute('aria-expanded','false');};
  function row(btn,label,sub){btn.classList.add('row60');btn.classList.remove('tool-tile','file-icon');btn.setAttribute('role','menuitem');
   const ico=btn.querySelector('svg');btn.innerHTML='';const holder=make('span',{class:'row60-icon'});if(ico){ico.setAttribute('width','18');ico.setAttribute('height','18');holder.append(ico);}btn.append(holder);
   const t=make('span',{class:'row60-text'},'<span class="row60-label"></span><span class="row60-sub"></span>');t.firstChild.textContent=label;if(sub)t.lastChild.textContent=sub;else t.lastChild.remove();btn.append(t);btn.hidden=false;return btn;}
  const section=(panel,title)=>{const s=make('div',{class:'menu60-section'});if(title)s.append(make('div',{class:'menu60-title'},title));panel.append(s);return s;};
  // top bar
  const header=q('body>header'),docbar=header.querySelector('.documentbar');
  header.className='topbar60';
  const brand=make('div',{class:'brand60'},`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20L12 4l8 16"/><path d="M7.5 13h9"/></svg><span>ATELIER</span>`);
  const fileBtn=make('button',{type:'button',id:'file-menu60',class:'top60-btn'},`ファイル${svg('caret',14)}`);
  const right=make('div',{class:'top60-right'});
  const searchBtn=make('button',{type:'button',id:'search60',class:'search60','aria-label':'機能・コマンドを検索（Ctrl+K）'},`${svg('search',15)}<span>機能・コマンドを検索</span><kbd>Ctrl K</kbd>`);
  const exportBtn=make('button',{type:'button',id:'export60',class:'primary export60'},`${svg('export',16)}<span>書き出す</span>`);
  const gearBtn=make('button',{type:'button',id:'settings60',class:'icon60','aria-label':'設定・ヘルプ',title:'設定・ヘルプ'},svg('gear',19));
  const undo=$('undo'),redo=$('redo');undo.className='icon60';redo.className='icon60';
  right.append(undo,redo,searchBtn,exportBtn,gearBtn);
  const files=header.querySelector('.files');
  const fileMenu=menuPanel('file-menu-panel60','ファイル');
  const fs1=section(fileMenu);
  for(const [id,label,sub] of [['new','新規図面','Ctrl+N'],['open','図面を開く','Ctrl+O'],['import-dxf','DXFを読み込む','ほかのCADの図面'],['save','保存','Ctrl+S']])fs1.append(row($(id),label,sub));
  section(fileMenu).append(row($('samples-open56'),'サンプル図面','穴あけテンプレート・棚板'));
  opener(fileBtn,fileMenu);
  files.remove(); // print-drawing / export-dxf duplicates go with it
  header.replaceChildren(brand,fileBtn,docbar,right);
  // export menu
  const exportMenu=menuPanel('export-menu-panel60','書き出す','right');const es=section(exportMenu);
  for(const [id,label,sub] of [['menu-print','印刷・PDF','実寸（1:1）で印刷・PDFに保存'],['menu-dxf','DXF','ほかのCADとやり取りする'],['svg-open56','SVG（レーザー加工）','実寸mm・極細線・レイヤー色で切断と彫刻を分ける'],['png-open49','PNG画像','共有・資料用の画像'],['nest-open59','板取り図・カットリスト','鋸刃の厚さを考慮して合板に配置'],['menu-save','図面ファイルとして保存','あとで編集できる形式（Ctrl+S）']])es.append(row($(id),label,sub));
  opener(exportBtn,exportMenu);
  // settings menu
  const setMenu=menuPanel('settings-menu-panel60','設定・ヘルプ','right');
  const sv=section(setMenu,'表示');
  const themeLabel=$('theme-select').closest('label'),scaleLabel=$('ui-scale56').closest('label');
  themeLabel.className='field60';scaleLabel.className='field60';themeLabel.firstChild.textContent='テーマ';
  $('theme-select').innerHTML='<option value="paper">ライト（標準）</option><option value="dark">ダーク</option><option value="system">OSの設定に合わせる</option>';
  for(const l of [themeLabel,scaleLabel])l.dataset.keepOpen='';
  sv.append(themeLabel,scaleLabel);
  for(const [id,label] of [['grid48','グリッド表示'],['layout-border','外周の図枠を表示'],['layout-title','表題欄を表示'],['paper-view','用紙全体を表示']])sv.append(row($(id),label));
  const sp=section(setMenu,'用紙・表題欄');
  for(const [id,label] of [['toggle-paper','用紙の設定'],['layout-title-edit','表題欄を編集'],['paper-origin','図枠を原点に合わせる']])sp.append(row($(id),label));
  const sh=section(setMenu,'ヘルプ');
  for(const [id,label] of [['guide-open56','はじめてガイド'],['help48','ヘルプ'],['about-open','このアプリについて']])sh.append(row($(id),label));
  const so=section(setMenu,'その他');
  const cmdLabel=$('command-always56').closest('label');cmdLabel.className='check60';cmdLabel.dataset.keepOpen='';so.append(cmdLabel);
  for(const [id,label,sub] of [['toggle-aids','スナップの詳細設定',''],['backup-open','自動復元','保存前の図面を取り戻す'],['diag-logs58','診断ログ','起動の記録を開く'],['diag-compat58','互換起動','表示が乱れるときにGPUを使わず再起動']])so.append(row($(id),label,sub));
  opener(gearBtn,setMenu);
  // tool bar
  const bar=make('div',{id:'toolbar60',role:'toolbar','aria-label':'ツール'});
  const SHORT={'選択した図形からブロックを作成':'ブロック作成','ブロック一覧を開く':'ブロック一覧','選択したブロックを解除':'ブロック解除','水平補助線を配置':'水平補助線','垂直補助線を配置':'垂直補助線','角度補助線を配置':'角度補助線','補助線をすべて削除':'補助線を全削除','スマート寸法':'寸法','ポリライン':'折れ線','ハッチング':'ハッチ'};
  const GROUPS=[
   {name:'選択',main:['select']},
   {name:'作図',main:['line','centerline','rect','circle','arc','polyline','hatch'],more:['point','ellipse','polygon','spline','centermark','guide-horizontal','guide-vertical','guide-angle','#clear-construction']},
   {name:'寸法・文字',main:['dimension','pointdimension','text','leader'],more:['chaindimension','#match48','#balloon42']},
   {name:'編集',main:['move','copy','rotate','mirror','trim','extend','offset','fillet'],more:['scale','stretch','chamfer','rectpattern','circlepattern','#delete','measure','#filter-open','#overlap42','#copy-base42','#repeat-command42','#once-snap42']},
   {name:'部品',main:['hole56','#bolt-open60','#block-create','#block-library','#bom42'],more:['#block-explode','#block-session-open']}];
  const labelOf=b=>{const n=b.querySelector('.tool-name')?.textContent?.trim()||b.getAttribute('aria-label')||'';return SHORT[b.getAttribute('aria-label')]||SHORT[n]||n;};
  GROUPS.forEach((g,gi)=>{
   const grp=make('div',{class:'tb60-group',role:'group','aria-label':g.name}),btns=make('div',{class:'tb60-buttons'}),foot=make('div',{class:'tb60-name'});
   foot.append(make('span',{},g.name));
   for(const t of g.main){const b=findTool(t);const label=labelOf(b);b.classList.add('tb60-btn');b.classList.remove('tool-tile');b.querySelector('.tool-name')?.remove();const l=make('span',{class:'tb60-label'});l.textContent=label;b.append(l);b.hidden=false;delete b.dataset.simple56;btns.append(b);}
   if(g.more){const panel=menuPanel('more60-'+gi,g.name+'のその他のツール');panel.dataset.group=g.name;const sec=section(panel,g.name+'：その他');
    const moreBtn=make('button',{type:'button',class:'tb60-more','aria-label':g.name+'のその他のツール',title:g.name+'のその他のツール'},svg('caret',12));opener(moreBtn,panel);foot.append(moreBtn);
    for(const t of g.more){const b=findTool(t);row(b,labelOf(b),'');delete b.dataset.simple56;sec.append(b);}}
   grp.append(btns,foot);bar.append(grp);});
  const favBtn=make('button',{type:'button',class:'tb60-side',id:'fav60'},`${svg('star',19)}<span>お気に入り</span>`);
  const favPanel=menuPanel('fav-panel60','お気に入り','right');const favSec=section(favPanel,'お気に入り');favSec.append($('favorite-buttons'),$('favorite-empty'));
  $('favorite-empty').textContent='ツールバーのボタンを右クリックすると、ここに追加できます。';
  opener(favBtn,favPanel);
  const allBtn=make('button',{type:'button',class:'tb60-side',id:'all60',title:'すべての機能（Ctrl+K）'},`${svg('more',19)}<span>すべての機能</span>`);
  bar.append(make('div',{class:'tb60-spacer'}),favBtn,allBtn);
  // context bar
  const ctxBar=make('div',{id:'context60'});
  ctxBar.append(make('div',{class:'ctx60-tool'},'<span class="ctx60-icon"></span><b class="ctx60-name">選択</b>'),make('div',{class:'ctx60-divider'}),$('operation-guide'),$('guide-angle-box'),make('div',{class:'ctx60-spacer'}),$('status'),$('creation-settings'));
  // body: canvas + inspector
  const workspace=$('cad-workspace');const main=make('div',{id:'body60'});workspace.before(main);main.append(workspace);
  const insp=make('aside',{id:'inspector60','aria-label':'インスペクター'});const tabs=make('div',{class:'insp60-tabs',role:'tablist'}),paneBox=make('div',{class:'insp60-body'});
  for(const [key,label,id] of [['props','プロパティ','properties'],['layers','レイヤー','layer-panel'],['blocks','ブロック','block-panel'],['bom','部品表','bom-panel42']]){const el=$(id);el.classList.add('insp60-pane');el.dataset.pane=key;el.hidden=key!=='props';paneBox.append(el);
   const t=make('button',{type:'button',role:'tab',id:'insp-tab-'+key,'aria-selected':String(key==='props'),'aria-controls':id},label);t.dataset.pane=key;tabs.append(t);}
  insp.append(tabs,paneBox);main.append(insp);
  $('floating-layers')?.remove();
  // status bar
  const footer=q('body>footer');footer.className='status60';
  const snapBox=make('div',{class:'snap60',role:'group','aria-label':'スナップ'},'<span class="snap60-title">スナップ</span>');
  for(const [id,label] of [['snap-endpoint','端点'],['snap-midpoint','中点'],['snap-center','中心'],['snap-intersection','交点'],['snap-tangent','接線'],['ortho','直交'],['grid-snap','グリッド']]){const c=make('button',{type:'button',class:'snap60-chip','aria-pressed':String($(id).checked),title:label+'スナップの切り替え'},label);c.dataset.snap=id;snapBox.append(c);}
  snapBox.append(make('button',{type:'button',class:'snap60-chip snap60-gear',id:'snap-more60','aria-label':'スナップの詳細設定',title:'スナップの詳細設定'},svg('gear',14)));
  footer.querySelector('.operation-status').remove();
  const viewtools=q('.viewtools');viewtools.classList.add('zoom60');
  footer.prepend(snapBox);footer.append(viewtools);
  // palette
  const pal=make('div',{id:'palette60',hidden:''},`<div class="pal60-box" role="dialog" aria-modal="true" aria-label="機能・コマンドを検索"><div class="pal60-input">${svg('search',18)}<input id="palette-input60" type="text" placeholder="機能名を入力（例：ボルト、寸法、トリム、書き出し）" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div><div id="palette-list60" role="listbox"></div></div>`);
  // what is left of the ribbon
  const ribbon=q('nav.ribbon');const leftover=[...ribbon.querySelectorAll('[id]')].map(e=>e.id);ribbon.remove();
  const serial=el=>el.outerHTML;
  const dialogs=[...document.body.children].filter(e=>![header,footer,main,bar,ctxBar,pal,...menus].includes(e)).map(serial).join('\n');
  return {top:[header,bar,ctxBar].map(serial).join('\n'),main:serial(main),footer:serial(footer),menus:[...menus,pal].map(serial).join('\n'),dialogs,leftover};
 });
 console.log('removed with the ribbon:',out.leftover.join(' '));
 const w=(p,t)=>fs.writeFileSync(path.join(SRC,p),t.trim()+'\n');
 w('markup/topbar.html',out.top);w('markup/main.html',out.main);w('markup/statusbar.html',out.footer);w('markup/menus.html',out.menus);w('markup/dialogs.html',out.dialogs);
 for(const f of ['markup/header.html','markup/ribbon.html','markup/workspace.html','markup/footer.html'])fs.rmSync(path.join(SRC,f));
 let t=fs.readFileSync(path.join(SRC,'index.template.html'),'utf8');
 t=t.replace(/@@include\(markup\/header\.html\)\n@@include\(markup\/ribbon\.html\)\n@@include\(markup\/workspace\.html\)\n@@include\(markup\/footer\.html\)\n@@include\(markup\/dialogs\.html\)/,'@@include(markup/topbar.html)\n@@include(markup/main.html)\n@@include(markup/statusbar.html)\n@@include(markup/menus.html)\n@@include(markup/dialogs.html)');
 if(!t.includes('markup/topbar.html'))throw Error('template not updated');
 fs.writeFileSync(path.join(SRC,'index.template.html'),t);
 await b.close();
})();
