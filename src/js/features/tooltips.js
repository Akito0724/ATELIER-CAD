  // Tool tips for the tool bar: name, keyboard command and a one-line description.
  // Also records each tool's command (data-tip-command) for the flyout rows and the command palette.
  function installTooltips(){if(!document.createElement)return;
    const tip=$('tool-tip44');let timer=null,current=null;
    const defs=commandDefinitions43();
    for(const b of document.querySelectorAll('#toolbar60 .tb60-btn, .menu60[data-group] .row60')){
      const name=b.getAttribute('aria-label')||b.querySelector('.tb60-label, .row60-label')?.textContent||b.textContent;
      const cmd=defs.find(d=>d[2]?d[2]===b.dataset.tool:d[3]===b.id);
      b.dataset.tipName=name;b.dataset.tipCommand=cmd?.[0]||'';b.dataset.tipDetail=b.title||name;b.removeAttribute('title');
      // flyout rows show the command as their second line
      if(b.classList.contains('row60')&&cmd&&!b.querySelector('.row60-sub')){const sub=document.createElement('span');sub.className='row60-sub';sub.textContent=cmd[0]+' → Enter';b.querySelector('.row60-text').append(sub);}
    }
    function hide(){clearTimeout(timer);current=null;tip.hidden=true;}
    function show(b){if(!b?.isConnected)return;const name=b.dataset.tipName||b.getAttribute('aria-label')||b.textContent;tip.replaceChildren();const title=document.createElement('strong');title.textContent=name+(b.dataset.tipCommand?'（'+b.dataset.tipCommand+' → Enter）':'');tip.append(title);const detail=b.dataset.tipDetail;if(detail&&detail!==name){const line=document.createElement('span');line.textContent=detail;tip.append(line);}tip.hidden=false;const r=b.getBoundingClientRect(),t=tip.getBoundingClientRect();tip.style.left=Math.max(6,Math.min(innerWidth-t.width-6,r.left+r.width/2-t.width/2))+'px';tip.style.top=(r.bottom+t.height+8<innerHeight?r.bottom+7:Math.max(6,r.top-t.height-7))+'px';}
    const target=e=>e.target.closest?.('#toolbar60 .tb60-btn');
    document.addEventListener('pointerover',e=>{const b=target(e);if(!b||b===current)return;hide();current=b;timer=setTimeout(()=>show(b),400);});
    document.addEventListener('pointerout',e=>{if(current&&!current.contains(e.relatedTarget))hide();});
    document.addEventListener('focusin',e=>{const b=target(e);if(b){hide();current=b;timer=setTimeout(()=>show(b),400);}});
    document.addEventListener('focusout',hide);document.addEventListener('pointerdown',hide);window.addEventListener('resize',hide);document.addEventListener('scroll',hide,true);
  }
