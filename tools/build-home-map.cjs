/* 첫 화면 주제도용 가벼운 세계지도를 만든다 → js/home-map.js
   실행: node tools/build-home-map.cjs   (playwright 필요 — 경로를 점으로 펴는 데 브라우저를 쓴다)
   ▸ 원본 atlas/img/world.svg(약 1MB)의 나라 경로를 단순화해 iso마다 한 줄로 합친다.
   ▸ 주제 값(대륙·종교·도시화율·출산율·경제 블록)은 이미 있는 자료 파일에서만 뽑는다.
   ▸ 기후 관측소 점은 로빈슨 도법 식을 섬나라 위치에 맞춰(최소제곱) 같은 지도 위에 찍는다. */
const fs=require('fs'),vm=require('vm');const {chromium}=require('playwright');
const c=vm.createContext({});
for(const f of ['atlas/js/data.js','atlas/js/dict-data.js','atlas/js/terr-data.js','atlas/js/world-data.js','atlas/js/bloc-data.js','atlas/js/religion-count.js','js/climate-data.js','js/data.js'])
  try{vm.runInContext(fs.readFileSync(f,'utf8').replace(/^(const|let) /gm,'var '),c);}catch(e){console.error(f,e.message);}
const SC=1000/2754;
(async()=>{
  const b=await chromium.launch();const p=await b.newPage();
  await p.setContent('<body>'+fs.readFileSync('atlas/img/world.svg','utf8').replace(/<svg[^>]*>/,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2754 1398" width="2754" height="1398">')+'</body>');
  const codes=[...new Set([...Object.keys(c.COUNTRIES),...Object.keys(c.TERR_COUNTRIES||{})])];
  const raw=await p.evaluate(codes=>{
    const set=new Set(codes);const svg=document.querySelector('svg');const inv=svg.getScreenCTM().inverse();const out=[];
    for(const el of svg.querySelectorAll('path')){
      if(el.id==='ocean'||/ocean|circle|lake|limit/.test(el.getAttribute('class')||''))continue;
      let iso=null;for(let n=el;n&&n!==svg&&!iso;n=n.parentNode)for(const k of n.classList)if(set.has(k))iso=k;
      const m=inv.multiply(el.getScreenCTM());const d=el.getAttribute('d');if(!d)continue;
      /* 부분 경로마다 따로: 절대 좌표 시작점을 유지하려고 누적으로 잘라 본다 */
      const L=el.getTotalLength();if(!L)continue;const step=L>4000?3:L>400?2:.8;const subs=[[]];let prev=null;
      for(let t=0;t<=L;t+=step){const q=el.getPointAtLength(t);const x=q.x*m.a+q.y*m.c+m.e,y=q.x*m.b+q.y*m.d+m.f;
        if(prev&&Math.hypot(x-prev[0],y-prev[1])>step*2.2)subs.push([]);prev=[x,y];subs[subs.length-1].push(prev);}
      out.push([iso,subs]);
    }return out;},codes);
  await b.close();
  const dp=(pts,tol)=>{if(pts.length<3)return pts;const k=new Uint8Array(pts.length);k[0]=k[pts.length-1]=1;const st=[[0,pts.length-1]];
    while(st.length){const[a,z]=st.pop();let md=0,mi=0;const[ax,ay]=pts[a],[zx,zy]=pts[z];const dx=zx-ax,dy=zy-ay,l=Math.hypot(dx,dy);
      for(let i=a+1;i<z;i++){const e=l?Math.abs(dy*pts[i][0]-dx*pts[i][1]+zx*ay-zy*ax)/l:Math.hypot(pts[i][0]-ax,pts[i][1]-ay);if(e>md){md=e;mi=i;}}
      if(md>tol){k[mi]=1;st.push([a,mi],[mi,z]);}}return pts.filter((_,i)=>k[i]);};
  const shapes={},ctr={};
  for(const[iso,subs]of raw)for(const s of subs){
    if(s.length<3)continue;const xs=s.map(q=>q[0]),ys=s.map(q=>q[1]);const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
    const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2;
    if(iso){(ctr[iso]=ctr[iso]||[]).push([w*h,cx,cy]);}
    if(w*h<6)continue;
    const q=dp(s,1.1).map(([x,y])=>[+(x*SC).toFixed(1),+(y*SC).toFixed(1)]);if(q.length<3)continue;
    let d='M'+q[0].join(' '),px=q[0][0],py=q[0][1];
    for(const[x,y]of q.slice(1)){const dx=+(x-px).toFixed(1),dy=+(y-py).toFixed(1);d+='l'+dx+(dy<0?'':' ')+dy;px=x;py=y;}
    const key=iso||'_';shapes[key]=(shapes[key]||'')+d.replace(/(?<=[l \-])0\./g,'.')+'z';
  }
  /* 로빈슨 도법 맞추기 */
  const RX=[1,.9986,.9954,.99,.9822,.973,.96,.9427,.9216,.8962,.8679,.835,.7986,.7597,.7186,.6732,.6213,.5722,.5322];
  const RY=[0,.062,.124,.186,.248,.31,.372,.434,.4958,.5571,.6176,.6769,.7346,.7903,.8435,.8936,.9394,.9761,1];
  const rob=lat=>{const a=Math.min(89.99,Math.abs(lat))/5,i=Math.floor(a),t=a-i;return[RX[i]+(RX[i+1]-RX[i])*t,(RY[i]+(RY[i+1]-RY[i])*t)*Math.sign(lat)];};
  const cal=['mt','sg','bb','mu','lu','bh','qa','lb','cy','jm','lk','rw','kw','st','km','tt','gm','sz','bn','ge','me','si','ad','li','gd','lc','sc'].filter(i=>ctr[i]&&c.DICT_DATA[i]).map(i=>{const t=ctr[i].sort((a,b)=>b[0]-a[0])[0];return[c.DICT_DATA[i].ll,t[1],t[2],i];});
  const fit=(X,Y)=>{const n=X.length,mx=X.reduce((a,b)=>a+b)/n,my=Y.reduce((a,b)=>a+b)/n;const k=X.reduce((s,x,i)=>s+(x-mx)*(Y[i]-my),0)/X.reduce((s,x)=>s+(x-mx)**2,0);return[k,my-k*mx];};
  let best;for(let l0=0;l0<20;l0+=.1){const X=cal.map(([ll])=>rob(ll[0])[0]*(ll[1]-l0));const[k,o]=fit(X,cal.map(q=>q[1]));const e=X.reduce((s,x,i)=>s+Math.abs(k*x+o-cal[i][1]),0)/X.length;if(!best||e<best.e)best={l0,k,o,e};}
  const fy=fit(cal.map(([ll])=>rob(ll[0])[1]),cal.map(q=>q[2]));
  const ey=cal.reduce((s,q)=>s+Math.abs(rob(q[0][0])[1]*fy[0]+fy[1]-q[2]),0)/cal.length;
  console.log('보정 오차(원본 2754폭 기준 px): x',best.e.toFixed(1),'y',ey.toFixed(1),'중심경도',best.l0.toFixed(1),'기준',cal.length+'곳');
  const xy=(lat,lon)=>{let l=lon-best.l0;if(l<-180)l+=360;if(l>180)l-=360;const r=rob(lat);return[+((best.k*r[0]*l+best.o)*SC).toFixed(1),+((fy[0]*r[1]+fy[1])*SC).toFixed(1)];};
  const G={A:0,B:1,C:2,D:3,E:4};
  let dots=c.CLIMATE.map(r=>{const g=G[(r[12]||r[7]||'')[0]];if(g==null)return null;const[x,y]=xy(r[5],r[6]);return[x,y,g];}).filter(Boolean).flat();
  /* 퀴즈용 기후 자료는 추려 냈다. 이미 찍어 둔 관측소 점이 더 많으면 그것을 그대로 쓴다 */
  {const t=fs.readFileSync('js/home-map.js','utf8'),old=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)).dots;if(old.length>dots.length)dots=old;}
  const isos=Object.keys(shapes).filter(i=>i!=='_'&&c.COUNTRIES[i]);
  /* 종교를 가진 사람 가운데 비율이 큰 순서로 셋까지 [번호, %]. 4는 유대교와 그 밖의 종교 */
  const rel=i=>{const a=c.RELIG_COUNT_2020[i];if(!a)return null;const r=a.slice(0,6),s=r.reduce((x,y)=>x+(y||0),0),m={};r.forEach((v,k)=>{if(v)m[Math.min(k,4)]=(m[Math.min(k,4)]||0)+v;});
    return Object.entries(m).map(([k,v])=>[+k,+(v/s*100).toFixed(1)]).sort((x,y)=>y[1]-x[1]).slice(0,3);};
  const pick=f=>{const o={};isos.forEach(i=>{const v=f(i);if(v!=null)o[i]=v;});return o;};
  const W=c.WORLD_DATA;
  const data={
    rel:pick(rel),
    ur:pick(i=>W[i]?+W[i].ur.toFixed(1):null),
    tfr:pick(i=>W[i]?+W[i].tfr.toFixed(2):null),
    bloc:pick(i=>{const k=c.BLOC_DATA.findIndex(b=>b.members.includes(i));return k<0?null:k;}),
  };
  const js='/* tools/build-home-map.cjs 가 만든 파일 — 손으로 고치지 않는다 */\nconst HOME_MAP='+JSON.stringify({blocs:c.BLOC_DATA.map(b=>b.short||b.name),shapes,dots,data})+';\n';
  fs.writeFileSync('js/home-map.js',js);console.log('나라',isos.length,'점',dots.length/3,(js.length/1024).toFixed(0)+'KB');
})();
