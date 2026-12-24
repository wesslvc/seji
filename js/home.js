/* ══════════ 첫 화면 — 통합사회 지리 단원별 ══════════
   위에서 단원을 고르면 왼쪽에 설명·퀴즈·자료가 차례로, 오른쪽에 그 단원의 주제도가 나온다.
   퀴즈 고르기·난이도·시작은 예전 그대로 app.js(LD_SLIDES·ldToggle·startFromLanding)가 맡는다.
   지도 자료는 js/home-map.js (tools/build-home-map.cjs 로 만듦). */
const HM_UNITS=[
 {id:'basic',no:'기초',t:'나라와 위치',d:'나라가 어디에 있는지 알아야 나머지가 읽힙니다. 지도에서 나라를 찾아 이름을 쓰는 것부터 시작하세요.',
  layer:'cont',acts:['name','border'],
  refs:[['atlas/#/atlas','국가 아틀라스','나라 하나의 규모·기후·종교·무역·에너지를 한 장에'],['wiki','세지 위키','나라별 특징을 함께 고쳐 쓰는 사전']]},
 {id:'nature',no:'통합사회1',t:'자연환경과 인간',d:'기후와 지형이 사람 사는 방식을 어떻게 바꾸는지 봅니다. 그래프만 보고 어느 지역인지 짚을 수 있으면 됩니다.',
  layer:'clim',acts:['climate','river'],
  refs:[['atlas/#/clim','기후 카드','관측소 1,068곳의 기온·강수 그래프'],['atlas/#/ranks','순위 도감','면적·지나는 하천 수 같은 항목의 전체 순위']]},
 {id:'culture',no:'통합사회1',t:'문화와 다양성',d:'문화권을 나누는 가장 큰 기준이 종교입니다. 원그래프를 보고 어느 나라인지 맞혀 보세요.',
  layer:'rel',acts:['religion'],
  refs:[['atlas/#/stat','통계 테스트','종교별 신자 수 상위 나라 적기'],['atlas/#/cont','대륙·경제 블록','대륙마다 인구와 산업 구성이 얼마나 다른지']]},
 {id:'space',no:'통합사회1',t:'생활공간과 사회',d:'산업화와 도시화로 생활공간이 바뀝니다. 세계 주요 도시와 우리나라 시·군의 위치를 익힙니다.',
  layer:'ur',acts:['city','korea'],
  refs:[['atlas/#/cont','대륙·경제 블록','대륙별 도시 인구와 규모 비교'],['atlas/#/ranks','순위 도감','도시 인구·인구 밀도 순위']]},
 {id:'global',no:'통합사회2',t:'세계화와 평화',d:'무엇을 사고파는지 보면 나라 사이 관계가 보입니다. 무역 품목과 국경, 경제 블록을 함께 봅니다.',
  layer:'bloc',acts:['trade','border'],
  refs:[['atlas/#/cont','대륙·경제 블록','EU·USMCA·ASEAN·MERCOSUR 비교와 본부 위치'],['atlas/#/border','접경국 모두 쓰기','맞닿은 나라를 빠짐없이 적는 연습']]},
 {id:'future',no:'통합사회2',t:'미래와 지속가능한 삶',d:'인구 문제와 에너지 문제는 나라마다 모양이 다릅니다. 출산율 지도와 에너지 구성을 견줘 보세요.',
  layer:'tfr',acts:['tenergy'],
  refs:[['atlas/#/stat','통계 테스트','석유·석탄·천연가스와 인구 통계'],['atlas/#/ranks','순위 도감','출산율·노년 인구·자원 매장량 순위']]}
];
/* 주제도: 색 이름표(k0…)와 범례. 색은 site.css 의 .lay-<이름> 에서 정한다 */
const HM_LAYERS={
 cont:{cap:'대륙',src:'',lb:['아프리카','아시아','유럽','북아메리카','남아메리카','오세아니아'],val:i=>{try{return ['af','as','eu','na','sa','oc'].indexOf(isoCont(i));}catch(e){return -1;}}},
 clim:{cap:'관측소별 기후 구분',src:'Beck 외, 쾨펜–가이거 구분 1991–2020, 관측소 1,068곳',lb:['열대','건조','온대','냉대','한대'],dots:true},
 rel:{cap:'신자가 가장 많은 종교',src:'Pew Research Center, 2020년',lb:['기독교','이슬람교','불교','힌두교','그 밖의 종교'],d:'rel'},
 ur:{cap:'도시화율',src:'UN World Urbanization Prospects 2025',lb:['40% 미만','40–55%','55–70%','70–85%','85% 이상'],d:'ur'},
 bloc:{cap:'지역 경제 블록',src:'',lb:null,d:'bloc'},
 tfr:{cap:'합계출산율',src:'UN World Population Prospects 2024, 2025년 값',lb:['1.3명 미만','1.3–2.1명','2.1–3명','3–4.5명','4.5명 이상'],d:'tfr'}
};
const HM={unit:null};
const hmUnitOf=act=>HM_UNITS.find(u=>u.id===HM.unit&&u.acts.includes(act))||HM_UNITS.find(u=>u.acts.includes(act));

function hmBuild(){
  const nav=document.getElementById('hm-units');
  nav.innerHTML=HM_UNITS.map(u=>'<button type="button" role="tab" class="hm-u u-'+u.id+'" data-u="'+u.id+'" id="hm-t-'+u.id+'" aria-controls="hm-work" aria-selected="false"><small>'+u.no+'</small><b>'+u.t+'</b></button>').join('');
  nav.addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(b)hmPick(b.dataset.u,true);});
  nav.addEventListener('keydown',e=>{
    const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!d)return;e.preventDefault();
    const n=HM_UNITS.length,i=(HM_UNITS.findIndex(u=>u.id===HM.unit)+d+n)%n;hmPick(HM_UNITS[i].id,true);document.getElementById('hm-t-'+HM_UNITS[i].id).focus();
  });
  hmMap();
  let last=null;try{last=localStorage.getItem('g3_unit');}catch(e){}
  hmPick(HM_UNITS.some(u=>u.id===last)?last:'nature');
}
function hmPick(id,user){
  const u=HM_UNITS.find(x=>x.id===id);if(!u)return;
  const same=HM.unit===id;HM.unit=id;try{localStorage.setItem('g3_unit',id);}catch(e){}
  const root=document.getElementById('landing-overlay');
  root.className=root.className.replace(/\bu-\w+/g,'').trim()+' u-'+id;
  document.querySelectorAll('.hm-u').forEach(b=>{const on=b.dataset.u===id;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;
    if(on&&b.parentNode.scrollWidth>b.parentNode.clientWidth)b.parentNode.scrollTo({left:b.offsetLeft-b.parentNode.offsetLeft-16,behavior:user?'smooth':'auto'});});
  document.getElementById('hm-work').setAttribute('aria-labelledby','hm-t-'+id);
  document.getElementById('hm-ut').textContent=u.t;document.getElementById('hm-ud').textContent=u.d;
  hmPaint(u.layer);
  if(same&&document.getElementById('ld-grid').children.length)return;
  /* 퀴즈 줄 — 누르면 바로 아래에 난이도와 시작 단추가 펼쳐진다 */
  const g=document.getElementById('ld-grid'),launch=document.getElementById('ld-launch');
  document.getElementById('hm-quiz').appendChild(launch);
  g.innerHTML='';
  u.acts.forEach(a=>{const sl=LD_SLIDES.find(x=>x.act===a);if(!sl)return;
    const b=document.createElement('button');b.type='button';b.className='hm-q';b.dataset.act=a;b.setAttribute('aria-expanded','false');
    b.innerHTML='<span class="ic" data-ic="'+sl.ic+'"></span><span class="tx"><b>'+sl.tt+'</b><small>'+sl.sh+'</small></span><span class="pt">'+sl.pts+'</span>';
    b.addEventListener('click',()=>ldToggle(a));g.appendChild(b);});
  injectIcons(g);
  document.getElementById('hm-refs').innerHTML=u.refs.map(r=>r[0]==='wiki'
    ?'<button type="button" class="hm-r" onclick="wdOpen()"><b>'+r[1]+'</b><small>'+r[2]+'</small></button>'
    :'<a class="hm-r" href="'+r[0]+'"><b>'+r[1]+'</b><small>'+r[2]+'</small></a>').join('');
  const keep=[...LD.sel][0];
  if(keep&&!u.acts.includes(keep))LD.sel.clear();
  hmSync();
}
/* 고른 퀴즈 표시 + 시작 칸을 그 줄 바로 아래로 */
function hmSync(){
  const act=[...LD.sel][0],launch=document.getElementById('ld-launch');let row=null;
  document.querySelectorAll('.hm-q').forEach(b=>{const on=b.dataset.act===act;b.classList.toggle('sel',on);b.setAttribute('aria-expanded',on);if(on)row=b;});
  launch.hidden=!row;if(row)row.after(launch);
  ldRenderDetail();updateStartState();
}

/* ── 지도 ── */
function hmMap(){
  const box=document.getElementById('hm-map');if(!box||typeof HOME_MAP==='undefined')return;
  HM_LAYERS.bloc.lb=['유럽 연합(EU)','동남아시아 국가 연합(ASEAN)','남미 공동 시장(MERCOSUR)','미국·멕시코·캐나다 협정(USMCA)'];
  let h='<svg viewBox="22 14 966 432" role="img" aria-label="세계 주제도"><g class="lands">';
  for(const[k,d]of Object.entries(HOME_MAP.shapes))h+=k!=='_'&&COUNTRIES[k]?'<path data-i="'+k+'" d="'+d+'"/>':'<path class="no" d="'+d+'"/>';
  h+='</g><g class="dots">';
  const p=['','','','',''];const D=HOME_MAP.dots;for(let i=0;i<D.length;i+=3)p[D[i+2]]+='M'+D[i]+' '+D[i+1]+'h0';
  box.innerHTML=h+p.map((d,k)=>'<path class="k'+k+'" d="'+d+'"/>').join('')+'</g></svg><div id="hm-tip" hidden></div>';
  const tip=document.getElementById('hm-tip');let cur=null;
  const show=(el,e)=>{const i=el.dataset.i;
    if(cur!==el){if(cur)cur.classList.remove('hv');cur=el;el.classList.add('hv');
      const v=el.dataset.k,L=HM_LAYERS[HM.layer];
      tip.innerHTML='<b>'+COUNTRIES[i].k+'</b>'+(v!=null&&L.lb&&!L.dots?'<span>'+L.lb[v]+'</span>':'');tip.hidden=false;}
    const r=box.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,w=tip.offsetWidth;
    tip.style.left=Math.max(4,Math.min(r.width-w-4,x-w/2))+'px';tip.style.top=(y>58?y-tip.offsetHeight-14:y+20)+'px';};
  const hide=()=>{if(cur)cur.classList.remove('hv');cur=null;tip.hidden=true;};
  box.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const el=e.target.closest('[data-i]');el?show(el,e):hide();});
  box.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')hide();});
  /* 마우스는 누르면 그 나라 자료로, 손가락은 한 번 누르면 이름, 같은 나라를 또 누르면 자료로 */
  box.addEventListener('click',e=>{const el=e.target.closest('[data-i]');if(!el){hide();return;}
    if(e.pointerType==='touch'&&cur!==el){show(el,e);tip.insertAdjacentHTML('beforeend','<i>한 번 더 누르면 자료</i>');return;}
    location.href='atlas/#/atlas?'+el.dataset.i;});
}
function hmPaint(name){
  const box=document.getElementById('hm-map'),L=HM_LAYERS[name];if(!box||!L||!box.firstChild)return;
  HM.layer=name;box.className='hm-map lay-'+name;
  const vals=L.d&&HOME_MAP.data[L.d],used=new Set();
  box.querySelectorAll('[data-i]').forEach(p=>{const i=p.dataset.i,v=L.val?L.val(i):vals?vals[i]:null;
    if(v==null||v<0){delete p.dataset.k;}else{p.dataset.k=v;used.add(+v);}});
  document.getElementById('hm-leg').innerHTML='<b>'+L.cap+'</b><ul>'+L.lb.map((t,k)=>L.dots||used.has(k)?'<li class="k'+k+'"><i></i>'+t+'</li>':'').join('')+'</ul>';
  document.getElementById('hm-src').textContent=L.src?'자료 '+L.src:'';
}
