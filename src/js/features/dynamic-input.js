// ---------- Dynamic input: type lengths/coordinates next to the cursor while drawing ----------
  // Dynamic input must register its capture listener before the command line, which claims letter keys.
  installDynamicInput();
  installCommands();
  function installDynamicInput(){
    const form=$('dyn-input'),input=$('dyn-value'),preview=$('dyn-preview'),hint=$('dyn-hint');
    const POINT_TOOLS=['line','centerline','rect','circle','polyline','spline','arc','point','ellipse','polygon','hole-tool','keyboard-place'];
    let open=false,target=null,savedPointer=null;
    const half=(t)=>t.replace(/[０-９＠＃，．－＜ｒＲ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/、/g,',').replace(/\s+/g,'');
    const num=(t)=>{if(!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t))throw Error('数値として読めません：'+t);const v=Number(t);if(!Number.isFinite(v)||Math.abs(v)>1e7)throw Error('数値が範囲外です');return v;};
    // cos/sin that are exact at multiples of 90°, so 50<90 gives x=0 exactly instead of 3e-15.
    function dirOf(deg){const q=((deg%360)+360)%360;if(q%90===0)return [[1,0],[0,1],[-1,0],[0,-1]][q/90];const a=deg*Math.PI/180;return [Math.cos(a),Math.sin(a)];}
    function refPoint(){if(['arc','ellipse','polygon'].includes(tool)&&sketchState.points.length)return sketchState.points.at(-1);return start||null;}
    function active(){return POINT_TOOLS.includes(tool)&&!quickDraw&&!numericState&&!stretch&&!pasteState;}
    function hintText(){const r=refPoint();if(!r)return '最初の点：X,Y（例 0,0）';if(tool==='circle')return '数値＝直径φ　R数値＝半径　@dX,dY　長さ<角度';if(tool==='rect')return '幅,高さ（例 100,60）　#X,Y＝絶対座標';return '長さ（カーソル方向）　dX,dY　長さ<角度　#X,Y＝絶対';}
    // Returns the world point the text refers to. After the first point, "x,y" is relative (AutoCAD dynamic-input convention); "#x,y" forces absolute.
    function parse(raw){
      let t=half(raw);if(!t)throw Error('値を入力してください');
      const r=refPoint();let abs=false,rel=false;
      if(t[0]==='#'){abs=true;t=t.slice(1);}else if(t[0]==='@'){rel=true;t=t.slice(1);}
      if(rel&&!r)throw Error('相対座標の基準点がありません。最初の点は X,Y で入力してください');
      const base=abs||!r?{x:0,y:0}:r;
      if(t.includes('<')){const [a,b]=t.split('<');const L=num(a),deg=num(b);if(L<=0&&!abs)throw Error('長さは0より大きくしてください');const [c,sn]=dirOf(deg);return {x:base.x+L*c,y:base.y+L*sn,label:`長さ ${round(L)} mm　角度 ${round(num(b))}°`};}
      if(t.includes(',')){const parts=t.split(',');if(parts.length!==2)throw Error('X,Y の形式で入力してください');const x=num(parts[0]),y=num(parts[1]);const p={x:base.x+x,y:base.y+y};return {...p,label:(abs||!r?'絶対':'相対')+` X ${round(p.x)}　Y ${round(p.y)}`};}
      if(!r)throw Error('最初の点は X,Y で入力してください（例 0,0）');
      if(abs)throw Error('# の後は X,Y で入力してください');
      let radius=false;if(/^r/i.test(t)){radius=true;t=t.slice(1);}
      const v=num(t);if(v<=0)throw Error('0より大きい値を入力してください');
      if(tool==='rect')throw Error('長方形は 幅,高さ で入力してください（例 100,60）');
      const cur=open?savedPointer:pointer;let dir=cur&&distance(cur,r)>1e-9?{x:cur.x-r.x,y:cur.y-r.y}:{x:1,y:0};const n=Math.hypot(dir.x,dir.y);dir={x:dir.x/n,y:dir.y/n};
      const L=tool==='circle'&&!radius?v/2:v;
      return {x:r.x+dir.x*L,y:r.y+dir.y*L,label:tool==='circle'?`φ${round(L*2)}　R${round(L)}`:`長さ ${round(L)} mm　角度 ${round(Math.atan2(dir.y,dir.x)*180/Math.PI)}°`};
    }
    function refresh(){
      try{target=parse(input.value);preview.textContent='→ '+target.label;preview.classList.remove('error');pointer={x:target.x,y:target.y};}
      catch(err){target=null;preview.textContent=input.value.trim()?err.message:'';preview.classList.add('error');pointer=savedPointer;}
      draw();
    }
    function show(first){
      open=true;savedPointer=pointer;form.hidden=false;hint.textContent=hintText();input.value=first;
      const at=lastPixel||(pointer?screen(pointer):{x:w*.5,y:h*.4});
      form.style.left=Math.max(8,Math.min(w-(form.offsetWidth||200)-8,at.x+22))+'px';form.style.top=Math.max(8,Math.min(h-(form.offsetHeight||70)-8,at.y+20))+'px';
      input.focus();input.setSelectionRange(first.length,first.length);refresh();
    }
    function hide(restore=true){if(!open)return;open=false;form.hidden=true;if(restore)pointer=savedPointer;target=null;canvas.focus();draw();}
    function submit(){
      try{const p=parse(input.value);hide(false);pointer={x:p.x,y:p.y};clickWorld({x:p.x,y:p.y},false);draw();}
      catch(err){preview.textContent=err.message;preview.classList.add('error');}
    }
    input.addEventListener('input',refresh);
    form.addEventListener('submit',e=>{e.preventDefault();submit();});
    input.addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();submit();}else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();hide();}else e.stopPropagation();});
    // The app re-reads the cursor on every keyup; keep the typed point while this box is open.
    input.addEventListener('keyup',e=>e.stopPropagation());
    canvas.addEventListener('pointermove',()=>{if(!open)return;savedPointer=pointer;refresh();});
    input.addEventListener('blur',()=>setTimeout(()=>{if(open&&document.activeElement!==input)hide();},0));
    window.addEventListener('keydown',e=>{
      if(open||(e.isComposing&&e.key!=='Process')||e.ctrlKey||e.metaKey||e.altKey)return;
      if(['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)||e.target?.isContentEditable||document.querySelector('dialog[open]'))return;
      if(!active())return;
      // With the Japanese IME on, digits arrive as key "Process"; recover the character from the physical key.
      const imeKey=e.key==='Process'&&!e.shiftKey?({Period:'.',NumpadDecimal:'.',Minus:'-',NumpadSubtract:'-'}[e.code]||(/^(Digit|Numpad)[0-9]$/.test(e.code)?e.code.slice(-1):'')):'';
      const k=imeKey||(e.key.length===1?half(e.key):'');
      const radiusKey=/^[rR]$/.test(k)&&tool==='circle'&&!!refPoint();
      if(!radiusKey&&!/^[0-9.\-@#]$/.test(k))return;
      e.preventDefault();e.stopImmediatePropagation();show(radiusKey?'R':k);
    },true);
    window.atelierDynamicInput={parse:(t)=>{const r=parse(t);return {x:r.x,y:r.y};},isOpen:()=>open};
  }
