/* ══════════ 지구본 ══════════
   js/home-map.js 의 납작한 세계지도(로빈슨 도법)를 경위도로 되돌려 공 위에 그린다.
   첫 화면(주제도)과 자료실의 나라 머리(한 나라만 밝게)가 같이 쓴다.
     const g=Globe(canvas,{data,fit,onPick,onHover});
     g.paint({iso:색},[점 색…]|null)   색을 부드럽게 바꾼다
     g.focus(경도,위도)                 그 자리로 돌린다            */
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
  const dots=[];for(let i=0;i<M.dots.length;i+=3){const g=inv(M.dots[i],M.dots[i+1]);dots.push([unit(g[0],g[1]),M.dots[i+2]]);}
  const css=n=>getComputedStyle(cv).getPropertyValue(n).trim();
  const hex=h=>{h=h.replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return[0,2,4].map(i=>parseInt(h.substr(i,2),16));};
  let W=0,H=0,R=0,cx=0,cy=0,lon=opt.lon||20,lat=opt.lat||18,vx=0,spin=opt.spin!==false&&!still,hold=0,fly=null,fade=1,fadeAt=0,dotC=null,dotA=0,dotTo=0,hov=null,dirty=true,T={},shownAt=performance.now();
  const theme=()=>{T={a:css('--g-hi'),b:css('--g-mid'),c:css('--g-lo'),land:hex(css('--g-land')),line:css('--g-line'),rim:css('--g-rim'),shade:css('--g-shade')};dirty=true;};
  const size=()=>{const r=cv.getBoundingClientRect(),k=Math.min(2,devicePixelRatio||1);if(!r.width)return;W=r.width;H=r.height;cv.width=W*k;cv.height=H*k;ctx.setTransform(k,0,0,k,0,0);
    const f=opt.fit(W,H);R=f.r;cx=f.x;cy=f.y;dirty=true;};
  function draw(now){
    ctx.clearRect(0,0,W,H);
    const inT=Math.min(1,(now-shownAt)/900),e0=still?1:1-Math.pow(1-inT,3),r=R*(.94+.06*e0);ctx.globalAlpha=e0;
    /* 바깥으로 번지는 옅은 빛 */
    let g=ctx.createRadialGradient(cx,cy,r*.96,cx,cy,r*1.16);g.addColorStop(0,T.rim);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r*1.16,0,7);ctx.fill();
    /* 바다 */
    g=ctx.createRadialGradient(cx-r*.42,cy-r*.5,r*.1,cx,cy,r*1.05);g.addColorStop(0,T.a);g.addColorStop(.55,T.b);g.addColorStop(1,T.c);ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();
    const sl=Math.sin(lon*D),cl=Math.cos(lon*D),sp=Math.sin(lat*D),cp=Math.cos(lat*D);
    const f=still?1:Math.min(1,(now-fadeAt)/650),ez=f*f*(3-2*f);fade=f;
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.clip();
    ctx.lineJoin='round';ctx.lineWidth=Math.max(.6,r/520);ctx.strokeStyle=T.line;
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
      ctx.fill();ctx.stroke();}
    dotA+=(dotTo-dotA)*(still?1:.12);if(Math.abs(dotTo-dotA)<.01)dotA=dotTo;else dirty=true;
    if(dotA>0&&dotC){const s=Math.max(1.5,r/150);for(let k=0;k<dotC.length;k++){ctx.fillStyle=dotC[k];
      for(let b=0;b<2;b++){ctx.globalAlpha=dotA*(b?1:.45);ctx.beginPath();for(const[p,c]of dots){if(c!==k)continue;const Z=p[0]*sl+p[2]*cl,z=p[1]*sp+Z*cp;if(b?z<.3:z<.05||z>=.3)continue;
        const x=cx+(p[0]*cl-p[2]*sl)*r,y=cy-(p[1]*cp-Z*sp)*r;ctx.moveTo(x+s,y);ctx.arc(x,y,s,0,6.3);}ctx.fill();}}ctx.globalAlpha=1;}
    /* 빛과 그늘 — 왼쪽 위에서 온 빛이 오른쪽 아래로 잦아든다 */
    g=ctx.createRadialGradient(cx-r*.38,cy-r*.46,r*.35,cx-r*.1,cy-r*.12,r*1.22);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.62,'rgba(0,0,0,0)');g.addColorStop(1,T.shade);ctx.fillStyle=g;ctx.fillRect(cx-r,cy-r,r*2,r*2);
    ctx.restore();ctx.globalAlpha=1;
    if(inT<1||f<1)dirty=true;
  }
  let last=0,alive=true;
  function tick(now){
    if(!alive)return;requestAnimationFrame(tick);
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if(document.hidden||!cv.offsetParent&&getComputedStyle(cv).position!=='fixed'||!W){if(!W)size();return;}
    if(fly){const t=Math.min(1,(now-fly.t)/fly.d),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;lon=fly.a+(fly.b-fly.a)*e;lat=fly.c+(fly.e-fly.c)*e;if(t>=1){fly=null;hold=now+2600;}dirty=true;}
    else if(!drag&&Math.abs(vx)>.02){lon-=vx*dt;vx*=Math.pow(.06,dt);dirty=true;hold=now+2600;}
    else if(spin&&!drag&&!hov&&now>hold){lon+=dt*3.2*Math.min(1,(now-hold)/1500);dirty=true;}
    if(dirty){dirty=false;draw(now);}
  }
  /* ── 손 ── */
  let drag=null;
  const pick=e=>{const b=cv.getBoundingClientRect(),X=(e.clientX-b.left-cx)/R,Y=-(e.clientY-b.top-cy)/R,q=X*X+Y*Y;if(q>1)return null;
    const z=Math.sqrt(1-q),sp=Math.sin(lat*D),cp=Math.cos(lat*D),y=Y*cp+z*sp,Z=z*cp-Y*sp;const[fx,fy]=fwd(lon+Math.atan2(X,Z)/D,Math.asin(Math.max(-1,Math.min(1,y)))/D);
    ctx.save();ctx.setTransform(1,0,0,1,0,0);let r=null;for(const n of land)if(n.iso&&ctx.isPointInPath(n.path,fx,fy)){r=n.iso;break;}ctx.restore();return r;};
  const setHov=(i,e)=>{if(i!==hov){hov=i;dirty=true;cv.style.cursor=i?'pointer':'grab';}opt.onHover&&opt.onHover(i,e);};
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,m:0,t:performance.now()};vx=0;fly=null;cv.setPointerCapture(e.pointerId);});
  cv.addEventListener('pointermove',e=>{if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y,now=performance.now(),k=57.3/R;drag.m+=Math.abs(dx)+Math.abs(dy);if(drag.m>4){lon-=dx*k;lat=Math.max(-65,Math.min(75,lat+dy*k));vx=vx*.6+(dx*k/Math.max(.008,(now-drag.t)/1000))*.4;dirty=true;setHov(null,e);}drag.x=e.clientX;drag.y=e.clientY;drag.t=now;}
    else if(e.pointerType!=='touch')setHov(pick(e),e);});
  const up=e=>{if(!drag)return;const d=drag;drag=null;hold=performance.now()+2600;if(performance.now()-d.t>90)vx=0;vx=Math.max(-160,Math.min(160,vx));if(e.type==='pointerup'&&d.m<=4){vx=0;const i=pick(e);opt.onPick&&opt.onPick(i,e);if(e.pointerType==='touch')setHov(i,e);}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',e=>{if(!drag&&e.pointerType!=='touch')setHov(null,e);});
  new ResizeObserver(size).observe(cv);new MutationObserver(()=>setTimeout(theme,0)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  theme();size();requestAnimationFrame(tick);
  return{
    paint(map,dc){for(const n of land){n.from=n.c;const v=n.iso&&map[n.iso];n.to=v?hex(v):null;}fadeAt=performance.now();if(dc)dotC=dc;dotTo=dc?1:0;dirty=true;},
    focus(a,b,d){const t=lon+(((a-lon)%360+540)%360-180);if(still||d===0){lon=t;lat=b;dirty=true;return;}vx=0;fly={t:performance.now(),d:d||1300,a:lon,b:t,c:lat,e:b};},
    centerOf(iso){const n=land.find(q=>q.iso===iso);return n&&n.at;},
    clearHover(){hov=null;dirty=true;},
    stop(){alive=false;}
  };
}
