/* ══════════ 첫 화면 — 통합사회 지리 단원별 ══════════
   아래 띠에서 단원을 고르면 왼쪽에 설명·퀴즈·자료가 나오고, 지구본이 그 단원의 주제도로 바뀌며 돈다.
   퀴즈 고르기·난이도·시작은 예전 그대로 app.js(LD_SLIDES·ldToggle·startFromLanding)가 맡는다.
   지도 자료는 js/home-map.js (tools/build-home-map.cjs 로 만듦). */
const HM_UNITS=[
 {id:'basic',n:'위치',at:[15,22],no:'기초',t:'나라와 위치',d:'나라가 어디에 있는지 알아야 나머지가 읽힙니다. 지도에서 나라를 찾아 이름을 쓰는 것부터 시작하세요.',
  layer:'cont',acts:['name'],
  refs:[['atlas/#/atlas','국가 아틀라스','나라 하나의 규모·기후·종교·무역·에너지를 한 장에'],['wiki','지리 위키','나라별 특징을 함께 고쳐 쓰는 사전']]},
 {id:'nature',n:'자연',at:[98,16],no:'통합사회1',t:'자연환경과 인간',d:'기후와 지형이 사람 사는 방식을 어떻게 바꾸는지 봅니다. 그래프만 보고 어느 지역인지 짚을 수 있으면 됩니다.',
  layer:'clim',acts:['climate','river'],
  refs:[['atlas/#/clim','기후 카드','주요 관측소의 기온·강수 그래프'],['atlas/#/ranks','순위 도감','면적·인구 밀도 같은 항목의 전체 순위']]},
 {id:'culture',n:'문화',at:[52,24],no:'통합사회1',t:'문화와 다양성',d:'문화권을 나누는 가장 큰 기준이 종교입니다. 원그래프를 보고 어느 나라인지 맞혀 보세요.',
  layer:'rel',acts:['religion'],
  refs:[['atlas/#/stat','통계 테스트','종교별 신자 수 상위 나라 적기'],['atlas/#/cont','대륙·경제 블록','대륙마다 인구와 산업 구성이 얼마나 다른지']]},
 {id:'space',n:'도시',at:[128,26],no:'통합사회1',t:'생활공간과 사회',d:'산업화와 도시화로 생활공간이 바뀝니다. 세계 주요 도시와 우리나라 시·도의 위치를 익힙니다.',
  layer:'ur',acts:['city','korea'],
  refs:[['atlas/#/cont','대륙·경제 블록','대륙별 도시 인구와 규모 비교'],['atlas/#/ranks','순위 도감','도시 인구·인구 밀도 순위']]},
 {id:'global',n:'무역',at:[-38,22],no:'통합사회2',t:'세계화와 평화',d:'무엇을 사고파는지 보면 나라 사이 관계가 보입니다. 무역 품목과 경제 블록을 함께 봅니다.',
  layer:'bloc',acts:['trade'],
  refs:[['atlas/#/cont','대륙·경제 블록','EU·USMCA·ASEAN·MERCOSUR 비교와 본부 위치'],['atlas/#/atlas','국가 아틀라스','나라별 수출 품목과 수출입액']]},
 {id:'future',n:'미래',at:[18,4],no:'통합사회2',t:'미래와 지속가능한 삶',d:'인구 문제와 에너지 문제는 나라마다 모양이 다릅니다. 출산율 지도와 에너지 구성을 견줘 보세요.',
  layer:'tfr',acts:['tenergy'],
  refs:[['atlas/#/stat','통계 테스트','석유·석탄·천연가스와 인구 통계'],['atlas/#/ranks','순위 도감','출산율·노년 인구·에너지 자원 순위']]}
];
/* 주제도: 색 이름표(k0…)와 범례. 색은 site.css 의 [data-lay=<이름>] 에서 정한다 */
const HM_LAYERS={
 cont:{cap:'대륙',src:'',lb:['아프리카','아시아','유럽','북아메리카','남아메리카','오세아니아'],val:i=>{try{return ['af','as','eu','na','sa','oc'].indexOf(isoCont(i));}catch(e){return -1;}}},
 clim:{cap:'관측소별 기후 구분',src:'Beck 외, 1991–2020년 값. 관측소 1,068곳',lb:['열대','건조','온대','냉대','한대'],dots:true},
 /* rel — 1위가 2위의 두 배가 넘으면 그 종교 색 하나를 비율만큼 진하게, 아니면 비슷한 종교들을 비율대로 빗금으로 */
 rel:{cap:'신자가 가장 많은 종교',src:'종교를 가진 사람 가운데 비율입니다. Pew Research Center, 2020년',lb:['기독교','이슬람교','불교','힌두교','그 밖의 종교'],d:'rel',mix:true},
 ur:{cap:'도시화율',src:'UN World Urbanization Prospects 2025',d:'ur',at:[15,38,62,82,100],tick:[20,40,60,80,100],u:'%'},
 bloc:{cap:'지역 경제 블록',src:'',lb:null,d:'bloc'},
 tfr:{cap:'합계출산율',src:'UN World Population Prospects 2024, 2025년 값',d:'tfr',at:[.8,1.5,2.1,3.6,6],tick:[1,2.1,4,6],u:'명'}
};
const HM={unit:null,vals:{}};
const hmUnitOf=act=>HM_UNITS.find(u=>u.id===HM.unit&&u.acts.includes(act))||HM_UNITS.find(u=>u.acts.includes(act));

function hmBuild(){
  const nav=document.getElementById('hm-units');
  nav.insertAdjacentHTML('beforeend',HM_UNITS.map(u=>'<button type="button" role="tab" data-u="'+u.id+'" id="hm-t-'+u.id+'" aria-controls="hm-work" aria-selected="false" data-n="'+u.n+'">'+u.t+'</button>').join(''));
  nav.addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(b)hmPick(b.dataset.u,true);});
  nav.addEventListener('keydown',e=>{const s=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!s)return;const i=(HM_UNITS.findIndex(u=>u.id===HM.unit)+s+HM_UNITS.length)%HM_UNITS.length;hmPick(HM_UNITS[i].id,true);document.getElementById('hm-t-'+HM_UNITS[i].id).focus();});
  hmMap();
  let last=null;try{last=localStorage.getItem('g3_unit');}catch(e){}
  hmPick(HM_UNITS.some(u=>u.id===last)?last:'nature');
  dockInit(nav);
}
/* 띠 안의 흰 표시가 고른 것으로 미끄러진다 */
function dockMark(nav,jump){
  const on=nav.querySelector('.on'),m=nav.querySelector('.s-dock-m');if(!on||!m||!on.offsetWidth)return;
  if(jump)m.style.transition='none';
  m.style.width=on.offsetWidth+'px';m.style.transform='translateX('+on.offsetLeft+'px)';
  if(jump){void m.offsetWidth;m.style.transition='';}
  if(nav.scrollWidth>nav.clientWidth)nav.scrollTo({left:on.offsetLeft-(nav.clientWidth-on.offsetWidth)/2,behavior:jump?'instant':'smooth'});
}
function dockInit(nav){dockMark(nav,true);new ResizeObserver(()=>dockMark(nav,true)).observe(nav);if(document.fonts)document.fonts.ready.then(()=>dockMark(nav,true));}
function hmPick(id,user){
  const u=HM_UNITS.find(x=>x.id===id);if(!u)return;
  const same=HM.unit===id;HM.unit=id;try{localStorage.setItem('g3_unit',id);}catch(e){}
  const root=document.getElementById('landing-overlay'),nav=document.getElementById('hm-units'),work=document.getElementById('hm-work');
  root.className=root.className.replace(/\bu-\w+/g,'').trim()+' u-'+id;
  nav.querySelectorAll('[data-u]').forEach(b=>{const on=b.dataset.u===id;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;});
  dockMark(nav);
  work.setAttribute('aria-labelledby','hm-t-'+id);
  document.getElementById('hm-no').textContent=u.no;
  document.getElementById('hm-ut').textContent=u.t;
  document.getElementById('hm-ud').textContent=u.d;
  if(!same){work.classList.remove('in');void work.offsetWidth;work.classList.add('in');if(HM.globe){if(HM.globe.level>1)HM.globe.zoom(1);HM.globe.focus(u.at[0],u.at[1],user?1300:0);}}
  if(user&&innerWidth<=900&&root.scrollTop>work.offsetTop)root.scrollTo({top:0,behavior:'smooth'});
  hmPaint(u.layer);
  if(same&&document.getElementById('ld-grid').children.length)return;
  /* 퀴즈 줄 — 누르면 바로 아래에 난이도와 시작 단추가 펼쳐진다 */
  const g=document.getElementById('ld-grid'),launch=document.getElementById('ld-launch');
  document.getElementById('hm-quiz').appendChild(launch);
  g.innerHTML='';
  u.acts.forEach(a=>{const sl=LD_SLIDES.find(x=>x.act===a);if(!sl)return;
    const w=document.createElement('div');w.className='hm-q';w.dataset.act=a;
    w.innerHTML='<button type="button" class="hm-qb" aria-expanded="false"><span class="ic" data-ic="'+sl.ic+'"></span><span class="tx"><b>'+sl.tt+'</b><small>'+sl.sh+'</small></span><span class="pt">'+sl.pts+'</span></button>';
    w.firstChild.addEventListener('click',()=>ldToggle(a));g.appendChild(w);});
  injectIcons(g);
  document.getElementById('hm-refs').innerHTML=u.refs.map(r=>r[0]==='wiki'
    ?'<button type="button" class="hm-r" title="'+r[2]+'" onclick="wdOpen()">'+r[1]+'</button>'
    :'<a class="hm-r" title="'+r[2]+'" href="'+r[0]+'">'+r[1]+'</a>').join('');
  const keep=[...LD.sel][0];
  if(keep&&!u.acts.includes(keep))LD.sel.clear();
  hmSync();
}
/* 고른 퀴즈 표시 + 시작 칸을 그 카드 안으로 */
function hmSync(){
  const act=[...LD.sel][0],launch=document.getElementById('ld-launch');let row=null;
  document.querySelectorAll('.hm-q').forEach(b=>{const on=b.dataset.act===act;b.classList.toggle('sel',on);b.firstChild.setAttribute('aria-expanded',on);if(on)row=b;});
  launch.hidden=!row;if(row&&launch.parentNode!==row)row.append(launch);
  ldRenderDetail();updateStartState();
}

/* ── 지구본 ── 그리는 일은 js/globe.js 가 맡고, 여기서는 색과 자리만 정한다 */
function hmMap(){
  const box=document.getElementById('hm-map');if(!box||typeof HOME_MAP==='undefined'||typeof Globe==='undefined')return;
  HM_LAYERS.bloc.lb=['유럽 연합(EU)','ASEAN','MERCOSUR','USMCA'];
  const tip=document.getElementById('hm-tip');let cur=null;
  const hover=(i,e)=>{if(!i||!COUNTRIES[i]){cur=null;tip.hidden=true;return;}
    if(cur!==i){cur=i;const L=HM_LAYERS[HM.layer],v=HM.vals[i];tip.innerHTML='<b>'+COUNTRIES[i].k+'</b>'+(v!=null&&!L.dots?'<span>'+(L.mix?v.filter(q=>q[1]>=1).slice(0,2).map(q=>L.lb[q[0]]+' '+Math.round(q[1])+'%').join(' · '):L.at?v+L.u:L.lb[v])+'</span>':'')+(e.pointerType==='touch'?'<i>한 번 더 누르면 자료</i>':'');tip.hidden=false;}
    const r=box.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,w=tip.offsetWidth;
    tip.style.left=Math.max(8,Math.min(r.width-w-8,x-w/2))+'px';tip.style.top=(y>70?y-tip.offsetHeight-16:y+22)+'px';};
  /* 마우스는 누르면 그 나라 자료로, 손가락은 한 번 누르면 이름, 같은 나라를 또 누르면 자료로 */
  let touched=null;
  HM.globe=Globe(document.getElementById('hm-cv'),{
    fit:(w,h)=>innerWidth<=900?{r:Math.min(w*.5,h*.56),x:w/2,y:Math.min(w*.5,h*.56)+10}:{r:Math.min(h*.42,w*.258),x:w*.583,y:h*.485},
    win:(w,h)=>innerWidth<=900?{t:0,b:h,f:26}:null,
    name:i=>COUNTRIES[i]&&COUNTRIES[i].k,
    onZoom:hmZoomed,
    onHover:hover,
    onPick:(i,e)=>{if(!i||!COUNTRIES[i]){touched=null;return;}if(e.pointerType==='touch'&&touched!==i){touched=i;return;}location.href='atlas/#/atlas?'+i;}});
}
/* 확대 단추 — 배율이 1이면 줄이기를 잠근다 */
function hmZoomed(v){const b=document.getElementById('hm-zoom');if(!b)return;b.querySelector('[data-z="-"]').disabled=v<=1;b.querySelector('[data-z="+"]').disabled=v>=8;document.getElementById('hm-tip').hidden=true;}
document.getElementById('hm-zoom').addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(!b||!HM.globe)return;HM.globe.zoom(HM.globe.level*(b.dataset.z==='+'?1.7:1/1.7));});
/* 색 섞기 · 비율을 진하기로 · 값을 이어진 색띠로 */
const hmRgb=h=>{h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.substr(i,2),16));};
const hmMix=(a,b,t)=>{const p=hmRgb(a),q=hmRgb(b);return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('');};
const hmDeep=p=>.34+.66*Math.pow(Math.max(0,Math.min(1,(p-45)/55)),1.15);
const hmRamp=(L,K,v)=>{let i=0;while(i<3&&v>L.at[i+1])i++;return hmMix(K[i],K[i+1],Math.max(0,Math.min(1,(v-L.at[i])/(L.at[i+1]-L.at[i]))));};
function hmPaint(name){
  const L=HM_LAYERS[name],fig=document.querySelector('.hm-fig');if(!L||!fig)return;
  HM.layer=name;fig.dataset.lay=name;
  const vals=L.d&&HOME_MAP.data[L.d],used=new Set(),map={};HM.vals={};
  const st=getComputedStyle(fig),K=[0,1,2,3,4,5].map(k=>st.getPropertyValue('--k'+k).trim());
  const land=st.getPropertyValue('--g-land').trim();
  if(!L.dots)for(const i in HOME_MAP.shapes){if(i==='_'||!COUNTRIES[i])continue;const v=L.val?L.val(i):vals?vals[i]:null;if(v==null||v<0)continue;HM.vals[i]=v;
    if(L.mix){const n=v.filter(q=>q[1]*2>v[0][1]);v.forEach(q=>{if(q===v[0]||n.includes(q))used.add(q[0]);});
      map[i]=n.length>1?n.map(q=>[K[q[0]],q[1]]):hmMix(land,K[v[0][0]],hmDeep(v[0][1]));}
    else if(L.at)map[i]=hmRamp(L,K,v);
    else{map[i]=K[v];used.add(+v);}}
  if(HM.globe)HM.globe.paint(map,L.dots?K.slice(0,5):null);
  const bar=(css,ts)=>'<div class="hm-bar"><i style="background:linear-gradient(90deg,'+css+')"></i>'+ts.map(([p,t])=>'<span style="left:'+p+'%">'+t+'</span>').join('')+'</div>';
  let leg='<b>'+L.cap+'</b>';
  if(L.at){const a=L.at[0],w=L.at[4]-a;leg+=bar(L.at.map((v,k)=>K[k]+' '+((v-a)/w*100).toFixed(1)+'%').join(),L.tick.map(v=>[((v-a)/w*100).toFixed(1),v+L.u]));}
  else leg+='<ul>'+L.lb.map((t,k)=>L.dots||used.has(k)?'<li><i style="background:'+K[k]+'"></i>'+t+'</li>':'').join('')
    +(L.mix?'<li class="hm-hatch"><i style="background:repeating-linear-gradient(135deg,'+K[0]+' 0 4px,'+K[1]+' 4px 8px)"></i>비슷한 두 종교</li>':'')+'</ul>'
    +(L.mix?bar(hmMix(land,K[0],hmDeep(50))+','+K[0],[[0,'50%'],[100,'100%']]):'');
  document.getElementById('hm-leg').innerHTML=leg;
  document.getElementById('hm-src').textContent=L.src||'';
}
document.getElementById('landing-overlay').addEventListener('scroll',e=>document.body.style.setProperty('--hs',e.target.scrollTop),{passive:true});
