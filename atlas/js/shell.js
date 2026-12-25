/* ══════════ 화면 전환 ══════════
   해시 하나로 화면을 바꾼다. 화면마다 '수심'을 적어 두는데, 화면에 눈금을
   그리려던 것이 아니라 본편에서 가라앉아 들어올 때 어디까지 내려왔는지를
   정하는 값이다. 화면 자체에는 아무것도 그리지 않는다. */
const AB_SCREENS={
  '/atlas': {el:'s-atlas',  depth:0.18,  label:'대륙붕'},
  '/cont':  {el:'s-cont',   depth:0.24,  label:'대륙사면'},
  '/ranks': {el:'s-ranks',  depth:0.38,  label:'점심층'},
  '/stat':  {el:'s-stat',   depth:0.58,  label:'심해층'},
  '/review':{el:'s-review', depth:0.66,  label:'되짚기'},
  '/clim':  {el:'s-clim',   depth:0.3,   label:'기후층'}
};

/* 화면 안 어느 자리로든 — 해시를 바꾸지 않고 스크롤만 한다(href="#foo" 를
   그대로 두면 주소의 해시가 바뀌어 라우터가 그걸 화면 이름으로 오해해 엉뚱한
   화면으로 보내 버린다). 본문에 그림이 늦게 불러와져(lazy) 지나가는 동안
   위쪽 높이가 늘어나는 화면도 있어, 부드럽게 한 번 굴리는 대신
   바로 뛰고 그림이 자리 잡을 때까지 잠깐 다시 맞춘다. */
function abScrollTo(id){
  const t=document.getElementById(id);if(!t)return;
  t.scrollIntoView({block:'start'});
  let n=0;
  const again=()=>{t.scrollIntoView({block:'start'});if(++n<6)setTimeout(again,250);};
  setTimeout(again,120);
}
/* 갈래 단추 — 넓은 화면에서는 그 자리로 내려가고, 휴대폰에서는 고른 갈래만 남긴다.
   한 나라가 1만 픽셀이 넘어 손가락으로 훑기 어려웠다. 고른 갈래는 다른 나라로 가도 이어진다 */
let AB_JUMP='';
function abJumpInit(view){
  const bar=view.querySelector('.at-jump');if(!bar)return;
  const as=[...bar.querySelectorAll('a')],key=a=>a.getAttribute('href').split('-').pop();
  const pick=k=>as.forEach(a=>{const on=key(a)===k;a.classList.toggle('on',on);
    document.getElementById(a.getAttribute('href').slice(1)).classList.toggle('at-on',on);
    if(on)bar.scrollLeft=a.offsetLeft-bar.offsetLeft-16;});
  view.classList.add('at-tabbed');
  pick(as.some(a=>key(a)===AB_JUMP)?AB_JUMP:key(as[0]));
  as.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();
    if(innerWidth>900){abScrollTo(a.getAttribute('href').slice(1));return;}
    AB_JUMP=key(a);pick(AB_JUMP);
    const y=bar.previousElementSibling?bar.previousElementSibling.getBoundingClientRect().bottom+scrollY:0;
    if(scrollY>y)scrollTo(0,y);
    dispatchEvent(new Event('resize'));}));
}
function abGo(hash){
  const key=(hash||location.hash).replace(/^#/,'')||'/';
  const path=key.split('?')[0];
  /* 첫 화면은 본편 하나뿐이다 */
  if(path==='/'){location.replace('../');return;}
  const s=AB_SCREENS[path]||AB_SCREENS['/atlas'];
  document.querySelectorAll('.screen').forEach(el=>el.classList.remove('on'));
  const el=document.getElementById(s.el);
  if(el)el.classList.add('on');
  document.querySelectorAll('#nav a').forEach(a=>{
    const on=a.getAttribute('href')==='#'+path;a.classList.toggle('on',on);
    /* 폰에서는 메뉴가 옆으로 길다 — 지금 화면의 이름이 보이게 */
    if(on)a.parentNode.scrollLeft=Math.max(0,a.offsetLeft-a.parentNode.offsetLeft-40);
  });
  /* 윗줄은 자료·오답노트, 아랫줄(자료 안의 갈래)은 자료 화면에서만 */
  const inData=!!document.querySelector('#nav a.on');
  document.getElementById('nav').hidden=!inData;
  document.getElementById('nav-data').classList.toggle('on',inData);
  document.getElementById('nav-review').classList.toggle('on',path==='/review');
  document.title=(el?el.querySelector('h2').textContent.trim():'자료실')+' · Geogl3';
  window.scrollTo({top:0,behavior:'instant'});
  if(typeof AB_ON_ENTER==='object'&&AB_ON_ENTER[path])AB_ON_ENTER[path](key);
}
const AB_ON_ENTER={};

/* ── 밝기 전환 — 본편과 같은 방식·같은 단추(왼쪽 위 고정 원) ── */
function abApplyTheme(mode){
  document.documentElement.dataset.theme=mode;
  try{localStorage.setItem('g3_theme',mode);}catch(e){} /* 밝기는 모든 화면이 같은 값을 쓴다 */
  const btn=document.getElementById('theme-toggle');
  if(btn){
    btn.innerHTML='<span data-ic="'+(mode==='light'?'moon':'sun')+'"></span>';
    delete btn.firstElementChild.dataset.icDone;
    abIcons(btn);
  }
}
function abToggleTheme(){
  abApplyTheme(document.documentElement.dataset.theme==='light'?'dark':'light');
}
/* 어느 쪽으로 열지는 본편과 같은 규칙으로 정한다 — 저장해 둔 선택이 없으면
   기기 설정을 따른다. 본편은 밝은데 여기만 어두우면 오갈 때마다 화면이
   번쩍인다. <head> 인라인 스크립트가 첫 페인트 전에 이미 정해 놨으므로
   여기서는 단추 아이콘만 맞춘다. */
function abThemeInit(){abApplyTheme(document.documentElement.dataset.theme||'dark');}

/* 국기 — 본편과 같은 파일을 쓴다. 대표색으로 화면을 물들이는 건 본편의 몫이라
   여기서는 그림만 띄운다. */
function abFlag(iso,px,cls){
  return '<img class="flag'+(cls?' '+cls:'')+'" src="../flags/'+iso+'.svg" alt="" '
    +'loading="lazy" width="'+px+'" height="'+Math.round(px*0.67)+'" '
    +'onerror="this.style.visibility=\'hidden\'">';
}
/* 순위를 셀 때의 모집단 — 지오글이 정한 198개국. 속령은 세지 않는다 */
function abPool(){return Object.keys(DICT_DATA).filter(i=>!abIsTerr(i));}

/* ── 자잘한 도구 ── */
function abEsc(s){return String(s==null?'':s)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function abEl(tag,cls,html){const e=document.createElement(tag);
  if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
/* 로그인이 없으니 기록은 이 기기에만 */
function abSave(k,v){try{localStorage.setItem('abyss_'+k,JSON.stringify(v));}catch(e){}}
function abLoad(k,d){try{const s=localStorage.getItem('abyss_'+k);
  return s?JSON.parse(s):d;}catch(e){return d;}}
function abShuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));
  [a[i],a[j]]=[a[j],a[i]];}return a;}

/* 그래프 말풍선 — data-tip="제목|줄|줄" 이 붙은 자리에 올리거나 누르면 뜬다 */
(function(){
  let el=null;
  const hide=()=>{if(el)el.classList.remove('on');};
  const show=e=>{
    const t=e.target.closest&&e.target.closest('[data-tip]');if(!t)return hide();
    if(!el){el=document.createElement('div');el.className='viz-tip';document.body.appendChild(el);}
    const p=t.getAttribute('data-tip').split('|');
    el.textContent='';p.forEach((x,i)=>{const n=document.createElement(i?'span':'b');n.textContent=x;el.appendChild(n);});
    el.classList.add('on');
    const w=el.offsetWidth,h=el.offsetHeight;
    el.style.left=Math.max(8,Math.min(innerWidth-w-8,e.clientX-w/2))+'px';
    el.style.top=(e.clientY-h-16<8?e.clientY+20:e.clientY-h-16)+'px';
  };
  document.addEventListener('pointermove',show);
  document.addEventListener('pointerdown',show);
  addEventListener('scroll',hide,{passive:true,capture:true});
})();

/* 이름 → 나라 코드. 본편처럼 별칭(x)도 받는다 */
function abFindIso(txt){
  const t=String(txt||'').trim().toLowerCase().replace(/\s+/g,'');
  if(!t)return null;
  const tabs=[typeof COUNTRIES!=='undefined'?COUNTRIES:{},
              typeof TERR_COUNTRIES!=='undefined'?TERR_COUNTRIES:{}];
  for(const tab of tabs)for(const iso in tab){
    const c=tab[iso];
    const cand=[c.k,c.e,iso].concat(c.x||[]);
    if(cand.some(v=>String(v).toLowerCase().replace(/\s+/g,'')===t))return iso;
  }
  return null;
}
/* 나라 이름 입력 + 자동완성 — 통계 테스트가 쓴다.
   두세 글자만 쳐도 후보가 뜨고, Enter 는 첫 후보(또는 화살표로 고른 후보)를
   넣는다. 이름을 끝까지 정확히 치지 않아도 되게 하려는 것.
     submit(iso|null) — 못 찾으면 null
   돌려주는 clear() 로 입력칸과 후보를 비운다. */
function abNameCands(q){
  const t=String(q||'').trim().toLowerCase().replace(/\s+/g,'');
  if(!t)return [];
  const hits=[];
  const tabs=[typeof COUNTRIES!=='undefined'?COUNTRIES:{},
              typeof TERR_COUNTRIES!=='undefined'?TERR_COUNTRIES:{}];
  tabs.forEach((tab,ti)=>{for(const iso in tab){
    if(ti&&tabs[0][iso])continue;
    const c=tab[iso];
    const names=[c.k,c.e].concat(c.x||[]).map(v=>String(v||'').toLowerCase().replace(/\s+/g,''));
    /* 우리말 이름이 그 글자로 시작하는 것 → 다른 이름(영문·별칭)이 시작하는 것 →
       중간에 든 것. 속령은 나라보다 뒤로 */
    const head=names[0].startsWith(t), pre=head||names.some(v=>v.startsWith(t)),
          mid=!pre&&names.some(v=>v.includes(t));
    if(pre||mid)hits.push({iso:iso,score:(head?0:pre?1:3)+ti*2,k:String(c.k||'')});
  }});
  return hits.sort((a,b)=>a.score-b.score||a.k.length-b.k.length||a.k.localeCompare(b.k,'ko'))
    .slice(0,6).map(h=>h.iso);
}
function abNameInput(inp,box,submit){
  const st={list:[],at:0};
  const paint=()=>{
    if(!st.list.length){box.hidden=true;box.innerHTML='';return;}
    box.innerHTML=st.list.map((iso,i)=>'<button type="button" class="st-sug-it'+(i===st.at?' on':'')
      +'" data-iso="'+iso+'">'+abFlag(iso,18)+abEsc(abName(iso))+'</button>').join('');
    box.hidden=false;
  };
  const sug=q=>{st.list=abNameCands(q);st.at=0;paint();};
  inp.addEventListener('input',()=>sug(inp.value));
  inp.addEventListener('keydown',e=>{
    if(e.isComposing)return;               /* 한글 조합 중 Enter 는 글자 확정용이다 */
    const n=st.list.length;
    if(e.key==='ArrowDown'&&n){e.preventDefault();st.at=(st.at+1)%n;paint();}
    else if(e.key==='ArrowUp'&&n){e.preventDefault();st.at=(st.at-1+n)%n;paint();}
    else if(e.key==='Escape'){sug('');}
    else if(e.key==='Enter'){
      e.preventDefault();
      if(!inp.value.trim())return;
      const exact=abFindIso(inp.value);
      const moved=st.at>0?st.list[st.at]:null;
      submit(moved||exact||st.list[0]||null);
    }
  });
  /* mousedown 에서 막아야 입력칸 포커스가 안 빠진다 */
  box.addEventListener('mousedown',e=>{
    const b=e.target.closest('[data-iso]');if(!b)return;
    e.preventDefault();submit(b.dataset.iso);
  });
  return {clear(){inp.value='';sug('');}};
}
