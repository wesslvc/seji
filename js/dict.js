/* ══════════ 지리 위키 (World Geography Wiki) ══════════
   게임에 이미 쌓인 데이터(국가·접경국·종교·무역·에너지·기후·하천)와
   dict-data.js의 기본정보를 한 화면에 모아 국가별 학습 카드로 보여준다.
   '특징' 설명문은 로그인한 누구나 수정을 제안할 수 있고, 관리자가 승인해야
   실제로 반영된다(Supabase wiki_edits/wiki_facts). 그 외 정보(수도·인구·
   접경국 등 CSV/게임 데이터 기반 항목)는 직접 수정 없이 댓글만 가능하다. */

/* iso2 → 국기 이모지 (예전 대체용 — 윈도우 등 다수 환경에서 국기 이모지가 'KR' 같은
   글자 상자로 깨져 보여서 더 이상 안 씀. wdFlagSwatch로 교체됨. 혹시 참조하는 곳
   있을까봐 남겨둠) */
function wdFlag(iso){
  if(iso==='xk')return '🏳️';
  const A=0x1F1E6;
  return String.fromCodePoint(A+iso.charCodeAt(0)-97,A+iso.charCodeAt(1)-97);
}
/* 국기 SVG(flags/ 폴더, 같은 origin이라 사실상 항상 뜸)조차 실패하는 극히 드문
   경우와 국기 이모지가 깨지는 환경(윈도우 폰트 등)을 대비한 최종 대체 표시 —
   flag-colors-data.js 고정표의 국기 배색 2개로 만든 색상 스와치. */
function wdFlagSwatch(iso,px,cls){
  px=Math.round(px)||18;
  const h=Math.max(3,Math.round(px*0.72));
  const c=(typeof WD_FLAG_COLORS!=='undefined')&&WD_FLAG_COLORS[iso];
  const bg=c?('linear-gradient(180deg,'+c[0]+' 50%,'+c[1]+' 50%)'):'linear-gradient(180deg,#5a6472,#333c4a)';
  return '<span class="wd-flag-sw'+(cls?' '+cls:'')+'" style="width:'+px+'px;height:'+h+'px;background:'+bg+'" title="'+iso.toUpperCase()+'"></span>';
}
/* <img onerror>에서 호출 — 실패한 <img>를 wdFlagSwatch 결과로 교체한다 */
function wdFlagFail(el){
  const iso=el.dataset.iso,px=el.dataset.px,big=(el.className||'').includes('big');
  const tmp=document.createElement('div');
  tmp.innerHTML=wdFlagSwatch(iso,px,big?'big':'');
  el.replaceWith(tmp.firstElementChild);
}
/* iso2 → 국기 SVG — flags/ 폴더에 같은 origin으로 직접 담아둠(flagcdn.com 같은 외부
   CDN은 네트워크 환경에 따라 차단/실패해 국기가 하나도 안 보이는 문제가 있었음).
   실패하면(파일 자체가 없는 극히 드문 코드 등) 색상 스와치로 대체 */
function wdFlagImg(iso,px,cls){
  return '<img class="wd-flag-img'+(cls?' '+cls:'')+'" data-iso="'+iso+'" data-px="'+px+'" alt="" loading="lazy" width="'+px+'" '
    +'src="flags/'+iso+'.svg" '
    +'onerror="wdFlagFail(this)">';
}
/* 국가 상세 페이지 틀 색을 그 나라 국기 대표색으로 물들인다 — flag-colors-data.js의
   고정표를 쓴다(예전엔 flagcdn PNG을 캔버스로 읽어 실시간 추출했는데, 네트워크/CORS
   문제로 일부 국가에서 간헐적으로 실패해 카드 디자인이 나라마다 들쭉날쭉해졌음).
   고정표라 실행마다 항상 즉시·동일하게 나오고 실패할 일이 없다. */
function wdApplyFlagTheme(iso){
  const det=document.getElementById('wd-detail');
  if(!det)return;
  const colors=(typeof WD_FLAG_COLORS!=='undefined')&&WD_FLAG_COLORS[iso];
  if(colors){det.style.setProperty('--wd-c1',colors[0]);det.style.setProperty('--wd-c2',colors[1]);}
  else{det.style.removeProperty('--wd-c1');det.style.removeProperty('--wd-c2');}
}
/* 프로필사진(작은 원) — 사진 없으면 이니셜. 닉네임은 화면엔 안 보이고 title(호버)로만.
   uid를 주면 클릭 가능(그 사람의 기여 목록 팝업)하게 표시한다. */
function wdAvatar(url,name,px,uid){
  px=px||18;
  const cls='wd-av'+(uid?' wd-av-clickable':'');
  const attrs=' title="'+escHtmlWd(name||'익명')+'"'
    +(uid?' data-wd-uid="'+escHtmlWd(uid)+'" data-wd-name="'+escHtmlWd(name||'')+'" data-wd-avatar="'+escHtmlWd(url||'')+'"':'');
  if(url)return '<img class="'+cls+'"'+attrs+' style="width:'+px+'px;height:'+px+'px" src="'+url+'" alt="" loading="lazy" onerror="this.style.display=\'none\'">';
  const ch=(name||'?').trim().charAt(0).toUpperCase()||'?';
  return '<span class="'+cls+' wd-av-ph"'+attrs+' style="width:'+px+'px;height:'+px+'px;font-size:'+(px*0.5)+'px">'+ch+'</span>';
}
/* 기여자 여러 명을 겹친 원 스택으로 — list는 최근 기여 순(가나다 아님)으로 이미 정렬돼 옴 */
function wdAvatarStack(list,px,max){
  if(!list||!list.length)return '';
  max=max||6;
  const shown=list.slice(0,max);
  let html='<span class="wd-av-stack">'+shown.map(u=>wdAvatar(u.avatarUrl,u.nickname,px,u.userId)).join('');
  if(list.length>max)html+='<span class="wd-av wd-av-more" style="width:'+px+'px;height:'+px+'px;font-size:'+(px*0.42)+'px">+'+(list.length-max)+'</span>';
  return html+'</span>';
}
/* 단어 단위 LCS 기반 diff — 나무위키식으로 바뀐 부분만 취소선/강조로 표시 */
function wdWordDiff(oldText,newText){
  const a=(oldText||'').split(/(\s+)/), b=(newText||'').split(/(\s+)/);
  const n=a.length,m=b.length;
  const dp=new Array(n+1);
  for(let i=0;i<=n;i++)dp[i]=new Int32Array(m+1);
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)
    dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  let i=0,j=0,out='';
  while(i<n&&j<m){
    if(a[i]===b[j]){out+=escHtmlWd(a[i]);i++;j++;}
    else if(dp[i+1][j]>=dp[i][j+1]){out+='<del>'+escHtmlWd(a[i])+'</del>';i++;}
    else{out+='<ins>'+escHtmlWd(b[j])+'</ins>';j++;}
  }
  while(i<n){out+='<del>'+escHtmlWd(a[i])+'</del>';i++;}
  while(j<m){out+='<ins>'+escHtmlWd(b[j])+'</ins>';j++;}
  return out;
}
/* 글자 단위 LCS diff — 추가/삭제된 글자 수만 센다(기여 랭킹용) */
function wdCharDiffCounts(oldText,newText){
  const a=oldText||'',b=newText||'';
  const n=a.length,m=b.length;
  const dp=new Array(n+1);
  for(let i=0;i<=n;i++)dp[i]=new Int32Array(m+1);
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)
    dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  let i=0,j=0,added=0,removed=0;
  while(i<n&&j<m){
    if(a[i]===b[j]){i++;j++;}
    else if(dp[i+1][j]>=dp[i][j+1]){removed++;i++;}
    else{added++;j++;}
  }
  removed+=(n-i);added+=(m-j);
  return {added,removed};
}
/* iso별 승인 이력(오래된 순)에서 현재 기여자 목록을 뽑는다 — 최근 기여 순(가나다 아님) */
function wdContribListFromHistory(historyArr){
  const map=new Map();
  (historyArr||[]).forEach(h=>{map.set(h.userId,{userId:h.userId,nickname:h.nickname,avatarUrl:h.avatarUrl,lastAt:h.reviewedAt});});
  return [...map.values()].sort((a,b)=>new Date(b.lastAt)-new Date(a.lastAt));
}
/* 블레임 — 승인 이력을 순서대로 겹쳐 쓰면서, 지금 남아있는 각 글자가 어느 기여자의
   수정에서 왔는지 추적한다(나중 수정이 이전 글자를 그대로 남겨두면 원래 기여자 유지). */
function wdBlameStep(prevTokens,prevOwners,newFact,owner){
  const b=(newFact||'').split(/(\s+)/);
  const a=prevTokens;
  const n=a.length,m=b.length;
  const dp=new Array(n+1);
  for(let i=0;i<=n;i++)dp[i]=new Int32Array(m+1);
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)
    dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  let i=0,j=0;
  const tokens=[],owners=[];
  while(i<n&&j<m){
    if(a[i]===b[j]){tokens.push(b[j]);owners.push(prevOwners[i]);i++;j++;}
    else if(dp[i+1][j]>=dp[i][j+1]){i++;}
    else{tokens.push(b[j]);owners.push(owner);j++;}
  }
  while(j<m){tokens.push(b[j]);owners.push(owner);j++;}
  return {tokens,owners};
}
/* origText(처음부터 있던 기본 설명)는 소유자 없음(null)으로 시작 — 아무도 안 고친
   부분은 밑줄 없이 그대로 둔다. 이후 승인 이력을 순서대로 겹쳐 쓰며 소유자를 갱신. */
function wdComputeBlame(historyArr,origText){
  let tokens=(origText||'').split(/(\s+)/),owners=tokens.map(()=>null);
  (historyArr||[]).forEach(h=>{
    const r=wdBlameStep(tokens,owners,h.fact,{userId:h.userId,nickname:h.nickname,avatarUrl:h.avatarUrl});
    tokens=r.tokens;owners=r.owners;
  });
  return {tokens,owners};
}
const WD_BLAME_COLORS=['#8ab4f8','#81c995','#fdd663','#f28b82','#c58af9','#78d9ec','#ff8bcb','#ffab70'];
/* 여러 명이 고친 국가의 현재 설명을, 어느 부분이 누구 글인지 밑줄 색으로 표시 + 범례.
   처음부터 있던(아무도 안 고친) 부분은 밑줄 없이 그대로 표시된다. */
function wdRenderBlame(historyArr,origText){
  const {tokens,owners}=wdComputeBlame(historyArr,origText);
  const colorOf={};const ownerList=[];let ci=0;
  owners.forEach(o=>{if(o&&!colorOf[o.userId]){colorOf[o.userId]=WD_BLAME_COLORS[ci%WD_BLAME_COLORS.length];ci++;ownerList.push(o);}});
  let html='',buf='',curKey=undefined;
  const flush=()=>{
    if(!buf)return;
    if(curKey)html+='<span class="wd-blame-run" style="border-bottom-color:'+colorOf[curKey]+'" title="'+escHtmlWd((owners.find(o=>o&&o.userId===curKey)||{}).nickname||'익명')+'">'+escHtmlWd(buf)+'</span>';
    else html+=escHtmlWd(buf);
    buf='';
  };
  tokens.forEach((t,idx)=>{
    const o=owners[idx];
    const key=o?o.userId:null;
    if(curKey!==key){flush();curKey=key;}
    buf+=t;
  });
  flush();
  const legendHtml=ownerList.length>1?ownerList.map(o=>'<span class="wd-blame-lg-it"><i style="background:'+colorOf[o.userId]+'"></i>'+wdAvatar(o.avatarUrl,o.nickname,14,o.userId)+' '+escHtmlWd(o.nickname||'익명')+'</span>').join(''):'';
  return {html,legendHtml};
}
/* iso → 대륙 한글명 (CONT: 대륙→iso 목록의 역방향) */
let _wdContOf=null;
/* 속령(자치령)은 CONT에서 기본 제외돼 있어(대륙별 출제 필터용) wdContOf가 빈 값을
   주는데, 위키 대륙별 정렬에서는 그래도 실제 위치한 대륙으로 묶여야 자연스럽다 */
const WD_TERR_CONT={aw:'na',cw:'na',gf:'sa',gg:'eu',gp:'na',gu:'oc',hk:'as',mo:'as',
  mq:'na',nc:'oc',pf:'oc',pr:'na',re:'af',vi:'na',yt:'af',
  as:'oc',ai:'na',bm:'na',bq:'na',ky:'na',cx:'as',cc:'as',ck:'oc',fk:'sa',fo:'eu',gi:'eu',gl:'na',im:'eu',je:'eu',ms:'na',nu:'oc',nf:'oc',mp:'oc',pn:'oc',bl:'na',sh:'af',mf:'na',pm:'na',sx:'na',tk:'oc',tc:'na',vg:'na',wf:'oc'};
function wdContOf(iso){
  if(!_wdContOf){
    _wdContOf={};
    for(const c in CONT)CONT[c].forEach(i=>_wdContOf[i]=c);
  }
  const c=_wdContOf[iso]||WD_TERR_CONT[iso];
  return c?(CONT_NAME[c]||c):'';
}

function wdOpen(){
  const el=document.getElementById('wd-screen');if(!el)return;
  el.classList.add('on');
  wdBuildList();
  wdBackToList();
  const inp=document.getElementById('wd-search');
  if(inp){inp.value='';wdFilter('');}
  wdRefreshAdminBtn();
  wdRefreshMyBtn();
}
function wdClose(){
  const el=document.getElementById('wd-screen');if(el)el.classList.remove('on');
}
function wdBackToList(){
  document.getElementById('wd-list-view').style.display='';
  document.getElementById('wd-detail').style.display='none';
}
async function wdRefreshAdminBtn(){
  const btn=document.getElementById('wd-admin-btn');if(!btn)return;
  const SA=window.SejiAccount;
  if(!SA||!SA.isAdmin||!SA.isAdmin()){btn.style.display='none';return;}
  btn.style.display='';
  try{
    const list=await SA.wikiPendingList();
    document.getElementById('wd-admin-count').textContent=list.length?'('+list.length+')':'';
  }catch(e){}
}
function wdRefreshMyBtn(){
  const btn=document.getElementById('wd-my-btn');if(!btn)return;
  const SA=window.SejiAccount;
  btn.style.display=(SA&&SA.isLoggedIn&&SA.isLoggedIn())?'':'none';
}

/* ── 국가 목록 (가나다순) + 검색 ── */
let _wdListBuilt=false;
function wdBuildList(){
  if(_wdListBuilt)return;
  _wdListBuilt=true;
  const box=document.getElementById('wd-list');
  const isos=Object.keys(COUNTRIES).sort((a,b)=>COUNTRIES[a].k.localeCompare(COUNTRIES[b].k,'ko'));
  box.innerHTML=isos.map(iso=>{
    const c=COUNTRIES[iso];
    return '<button type="button" class="wd-row" data-iso="'+iso+'">'
      +wdFlagImg(iso,28)
      +'<span class="wd-row-tx"><b>'+c.k+'</b><small>'+c.e+'</small></span>'
      +'<span class="wd-row-avs" data-iso="'+iso+'"></span>'
      +'<span class="wd-row-cc" data-iso="'+iso+'"></span>'
      +'<span class="wd-row-vc" data-iso="'+iso+'"></span>'
      +'<span class="wd-row-rg">'+wdContOf(iso)+'</span></button>';
  }).join('');
  box.querySelectorAll('.wd-row').forEach(r=>r.addEventListener('click',()=>wdShow(r.dataset.iso)));
  wdFillListMeta();
}
/* 검색하기 전에도 기여된 국가는 작은 프로필사진 원으로 미리 표시 + 업데이트순 정렬용 시각 수집 */
let _wdUpdatedAt={};
let _wdViewCounts={};
async function wdFillListMeta(){
  const SA=window.SejiAccount;
  if(!SA)return;
  try{
    const [historyMap,facts,commentCounts,viewCounts]=await Promise.all([
      SA.wikiFactHistory?SA.wikiFactHistory():{},
      SA.wikiApprovedFacts?SA.wikiApprovedFacts():{},
      SA.wikiCommentCounts?SA.wikiCommentCounts():{},
      SA.wikiViewCounts?SA.wikiViewCounts():{},
    ]);
    for(const iso in historyMap){
      const slot=document.querySelector('.wd-row-avs[data-iso="'+iso+'"]');
      if(slot)slot.innerHTML=wdAvatarStack(wdContribListFromHistory(historyMap[iso]),14,3);
    }
    for(const iso in commentCounts){
      const cc=document.querySelector('.wd-row-cc[data-iso="'+iso+'"]');
      if(cc&&commentCounts[iso])cc.innerHTML='<span data-ic="comment"></span>'+commentCounts[iso];
    }
    _wdViewCounts=viewCounts;
    wdPaintViewCounts();
    injectIcons(document.getElementById('wd-list'));
    _wdUpdatedAt={};
    for(const iso in facts)_wdUpdatedAt[iso]=facts[iso].updatedAt?new Date(facts[iso].updatedAt).getTime():0;
    wdApplySort();
  }catch(e){console.error('[지리위키] 목록 메타 표시 실패:',e);}
}
/* 목록 행에 조회수 표시(_wdViewCounts 갱신될 때마다 다시 그림) */
function wdPaintViewCounts(){
  for(const iso in _wdViewCounts){
    const vc=document.querySelector('.wd-row-vc[data-iso="'+iso+'"]');
    if(vc&&_wdViewCounts[iso])vc.innerHTML='<span data-ic="eye"></span>'+_wdViewCounts[iso];
  }
  injectIcons(document.getElementById('wd-list'));
}
/* '5168.5만'/'1.4억'/'921'(단위 없음) 같은 인구 표기를 실제 숫자로 변환 */
function wdParseCount(s){
  if(!s)return 0;
  const m=String(s).trim().match(/^([\d,.]+)\s*(억|만)?/);
  if(!m)return 0;
  let n=parseFloat(m[1].replace(/,/g,''))||0;
  if(m[2]==='억')n*=1e8;else if(m[2]==='만')n*=1e4;
  return n;
}
/* '98,480km²' 같은 면적 표기를 숫자로 변환 */
function wdParseArea(s){
  const m=String(s||'').replace(/,/g,'').match(/[\d.]+/);
  return m?parseFloat(m[0]):0;
}
const WD_CONT_ORDER=['아시아','유럽','아프리카','북아메리카','남아메리카','오세아니아'];
/* 가나다순 / 업데이트순(최근 커뮤니티 수정이 반영된 나라가 위로) / 조회수순 /
   대륙별 / 인구순 / 면적순 정렬 전환 */
let _wdSort='alpha';
function wdApplySort(){
  const box=document.getElementById('wd-list');if(!box)return;
  box.querySelectorAll('.wd-cont-header').forEach(h=>h.remove()); /* 대륙별 정렬 재실행 대비 이전 헤더 제거 */
  const rows=[...box.querySelectorAll('.wd-row')];
  rows.sort((a,b)=>{
    const isoA=a.dataset.iso,isoB=b.dataset.iso;
    if(_wdSort==='updated'){
      const ta=_wdUpdatedAt[isoA]||0,tb=_wdUpdatedAt[isoB]||0;
      if(ta!==tb)return tb-ta;
    }else if(_wdSort==='views'){
      const va=_wdViewCounts[isoA]||0,vb=_wdViewCounts[isoB]||0;
      if(va!==vb)return vb-va;
    }else if(_wdSort==='pop'){
      const pa=wdParseCount((DICT_DATA[isoA]||{}).pop),pb=wdParseCount((DICT_DATA[isoB]||{}).pop);
      if(pa!==pb)return pb-pa;
    }else if(_wdSort==='area'){
      const aa=wdParseArea((DICT_DATA[isoA]||{}).area),ab=wdParseArea((DICT_DATA[isoB]||{}).area);
      if(aa!==ab)return ab-aa;
    }else if(_wdSort==='continent'){
      const oa=WD_CONT_ORDER.indexOf(wdContOf(isoA)),ob=WD_CONT_ORDER.indexOf(wdContOf(isoB));
      if(oa!==ob)return oa-ob;
    }
    return COUNTRIES[isoA].k.localeCompare(COUNTRIES[isoB].k,'ko');
  });
  if(_wdSort==='continent'){
    /* 대륙 이름표를 행 사이에 끼워 넣는다(그리드 레이아웃에서도 한 줄 전체를 차지) */
    const frag=document.createDocumentFragment();
    let lastCont=null;
    rows.forEach(r=>{
      const c=wdContOf(r.dataset.iso);
      if(c!==lastCont){
        const h=document.createElement('div');h.className='wd-cont-header';h.textContent=c;
        frag.appendChild(h);lastCont=c;
      }
      frag.appendChild(r);
    });
    box.appendChild(frag);
  }else{
    rows.forEach(r=>box.appendChild(r));
  }
}
function wdSetSort(mode){
  _wdSort=mode;
  document.querySelectorAll('.wd-sort-btn').forEach(b=>b.classList.toggle('on',b.dataset.sort===mode));
  wdApplySort();
  wdFilter((document.getElementById('wd-search')||{}).value||'');
}
function wdFilter(q){
  q=(q||'').trim().toLowerCase();
  document.querySelectorAll('#wd-list .wd-row').forEach(r=>{
    const iso=r.dataset.iso,c=COUNTRIES[iso];
    if(!q){r.style.display=TERRITORIES.has(iso)?'none':'';return;} /* 해외 영토는 검색할 때만 */
    const hay=[c.k,c.e.toLowerCase(),iso,...(c.x||[])].join(' ').toLowerCase();
    r.style.display=hay.includes(q)?'':'none';
  });
  /* 대륙별 정렬 중 검색으로 그 대륙 나라가 전부 가려지면 이름표도 같이 숨김 */
  document.querySelectorAll('#wd-list .wd-cont-header').forEach(h=>{
    let sib=h.nextElementSibling,anyVisible=false;
    while(sib&&!sib.classList.contains('wd-cont-header')){
      if(sib.style.display!=='none'){anyVisible=true;break;}
      sib=sib.nextElementSibling;
    }
    h.style.display=anyVisible?'':'none';
  });
}

/* ── 섹션 렌더 도우미 ── */
function wdSec(title,inner,note){
  return inner?'<div class="wd-sec"><div class="wd-sec-t">'+title+(note?' <small class="wd-sec-note">'+note+'</small>':'')+'</div>'+inner+'</div>':'';
}
/* 구성비 그래프 — 선 길이는 100%를 기준으로 잰다.
   1위 값에 맞춰 늘이면 62%짜리가 바탕선을 꽉 채워서, 바탕선을 100% 자리로
   읽는 사람에게 '거의 전부'로 보인다. 62%는 62% 자리에 있어야 한다. */
function wdBars(rows){ /* rows: [[label,pct,color]] */
  return '<div class="wd-bars">'+rows.map(([lb,v,col])=>
    '<div class="wd-bar-row"><span class="wd-bar-lb">'+lb+'</span>'
    +'<span class="wd-bar-tr"><span class="wd-bar-f" style="width:'+Math.max(1.5,Math.min(100,v)).toFixed(1)+'%;background:'+col+'"></span></span>'
    +'<span class="wd-bar-v">'+v+'%</span></div>').join('')+'</div>';
}

/* ── 해외영토를 통한 접경 (사전 전용 보강) ──
   본토끼리는 안 닿아도 해외영토·특별행정구를 통해 국경을 맞대는 관계 —
   퀴즈 채점에는 쓰지 않고 사전 표시에만 더한다. [iso, 설명] */
const WD_XBORDERS={
fr:[['sr','프랑스령 기아나 국경'],['br','프랑스령 기아나 국경'],['nl','생마르탱 섬 분할']],
sr:[['fr','프랑스령 기아나'],['gf','']],
br:[['fr','프랑스령 기아나'],['gf','']],
gf:[['sr',''],['br','']],
nl:[['fr','카리브해 생마르탱 섬 분할']],
gb:[['es','지브롤터'],['cy','아크로티리·데켈리아 기지']],
es:[['gb','지브롤터']],
cy:[['gb','아크로티리·데켈리아 기지']],
cn:[['hk','특별행정구'],['mo','특별행정구']],
hk:[['cn','선전과 접경']],
mo:[['cn','주하이와 접경']],
dk:[['ca','한스섬 분할 (2022)']],
ca:[['dk','한스섬(그린란드) 분할']],
};
/* 기본 접경(BORDERS) + 해외영토 접경을 합친 목록과 주석 */
function wdNeighbors(iso){
  const base=((typeof BORDERS!=='undefined'&&BORDERS[iso])||[]).filter(n=>COUNTRIES[n]);
  const anno={};
  const extra=[];
  (WD_XBORDERS[iso]||[]).forEach(([n,lb])=>{
    if(!COUNTRIES[n]||base.includes(n)||extra.includes(n))return;
    extra.push(n);if(lb)anno[n]=lb;
  });
  return {list:[...base,...extra],anno};
}

/* 국기 이미지를 나라의 "가장 큰 조각" 크기에 꽉 채우는 SVG 패턴 — 비율을 유지하며
   자르면(cover) 세로로 긴 나라 등에서 국기 옆부분이 통째로 잘려 나가 오히려
   어색해서, 그냥 비율 무시하고(preserveAspectRatio=none) 조각 크기에 맞춰
   눌러서라도 꽉 채운다. flags/ 폴더(같은 origin, flag-icons SVG)라 네트워크
   문제로 못 뜰 일이 거의 없다. */
function wdFlagPatternDef(patId,iso){
  const url='flags/'+iso+'.svg';
  return '<pattern id="'+patId+'" patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width="1" height="1">'
    +'<image href="'+url+'" xlink:href="'+url+'" x="0" y="0" width="1" height="1" preserveAspectRatio="none"/>'
    +'</pattern>';
}
/* 나라 하나가 여러 조각으로 흩어져 있을 때, 진짜 작은 섬(제주도·훗카이도 등)까지
   전부 국기를 욱여넣으면 알아보기 힘들어지지만, 서사하라(모로코 실효지배 지역 /
   폴리사리오 "자유지대"로 지도가 반반 정도로 쪼개진 경우)처럼 조각들이 비슷한
   크기로 나뉜 경우는 둘 다 국기로 덮여야 자연스럽다. 그래서 "가장 큰 조각 하나만"
   이 아니라, 가장 큰 조각 면적의 일정 비율(WD_MAP_MIN_FRAG_RATIO) 이상인 조각은
   전부 국기 텍스처를 입히고, 그보다 확연히 작은(진짜 부속 섬 수준의) 조각만 국기
   배경색(WD_FLAG_BG — 문양이 아니라 바탕색, 예: 일본은 흰색)으로 단색 처리해
   자연스럽게 이어지게 한다. 배경 레이어는 안 깔고(투명 유지) 이 두 종류의
   채우기만 하고, 나라 구분은 테두리(검정, 본국 굵게·접경국 얇게)와 불투명도
   (접경국은 살짝 낮춤)로 한다. patternIso가 없으면(맥락용 회색) 그냥 단색만 칠한다. */
const WD_MAP_MIN_FRAG_RATIO=0.2;
function wdMiniMapAddIso(targetParts,defs,bbs,skip,i,solidFill,forBBox,patternIso,opacity){
  const items=[];
  const seenD=new Set(); /* 세계지도 원본이 같은 땅덩이를 다른 용도(호버 타깃 등)로
    똑같은 좌표로 두 번 넣어둔 경우가 있어(예: 프랑스 본토가 frx·France_mainland
    두 path로 중복) — d 속성이 완전히 같으면 같은 땅이므로 한 번만 그린다. */
  els4iso(i).forEach(el=>{
    if(skip(i,el))return;
    if((el.getAttribute('class')||'').includes('circlexx'))return;
    const paths=el.tagName==='path'?[el]:[...el.querySelectorAll('path')];
    paths.forEach(p=>{
      /* el 자체는 skip에 안 걸려도(예: #cn), querySelectorAll('path')로 펼치면
         그 안에 중첩된 분쟁지역(#tw 등)의 개별 path까지 딸려 나올 수 있어 —
         조각(p) 단위로도 다시 한번 skip 검사 */
      if(skip(i,p))return;
      const d=p.getAttribute('d');if(!d)return;
      if(seenD.has(d))return;
      seenD.add(d);
      let bbox=null;
      try{bbox=p.getBBox();}catch(e){}
      items.push({d,bbox});
      /* 화면 맞춤용 조각은 그룹(g)이 아닌 개별 패스 단위로 — 그룹 bbox는 흩어진
         섬 전체를 덮어 태평양 국가(키리바시 등)에서 지도가 무한정 넓어진다 */
      if(forBBox&&bbox&&(bbox.width||bbox.height))bbs.push(bbox);
    });
  });
  if(!items.length)return;
  const opAttr=opacity!=null?' opacity="'+opacity+'"':'';
  if(patternIso){
    const withBBox=items.filter(it=>it.bbox&&(it.bbox.width||it.bbox.height));
    const areaOf=it=>it.bbox.width*it.bbox.height;
    const main=withBBox.length?withBBox.reduce((a,b)=>(areaOf(b)>areaOf(a)?b:a)):null;
    const mainArea=main?areaOf(main):0;
    const bgColor=(typeof WD_FLAG_BG!=='undefined'&&WD_FLAG_BG[patternIso])
      ||(typeof WD_FLAG_COLORS!=='undefined'&&WD_FLAG_COLORS[patternIso]&&WD_FLAG_COLORS[patternIso][0])||solidFill;
    if(main){
      const patId='wdfp-'+patternIso;
      defs.push(wdFlagPatternDef(patId,patternIso));
    }
    items.forEach(it=>{
      const isBigEnough=it.bbox&&mainArea>0&&(areaOf(it)/mainArea)>=WD_MAP_MIN_FRAG_RATIO;
      if(main&&(it===main||isBigEnough))targetParts.push('<path d="'+it.d+'" fill="url(#wdfp-'+patternIso+')"'+opAttr+'/>');
      else targetParts.push('<path d="'+it.d+'" fill="'+bgColor+'"'+opAttr+'/>');
    });
  }else{
    items.forEach(it=>targetParts.push('<path d="'+it.d+'" fill="'+solidFill+'"/>'));
  }
}
/* ── 접경국 미니 지도 ──
   이 나라와 접경국을 각자의 국기로 채운다(가장 큰 조각만 텍스처, 나머지는 대표색
   단색, 배경 없이 투명). 나라 구분은 검정 테두리(본국 굵게·접경국 얇게)와
   불투명도(접경국은 살짝 낮춤)로 한눈에 구별되게 한다. 세계지도(world-svg)에서
   해당 나라들의 패스를 복제해 상세 페이지 안에 작게 그린다. 주변 맥락용으로
   접경국의 접경국까지 회색으로 깔아준다. */
function wdMiniMapSVG(iso){
  if(typeof els4iso==='undefined')return '';
  const nbs=wdNeighbors(iso).list;
  const ring=new Set();
  nbs.forEach(n=>((BORDERS[n]||[])).forEach(m=>{if(m!==iso&&!nbs.includes(m)&&COUNTRIES[m])ring.add(m);}));
  let minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;
  /* 본토에서 멀리 떨어진 속령은 정답 확인 지도와 같은 규칙으로 화면 맞춤에서 제외 */
  const skip=(i,el)=>{
    if(i==='dk'&&(el.classList.contains('gl')||el.closest('#gl')))return true;
    if(i==='fr'&&el.closest('#gf'))return true;
    if(i==='us'&&(el.closest('#ak')||el.closest('#hi')))return true;
    if(i==='ru'){try{const b=el.getBBox();if(b.x>2400)return true;}catch(e){}}
    /* 대만(#tw)이 세계지도 원본에서 중국(#cn) 그룹 안에 자식으로 중첩돼 있어서,
       중국을 그릴 때 querySelectorAll('path')가 대만 영역까지 같이 쓸어담아
       중국 국기로 덮어버리는 문제가 있었다 — 대만은 독립국으로 취급해 항상 제외.
       코소보·팔레스타인·서사하라는 세계지도에서 이미 별도 그룹이라 이 문제가 없음. */
    if(i==='cn'&&el.closest('#tw'))return true;
    return false;
  };
  /* 코소보·팔레스타인은 세계지도 원본에서 "주장국"(세르비아·이스라엘) 자체의
     path가 이 지역까지 구멍 없이 통째로 칠해져 있어서 — 세르비아/이스라엘이
     본국으로 보일 때(맨 위에 그려짐) 밑에 접경국으로 깔린 코소보/팔레스타인을
     덮어버리는 문제가 있었다(실측: 코소보 69%, 팔레스타인 50% 면적이 가려짐).
     독립국으로 취급해 항상 맨 위(본국보다도 위)에 그려서 절대 안 가려지게 한다.
     대만은 이미 위 skip()에서 중국과 아예 분리했지만 혹시 몰라 여기도 포함. */
  const WD_DISPUTED_ON_TOP=new Set(['xk','ps','tw']);
  const ringParts=[],nbParts=[],homeParts=[],topParts=[];
  const bbs=[];
  const defs=[];
  /* 화면 맞춤은 본국 기준 — 접경국은 잘려도 본국이 크게 보이는 쪽을 우선한다 */
  [...ring].forEach(i=>wdMiniMapAddIso((WD_DISPUTED_ON_TOP.has(i)&&i!==iso)?topParts:ringParts,defs,bbs,skip,i,'#2b3442',false)); /* 맥락: 회색 단색 */
  nbs.forEach(i=>wdMiniMapAddIso((WD_DISPUTED_ON_TOP.has(i)&&i!==iso)?topParts:nbParts,defs,bbs,skip,i,COLOR_MAP.c2,false,i,0.6));/* 접경국: 큰 조각엔 국기(살짝 반투명), 얇은 테두리 */
  wdMiniMapAddIso(homeParts,defs,bbs,skip,iso,COLOR_MAP.c1,true,iso,1);             /* 이 나라: 큰 조각엔 국기(완전 불투명), 굵은 테두리 (여기에 화면 맞춤) */
  if(bbs.length){
    /* 본토(가장 큰 조각)에서 멀리 떨어진 해외영토·섬은 화면 맞춤에서 자동 제외
       (네덜란드 카리브 섬들, 노르웨이 스발바르 등) */
    const main=bbs.reduce((a,b)=>(b.width*b.height>a.width*a.height?b:a));
    const diag=Math.hypot(main.width,main.height);
    const cx=main.x+main.width/2,cy=main.y+main.height/2;
    bbs.forEach(b=>{
      /* 일본 남서제도·미국 알류샨 열도처럼 본토에서 멀리 흩어진 부속도서까지
         다 담으려고 화면을 너무 축소하지 않도록, 포함 반경을 좁게 잡는다
         (멀리 있는 작은 섬은 화면 맞춤 계산에서 빠져 잘려도 어쩔 수 없음) */
      if(Math.hypot(b.x+b.width/2-cx,b.y+b.height/2-cy)>Math.max(diag*0.5,20))return;
      minX=Math.min(minX,b.x);minY=Math.min(minY,b.y);maxX=Math.max(maxX,b.x+b.width);maxY=Math.max(maxY,b.y+b.height);
    });
  }
  if(minX>1e8||!(ringParts.length+nbParts.length+homeParts.length+topParts.length))return '';
  const w=maxX-minX,h=maxY-minY;
  /* 화면을 최대한 꽉 채우도록 여백을 최소화(예전엔 0.45라 너무 축소돼 보였음) */
  const pad=Math.max(Math.max(w,h)*0.12,3);
  const vx=minX-pad,vy=minY-pad,vw=w+pad*2,vh=h+pad*2;
  const sw=Math.max(vw,vh)/300; /* 화면상 약 1px 국경선 기준 단위 */
  const legend=nbs.length
    ?'<div class="wd-map-lg"><span><i class="wd-map-lg-ln" style="border-top-width:3px"></i>'+COUNTRIES[iso].k+'</span><span><i class="wd-map-lg-ln" style="border-top-width:1.4px;opacity:.6"></i>접경국</span></div>'
    :'<div class="wd-map-lg"><span><i class="wd-map-lg-ln" style="border-top-width:3px"></i>'+COUNTRIES[iso].k+'</span></div>';
  return '<div class="wd-map"><svg viewBox="'+vx.toFixed(2)+' '+vy.toFixed(2)+' '+vw.toFixed(2)+' '+vh.toFixed(2)+'" preserveAspectRatio="xMidYMid meet" xmlns:xlink="http://www.w3.org/1999/xlink">'
    +'<defs>'+defs.join('')+'</defs>'
    +'<g stroke="#161e2b" stroke-width="'+sw.toFixed(3)+'">'+ringParts.join('')+'</g>'
    +'<g stroke="#000" stroke-width="'+(sw*1.3).toFixed(3)+'" stroke-linejoin="round">'+nbParts.join('')+'</g>'
    +'<g stroke="#000" stroke-width="'+(sw*2.6).toFixed(3)+'" stroke-linejoin="round">'+homeParts.join('')+'</g>'
    +'<g stroke="#000" stroke-width="'+(sw*1.3).toFixed(3)+'" stroke-linejoin="round">'+topParts.join('')+'</g>'
    +'</svg>'+legend+'</div>';
}

/* ── 국가 상세 ── */
let _wdCurIso=null;
/* 수도가 여럿이면 '라파스(행정)·수크레(헌법)'처럼 행정수도가 맨 앞이다.
   맨 앞(행정수도)만 크게 해발과 함께, 나머지는 한 줄 아래 작게 붙인다. */
function wdCapHtml(cap,elev){
  const parts=String(cap).split('·').map(p=>{const m=p.trim().match(/^(.*?)\((.*?)\)$/);
    return m?{n:m[1].trim(),r:m[2].trim()}:{n:p.trim(),r:''};});
  const [a,...rest]=parts;
  let h=a.n+(elev?' ('+elev+')':'')+(a.r?' <em class="wd-cap-role">'+a.r+'</em>':'');
  if(rest.length)h+='<small class="wd-cap-alt">'+rest.map(p=>p.n+(p.r?' ('+p.r+')':'')).join(' · ')+'</small>';
  return h;
}
function wdShow(iso){
  const c=COUNTRIES[iso];if(!c)return;
  const d=DICT_DATA[iso]||{};
  _wdCurIso=iso;
  document.getElementById('wd-list-view').style.display='none';
  const det=document.getElementById('wd-detail');
  det.style.display='';
  det.scrollTop=0;

  /* 기본 정보 그리드 — CSV/게임 데이터 기반, 댓글만 가능(직접 수정 불가) */
  const more=(typeof DICT_MORE!=='undefined'&&DICT_MORE[iso])||null; /* [수도 해발, 공용어, 통화] */
  const info=[];
  /* 해발은 고산 기후를 짐작할 단서가 되는 1,500m 이상일 때만 적는다 */
  const high=v=>parseInt(v,10)>=1500;
  if(d.cap)info.push(['수도',wdCapHtml(d.cap,more&&high(more[0])?more[0]:'')]);
  if(d.big)info.push(['최대도시',d.big.replace(/\s*\((\d+)m\)/,(m,v)=>high(v)?' (해발 '+v+'m)':'')]);
  if(d.pop)info.push(['인구',d.pop]);
  if(d.gdp&&d.gdp!=='-')info.push(['GDP (명목)',d.gdp]);
  if(d.pc&&d.pc!=='-')info.push(['1인당 GDP',d.pc]);
  if(d.area)info.push(['면적',d.area]);
  if(more&&more[1])info.push(['공용어',more[1]]);
  if(more&&more[2])info.push(['통화',more[2]]);
  if(d.rg)info.push(['지역',d.rg]);
  const infoHtml='<div class="wd-info">'+info.map(([k,v])=>'<div class="wd-info-it"><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>';

  /* 접경국 — 퀴즈 정답 확인과 같은 색의 미니 지도 + 칩(bq-nb, 누르면 그 나라로 이동)
     해외영토·특별행정구를 통한 접경도 포함(주석 병기) */
  const nbInfo=wdNeighbors(iso);
  const nb=nbInfo.list;
  let nbHtml='';
  try{nbHtml+=wdMiniMapSVG(iso);}catch(e){}
  nbHtml+=nb.length
    ?'<div class="bq-neighbors wd-nbs">'+nb.map(n=>'<button type="button" class="bq-nb wd-nb" data-iso="'+n+'">'+wdFlagImg(n,16)+' '+COUNTRIES[n].k
      +(nbInfo.anno[n]?' <small class="wd-nb-anno">('+nbInfo.anno[n]+')</small>':'')+'</button>').join('')+'</div>'
    :'<div class="wd-none">국경을 맞댄 나라가 없어요 (섬나라 또는 데이터 없음)</div>';

  /* 종교 (원그래프 데이터 있으면 상세, 없으면 주요 종교만) */
  let relHtml='';
  if(typeof RELIG2_DATA!=='undefined'&&RELIG2_DATA[iso]){
    relHtml=wdBars(RELIG2_DATA[iso].slice(0,4).map(([i,v])=>[RELIG2_NAME[i],v,RELIG2_COLOR[i]]));
  }else if(typeof RELIGION_DATA!=='undefined'&&RELIGION_DATA[iso]){
    const r=RELIGION_DATA[iso];
    relHtml='<div class="wd-plain">주요 종교: <b>'+rqRelKo(r.r1)+'</b>'+(r.p2>=5?' · 2위 '+rqRelKo(r.r2)+' 약 '+Math.round(r.p2)+'%':'')+'</div>';
  }

  /* 수출 구조 (상위 6개 품목) */
  let expHtml='';
  const tx=(typeof TRADE_DATA!=='undefined'&&TRADE_DATA[iso]&&TRADE_DATA[iso].x)||null;
  if(tx&&tx.length)expHtml=wdBars(tx.slice(0,6).map(([code,v])=>[HS2_KO[code]||('품목 '+code),v,hsColor(code)]));

  /* 에너지 구성 + 스토리 */
  let enHtml='';
  const en=(typeof ENERGY_DATA!=='undefined'&&ENERGY_DATA[iso])||null;
  if(en&&en.length){
    enHtml=wdBars(en.slice(0,6).map(([i,v])=>[ENERGY_NAME[i],v,ENERGY_COLOR[i]]));
    if(typeof ENERGY_STORY!=='undefined'&&ENERGY_STORY[iso])enHtml+='<div class="wd-plain">'+ENERGY_STORY[iso]+'</div>';
  }

  /* 기후 — 지점 칩을 누르면 그 지점의 기후그래프로 전환 */
  let clHtml='';
  _wdClimateLocs=[];
  if(typeof CLIMATE_LOC!=='undefined'){
    const locs=CLIMATE_LOC.filter(l=>l.cc===iso);
    if(locs.length){
      const sorted=[...locs].sort((a,b)=>(b.ex?1:0)-(a.ex?1:0));
      _wdClimateLocs=sorted;
      const chips=sorted.slice(0,12).map((l,i)=>'<button type="button" class="bq-nb wd-cl-chip'+(i===0?' on':'')+'" data-ci="'+i+'">'+cqCityName(l)+' <b>'+l.cl+'</b></button>').join('');
      clHtml='<div class="wd-none" style="margin-bottom:.3rem">지점을 누르면 그 지점의 기후그래프가 보여요</div>'
        +'<div class="bq-neighbors wd-nbs">'+chips+(locs.length>12?'<span class="wd-none" style="align-self:center">외 '+(locs.length-12)+'곳</span>':'')+'</div>'
        +'<div class="wd-chart" id="wd-chart-box">'+wdChartInner(sorted[0])+'</div>';
    }
  }

  /* 하천 — 이 나라를 지나는 세계 주요 하천 + 경유 국가(흐르는 경로) */
  let rvHtml='';
  if(typeof RIVERS!=='undefined'){
    const rs=RIVERS.filter(r=>(r.c||[]).includes(iso));
    if(rs.length){
      rvHtml='<div class="wd-rvs">'+rs.map(r=>{
        const names=(r.c||[]).filter(i=>COUNTRIES[i]).map(i=>i===iso?'<b>'+COUNTRIES[i].k+'</b>':COUNTRIES[i].k);
        return '<div class="wd-rv-row"><span class="bq-nb">'+r.ko+'</span><span class="wd-rv-route">경유: '+names.join(' · ')+'</span></div>';
      }).join('')+'</div>';
    }
  }

  /* 주요 도시 — 수도·최대도시·기후 지점 중 설명이 있는 도시들 */
  let ctHtml='';
  if(typeof DICT_CITY!=='undefined'){
    const cand=[];
    const push=n=>{if(n&&DICT_CITY[n]&&!cand.includes(n))cand.push(n);};
    String(d.cap||'').split('·').forEach(p=>push(p.replace(/\(.*?\)/g,'').trim()));
    push(String(d.big||'').replace(/\s*\(.*?\)/g,'').trim());
    _wdClimateLocs.forEach(l=>push(cqCityName(l)));
    if(cand.length)ctHtml='<div class="wd-cities">'+cand.slice(0,7).map(n=>'<div class="wd-city-row"><b>'+n+'</b><span>'+DICT_CITY[n]+'</span></div>').join('')+'</div>';
  }

  det.style.removeProperty('--wd-c1');det.style.removeProperty('--wd-c2'); /* 이전 나라 테마색 잔상 방지 */
  det.innerHTML=
    '<button type="button" class="wd-back" id="wd-back-btn"><span data-ic="back"></span>목록으로</button>'
    +'<div class="wd-theme-bar" id="wd-theme-bar"></div>'
    +'<div class="wd-head">'+wdFlagImg(iso,64,'big')
    +'<div class="wd-head-tx"><h2>'+c.k+'</h2><small>'+c.e+' · '+wdContOf(iso)+'<span id="wd-view-count" class="wd-view-count"></span></small></div></div>'
    +'<div class="wd-fact" id="wd-fact-box"><div id="wd-fact-text">'+wdFactSectionsHTML(iso,d.fact||'')+'</div>'
      +'<div id="wd-blame-legend" class="wd-blame-legend" style="display:none"></div>'
      +'<div class="wd-fact-actions"><button type="button" class="wd-edit-btn" id="wd-edit-btn">✎ 설명 수정 제안</button>'
      +'<span class="wd-my-status" id="wd-my-status"></span></div></div>'
    +infoHtml
    +'<div class="wd-sections-2col">'
    +wdSec('접경국',nbHtml)
    +wdSec('주요 도시',ctHtml)
    +wdSec('종교 구성',relHtml)
    +wdSec('수출 구조 (상위 품목)',expHtml)
    +wdSec('에너지 구성',enHtml)
    +wdSec('기후',clHtml)
    +wdSec('지나는 주요 하천',rvHtml)
    +'</div>'
    +'<div class="wd-sec"><div class="wd-sec-t">댓글<span id="wd-comment-count"></span> <small class="wd-sec-note">정보 오류 제보나 의견 — 위 정보들은 여기서 직접 수정되지 않아요</small></div>'
      +'<div id="wd-comments-list" class="wd-comments">불러오는 중…</div>'
      +'<div class="wd-comment-input"><textarea id="wd-comment-text" rows="2" placeholder="댓글을 남기려면 로그인하세요"></textarea>'
      +'<button type="button" id="wd-comment-submit">등록</button></div></div>';
  injectIcons(det);
  document.getElementById('wd-back-btn').addEventListener('click',wdBackToList);
  det.querySelectorAll('.wd-nb').forEach(b=>b.addEventListener('click',()=>wdShow(b.dataset.iso)));
  det.querySelectorAll('.wd-cl-chip').forEach(b=>b.addEventListener('click',()=>{
    const l=_wdClimateLocs[+b.dataset.ci];if(!l)return;
    det.querySelectorAll('.wd-cl-chip').forEach(x=>x.classList.toggle('on',x===b));
    const box=document.getElementById('wd-chart-box');
    if(box)box.innerHTML=wdChartInner(l);
  }));
  document.getElementById('wd-edit-btn').addEventListener('click',()=>wdOpenEditModal(iso));
  document.getElementById('wd-comment-submit').addEventListener('click',()=>wdSubmitComment(iso));
  {
    const SA=window.SejiAccount;
    const ta=document.getElementById('wd-comment-text');
    if(ta&&SA&&SA.isLoggedIn&&SA.isLoggedIn())ta.placeholder='이 나라 정보에 대한 의견이나 오류 제보를 남겨주세요';
  }

  wdEnhanceFact(iso);
  wdLoadComments(iso);
  wdApplyFlagTheme(iso);
  wdLoadViewCount(iso);
}
/* 국가 상세 페이지를 열 때 조회수 +1 기록 후, 갱신된 조회수를 헤드에 표시 —
   목록 화면(조회수순 정렬)도 같이 갱신해서 목록으로 돌아갔을 때 바로 반영되게 함 */
async function wdLoadViewCount(iso){
  const SA=window.SejiAccount;if(!SA)return;
  try{
    if(SA.wikiRecordView)await SA.wikiRecordView(iso);
    const counts=SA.wikiViewCounts?await SA.wikiViewCounts():{};
    _wdViewCounts=counts;
    wdPaintViewCounts();
    if(_wdCurIso!==iso)return;
    const el=document.getElementById('wd-view-count');
    if(el&&counts[iso]){el.innerHTML=' · <span data-ic="eye"></span>'+counts[iso];injectIcons(el);}
  }catch(e){console.error('[지리위키] 조회수 처리 실패:',e);}
}
/* 기후그래프 카드 내부(그래프 + 캡션 + 도시 설명)
   ──────────────────────────────────────────────────────────────────────────
   퀴즈 카드(cqChartSVG)는 140px짜리를 여러 장 나란히 놓고 비교하는 화면이라
   막대(최저~최고 범위)로 압축해 그린다. 여기는 나라 하나를 크게 펼쳐 보는
   화면이라 얘기가 다르다 — Abyss 국가 아틀라스와 같은 성격이라, 거기서 쓰는
   그래프(기온 선 + 강수 막대를 한 칸에 겹치고, 축을 -10~30°C·0~150mm
   기본으로 두되 모자라면 10°C·50mm 단위로 늘어나는 방식)를 그대로 옮겨 왔다.
   클래스 이름은 main.css 에 이미 있는 다른 뜻의 .cl-* (완료 목록 모달)와
   겹치지 않게 wcc- 를 쓴다. */
let _wdClimateLocs=[];
const WCC_T_LO=-10, WCC_T_HI=30, WCC_T_STEP=10, WCC_T_PX=2.6;
const WCC_P_HI=150, WCC_P_STEP=50, WCC_P_PX=0.5;
function wdClimateChartSVG(loc){
  const W=560, PL=34, PR=40, PT=12, PB=22;
  const plotW=W-PL-PR;
  const mean=loc.tmin.map((v,i)=>(v+loc.tmax[i])/2);

  const stepDown=(v,step)=>Math.floor(v/step)*step;
  const stepUp=(v,step)=>Math.ceil(v/step)*step;
  const tLo=Math.min(WCC_T_LO,stepDown(Math.min.apply(null,mean),WCC_T_STEP));
  const tHi=Math.max(WCC_T_HI,stepUp(Math.max.apply(null,mean),WCC_T_STEP));
  const pHi=Math.max(WCC_P_HI,stepUp(Math.max.apply(null,loc.prec),WCC_P_STEP));

  const tH=(tHi-tLo)*WCC_T_PX, pH=pHi*WCC_P_PX;
  const plotH=Math.max(tH,pH);

  const x=i=>PL+plotW*(i+.5)/12;
  const yT=v=>PT+(tHi-v)*WCC_T_PX;
  const yP=v=>PT+plotH-v*WCC_P_PX;
  const bw=plotW/12*0.52;

  let tgrid='',ttick='';
  for(let t=tLo;t<=tHi+WCC_T_STEP*0.01;t+=WCC_T_STEP){
    const y=yT(t);
    tgrid+='<line class="wcc-grid'+(t===0?' zero':'')+'" x1="'+PL+'" x2="'+(W-PR)+'" y1="'+y.toFixed(1)+'" y2="'+y.toFixed(1)+'"/>';
    ttick+='<text class="wcc-y" x="'+(PL-6)+'" y="'+(y+3).toFixed(1)+'">'+t+'°</text>';
  }
  let ptick='';
  for(let p=0;p<=pHi+WCC_P_STEP*0.01;p+=WCC_P_STEP){
    const y=yP(p);
    ptick+='<text class="wcc-y2" x="'+(W-PR+8)+'" y="'+(y+3).toFixed(1)+'">'+p+'</text>'
      +'<line class="wcc-tick2" x1="'+(W-PR)+'" x2="'+(W-PR+4)+'" y1="'+y.toFixed(1)+'" y2="'+y.toFixed(1)+'"/>';
  }
  let pbars='';
  loc.prec.forEach((v,i)=>{
    const y1=yP(v), y0=yP(0);
    pbars+='<rect class="wcc-p" x="'+(x(i)-bw/2).toFixed(1)+'" y="'+y1.toFixed(1)
      +'" width="'+bw.toFixed(1)+'" height="'+Math.max(0,y0-y1).toFixed(1)+'"/>';
  });
  const tpts=mean.map((v,i)=>x(i).toFixed(1)+','+yT(v).toFixed(1)).join(' ');
  let tdots='';
  mean.forEach((v,i)=>{tdots+='<circle class="wcc-d" cx="'+x(i).toFixed(1)+'" cy="'+yT(v).toFixed(1)+'" r="2.6"/>';});

  const totalH=PT+plotH+PB;
  let h='<svg class="wcc-chart" viewBox="0 0 '+W+' '+totalH+'" role="img" aria-label="월별 기온과 강수량 — 왼쪽은 기온, 오른쪽은 강수량">';
  h+=tgrid+ttick+ptick;
  h+=pbars;
  h+='<polyline class="wcc-t" points="'+tpts+'"/>'+tdots;
  ['1','4','7','10'].forEach(mo=>{const i=+mo-1;
    h+='<text class="wcc-x" x="'+x(i).toFixed(1)+'" y="'+(totalH-4)+'">'+mo+'월</text>';});
  h+='</svg>';
  return h;
}
function wdChartInner(l){
  const blurb=(typeof DICT_CITY!=='undefined'&&DICT_CITY[cqCityName(l)])||'';
  return '<div class="wd-chart-cap">'+cqCityName(l)+' ('+l.cl+') 기후그래프 · '
    +(l.lat>=0?'북위 ':'남위 ')+Math.abs(l.lat).toFixed(1)+'°</div>'
    +wdClimateChartSVG(l)
    +(blurb?'<div class="wd-city-blurb">'+blurb+'</div>':'');
}

/* ══════════ 설명 갈래 나누기 ══════════
   위키 설명은 원래 지리 소개 한 문단이었는데, 커뮤니티가 덧붙이면서 대부분
   스포츠 이야기(올림픽·월드컵·크리켓 성적)로 길어졌다. 241개 나라 중 238개가
   그렇다. 한 덩어리로 두면 지리를 보러 온 사람에게 읽기 어려워서, 보여줄 때
   세 갈래로 갈라 놓는다.

   원본 지리 소개는 DICT_DATA에 그대로 남아 있어서 그것을 앞에서 떼면
   커뮤니티가 덧붙인 부분만 남는다. 저장된 글 자체는 건드리지 않는다 —
   수정 제안은 예전처럼 한 편집창에서 전체를 다룬다. */
/* 이 낱말이 하나만 있어도 스포츠 이야기로 본다 */
const WD_SPORT_STRONG=/올림픽|월드컵|크리켓|FIFA|피파|대표팀|국가대표|메달|우승|준우승|예선|본선|리그|그랑프리|챔피언|아시안게임|코파|네이션스리그|프로야구|프리미어리그|분데스리가|라리가|세리에|NBA|MLB|UFC|축구|야구|농구|배구|럭비|하키|육상|양궁|태권도|유도|복싱|레슬링|역도|사격|펜싱|사이클|골프|테니스|탁구|배드민턴|핸드볼|마라톤|스모|스케이팅|컬링|봅슬레이|알파인|스키 점프|F1|결승|준결승|4강|8강|16강|32강|승부차기|조별리그|토너먼트|챔피언스리그|유로파리그|선수권|득점|어시스트|홈런|타율|방어율|트로피|승점|출전권|패럴림픽|우승컵|리그전|플레이오프/;
/* 혼자서는 애매한 낱말 — '스키 관광', '경기 침체'처럼 스포츠가 아닌 쓰임이 있다 */
const WD_SPORT_WEAK=/선수|감독|구단|경기장|출전|승리|패배|무승부|골|스키|수영|조정|경기/;
/* 점수 표기(1:0, 3대 2)는 그 자체로 경기 결과다 */
const WD_SPORT_SCORE=/\d+\s*[:대]\s*\d+/;
function wdIsSport(sentence){
  if(WD_SPORT_STRONG.test(sentence))return true;
  if(WD_SPORT_SCORE.test(sentence)&&WD_SPORT_WEAK.test(sentence))return true;
  /* 약한 낱말은 둘 이상 겹칠 때만 */
  let n=0;const re=new RegExp(WD_SPORT_WEAK.source,'g');
  while(re.exec(sentence)){n++;if(n>=2)return true;}
  return false;
}
/* 문장 단위로 자른다. 한국어 서술문은 대부분 '다.'로 끝난다. */
function wdSentences(text){
  return String(text||'')
    .split(/\n{2,}/).join(' ')
    .split(/(?<=[.!?])\s+/)
    .map(x=>x.trim()).filter(Boolean);
}
/* 비교용으로 문장을 깎는다 — 띄어쓰기·문장부호·문체 차이는 무시하고 뼈대만 본다 */
function wdSentKey(s){
  return String(s||'').replace(/(습니다|입니다|합니다)/g,'다').replace(/[^가-힣0-9a-zA-Z]/g,'');
}
/* 지리 소개가 어디까지인지 찾는다.
   보통은 원문(DICT_DATA)이 앞에 그대로 붙어 있어 그 길이만큼 떼면 되지만,
   커뮤니티가 원문 자체를 손질하면 그 방법이 통하지 않는다. 그때는 문장 단위로
   맞춰 보고, 원문 문장 수만큼은 지리로 쳐 준다. 이렇게 해야 원문이 한 번 바뀌어도
   스포츠 이야기가 지리 칸에 쏟아지지 않는다. */
function wdGeoSentenceCount(sents,baseSents){
  if(!baseSents.length)return sents.length?1:0;
  const keys={};baseSents.forEach(x=>{keys[wdSentKey(x)]=1;});
  let n=0;
  for(let i=0;i<sents.length;i++){
    const known=!!keys[wdSentKey(sents[i])];
    if(known){n=i+1;continue;}
    /* 원문 자리 안이고 스포츠 이야기가 아니면 손질된 지리 문장으로 본다 */
    if(i<baseSents.length&&!wdIsSport(sents[i])){n=i+1;continue;}
    break;
  }
  return n||1;
}
/* 저장된 글이 예전 문체('…했다')여도 화면에는 늘 '합니다체'로 나가게 한다 */
function wdStyle(text){
  return typeof wdNormalizeStyle==='function'?wdNormalizeStyle(text):String(text||'');
}
/* {geo, sport, etc} — 지리 소개 · 스포츠 · 그 밖 */
function wdSplitFact(iso,fact){
  const base=((typeof DICT_DATA!=='undefined'&&DICT_DATA[iso])||{}).fact||'';
  const whole=String(fact||'');
  let geo=whole,rest='';
  if(base&&whole.indexOf(base)===0){rest=whole.slice(base.length).trim();geo=base;}
  else if(base){
    const sents=wdSentences(whole),baseSents=wdSentences(base);
    const n=wdGeoSentenceCount(sents,baseSents);
    geo=sents.slice(0,n).join(' ');rest=sents.slice(n).join(' ');
  }
  const sport=[],etc=[];
  wdSentences(rest).forEach(x=>{(wdIsSport(x)?sport:etc).push(x);});
  return {geo:geo,sport:sport.join(' '),etc:etc.join(' ')};
}
/* 갈래별 상자로 그린다. 커뮤니티가 덧붙인 게 없으면 지리 한 덩어리만 나온다. */
function wdFactSectionsHTML(iso,fact){
  const p=wdSplitFact(iso,wdStyle(fact));
  const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let h='<div class="wd-sec"><div class="wd-sec-b">'+esc(p.geo)+'</div></div>';
  if(p.sport)h+='<div class="wd-sec wd-sec-sport"><div class="wd-sec-h">스포츠</div><div class="wd-sec-b">'+esc(p.sport)+'</div></div>';
  if(p.etc)h+='<div class="wd-sec wd-sec-etc"><div class="wd-sec-h">그 밖의 이야기</div><div class="wd-sec-b">'+esc(p.etc)+'</div></div>';
  return h;
}

/* ══════════ 위키 편집: 설명(fact) 수정 제안 + 승인 반영 표시 ══════════ */
async function wdEnhanceFact(iso){
  const SA=window.SejiAccount;if(!SA)return;
  try{
    const [facts,historyMap]=await Promise.all([
      SA.wikiApprovedFacts(),
      SA.wikiFactHistory?SA.wikiFactHistory():{},
    ]);
    if(_wdCurIso!==iso)return; /* 그 사이 다른 나라로 넘어갔으면 무시 */
    const rec=facts[iso];
    const history=historyMap[iso]||[];
    if(rec&&rec.fact){
      window._wdFactRaw=window._wdFactRaw||{};window._wdFactRaw[iso]=rec.fact;
      const box=document.getElementById('wd-fact-text');
      const legendBox=document.getElementById('wd-blame-legend');
      const render=highlight=>{
        if(!box)return;
        if(highlight&&history.length){
          const {html,legendHtml}=wdRenderBlame(history,(DICT_DATA[iso]||{}).fact||'');
          box.innerHTML=html;
          if(legendBox){legendBox.innerHTML=legendHtml;legendBox.style.display=legendHtml?'':'none';}
        }else{
          box.innerHTML=wdFactSectionsHTML(iso,rec.fact);
          if(legendBox){legendBox.innerHTML='';legendBox.style.display='none';}
        }
      };
      render(false);
      const badge=document.getElementById('wd-fact-box');
      if(badge&&!badge.querySelector('.wd-edited-badge')){
        const contribs=wdContribListFromHistory(history);
        const b=document.createElement('div');b.className='wd-edited-badge';
        b.innerHTML='✓ 커뮤니티 편집 반영됨'+wdAvatarStack(contribs,16)
          +(history.length?'<label class="wd-diff-toggle"><input type="checkbox" id="wd-diff-chk">커뮤니티 수정내용 보기</label>':'');
        badge.insertBefore(b,badge.firstChild);
        const chk=document.getElementById('wd-diff-chk');
        if(chk)chk.addEventListener('change',()=>render(chk.checked));
      }
    }
  }catch(e){console.error('[지리위키] 설명 반영 조회 실패:',e);}
  if(!SA.isLoggedIn||!SA.isLoggedIn())return;
  try{
    const mine=await SA.wikiMyEdits(iso);
    if(_wdCurIso!==iso||!mine.length)return;
    const latest=mine[0];
    const st=document.getElementById('wd-my-status');
    if(!st)return;
    if(latest.status==='pending')st.textContent='내 제안: 승인 대기 중';
    else if(latest.status==='approved')st.textContent='내 제안: 승인됨';
    else if(latest.status==='rejected')st.textContent='내 제안: 반려됨'+(latest.admin_note?' ('+latest.admin_note+')':'');
  }catch(e){console.error('[지리위키] 내 제안 상태 조회 실패:',e);}
}
let _wdEditModal=null;
function wdEnsureEditModal(){
  if(_wdEditModal)return _wdEditModal;
  const m=document.createElement('div');
  m.className='acct-ov';m.id='wd-edit-modal';
  m.innerHTML='<div class="acct-card" style="position:relative;width:min(480px,92vw)">'
    +'<button class="acct-x" type="button" id="wd-edit-close">✕</button>'
    +'<h2 id="wd-edit-title">설명 수정 제안</h2>'
    +'<div class="sub">승인되면 이 나라의 특징 설명이 바뀌어요. 관리자 검토 후 반영됩니다.</div>'
    +'<textarea id="wd-edit-textarea" rows="7" style="width:100%;background:var(--sf2);border:1px solid var(--bd);border-radius:8px;color:var(--tx);font-family:inherit;font-size:.863rem;padding:.6rem;resize:vertical;margin-bottom:.7rem"></textarea>'
    +'<button class="acct-btn" type="button" id="wd-edit-submit-btn">제안 제출</button>'
    +'</div>';
  document.body.appendChild(m);
  m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('on');});
  document.getElementById('wd-edit-close').addEventListener('click',()=>m.classList.remove('on'));
  _wdEditModal=m;
  return m;
}
function wdOpenEditModal(iso){
  const SA=window.SejiAccount;
  if(!SA||!SA.isLoggedIn||!SA.isLoggedIn()){if(SA&&SA.promptLogin)SA.promptLogin();return;}
  const m=wdEnsureEditModal();
  document.getElementById('wd-edit-title').textContent='설명 수정 제안 — '+(COUNTRIES[iso]?COUNTRIES[iso].k:iso);
  const ta=document.getElementById('wd-edit-textarea');
  /* 화면은 갈래로 나눠 보여 주지만 편집은 원문 한 덩어리로 한다 */
  ta.value=wdStyle((window._wdFactRaw&&window._wdFactRaw[iso])||(DICT_DATA[iso]||{}).fact||'');
  const btn=document.getElementById('wd-edit-submit-btn');
  btn.onclick=async()=>{
    const text=ta.value.trim();
    if(text.length<5){ta.focus();return;}
    btn.disabled=true;
    const ok=await SA.wikiSubmitEdit(iso,text);
    btn.disabled=false;
    if(ok){m.classList.remove('on');wdEnhanceFact(iso);}
  };
  document.querySelectorAll('.acct-ov').forEach(o=>o.classList.remove('on'));
  m.classList.add('on');
}

/* ══════════ 댓글 ══════════ */
async function wdLoadComments(iso){
  const SA=window.SejiAccount;
  const box=document.getElementById('wd-comments-list');
  if(!box)return;
  if(!SA){box.innerHTML='<div class="wd-none">댓글을 불러올 수 없어요</div>';return;}
  try{
    const list=await SA.wikiListComments(iso);
    if(_wdCurIso!==iso)return;
    const cntEl=document.getElementById('wd-comment-count');
    if(cntEl)cntEl.textContent=list.length?' ('+list.length+')':'';
    const myId=SA.myUserId?SA.myUserId():null;
    const isAdmin=SA.isAdmin&&SA.isAdmin();
    box.innerHTML=list.length
      ?list.map(c=>{
        const mine=!!(myId&&c.user_id===myId);
        const canDel=mine||isAdmin;
        return '<div class="wd-comment">'+wdAvatar(c.user_avatar,c.user_nickname,22,c.user_id)
          +'<div class="wd-comment-body"><b>'+escHtmlWd(c.user_nickname||'익명')+'</b><span>'+escHtmlWd(c.body)+'</span>'
          +'<small>'+new Date(c.created_at).toLocaleDateString('ko-KR')+(c.updated_at?' · 수정됨':'')+'</small>'
          +((mine||canDel)?'<div class="wd-comment-acts">'
            +(mine?'<button type="button" class="wd-comment-edit-btn" data-id="'+c.id+'">수정</button>':'')
            +(canDel?'<button type="button" class="wd-comment-del-btn" data-id="'+c.id+'">삭제</button>':'')
            +'</div>':'')
          +'</div></div>';
      }).join('')
      :'<div class="wd-none">아직 댓글이 없어요</div>';
    box.querySelectorAll('.wd-comment-edit-btn').forEach(b=>b.addEventListener('click',()=>{
      const c=list.find(x=>String(x.id)===b.dataset.id);
      if(c)wdEditComment(iso,c.id,c.body);
    }));
    box.querySelectorAll('.wd-comment-del-btn').forEach(b=>b.addEventListener('click',()=>wdDeleteComment(iso,+b.dataset.id)));
  }catch(e){box.innerHTML='<div class="wd-none">댓글을 불러올 수 없어요</div>';}
}
async function wdEditComment(iso,id,curBody){
  const SA=window.SejiAccount;if(!SA)return;
  const next=prompt('댓글 수정:',curBody);
  if(next===null)return;
  const body=next.trim();
  if(!body)return;
  const ok=await SA.wikiEditComment(id,body);
  if(ok)wdLoadComments(iso);
}
async function wdDeleteComment(iso,id){
  const SA=window.SejiAccount;if(!SA)return;
  if(!confirm('댓글을 삭제할까요?'))return;
  const ok=await SA.wikiDeleteComment(id);
  if(ok)wdLoadComments(iso);
}
function escHtmlWd(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
async function wdSubmitComment(iso){
  const SA=window.SejiAccount;if(!SA)return;
  if(!SA.isLoggedIn||!SA.isLoggedIn()){if(SA.promptLogin)SA.promptLogin();return;}
  const ta=document.getElementById('wd-comment-text');
  const body=(ta.value||'').trim();
  if(!body)return;
  const btn=document.getElementById('wd-comment-submit');
  btn.disabled=true;
  const ok=await SA.wikiAddComment(iso,body);
  btn.disabled=false;
  if(ok){ta.value='';wdLoadComments(iso);}
}

/* ══════════ 피드백 게시판 ══════════
   나라별 댓글과 같은 wiki_comments 테이블을 그대로 재사용한다 — iso 컬럼이
   그냥 text라 국가 코드가 아닌 값도 자유롭게 넣을 수 있고(FK 제약 없음),
   RLS 정책도 국가 무관하게 동작해서 새 테이블·마이그레이션 없이 바로 쓸 수
   있다. 전용 sentinel 값(FB_ISO)으로 구분. */
const FB_ISO='__feedback__';
function fbOpen(){
  const el=document.getElementById('fb-screen');if(!el)return;
  document.querySelectorAll('.acct-ov').forEach(o=>o.classList.remove('on'));
  el.classList.add('on');
  fbLoad();
  const SA=window.SejiAccount;
  const ta=document.getElementById('fb-text');
  if(ta&&SA&&SA.isLoggedIn&&SA.isLoggedIn())ta.placeholder='버그 제보나 아이디어를 자유롭게 남겨주세요';
}
function fbClose(){
  const el=document.getElementById('fb-screen');if(el)el.classList.remove('on');
}
/* 최상위 글 하나 + 그 답글(들) 렌더 — 답글 작성은 관리자만(isAdmin), 나머지는
   나라별 댓글과 동일한 수정/삭제(본인 또는 관리자) 규칙을 그대로 따른다 */
function fbRenderPost(c,replies,myId,isAdmin){
  const mine=!!(myId&&c.user_id===myId);
  const canDel=mine||isAdmin;
  const actsHtml=(mine||canDel||isAdmin)?'<div class="wd-comment-acts">'
    +(mine?'<button type="button" class="fb-edit-btn" data-id="'+c.id+'">수정</button>':'')
    +(canDel?'<button type="button" class="fb-del-btn" data-id="'+c.id+'">삭제</button>':'')
    +(isAdmin?'<button type="button" class="fb-reply-toggle" data-pid="'+c.id+'">답글 달기</button>':'')
    +'</div>':'';
  const repliesHtml=replies.map(r=>{
    const rMine=!!(myId&&r.user_id===myId);
    const rCanDel=rMine||isAdmin;
    return '<div class="fb-reply">'+wdAvatar(r.user_avatar,r.user_nickname,20,r.user_id)
      +'<div class="wd-comment-body"><b>'+escHtmlWd(r.user_nickname||'관리자')+'</b> <span class="fb-admin-badge">관리자</span>'
      +'<span>'+escHtmlWd(r.body)+'</span>'
      +'<small>'+new Date(r.created_at).toLocaleDateString('ko-KR')+(r.updated_at?' · 수정됨':'')+'</small>'
      +((rMine||rCanDel)?'<div class="wd-comment-acts">'
        +(rMine?'<button type="button" class="fb-edit-btn" data-id="'+r.id+'">수정</button>':'')
        +(rCanDel?'<button type="button" class="fb-del-btn" data-id="'+r.id+'">삭제</button>':'')
        +'</div>':'')
      +'</div></div>';
  }).join('');
  const replyForm=isAdmin?'<div class="fb-reply-form" data-pid="'+c.id+'" style="display:none">'
    +'<textarea class="fb-reply-text" rows="2" placeholder="답글을 입력하세요"></textarea>'
    +'<button type="button" class="fb-reply-submit" data-pid="'+c.id+'">답글 등록</button></div>':'';
  return '<div class="wd-comment fb-post">'+wdAvatar(c.user_avatar,c.user_nickname,22,c.user_id)
    +'<div class="wd-comment-body"><b>'+escHtmlWd(c.user_nickname||'익명')+'</b><span>'+escHtmlWd(c.body)+'</span>'
    +'<small>'+new Date(c.created_at).toLocaleDateString('ko-KR')+(c.updated_at?' · 수정됨':'')+'</small>'
    +actsHtml
    +(repliesHtml?'<div class="fb-replies">'+repliesHtml+'</div>':'')
    +replyForm
    +'</div></div>';
}
async function fbLoad(){
  const SA=window.SejiAccount;
  const box=document.getElementById('fb-list');
  if(!box)return;
  if(!SA){box.innerHTML='<div class="wd-none">불러올 수 없어요</div>';return;}
  try{
    const list=await SA.wikiListComments(FB_ISO);
    const myId=SA.myUserId?SA.myUserId():null;
    const isAdmin=!!(SA.isAdmin&&SA.isAdmin());
    const top=list.filter(c=>!c.parent_id).slice().reverse(); /* 최신 글이 위로 오게 */
    const repliesOf=pid=>list.filter(c=>c.parent_id===pid);
    box.innerHTML=top.length
      ?top.map(c=>fbRenderPost(c,repliesOf(c.id),myId,isAdmin)).join('')
      :'<div class="wd-none">아직 남겨진 의견이 없어요 — 첫 의견을 남겨보세요!</div>';
    box.querySelectorAll('.fb-edit-btn').forEach(b=>b.addEventListener('click',()=>{
      const c=list.find(x=>String(x.id)===b.dataset.id);
      if(c)fbEditComment(c.id,c.body);
    }));
    box.querySelectorAll('.fb-del-btn').forEach(b=>b.addEventListener('click',()=>fbDeleteComment(+b.dataset.id)));
    box.querySelectorAll('.fb-reply-toggle').forEach(b=>b.addEventListener('click',()=>{
      const form=box.querySelector('.fb-reply-form[data-pid="'+b.dataset.pid+'"]');
      if(form)form.style.display=form.style.display==='none'?'':'none';
    }));
    box.querySelectorAll('.fb-reply-submit').forEach(b=>b.addEventListener('click',()=>fbSubmitReply(+b.dataset.pid,b)));
  }catch(e){box.innerHTML='<div class="wd-none">불러올 수 없어요</div>';}
}
async function fbSubmitReply(pid,btn){
  const SA=window.SejiAccount;if(!SA)return;
  const form=btn.closest('.fb-reply-form');
  const ta=form.querySelector('.fb-reply-text');
  const body=(ta.value||'').trim();
  if(!body)return;
  btn.disabled=true;
  const ok=await SA.wikiAddComment(FB_ISO,body,pid);
  btn.disabled=false;
  if(ok)fbLoad();
}
async function fbEditComment(id,curBody){
  const SA=window.SejiAccount;if(!SA)return;
  const next=prompt('내용 수정:',curBody);
  if(next===null)return;
  const body=next.trim();
  if(!body)return;
  const ok=await SA.wikiEditComment(id,body);
  if(ok)fbLoad();
}
async function fbDeleteComment(id){
  const SA=window.SejiAccount;if(!SA)return;
  if(!confirm('삭제할까요?'))return;
  const ok=await SA.wikiDeleteComment(id);
  if(ok)fbLoad();
}
async function fbSubmit(){
  const SA=window.SejiAccount;if(!SA)return;
  if(!SA.isLoggedIn||!SA.isLoggedIn()){if(SA.promptLogin)SA.promptLogin();return;}
  const ta=document.getElementById('fb-text');
  const body=(ta.value||'').trim();
  if(!body)return;
  const btn=document.getElementById('fb-submit');
  btn.disabled=true;
  const ok=await SA.wikiAddComment(FB_ISO,body);
  btn.disabled=false;
  if(ok){ta.value='';fbLoad();}
}

/* ══════════ 관리자 승인 큐 ══════════ */
let _wdAdminModal=null;
function wdEnsureAdminModal(){
  if(_wdAdminModal)return _wdAdminModal;
  const m=document.createElement('div');
  m.className='acct-ov';m.id='wd-admin-modal';
  m.innerHTML='<div class="acct-card" style="position:relative;width:min(560px,94vw);max-height:82vh;overflow-y:auto">'
    +'<button class="acct-x" type="button" id="wd-admin-close">✕</button>'
    +'<h2>수정 제안 승인 대기</h2>'
    +'<div class="sub">승인하면 즉시 위키에 반영돼요.</div>'
    +'<div id="wd-admin-list"></div></div>';
  document.body.appendChild(m);
  m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('on');});
  document.getElementById('wd-admin-close').addEventListener('click',()=>m.classList.remove('on'));
  _wdAdminModal=m;
  return m;
}
async function wdOpenAdminQueue(){
  const SA=window.SejiAccount;if(!SA||!SA.isAdmin||!SA.isAdmin())return;
  const m=wdEnsureAdminModal();
  document.querySelectorAll('.acct-ov').forEach(o=>o.classList.remove('on'));
  m.classList.add('on');
  await wdRenderAdminQueue();
}
async function wdRenderAdminQueue(){
  const list=document.getElementById('wd-admin-list');if(!list)return;
  list.innerHTML='불러오는 중…';
  const SA=window.SejiAccount;
  const items=await SA.wikiPendingList();
  if(!items.length){list.innerHTML='<div class="wd-none">대기 중인 제안이 없어요</div>';return;}
  list.innerHTML=items.map(it=>{
    const c=COUNTRIES[it.iso];
    const cur=(DICT_DATA[it.iso]||{}).fact||'';
    return '<div class="wd-admin-item" data-id="'+it.id+'">'
      +'<div class="wd-admin-head">'+(c?wdFlagImg(it.iso,20):'')+' <b>'+(c?c.k:it.iso)+'</b>'
      +'<span class="wd-admin-by">'+wdAvatar(it.user_avatar,it.user_nickname,16,it.user_id)+' '+escHtmlWd(it.user_nickname||'익명')+' · '+new Date(it.created_at).toLocaleDateString('ko-KR')+'</span></div>'
      +'<div class="wd-diff">'+wdWordDiff(cur,it.proposed_fact)+'</div>'
      +'<div class="wd-admin-acts"><button type="button" class="wd-approve-btn" data-id="'+it.id+'">승인</button>'
      +'<button type="button" class="wd-reject-btn" data-id="'+it.id+'">반려</button></div></div>';
  }).join('');
  list.querySelectorAll('.wd-approve-btn').forEach(b=>b.addEventListener('click',async()=>{
    b.disabled=true;await SA.wikiApprove(+b.dataset.id);await wdRenderAdminQueue();wdRefreshAdminBtn();
    if(_wdCurIso)wdEnhanceFact(_wdCurIso);
  }));
  list.querySelectorAll('.wd-reject-btn').forEach(b=>b.addEventListener('click',async()=>{
    const note=prompt('반려 사유(선택, 비워도 됨):')||'';
    b.disabled=true;await SA.wikiReject(+b.dataset.id,note);await wdRenderAdminQueue();wdRefreshAdminBtn();
  }));
}

/* ══════════ 내 기여 목록 ══════════ */
const WD_STATUS_LABEL={pending:'승인 대기',approved:'승인됨',rejected:'반려됨'};
let _wdMyModal=null;
function wdEnsureMyModal(){
  if(_wdMyModal)return _wdMyModal;
  const m=document.createElement('div');
  m.className='acct-ov';m.id='wd-my-modal';
  m.innerHTML='<div class="acct-card" style="position:relative;width:min(560px,94vw);max-height:82vh;overflow-y:auto">'
    +'<button class="acct-x" type="button" id="wd-my-close">✕</button>'
    +'<h2>내 위키 기여</h2>'
    +'<div class="sub">내가 제안한 설명 수정 목록이에요.</div>'
    +'<div id="wd-my-list"></div></div>';
  document.body.appendChild(m);
  m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('on');});
  document.getElementById('wd-my-close').addEventListener('click',()=>m.classList.remove('on'));
  _wdMyModal=m;
  return m;
}
async function wdOpenMyContribs(){
  const SA=window.SejiAccount;
  if(!SA||!SA.isLoggedIn||!SA.isLoggedIn()){if(SA&&SA.promptLogin)SA.promptLogin();return;}
  const m=wdEnsureMyModal();
  document.querySelectorAll('.acct-ov').forEach(o=>o.classList.remove('on'));
  m.classList.add('on');
  const list=document.getElementById('wd-my-list');
  list.innerHTML='불러오는 중…';
  const items=await SA.wikiMyEdits();
  if(!items.length){list.innerHTML='<div class="wd-none">아직 제안한 수정이 없어요</div>';return;}
  list.innerHTML=items.map(it=>{
    const c=COUNTRIES[it.iso];
    const cur=(DICT_DATA[it.iso]||{}).fact||'';
    return '<div class="wd-admin-item">'
      +'<div class="wd-admin-head">'+(c?wdFlagImg(it.iso,20):'')+' <b>'+(c?c.k:it.iso)+'</b>'
      +'<span class="wd-my-badge wd-my-badge-'+it.status+'">'+WD_STATUS_LABEL[it.status]+'</span></div>'
      +'<div class="wd-diff">'+wdWordDiff(cur,it.proposed_fact)+'</div>'
      +(it.status==='rejected'&&it.admin_note?'<div class="wd-none">반려 사유: '+escHtmlWd(it.admin_note)+'</div>':'')
      +'</div>';
  }).join('');
}

/* ══════════ 기여 랭킹 (수정한 글자 수 +/-) ══════════ */
let _wdRankModal=null;
function wdEnsureRankModal(){
  if(_wdRankModal)return _wdRankModal;
  const m=document.createElement('div');
  m.className='acct-ov';m.id='wd-rank-modal';
  m.innerHTML='<div class="acct-card" style="position:relative;width:min(440px,92vw);max-height:82vh;overflow-y:auto">'
    +'<button class="acct-x" type="button" id="wd-rank-close">✕</button>'
    +'<h2>기여 랭킹</h2>'
    +'<div class="sub">승인된 수정에서 바뀐 글자 수 기준이에요.</div>'
    +'<div id="wd-rank-list"></div></div>';
  document.body.appendChild(m);
  m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('on');});
  document.getElementById('wd-rank-close').addEventListener('click',()=>m.classList.remove('on'));
  _wdRankModal=m;
  return m;
}
/* 국가별 승인 이력을 순서대로 diff해서 사용자별 추가/삭제 글자 수를 합산 */
function wdCharTotalsFromHistory(historyMap){
  const totals={};
  for(const iso in historyMap){
    let prevText='';
    (historyMap[iso]||[]).forEach(h=>{
      const {added,removed}=wdCharDiffCounts(prevText,h.fact);
      const t=totals[h.userId]||(totals[h.userId]={userId:h.userId,nickname:h.nickname,avatarUrl:h.avatarUrl,added:0,removed:0});
      t.added+=added;t.removed+=removed;
      prevText=h.fact;
    });
  }
  return Object.values(totals).sort((a,b)=>(b.added+b.removed)-(a.added+a.removed));
}
async function wdOpenContribRanking(){
  const SA=window.SejiAccount;
  const m=wdEnsureRankModal();
  document.querySelectorAll('.acct-ov').forEach(o=>o.classList.remove('on'));
  m.classList.add('on');
  const list=document.getElementById('wd-rank-list');
  list.innerHTML='불러오는 중…';
  if(!SA||!SA.wikiFactHistory){list.innerHTML='<div class="wd-none">랭킹을 불러올 수 없어요</div>';return;}
  const historyMap=await SA.wikiFactHistory();
  const rows=wdCharTotalsFromHistory(historyMap);
  if(!rows.length){list.innerHTML='<div class="wd-none">아직 승인된 기여가 없어요 — 첫 기여자가 되어보세요!</div>';return;}
  const medal=i=>i===0?'🥇':i===1?'🥈':i===2?'🥉':(i+1)+'.';
  list.innerHTML=rows.map((r,i)=>
    '<div class="wd-rank-row"><span class="wd-rank-no">'+medal(i)+'</span>'
    +wdAvatar(r.avatarUrl,r.nickname,28,r.userId)
    +'<span class="wd-rank-nm">'+escHtmlWd(r.nickname||'익명')+'</span>'
    +'<span class="wd-rank-ct"><span class="wd-plus">+'+r.added+'</span> <span class="wd-minus">-'+r.removed+'</span></span></div>'
  ).join('');
}

/* ══════════ 프로필사진 클릭 → 그 사람의 기여 목록 ══════════ */
let _wdUserModal=null;
function wdEnsureUserModal(){
  if(_wdUserModal)return _wdUserModal;
  const m=document.createElement('div');
  m.className='acct-ov';m.id='wd-user-modal';
  m.innerHTML='<div class="acct-card" style="position:relative;width:min(560px,94vw);max-height:82vh;overflow-y:auto">'
    +'<button class="acct-x" type="button" id="wd-user-close">✕</button>'
    +'<div class="wd-user-head" id="wd-user-head"></div>'
    +'<div id="wd-user-list"></div></div>';
  document.body.appendChild(m);
  m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('on');});
  document.getElementById('wd-user-close').addEventListener('click',()=>m.classList.remove('on'));
  _wdUserModal=m;
  return m;
}
async function wdOpenUserProfile(uid,nickname,avatarUrl){
  const SA=window.SejiAccount;
  if(!SA||!SA.wikiUserContributions)return;
  const m=wdEnsureUserModal();
  document.querySelectorAll('.acct-ov').forEach(o=>o.classList.remove('on'));
  m.classList.add('on');
  document.getElementById('wd-user-head').innerHTML=wdAvatar(avatarUrl,nickname,40)
    +'<div class="wd-user-tx"><b>'+escHtmlWd(nickname||'익명')+'</b><span id="wd-user-count">불러오는 중…</span></div>';
  const list=document.getElementById('wd-user-list');
  list.innerHTML='불러오는 중…';
  const items=await SA.wikiUserContributions(uid);
  const cnt=document.getElementById('wd-user-count');
  if(cnt)cnt.textContent=items.length+'건 기여 (승인 기준)';
  if(!items.length){list.innerHTML='<div class="wd-none">아직 승인된 기여가 없어요</div>';return;}
  list.innerHTML=items.map(it=>{
    const c=COUNTRIES[it.iso];
    const cur=(DICT_DATA[it.iso]||{}).fact||'';
    return '<div class="wd-admin-item">'
      +'<div class="wd-admin-head">'+(c?wdFlagImg(it.iso,20):'')+' <b>'+(c?c.k:it.iso)+'</b>'
      +'<span class="wd-admin-by">'+new Date(it.reviewed_at).toLocaleDateString('ko-KR')+'</span></div>'
      +'<div class="wd-diff">'+wdWordDiff(cur,it.proposed_fact)+'</div></div>';
  }).join('');
}
/* 프로필사진(.wd-av-clickable)은 어디서든 클릭하면 기여 목록 팝업 — capture 단계에서
   가로채 부모(목록 행 버튼 등)의 클릭(예: 국가 상세로 이동)이 같이 발생하지 않게 한다 */
document.addEventListener('click',e=>{
  const av=e.target.closest('.wd-av-clickable');
  if(!av)return;
  e.stopPropagation();e.preventDefault();
  const uid=av.dataset.wdUid;if(!uid)return;
  wdOpenUserProfile(uid,av.dataset.wdName||'',av.dataset.wdAvatar||'');
},true);

(function(){
  const inp=document.getElementById('wd-search');
  if(inp)inp.addEventListener('input',()=>wdFilter(inp.value));
})();
