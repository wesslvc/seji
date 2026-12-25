/* Geogl3 F1 — 서킷 하나의 한 해를 둥근 판으로 본다.
   바깥 고리: 달마다 평균 최저~최고 기온 · 안쪽 막대: 강수량 · 가운데: 트랙 */
'use strict';
const $=(s,r)=>(r||document).querySelector(s),all=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const flagURL=c=>'/flags/'+c.iso+'.svg';
const MON=['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'];
const KIND={avg:'평균',max:'최고',min:'최저'};
const GROUP={all:['전체',()=>true],cur:['2026',c=>c.cur],past:['과거',c=>!c.cur&&c.f1],oth:['미개최',c=>!c.f1]};
const FONT='"Wanted Sans Variable","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ── 계산 ── */
const f1=v=>(Math.round(v*10)/10).toFixed(1);
const deg=v=>Math.round(v)+'°';
const val=(c,m,k)=>k==='max'?c.tmax[m]:k==='min'?c.tmin[m]:(c.tmax[m]+c.tmin[m])/2;
const byId={};
F1_CIRCUITS.forEach(c=>{
  byId[c.id]=c;const mn=c.tmax.map((v,i)=>(v+c.tmin[i])/2),sum=a=>a.reduce((x,y)=>x+y,0);
  c.S={mn,ann:sum(mn)/12,prec:c.prec?sum(c.prec):null,hi:mn.indexOf(Math.max(...mn)),lo:mn.indexOf(Math.min(...mn)),wet:c.prec?c.prec.indexOf(Math.max(...c.prec)):null};
  c.P=c.t?c.t.p.split(' ').map(p=>p.split(',').map(Number)):null;
});
const winTxt=c=>{if(!c.w)return'';const d=c.w.d;return(d.length>3?d.slice(0,2).join(', ')+' 외 '+(d.length-2)+'명':d.join(', '))+' '+(d.length>1?'각 ':'')+c.w.n+'승';};

/* ── 상태 ── 주소에 담아 그대로 공유한다. m 고른 달(-1 한 해) · f 기온 조건 */
const DEF={m:-1,f:0,k:'avg',d:'ge',t:30,r:'all',s:'cal'};
let Q={...DEF},id=null;
function parse(){
  const h=(location.hash||'#/').slice(1),i=h.indexOf('?'),path=i<0?h:h.slice(0,i),p=new URLSearchParams(i<0?'':h.slice(i+1)),o={...DEF};
  const m=+p.get('m');if(p.has('m')&&Number.isInteger(m)&&m>=-1&&m<12)o.m=m;
  if(KIND[p.get('k')])o.k=p.get('k');
  if(['ge','le'].includes(p.get('d')))o.d=p.get('d');
  if(p.has('t')&&isFinite(+p.get('t')))o.t=Math.max(-15,Math.min(45,Math.round(+p.get('t'))));
  if(GROUP[p.get('r')])o.r=p.get('r');
  if(['cal','hot','cold','wet'].includes(p.get('s')))o.s=p.get('s');
  const c=path.match(/^\/c\/([\w-]+)$/);
  o.f=o.m>=0&&(p.get('f')==='1'||(!c&&p.has('m')))?1:0; /* 예전 목록 주소는 달이 곧 조건이었다 */
  Q=o;id=c&&byId[c[1]]?c[1]:(list()[0]||F1_CIRCUITS[0]).id;
}
function save(){const q=Object.keys(DEF).filter(k=>Q[k]!==DEF[k]).map(k=>k+'='+Q[k]).join('&');history.replaceState(null,'','#/c/'+id+(q?'?'+q:''));}
function set(patch){Object.assign(Q,patch);if(Q.f&&Q.m<0)Q.f=0;save();render();}

/* ── 목록 ── */
const key=c=>Q.m>=0?val(c,Q.m,Q.k):c.S.ann;
function list(){
  let L=F1_CIRCUITS.filter(GROUP[Q.r][1]);
  if(Q.f)L=L.filter(c=>Q.d==='ge'?key(c)>=Q.t:key(c)<=Q.t);
  if(Q.s==='hot')L.sort((a,b)=>key(b)-key(a));
  else if(Q.s==='cold')L.sort((a,b)=>key(a)-key(b));
  else if(Q.s==='wet'){const w=c=>c.prec?(Q.m>=0?c.prec[Q.m]:c.S.prec):-1;L.sort((a,b)=>w(b)-w(a));}
  else L.sort((a,b)=>(b.cur-a.cur)||(b.last||0)-(a.last||0)||F1_CIRCUITS.indexOf(a)-F1_CIRCUITS.indexOf(b));
  return L;
}
/* 기온 색 — 추우면 파랑, 더우면 산호 */
const STOPS=[[-15,142,164,240],[0,142,190,244],[10,132,206,208],[18,140,211,166],[25,240,206,126],[32,241,161,124],[42,232,120,122]];
function tcol(v){let i=0;while(i<STOPS.length-2&&v>STOPS[i+1][0])i++;const a=STOPS[i],b=STOPS[i+1],k=Math.max(0,Math.min(1,(v-a[0])/(b[0]-a[0])));return 'rgb('+[1,2,3].map(j=>Math.round(a[j]+(b[j]-a[j])*k)).join(',')+')';}

function renderList(){
  const L=list(),wet=Q.s==='wet';
  $('#kindof').innerHTML=Object.keys(GROUP).map(k=>'<button type="button" data-r="'+k+'" aria-pressed="'+(Q.r===k)+'"'+(Q.r===k?' class="on"':'')+'>'+GROUP[k][0]+' '+F1_CIRCUITS.filter(GROUP[k][1]).length+'</button>').join('');
  $('#so').value=Q.s;
  $('#fb').textContent=Q.f?MON[Q.m]+' '+KIND[Q.k]+' '+Q.t+'° '+(Q.d==='ge'?'이상':'이하')+', '+L.length+'곳':'기온으로 거르기';
  $('#fb').classList.toggle('on',!!Q.f);
  $('#rows').innerHTML=L.map(c=>{const p=c.prec?(Q.m>=0?c.prec[Q.m]:c.S.prec):null;
    return '<button type="button" class="rw'+(c.id===id?' on" aria-current="true':'')+'" data-id="'+c.id+'"><img class="flag" src="'+flagURL(c)+'" alt="" loading="lazy"><b>'+esc(c.ko.replace(/ (서킷|인터내셔널 서킷)$/,''))+'</b>'
      +(wet?'<em>'+(p==null?'자료 없음':Math.round(p).toLocaleString()+'mm')+'</em>':'<i style="background:'+tcol(key(c))+'"></i><em>'+f1(key(c))+'°</em>')+'</button>';}).join('')||'<p class="none">조건에 맞는 서킷이 없습니다. 기온을 바꿔 보세요.</p>';
}
function showRow(){const b=$('.rw.on'),r=$('#rows');if(b&&r.scrollHeight>r.clientHeight+4){const y=b.offsetTop-r.offsetTop;if(y<r.scrollTop||y>r.scrollTop+r.clientHeight-100)r.scrollTop=y-120;}}

/* ── 왼쪽 글 ── */
let shown='';
function renderPane(){
  const c=byId[id],S=c.S,m=Q.m,P=$('#pane'),when=c.cur?'2026 시즌':c.f1?'마지막 개최 '+c.last+'년':'F1 미개최';
  const n=(t,v)=>'<div><dt>'+t+'</dt><dd>'+v+'</dd></div>';
  const rain=v=>v==null?'자료 없음':Math.round(v).toLocaleString()+'mm';
  P.innerHTML='<small><img class="flag" src="'+flagURL(c)+'" alt="">'+esc(c.f1?c.gp:c.city)+', '+when+'</small><h2>'+esc(c.ko)+'</h2>'
    +'<dl class="nums">'+(m>=0?n(MON[m]+' 기온',deg(c.tmin[m])+' ~ '+deg(c.tmax[m]))+n(MON[m]+' 강수량',rain(c.prec&&c.prec[m])):n('연평균 기온',f1(S.ann)+'°')+n('연강수량',rain(S.prec)))+'</dl>'
    +'<p class="more">가장 더운 달은 '+MON[S.hi]+' 평균 '+f1(S.mn[S.hi])+'°, 가장 추운 달은 '+MON[S.lo]+' 평균 '+f1(S.mn[S.lo])+'°. '
    +'코스 '+c.len.toFixed(2)+'km'+(c.w?', 최다 우승 '+esc(winTxt(c)):'')+'.</p>'
    +'<p class="more" style="margin-top:8px;color:var(--s-ink-3)">'+esc(c.st.ko)+' 관측소, 서킷에서 '+c.st.km+'km</p>'
    +'<div class="acts"><button class="s-btn" id="dl" type="button">이미지로 받기</button></div>';
  $('#dl').onclick=e=>download(c,m,e.currentTarget);
  if(shown!==id){P.classList.remove('in');void P.offsetWidth;P.classList.add('in');shown=id;}
  document.title=c.ko+' 기후 — Geogl3 F1';
}

/* ── 달 띠 ── */
const dock=$('#dock');
dock.innerHTML='<i class="s-dock-m"></i>'+['한 해',...MON].map((n,i)=>'<button type="button" data-m="'+(i-1)+'"'+(i?' data-n="'+i+'"':'')+'>'+n+'</button>').join('');
function mark(jump){
  const a=$('[data-m="'+Q.m+'"]',dock),k=$('.s-dock-m');all('button',dock).forEach(b=>{b.classList.toggle('on',b===a);b.setAttribute('aria-pressed',b===a);});
  if(jump)k.style.transition='none';k.style.width=a.offsetWidth+'px';k.style.transform='translateX('+a.offsetLeft+'px)';if(jump){void k.offsetWidth;k.style.transition='';}
  dock.scrollTo({left:a.offsetLeft-(dock.clientWidth-a.offsetWidth)/2,behavior:jump||calm?'instant':'smooth'});
}
dock.onclick=e=>{const b=e.target.closest('button');if(b)set({m:+b.dataset.m});};

/* ══ 둥근 판 ══ 화면과 내려받는 이미지가 같이 쓴다 */
const TLO=-15,THI=46,R0=.49,R1=.885,PR0=.355,PR1=.475,PMAX=420,SEG=Math.PI/6;
const rad=v=>R0+(Math.max(TLO,Math.min(THI,v))-TLO)/(THI-TLO)*(R1-R0);
const mid=i=>-Math.PI/2+(i+.5)*SEG;
function petal(x,a,w,r0,r1){ /* 끝이 둥근 부채꼴 조각 */
  const e=Math.min((r1-r0)/2,w*r0/2,9*x._k),d0=e/r0,d1=e/r1,p=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r],L=a-w/2,R=a+w/2;
  x.beginPath();x.arc(0,0,r1,L+d1,R-d1);x.quadraticCurveTo(...p(r1,R),...p(r1-e,R));x.lineTo(...p(r0+e,R));x.quadraticCurveTo(...p(r0,R),...p(r0,R-d0));
  x.arc(0,0,r0,R-d0,L+d0,true);x.quadraticCurveTo(...p(r0,L),...p(r0+e,L));x.lineTo(...p(r1-e,L));x.quadraticCurveTo(...p(r1,L),...p(r1,L+d1));x.closePath();
}
function drawRing(x,cx,cy,R,st,light){
  x.save();x.translate(cx,cy);x._k=R/320;const k=x._k;
  /* 판 */
  let g=x.createRadialGradient(-R*.32,-R*.42,R*.1,0,0,R);
  light?[[0,'#ffffff'],[1,'#e9e7e1']].forEach(s=>g.addColorStop(...s)):[[0,'#2a2d31'],[.6,'#1d1f22'],[1,'#17181b']].forEach(s=>g.addColorStop(...s));
  x.shadowColor=light?'rgba(60,56,46,.22)':'rgba(0,0,0,.5)';x.shadowBlur=36*k;x.shadowOffsetY=18*k;x.fillStyle=g;x.beginPath();x.arc(0,0,R*.92,0,7);x.fill();x.shadowColor='transparent';
  const ink=light?'23,24,26':'244,243,240';
  /* 0도와 30도 눈금 */
  x.lineWidth=1*k;[0,30].forEach(v=>{x.strokeStyle='rgba('+ink+(v?',.12)':',.3)');x.beginPath();x.arc(0,0,rad(v)*R,0,7);x.stroke();});
  for(let i=0;i<12;i++){
    const on=st.dim[i],a=mid(i),lo=rad(st.lo[i])*R,hi=Math.max(lo+6*k,rad(st.hi[i])*R);
    x.globalAlpha=on;
    g=x.createRadialGradient(0,0,lo,0,0,hi);g.addColorStop(0,tcol(st.lo[i]));g.addColorStop(1,tcol(st.hi[i]));
    x.fillStyle=g;petal(x,a,SEG*.8,lo,hi);x.fill();
    if(st.rain[i]>=0){const p1=(PR0+Math.sqrt(Math.min(1,st.rain[i]/PMAX))*(PR1-PR0))*R;x.fillStyle=light?'#5c8fdc':'#86aef0';petal(x,a,SEG*.5,PR0*R,Math.max(PR0*R+3*k,p1));x.fill();}
    x.fillStyle='rgba('+ink+',1)';x.globalAlpha=.35+.65*on;x.font='600 '+Math.max(st.minf||14,15*k)+'px '+FONT;x.textAlign='center';x.textBaseline='middle';
    x.fillText(String(i+1),Math.cos(a)*R*.975,Math.sin(a)*R*.975);
  }
  x.globalAlpha=1;
  /* 눈금 글자 — 1월과 12월 사이 */
  x.font='600 '+Math.max(st.minf||12,12.5*k)+'px '+FONT;[0,30].forEach(v=>{const y=-rad(v)*R,w=x.measureText(v+'°').width+8*k;x.fillStyle=light?'#f1efea':'#1e2023';x.fillRect(-w/2,y-8*k,w,16*k);x.fillStyle='rgba('+ink+',.7)';x.fillText(v+'°',0,y+1*k);});
  /* 트랙 */
  if(st.track){const t=st.track,s=R*.5/Math.max(Math.hypot(t.w,t.h)/1.28,1),P=st.pts,n=Math.max(2,Math.ceil(P.length*st.prog));
    const go=()=>{x.beginPath();for(let i=0;i<n;i++){const X=(P[i][0]-t.w/2)*s,Y=(P[i][1]-t.h/2)*s;i?x.lineTo(X,Y):x.moveTo(X,Y);}};
    x.lineJoin=x.lineCap='round';go();x.strokeStyle='rgba('+ink+',.96)';x.lineWidth=6.5*k;x.stroke();
  }else{x.fillStyle='rgba('+ink+',.62)';x.font='550 '+Math.max(14,15*k)+'px '+FONT;x.fillText('트랙 자료 없음',0,0);}
  x.restore();
}
const goal=(c,m)=>({lo:c.tmin.slice(),hi:c.tmax.slice(),rain:c.prec?c.prec.slice():Array(12).fill(-1),dim:MON.map((_,i)=>m<0||i===m?1:.26),track:c.t,pts:c.P,prog:1});
const cv=$('#ring'),x=cv.getContext('2d');
let cur=null,raf=0,side=0;
function paint(){if(side<20||!cur)return;const d=Math.min(2,devicePixelRatio||1);x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,side,side);drawRing(x,side/2,side/2,side/2-4,cur,document.documentElement.dataset.theme==='light');}
function size(){const w=cv.clientWidth,d=Math.min(2,devicePixelRatio||1);if(!w||w===side&&cv.width===Math.round(w*d))return;side=w;cv.width=cv.height=Math.round(w*d);if(cur)paint();}
function tween(){
  const c=byId[id],to=goal(c,Q.m),from=cur,t0=performance.now(),D=750,same=from&&from.track===to.track;
  cancelAnimationFrame(raf);
  cv.setAttribute('aria-label',c.ko+'의 월별 기온과 강수량. '+MON.map((n,i)=>n+' '+deg(c.tmin[i])+'에서 '+deg(c.tmax[i])).join(', '));
  if(!from||calm||document.hidden){cur=to;paint();return;}
  const mix=(a,b,e)=>a.map((v,i)=>v+(b[i]-v)*e);
  const step=now=>{const p=Math.min(1,(now-t0)/D),e=1-Math.pow(1-p,4);
    cur=p>=1?to:{...to,lo:mix(from.lo,to.lo,e),hi:mix(from.hi,to.hi,e),rain:mix(from.rain,to.rain,e),dim:mix(from.dim,to.dim,e),prog:same?Math.min(1,from.prog+(1-from.prog)*e):e};
    paint();if(p<1)raf=requestAnimationFrame(step);};
  raf=requestAnimationFrame(step);
}
cv.onclick=e=>{const r=cv.getBoundingClientRect(),X=e.clientX-r.left-r.width/2,Y=e.clientY-r.top-r.height/2,h=Math.hypot(X,Y)/(r.width/2);
  if(h>1)return;if(h<PR0-.02){set({m:-1});return;}
  const i=Math.floor(((Math.atan2(Y,X)+Math.PI/2+Math.PI*2)%(Math.PI*2))/SEG);set({m:Q.m===i&&!Q.f?-1:i});};

/* ── 기온 조건 ── */
function openFilter(){
  const F=$('#fp');F.hidden=!F.hidden;$('#fb').setAttribute('aria-expanded',!F.hidden);
  if(!F.hidden)set({f:1,m:Q.m<0?new Date().getMonth():Q.m,...(Q.f?{}:{t:Math.round(key(byId[id]))})});
}
function renderFilter(){
  const F=$('#fp');if(F.hidden)return;
  if(!F.firstChild){
    F.innerHTML='<div class="big"><span id="f-m"></span><b id="f-t"></b><span id="f-d"></span></div><input type="range" id="f-r" min="-15" max="45" step="1" aria-label="기준 기온">'
      +'<div class="seg">'+Object.keys(KIND).map(k=>'<button type="button" data-k="'+k+'">'+KIND[k]+'</button>').join('')+'<span style="flex:1"></span><button type="button" data-d="ge">이상</button><button type="button" data-d="le">이하</button></div>'
      +'<button type="button" class="clr">조건 지우기</button>';
    $('#f-r').oninput=e=>set({f:1,t:+e.target.value,m:Q.m<0?new Date().getMonth():Q.m});
    F.onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.k)set({k:b.dataset.k});else if(b.dataset.d)set({d:b.dataset.d});else{F.hidden=true;$('#fb').setAttribute('aria-expanded',false);set({f:0,k:'avg'});$('#fb').focus();}};
  }
  $('#f-m').textContent=Q.m<0?'달을 고르세요':MON[Q.m]+' '+KIND[Q.k]+'기온';$('#f-t').textContent=Q.t+'°';$('#f-d').textContent=Q.d==='ge'?'이상':'이하';$('#f-r').value=Q.t;
  all('[data-k],[data-d]',F).forEach(b=>{const on=b.dataset.k?b.dataset.k===Q.k:b.dataset.d===Q.d;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
}
$('#fb').onclick=openFilter;
$('#so').onchange=e=>set({s:e.target.value});
$('#kindof').onclick=e=>{const b=e.target.closest('button');if(b){set({r:b.dataset.r});$('[data-r="'+Q.r+'"]').focus();}};
$('#rows').onclick=e=>{const b=e.target.closest('.rw');if(!b)return;const y=$('#rows').scrollTop;id=b.dataset.id;save();render();$('#rows').scrollTop=y;$('.rw.on').focus({preventScroll:true});if(innerWidth<=900)scrollTo({top:0,behavior:calm?'instant':'smooth'});};

/* ── 이미지 (1080×1350) ── */
const loadImg=src=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src;});
async function download(c,m,btn){
  const t0=btn.textContent;btn.disabled=true;btn.textContent='만드는 중';
  try{
    await Promise.allSettled(['650 60px','550 26px','600 20px'].map(f=>document.fonts.load(f+' "Wanted Sans Variable"','가나다 0123')));
    const flag=await loadImg(flagURL(c)),W=1080,H=1350,k=document.createElement('canvas');k.width=W;k.height=H;const y=k.getContext('2d'),S=c.S;
    y.fillStyle='#101113';y.fillRect(0,0,W,H);y.textBaseline='alphabetic';
    const T=(s,X,Y,f,col,al)=>{y.font=f+' '+FONT;y.fillStyle=col;y.textAlign=al||'left';y.fillText(s,X,Y);};
    if(flag){y.save();y.beginPath();y.roundRect(64,66,54,38,9);y.clip();y.drawImage(flag,64,66,54,38);y.restore();}
    T((c.f1?c.gp:c.city)+(c.cur?', 2026 시즌':c.f1?', 마지막 개최 '+c.last+'년':''),134,95,'550 27px','#979aa0');
    let fs=72;y.font='650 '+fs+'px '+FONT;while(y.measureText(c.ko).width>W-128&&fs>40){fs-=2;y.font='650 '+fs+'px '+FONT;}
    T(c.ko,62,182,'650 '+fs+'px','#f4f3f0');
    drawRing(y,W/2,640,415,{...goal(c,m),minf:21},false);
    const N=[m>=0?[MON[m]+' 기온',deg(c.tmin[m])+' ~ '+deg(c.tmax[m])]:['연평균 기온',f1(S.ann)+'°'],
      m>=0?[MON[m]+' 강수량',c.prec?Math.round(c.prec[m])+'mm':'자료 없음']:['연강수량',S.prec!=null?Math.round(S.prec).toLocaleString()+'mm':'자료 없음'],
      ['가장 더운 달',MON[S.hi]+' '+f1(S.mn[S.hi])+'°'],['가장 추운 달',MON[S.lo]+' '+f1(S.mn[S.lo])+'°']];
    N.forEach(([a,b],i)=>{const X=64+i*244;T(a,X,1140,'550 23px','#979aa0');T(b,X,1186,'650 36px','#f4f3f0');});
    T('바깥 고리는 월평균 최저에서 최고 기온, 안쪽 막대는 강수량. '+c.st.ko+' 관측소 1991–2020 평년값',64,1262,'450 21px','#979aa0');
    T('Geogl3 F1',64,1302,'600 23px','#f4f3f0');T('geogl3.seorisae.com/f1',W-64,1302,'550 21px','#979aa0','right');
    const blob=await new Promise(ok=>k.toBlob(ok,'image/png'));if(!blob)throw 0;
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='f1-climate-'+c.id+(m>=0?'-m'+(m+1):'')+'.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    btn.textContent=t0;
  }catch(e){btn.textContent='만들지 못했습니다';setTimeout(()=>{btn.textContent=t0;},2500);}
  btn.disabled=false;
}

/* ── 바닥 ── */
const root=document.documentElement,th=$('#th'),name=()=>{th.textContent=root.dataset.theme==='light'?'어두운 화면':'밝은 화면';};
th.onclick=()=>{root.dataset.theme=root.dataset.theme==='light'?'dark':'light';try{localStorage.setItem('g3_theme',root.dataset.theme);}catch(e){}name();paint();};
$('#src').onclick=()=>$('#dlg').showModal();
$('#dlg').onclick=e=>{if(e.target===e.currentTarget)e.currentTarget.close();};

function render(jump){renderFilter();renderList();renderPane();mark(jump===true);tween();}
function route(){parse();if(Q.f&&$('#fp').hidden){$('#fp').hidden=false;$('#fb').setAttribute('aria-expanded',true);}render(true);showRow();}
name();size();route();
new ResizeObserver(()=>{size();mark(true);}).observe($('#stage'));
addEventListener('hashchange',route);
if(document.fonts)document.fonts.ready.then(()=>{mark(true);paint();});
