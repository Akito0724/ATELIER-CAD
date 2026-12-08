  installAssembly();
  productUI=installProductivity();
  function installSnapCollapse(){
    if(!document.createElement)return;
    const pane=$('aid-settings'),grip=pane.querySelector('.pane-grip');
    if(!grip)return;
    const button=document.createElement('button');button.type='button';button.className='pane-collapse';
    // Start minimised so the panel does not cover the drawing; remember the user's choice.
    let collapsed=true;try{collapsed=localStorage.getItem('atelier-snap-collapsed')!=='0';}catch{}
    function refresh(){pane.classList.toggle('snap-collapsed',collapsed);button.textContent=collapsed?'＋':'−';button.title=collapsed?'スナップ設定を展開':'スナップ設定を最小化';button.setAttribute('aria-label',button.title);button.setAttribute('aria-expanded',String(!collapsed));}
    button.onclick=()=>{collapsed=!collapsed;try{localStorage.setItem('atelier-snap-collapsed',collapsed?'1':'0');}catch{}refresh();};grip.insertBefore(button,grip.querySelector('.pane-pin'));refresh();
    pane.hidden=false;$('toggle-aids').setAttribute('aria-expanded','true');
  }
  installSnapCollapse();

