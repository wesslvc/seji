/* ══════════ 지구본 ══════════
   js/home-map.js 의 납작한 세계지도(로빈슨 도법)를 경위도로 되돌려 공 위에 그린다.
   첫 화면(주제도)과 자료실의 나라 머리(한 나라만 밝게)가 같이 쓴다.
     const g=Globe(canvas,{data,fit,onPick,onHover});
     g.paint({iso:색},[점 색…]|null)   색을 부드럽게 바꾼다. 색 자리에 [[색,몫],…]을 주면 그 비율의 빗금
     g.focus(경도,위도)                 그 자리로 돌린다
     g.zoom(배율)                       1~8배. 휠·두 손가락·+- 글쇠와 같은 일을 한다
   확대해도 지구본의 둥근 테두리는 그대로 있고 그 안의 지도만 커진다. 그래서 옆의 글을 덮지 않는다.
   폰처럼 자리가 좁으면 opt.win(폭,높이)이 네모를 주고, 그때는 네모를 다 쓴다. */
function Globe(cv,opt){
  const M=HOME_MAP,ctx=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const RX=[1,.9986,.9954,.99,.9822,.973,.96,.9427,.9216,.8962,.8679,.835,.7986,.7597,.7186,.6732,.6213,.5722,.5322];
  const RY=[0,.062,.124,.186,.248,.31,.372,.434,.4958,.5571,.6176,.6769,.7346,.7903,.8435,.8936,.9394,.9761,1];
  const L0=10,KX=2.773935,OX=500.0263,KY=254.2541,OY=253.7423,D=Math.PI/180;
  const lerpT=(T,a)=>{const i=Math.min(17,Math.floor(a));return T[i]+(T[i+1]-T[i])*(a-i);};
  const inv=(x,y)=>{const v=(OY-y)/KY,s=Math.sign(v),a=Math.min(1,Math.abs(v));let i=0;while(i<17&&RY[i+1]<a)i++;
    const t=i+(a-RY[i])/(RY[i+1]-RY[i]);return[(x-OX)/(KX*lerpT(RX,Math.min(18,t)))+L0,s*Math.min(90,t*5)];};
  const fwd=(lon,lat)=>{let l=lon-L0;while(l<-180)l+=360;while(l>180)l-=360;const a=Math.min(17.999,Math.abs(lat)/5);
    return[KX*lerpT(RX,a)*l+OX,OY-KY*lerpT(RY,a)*Math.sign(lat)];};
  const unit=(lon,lat)=>{const c=Math.cos(lat*D);return[c*Math.sin(lon*D),Math.sin(lat*D),c*Math.cos(lon*D)];};
  const cap1=v=>Math.max(-1,Math.min(1,v));
  /* 나라마다 고리들의 단위벡터. 누른 곳 찾기는 원래 납작한 경로로 한다 */
  const land=[];
  for(const[iso,d]of Object.entries(M.shapes)){
    const rings=[];let x=0,y=0,r=null,mx=0,my=0,best=0;
    d.replace(/([Mlz])([^Mlz]*)/g,(_,c,a)=>{if(c==='z')return;const n=(a.match(/-?(?:\d+\.?\d*|\.\d+)/g)||[]).map(Number);
      if(c==='M'){x=n[0];y=n[1];r=[];rings.push(r);}else{x+=n[0];y+=n[1];}
      const g=inv(x,y);r.push(unit(g[0],g[1]));});
    for(const q of rings)if(q.length>best){best=q.length;let a=[0,0,0];q.forEach(p=>{a[0]+=p[0];a[1]+=p[1];a[2]+=p[2];});const h=Math.hypot(...a);mx=Math.atan2(a[0],a[2])/D;my=Math.asin(a[1]/h)/D;}
    land.push({iso:iso==='_'?null:iso,rings,at:[mx,my],path:new Path2D(d),c:null,from:null,to:null});
  }
  for(const n of land){if(!n.iso)continue;let q=null,big=0;
    for(const g of n.rings){let s=0,x=0,y=0;const f=g.map(p=>[Math.atan2(p[0],p[2])/D,Math.asin(cap1(p[1]))/D]),o=f[0][0];for(const p of f){if(p[0]-o>180)p[0]-=360;else if(p[0]-o<-180)p[0]+=360;}
      for(let i=0,j=f.length-1;i<f.length;j=i++){const c=f[j][0]*f[i][1]-f[i][0]*f[j][1];s+=c;x+=(f[j][0]+f[i][0])*c;y+=(f[j][1]+f[i][1])*c;}
      const A=Math.abs(s);if(A>big){big=A;const X=x/(3*s),Y=y/(3*s);let lo=-1e9,hi=1e9;
        /* 이름이 앉을 위도에서 땅의 좌우 끝 */
        for(let i=0,j=f.length-1;i<f.length;j=i++){const a=f[j],b=f[i];if((a[1]>Y)===(b[1]>Y))continue;const v=a[0]+(b[0]-a[0])*(Y-a[1])/(b[1]-a[1]);if(v<=X)lo=Math.max(lo,v);else hi=Math.min(hi,v);}
        const ok=lo>-1e9&&hi<1e9,mx=ok?(lo+hi)/2:X;q=[mx,Y,ok?(hi-lo)/2*Math.cos(Y*D)*D:.02];}}
    n.area=big;n.lab=q?unit(q[0],q[1]):[0,0,1];n.half=q?q[2]:0;}
  const byArea=land.filter(n=>n.iso).sort((a,b)=>b.area-a.area);
  const dots=[];for(let i=0;i<M.dots.length;i+=3){const g=inv(M.dots[i],M.dots[i+1]);dots.push([unit(g[0],g[1]),M.dots[i+2]]);}
  const css=n=>getComputedStyle(cv).getPropertyValue(n).trim();
  const hex=h=>{h=h.replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return[0,2,4].map(i=>parseInt(h.substr(i,2),16));};
  let W=0,H=0,R=0,cx=0,cy=0,lon=opt.lon||20,lat=opt.lat||18,vx=0,spin=opt.spin!==false&&!still,hold=0,fly=null,fade=1,fadeAt=0,dotC=null,dotA=0,dotTo=0,hov=null,z=1,zt=1,anc=null,zv=0,win=null,dirty=true,T={},shownAt=performance.now();
  const theme=()=>{T={a:css('--g-hi'),b:css('--g-mid'),c:css('--g-lo'),land:hex(css('--g-land')),line:css('--g-line'),rim:css('--g-rim'),shade:css('--g-shade')};dirty=true;};
  const size=()=>{const r=cv.getBoundingClientRect(),k=Math.min(2,devicePixelRatio||1);if(!r.width)return;W=r.width;H=r.height;cv.width=W*k;cv.height=H*k;ctx.setTransform(k,0,0,k,0,0);
    const f=opt.fit(W,H);R=f.r;cx=f.x;cy=f.y;win=opt.win?opt.win(W,H):null;dirty=true;};
  const FULL=8,rad=()=>R*z,cl_=(a,b,v)=>Math.max(a,Math.min(b,v)),capLat=()=>{const k=Math.min(1,(z-1)/1.5);lat=cl_(-65-20*k,75+10*k,lat);};
  /* 빗금 — 한 줄 폭을 비율대로 나눈 띠를 45도로 눕힌다. 나라 가운데에 붙여 지구본과 같이 돈다 */
  const strip=new Map();
  const hatch=(q,x,y,w)=>{const k=q.map(v=>v[0]+v[1]).join();let c=strip.get(k);
    if(!c){c=document.createElement('canvas');c.width=64;c.height=2;const g=c.getContext('2d'),s=q.reduce((a,v)=>a+v[1],0);let a=0;q.forEach(([h,p])=>{const b=a+p/s*64;g.fillStyle=h;g.fillRect(Math.round(a),0,Math.round(b)-Math.round(a),2);a=b;});strip.set(k,c);}
    const p=ctx.createPattern(c,'repeat');p.setTransform(new DOMMatrix().translate(x,y).rotate(-45).scale(w/64));return p;};
  function draw(now){
    ctx.clearRect(0,0,W,H);
    const inT=Math.min(1,(now-shownAt)/900),e0=still?1:1-Math.pow(1-inT,3),r=R*z*(.94+.06*e0),zq=Math.sqrt(z),q0=win?r:r/z;ctx.globalAlpha=e0;
    /* 바깥으로 번지는 옅은 빛 */
    let g=ctx.createRadialGradient(cx,cy,q0*.96,cx,cy,q0*1.16);g.addColorStop(0,T.rim);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,q0*1.16,0,7);ctx.fill();
    /* 바다 */
    g=ctx.createRadialGradient(cx-q0*.42,cy-q0*.5,q0*.1,cx,cy,q0*1.05);g.addColorStop(0,T.a);g.addColorStop(.55,T.b);g.addColorStop(1,T.c);ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,q0,0,7);ctx.fill();
    const sl=Math.sin(lon*D),cl=Math.cos(lon*D),sp=Math.sin(lat*D),cp=Math.cos(lat*D);
    const f=still?1:Math.min(1,(now-fadeAt)/650),ez=f*f*(3-2*f);fade=f;
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,q0,0,7);ctx.clip();
    ctx.lineJoin='round';ctx.lineWidth=Math.max(.6,R/520*Math.min(1.8,zq));ctx.strokeStyle=T.line;
    let top=null;
    for(const n of land){
      const a=n.from||T.land,b=n.to||T.land,c=[0,1,2].map(i=>Math.round(a[i]+(b[i]-a[i])*ez));n.c=c;
      ctx.beginPath();let any=false;
      for(const ring of n.rings){
        let vis=false;const q=[];
        for(const p of ring){const X=p[0]*cl-p[2]*sl,Z=p[0]*sl+p[2]*cl,Y=p[1]*cp-Z*sp,z=p[1]*sp+Z*cp;
          if(z>0){vis=true;q.push(cx+X*r,cy-Y*r);}else{const h=Math.hypot(X,Y)||1;q.push(cx+X/h*r,cy-Y/h*r);}}
        if(!vis)continue;any=true;ctx.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)ctx.lineTo(q[i],q[i+1]);ctx.closePath();}
      if(!any)continue;
      if(n.iso&&n.iso===hov){top=c;ctx.fillStyle='rgb('+c.map(v=>Math.round(v+(255-v)*.45))+')';}else ctx.fillStyle='rgb('+c+')';
      ctx.fill();
      if(n.pat||n.pf)for(const[q,o]of[[n.pf,1-ez],[n.pat,ez]])if(q&&o>0){const p=n.lab,Z=p[0]*sl+p[2]*cl;ctx.save();ctx.globalAlpha=e0*o;ctx.fillStyle=hatch(q,cx+(p[0]*cl-p[2]*sl)*r,cy-(p[1]*cp-Z*sp)*r,Math.max(5,Math.min(9,n.half*r*.5))*Math.min(2,zq));ctx.fill();if(n.iso===hov){ctx.globalAlpha=e0*.3;ctx.fillStyle='#fff';ctx.fill();}ctx.restore();}
      ctx.stroke();}
    dotA+=(dotTo-dotA)*(still?1:.12);if(Math.abs(dotTo-dotA)<.01)dotA=dotTo;else dirty=true;
    if(dotA>0&&dotC){const s=Math.max(1.5,R/150)*zq;for(let k=0;k<dotC.length;k++){ctx.fillStyle=dotC[k];
      for(let b=0;b<2;b++){ctx.globalAlpha=dotA*(b?1:.45);ctx.beginPath();for(const[p,c]of dots){if(c!==k)continue;const Z=p[0]*sl+p[2]*cl,z=p[1]*sp+Z*cp;if(b?z<.3:z<.05||z>=.3)continue;
        const x=cx+(p[0]*cl-p[2]*sl)*r,y=cy-(p[1]*cp-Z*sp)*r;ctx.moveTo(x+s,y);ctx.arc(x,y,s,0,6.3);}ctx.fill();}}ctx.globalAlpha=1;}
    /* 빛과 그늘 — 왼쪽 위에서 온 빛이 오른쪽 아래로 잦아든다 */
    g=ctx.createRadialGradient(cx-q0*.38,cy-q0*.46,q0*.35,cx-q0*.1,cy-q0*.12,q0*1.22);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.62,'rgba(0,0,0,0)');g.addColorStop(1,T.shade);ctx.fillStyle=g;ctx.fillRect(cx-q0,cy-q0,q0*2,q0*2);
    if(z>1.35)names(r,sl,cl,sp,cp);
    ctx.restore();ctx.globalAlpha=1;
    if(win&&z>1.001)frame();
    if(inT<1||f<1)dirty=true;
  }
  /* 나라 이름 — 확대해서 땅이 글자보다 넓어지면 나온다 */
  function names(r,sl,cl,sp,cp){
    if(!opt.name)return;const a0=Math.min(1,(z-1.35)/.4),fs=13;ctx.font='600 '+fs+'px "Wanted Sans Variable","Wanted Sans",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=3;
    const put=[];
    for(const n of byArea){
      const t=n.nm===undefined?(n.nm=opt.name(n.iso)||''):n.nm;if(!t)continue;
      const p=n.lab,Z=p[0]*sl+p[2]*cl,d=p[1]*sp+Z*cp;if(d<.35)continue;
      const x=cx+(p[0]*cl-p[2]*sl)*r,y=cy-(p[1]*cp-Z*sp)*r;if(x<-60||x>W+60||y<-20||y>H+20)continue;
      const w=n.tw||(n.tw=ctx.measureText(t).width),fit=n.half*2*r*d;if(fit<w*1.05)continue;if(!win&&Math.hypot(Math.abs(x-cx)+w/2,Math.abs(y-cy)+7)>R-6)continue;
      if(put.some(q=>Math.abs(q[0]-x)<(q[2]+w)/2+6&&Math.abs(q[1]-y)<fs+5))continue;put.push([x,y,w]);
      const c=n.c||T.land,dark=(c[0]*.3+c[1]*.59+c[2]*.11)<128;
      ctx.globalAlpha=a0*Math.min(1,(fit/w-1.05)*5+.2);ctx.strokeStyle='rgba('+c+',.85)';ctx.strokeText(t,x,y);ctx.fillStyle=dark?'#f4f3f0':'#17181a';ctx.fillText(t,x,y);}
    ctx.globalAlpha=1;
  }
  /* 네모를 다 쓸 때 위아래 끝을 부드럽게 지운다 */
  function frame(){
    const a=Math.min(1,(z-1)/.5),out='rgba(0,0,0,'+(1-a)+')',on='#000';ctx.save();ctx.globalCompositeOperation='destination-in';
    const F=win.f,go=(g,p,q,L)=>{const at=v=>cl_(0,1,v/L);g.addColorStop(at(p),out);g.addColorStop(at(p+F),on);g.addColorStop(at(q-F),on);g.addColorStop(at(q),out);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);};
    go(ctx.createLinearGradient(0,win.t,0,win.b),0,win.b-win.t,win.b-win.t);
    ctx.restore();
  }
  let last=0,alive=true;
  function tick(now){
    if(!alive)return;requestAnimationFrame(tick);
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if(document.hidden||!cv.offsetParent&&getComputedStyle(cv).position!=='fixed'||!W){if(!W)size();return;}
    if(Math.abs(zt-z)>.0008*z){z=still?zt:z*Math.pow(zt/z,1-Math.exp(-dt*13));if(Math.abs(zt-z)<=.0008*z)z=zt;stick();dirty=true;hold=now+2600;}
    if(fly){const t=Math.min(1,(now-fly.t)/fly.d),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;lon=fly.a+(fly.b-fly.a)*e;lat=fly.c+(fly.e-fly.c)*e;if(t>=1){fly=null;hold=now+2600;}dirty=true;}
    else if(!drag&&Math.abs(vx)>.02){lon-=vx*dt;vx*=Math.pow(.06,dt);dirty=true;hold=now+2600;}
    else if(spin&&!drag&&!hov&&z<1.05&&now>hold){lon+=dt*3.2*Math.min(1,(now-hold)/1500);dirty=true;}
    if(dirty){dirty=false;draw(now);}
  }
  /* ── 손 ── */
  let drag=null;
  const at=(x,y)=>{const X=(x-cx)/rad(),Y=-(y-cy)/rad(),q=X*X+Y*Y;if(q>.97)return null;
    const d=Math.sqrt(1-q),sp=Math.sin(lat*D),cp=Math.cos(lat*D);return[lon+Math.atan2(X,d*cp-Y*sp)/D,Math.asin(cap1(Y*cp+d*sp))/D];};
  const xy=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top];};
  /* 확대하는 동안 손끝 아래의 땅이 그 자리에 머문다 */
  const stick=()=>{if(anc&&zt>1.01)for(let i=0;i<3;i++){const g=at(anc.x,anc.y);if(!g)break;lon+=((anc.g[0]-g[0]+540)%360)-180;lat+=anc.g[1]-g[1];}capLat();};
  const zoomAt=(v,x,y)=>{const g=at(x,y);anc=g?{x,y,g}:null;zt=cl_(1,FULL,v);if(zt<1.02)zt=1;fly=null;vx=0;hold=performance.now()+2600;cv.style.touchAction=zt>1?'none':'';opt.onZoom&&opt.onZoom(zt);};
  const pick=e=>{const[x,y]=xy(e);if(z>1.2&&!win&&Math.hypot(x-cx,y-cy)>R)return null;
    const X=(x-cx)/rad(),Y=-(y-cy)/rad(),q=X*X+Y*Y;if(q>1)return null;const d=Math.sqrt(1-q),sp=Math.sin(lat*D),cp=Math.cos(lat*D);
    const[fx,fy]=fwd(lon+Math.atan2(X,d*cp-Y*sp)/D,Math.asin(cap1(Y*cp+d*sp))/D);
    ctx.save();ctx.setTransform(1,0,0,1,0,0);let r=null;for(const n of land)if(n.iso&&ctx.isPointInPath(n.path,fx,fy)){r=n.iso;break;}ctx.restore();return r;};
  const setHov=(i,e)=>{if(i!==hov){hov=i;dirty=true;cv.style.cursor=i?'pointer':'grab';}opt.onHover&&opt.onHover(i,e);};
  const pts=new Map();let two=null;
  const pair=()=>{const[a,b]=[...pts.values()];return{d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2};};
  cv.addEventListener('wheel',e=>{if(opt.wheel===false&&!e.ctrlKey)return;if(zt===1&&e.deltaY>0)return;e.preventDefault();
    const[x,y]=xy(e),d=e.deltaY*(e.deltaMode===1?16:1);setHov(null,e);zoomAt(zt*Math.exp(-cl_(-120,120,d)*(e.ctrlKey?.012:.0022)),x,y);},{passive:false});
  cv.addEventListener('touchstart',e=>{if(e.touches.length>1)e.preventDefault();},{passive:false});
  cv.addEventListener('touchmove',e=>{if(e.touches.length>1||z>1.01)e.preventDefault();},{passive:false});
  cv.addEventListener('pointerdown',e=>{pts.set(e.pointerId,xy(e));if(pts.size===2){const p=pair();drag=null;vx=0;fly=null;two={d:p.d,z:zt,g:at(p.x,p.y)};setHov(null,e);cv.setPointerCapture(e.pointerId);return;}if(pts.size>2)return;anc=null;zt=z;drag={x:e.clientX,y:e.clientY,m:0,t:performance.now()};vx=0;fly=null;cv.setPointerCapture(e.pointerId);});
  cv.addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,xy(e));
    if(two){if(pts.size<2)return;const p=pair();zt=z=cl_(1,FULL,two.z*p.d/two.d);anc=two.g?{x:p.x,y:p.y,g:two.g}:null;stick();dirty=true;return;}
    if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y,now=performance.now(),k=57.3/rad();drag.m+=Math.abs(dx)+Math.abs(dy);if(drag.m>4){lon-=dx*k;lat+=dy*k;capLat();vx=vx*.6+(dx*k/Math.max(.008,(now-drag.t)/1000))*.4;dirty=true;setHov(null,e);}drag.x=e.clientX;drag.y=e.clientY;drag.t=now;}
    else if(e.pointerType!=='touch')setHov(pick(e),e);});
  const up=e=>{pts.delete(e.pointerId);if(two){if(pts.size<2){two=null;anc=null;if(z<1.06)zt=1;cv.style.touchAction=zt>1?'none':'';opt.onZoom&&opt.onZoom(zt);hold=performance.now()+2600;}return;}if(!drag)return;const d=drag;drag=null;hold=performance.now()+2600;if(performance.now()-d.t>90)vx=0;vx=Math.max(-160,Math.min(160,vx));if(e.type==='pointerup'&&d.m<=4){vx=0;const i=pick(e);opt.onPick&&opt.onPick(i,e);if(e.pointerType==='touch')setHov(i,e);}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',e=>{if(!drag&&e.pointerType!=='touch')setHov(null,e);});
  new ResizeObserver(size).observe(cv);new MutationObserver(()=>setTimeout(theme,0)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  theme();size();requestAnimationFrame(tick);
  return{
    paint(map,dc){for(const n of land){n.from=n.c;n.pf=n.pat;let v=n.iso&&map[n.iso];n.pat=Array.isArray(v)?v:null;if(n.pat){const s=v.reduce((a,q)=>a+q[1],0),c=v.map(q=>hex(q[0]));n.to=[0,1,2].map(i=>c.reduce((a,q,j)=>a+q[i]*v[j][1]/s,0));}else n.to=v?hex(v):null;}fadeAt=performance.now();if(dc)dotC=dc;dotTo=dc?1:0;dirty=true;},
    focus(a,b,d){const t=lon+(((a-lon)%360+540)%360-180);if(still||d===0){lon=t;lat=b;dirty=true;return;}vx=0;fly={t:performance.now(),d:d||1300,a:lon,b:t,c:lat,e:b};},
    centerOf(iso){const n=land.find(q=>q.iso===iso);return n&&n.at;},
    zoom(v){zoomAt(v,cx,cy);},get level(){return zt;},
    clearHover(){hov=null;dirty=true;},
    stop(){alive=false;}
  };
}
