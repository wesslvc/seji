/* ══════════ 폰 퀴즈 머리줄 ══════════
   퀴즈마다 따로 있는 두 번째 줄(점수·단추)을 폰에서는 감추고, 점수는 첫 줄 가운데에,
   단추는 ⋯ 안에 모은다. 값과 동작은 원래 줄의 것을 그대로 읽고 눌러 준다. */
(()=>{
  const $=q=>document.querySelector(q),hud=$('#act-hud'),menu=$('#act-menu'),more=$('#act-more'),bar=$('#act-bar i');
  const ROWS=[['#tq-screen','.tq-top'],['#kr-screen','.kr-header'],['#rv-screen','.kr-header'],[null,'header.qh']];
  const row=()=>{for(const[a,b]of ROWS){if(!a)return $(b);const s=$(a);if(s&&s.classList.contains('on'))return s.querySelector(b);}};
  const fill=()=>{const r=row();if(!r)return null;return r.querySelector('#tq-pf')||(r.nextElementSibling&&r.nextElementSibling.firstElementChild);};
  let q=0;
  function sync(){q=0;const r=row();if(!r)return;let left='',ok='',ng='';
    r.querySelectorAll('.sl').forEach(l=>{const v=l.previousElementSibling.textContent,n=l.textContent;
      if(n==='남음')left='<span>남음 '+v+'</span>';else if(n==='오답')ng='<b class="ng">'+v+'</b>';else if(n!=='점수')ok='<b class="ok">'+v+'</b>';});
    const h=left+ok+ng;if(hud.innerHTML!==h)hud.innerHTML=h;
    const f=fill();bar.style.width=f?f.style.width||'0%':'0%';}
  const ask=()=>{if(!q)q=requestAnimationFrame(sync);};
  const mo=new MutationObserver(ask);
  document.querySelectorAll('header.qh,.tq-top,.kr-header,.pb,.rq-progress').forEach(e=>mo.observe(e,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['style']}));
  ['#tq-screen','#kr-screen','#rv-screen'].forEach(k=>{const e=$(k);if(e)mo.observe(e,{attributes:true,attributeFilter:['class']});});
  mo.observe($('#act-tabs-list'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  const show=on=>{menu.hidden=!on;more.setAttribute('aria-expanded',on);};
  more.addEventListener('click',()=>{if(!menu.hidden){show(false);return;}
    menu.innerHTML='';
    const btns=[...row().querySelectorAll('button')].filter(b=>getComputedStyle(b).display!=='none');
    [...btns,$('#sfx-toggle')].forEach(b=>{const m=document.createElement('button');m.type='button';m.setAttribute('role','menuitem');
      m.innerHTML=b.innerHTML+'<span>'+b.title.replace(/ \(.*/,'')+'</span>';m.addEventListener('click',()=>{show(false);b.click();});menu.append(m);});
    show(true);menu.firstElementChild.focus({preventScroll:true});});
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('#act-menu,#act-more'))show(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){show(false);more.focus();}});
})();
