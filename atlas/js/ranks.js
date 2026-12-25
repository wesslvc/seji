/* ══════════ 순위 도감 ══════════
   항목 하나를 고르면 자료가 있는 나라를 전부 줄 세운다. 상위 몇 개만 자르지
   않는 게 요점이라, 표는 끝까지 그린다. 같은 값이면 같은 등수를 준다. */
const AB_RANK={cat:'', id:'pop', cont:''};

/* 통계 퀴즈에 쓰는 1~5위 자료도 여기서 볼 수 있어야 한다. 퀴즈에서 스쳐 지나간
   순위를 나중에 찬찬히 확인할 데가 없으면 외울 방법이 없기 때문이다.
   이쪽은 원자료가 5위까지뿐이라 순위표와 성격이 달라 따로 묶는다. */
function abStatSetList(){
  return (typeof STAT_SETS!=='undefined'?STAT_SETS:[]).map(s=>({
    id:'set:'+s.id, cat:'통계 '+s.cat, name:s.name, unit:s.unit,
    src:s.src+' · 1~5위', set:s
  }));
}
function abAllMetrics(){return AB_METRICS.concat(abStatSetList());}
function abFindMetric(id){
  return id.indexOf('set:')===0 ? abStatSetList().find(m=>m.id===id) : abMetric(id);
}

/* 즐겨찾기에서 '#/ranks?<항목>' 으로 바로 들어올 수 있게 */
AB_ON_ENTER['/ranks']=function(key){
  const id=(key.split('?')[1]||'').trim();
  if(id&&abFindMetric(id)){AB_RANK.id=id;abRankList();abRankView();}
};
function abRanksInit(){
  const cats=[...new Set(abAllMetrics().map(m=>m.cat))];
  const box=document.getElementById('rank-cats');
  box.innerHTML=[['','전체']].concat(cats.map(c=>[c,c]))
    .map(([k,n])=>'<button class="chip'+(k===''?' on':'')+'" data-c="'+abEsc(k)+'">'+abEsc(n)+'</button>').join('')
    +'<span class="chip-gap"></span>'
    +'<button class="chip terr-sw'+(abTerrOn()?' on':'')+'" id="rank-terr">속령 포함</button>';
  document.getElementById('rank-terr').addEventListener('click',function(){
    abTerrSet(!abTerrOn());
    this.classList.toggle('on',abTerrOn());
    const a=document.getElementById('atlas-terr');
    if(a)a.classList.toggle('on',abTerrOn());
    if(typeof abAtlasList==='function')abAtlasList();
    abRankList();abRankView();
  });
  box.addEventListener('click',e=>{
    const b=e.target.closest('.chip');if(!b)return;
    AB_RANK.cat=b.dataset.c;
    box.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===b));
    abRankList();
  });
  document.getElementById('rank-view').addEventListener('click',e=>{
    const b=e.target.closest('.cs-card');if(!b||b.disabled)return;
    AB_RANK.cont=b.dataset.cont||'';abRankView();
  });
  document.getElementById('rank-list').addEventListener('click',e=>{
    const b=e.target.closest('[data-id]');if(!b)return;
    AB_RANK.id=b.dataset.id;abRankList();abRankView();
  });
  abRankList();abRankView();
}
function abRankList(){
  const box=document.getElementById('rank-list');
  const ms=abAllMetrics().filter(m=>!AB_RANK.cat||m.cat===AB_RANK.cat);
  let h='',cur='';
  ms.forEach(m=>{
    if(m.cat!==cur){cur=m.cat;h+='<div class="lg">'+abEsc(cur)+'</div>';}
    const n=m.set?'1~5위':abRank(m.id).length+'개국';
    h+='<button data-id="'+abEsc(m.id)+'" class="'+(m.id===AB_RANK.id?'on':'')+'">'
      +abEsc(m.name)+'<span>'+n+'</span></button>';
  });
  box.innerHTML=h||'<div class="lg">항목 없음</div>';
}
function abRankView(){
  const m=abFindMetric(AB_RANK.id);
  if(m&&m.set)return abRankViewSet(m);
  const all=abRank(AB_RANK.id);
  const box=document.getElementById('rank-view');
  if(!m||!all.length){box.innerHTML='<p class="none">자료가 없습니다.</p>';return;}
  /* 대륙 칩을 누르면 그 대륙 나라만 남긴다. 순위 숫자는 세계 순위 그대로 둔다 —
     '아시아만 보면 3위'가 아니라 '세계 3위'여야 다른 화면과 어긋나지 않는다. */
  const cont=AB_RANK.cont||'';
  const rows=cont?all.filter(r=>abRegion(r.iso)===cont):all;
  /* 선 길이는 값 그대로다 — 1위 대비 몇 할인지가 눈에 보여야 한다.
     한때 최솟값을 0으로 잡고 최소~최대 폭으로 늘였더니, 꼴찌는 늘 길이가
     0이고 2위와 꼴찌의 차이가 실제보다 훨씬 크게 보였다.
     음수가 섞이는 항목(수도의 위도)은 크기만 보므로 절댓값을 쓴다. */
  const mx=Math.max.apply(null,rows.map(r=>Math.abs(r.v)).concat([0]))||1;
  let h='<div class="rank-head"><h3>'+abEsc(m.name)+abStarHTML('metric:'+m.id,m.name)+'</h3>'
    +'<span class="src">'+abEsc(m.src)+' · '+all.length
    +(abTerrOn()?'개 나라·속령':'개국')+'</span></div>';
  if(m.note)h+='<p class="rank-note">'+abEsc(m.note)+'</p>';
  h+=abContSummary(m,all,cont);
  h+=abFlagTops(rows,m);
  if(!rows.length)h+='<p class="none">이 대륙엔 자료가 있는 나라가 없습니다.</p>';
  h+='<div class="rank-scroll"><table class="tbl"><thead><tr>'
    +'<th class="rk">순위</th><th>나라</th><th class="val">'+abEsc(m.unit||'')+'</th>'
    +'<th class="bar"></th></tr></thead><tbody>';
  /* 대륙마다 색을 달리한다 — 순위표를 훑을 때 어느 대륙이 위를 차지했는지가
     막대 색으로 먼저 보인다. 숫자를 하나씩 읽지 않아도 된다. */
  rows.forEach(r=>{
    const w=Math.abs(r.v)/mx*100;
    const c=abRegion(r.iso);
    h+='<tr'+(r.rank<=3?' class="top"':'')+'><td class="rk">'+r.rank+'</td>'
      +'<td class="nm"><a href="#/atlas?'+r.iso+'">'+abFlag(r.iso,18)+abEsc(abName(r.iso))+'</a></td>'
      +'<td class="val">'+abEsc(abFmt(r.v,m.unit))+'</td>'
      +'<td class="bar"><i class="cont-'+(c||'xx')+'" style="width:'
      +Math.max(1.5,w).toFixed(1)+'%"></i></td></tr>';
  });
  h+='</tbody></table></div>'+abContLegend(rows);
  box.innerHTML=h;
}
/* 위에서 일곱 나라 — 국기를 얹은 기둥. 높이는 1위에 견준 값 그대로다.
   값에 음수가 섞이거나 앞자리끼리 거의 같은 항목은 기둥이 알려 주는 것이 없어 뺀다. */
function abFlagTops(rows,m){
  const t=rows.slice(0,7);
  if(t.length<4||t.some(r=>r.v<=0)||t[t.length-1].v/t[0].v>.93)return '';
  const mx=t[0].v;
  return '<div class="ftops" aria-hidden="true">'+t.map(r=>'<a href="#/atlas?'+r.iso+'" class="ft cont-'+(abRegion(r.iso)||'xx')+'" style="--h:'+(r.v/mx).toFixed(4)+'" tabindex="-1">'
    +'<span class="ft-v">'+abValHtml(r.v,m.unit)+'</span><span class="ft-f">'+abFlag(r.iso,44)+'</span><span class="ft-b"></span>'
    +'<span class="ft-n">'+abEsc(abName(r.iso))+'</span></a>').join('')+'</div>';
}
/* 대륙별 요약 — 더해서 뜻이 있는 항목(인구·면적·생산량)은 합계, 비율·평균·밀도처럼
   더하면 안 되는 항목은 평균을 낸다. 카드를 누르면 그 대륙만 표에 남는다. */
const AB_AVG_UNITS=['%','자녀수','°C','mm','°','명/km²','m'];
const AB_AVG_IDS=['pc','lat','alt'];
function abContSummary(m,all,cont){
  const avg=AB_AVG_UNITS.indexOf(m.unit)>=0||AB_AVG_IDS.indexOf(m.id)>=0;
  const keys=Object.keys(REGION_NAME);
  const by={};keys.forEach(k=>{by[k]={n:0,s:0,top:null};});
  all.forEach(r=>{
    const c=abRegion(r.iso);if(!by[c])return;
    const o=by[c];o.n++;o.s+=r.v;
    if(!o.top||r.v>o.top.v)o.top=r;
  });
  let h='<div class="cont-sum" role="group" aria-label="대륙별 통계">'
    +'<button type="button" class="cs-card'+(cont===''?' on':'')+'" data-cont=""><b>전체</b>'
    +'<span class="cs-v">'+all.length+'개국</span><span class="cs-s">세계 순위</span></button>';
  keys.forEach(k=>{
    const o=by[k];
    if(!o.n){
      h+='<button type="button" class="cs-card off" data-cont="'+k+'" disabled><b>'+abEsc(REGION_NAME[k])+'</b>'
        +'<span class="cs-v">—</span><span class="cs-s">자료 없음</span></button>';
      return;
    }
    const v=avg?o.s/o.n:o.s;
    h+='<button type="button" class="cs-card cont-'+k+(cont===k?' on':'')+'" data-cont="'+k+'"><b>'
      +abEsc(REGION_NAME[k])+'</b><span class="cs-v">'+abEsc(abFmt(v,m.unit))+'</span>'
      +'<span class="cs-s">'+(avg?'평균':'합계')+' · '+o.n+'개국 · 1위 '+abEsc(abName(o.top.iso))+'</span></button>';
  });
  return h+'</div>';
}
function abContLegend(rows){
  const seen=[...new Set(rows.map(r=>abRegion(r.iso)).filter(Boolean))];
  if(seen.length<2)return '';
  return '<div class="legend">'+seen.map(c=>
    '<span><i class="cont-'+c+'"></i>'+abEsc(REGION_NAME[c]||c)+'</span>').join('')+'</div>';
}
/* 통계 퀴즈 자료 — 1~5위만 있는 표 */
function abRankViewSet(m){
  const s=m.set, box=document.getElementById('rank-view');
  const mx=Math.max.apply(null,s.top.map(t=>t[1]))||1;
  let h='<div class="rank-head"><h3>'+abEsc(m.name)+abStarHTML('metric:'+m.id,m.name)+'</h3>'
    +'<span class="src">'+abEsc(m.src)+'</span></div>';
  h+='<p class="rank-note">통계 순위 테스트에 나오는 자료입니다. 원자료가 상위 5위까지라 '
    +'전체 순위 대신 1~5위만 싣습니다.</p>';
  h+='<div class="rank-scroll"><table class="tbl"><thead><tr>'
    +'<th class="rk">순위</th><th>나라</th><th class="val">'+abEsc(s.unit||'')+'</th>'
    +'<th class="bar"></th></tr></thead><tbody>';
  s.top.forEach((t,i)=>{
    const iso=t[0],c=abRegion(iso);
    h+='<tr class="top"><td class="rk">'+(i+1)+'</td>'
      +'<td class="nm">'+(DICT_DATA[iso]?'<a href="#/atlas?'+iso+'">':'<span>')
      +abFlag(iso,18)+abEsc(abName(iso))+(DICT_DATA[iso]?'</a>':'</span>')+'</td>'
      +'<td class="val">'+abEsc(statValText(s,t[1]))+'</td>'
      +'<td class="bar"><i class="cont-'+(c||'xx')+'" style="width:'
      +Math.max(4,t[1]/mx*100).toFixed(1)+'%"></i></td></tr>';
  });
  h+='</tbody></table></div>';
  box.innerHTML=h;
}
