/* ══════════ 출제 범위 — 통합사회 지리 ══════════
   통합사회1 (자연환경·문화·생활공간)과 통합사회2 (세계화·인구·자원)에 나올 만한 것보다
   조금 넓게 잡은 목록이다. 퀴즈·위키·자료 화면이 모두 여기서 범위를 읽는다.
   나라나 도시를 넣고 빼려면 이 파일만 고치면 된다. */
const TS={
  /* 주요국 — 나라 이름(주요국만)·종교·아틀라스 목록. 나라 이름 퀴즈는 198개국·속령까지도 고를 수 있다(tsNameKeep) */
  c:new Set(('kr kp jp cn mn th vn la kh mm my sg id ph np in pk bd lk mv af ir iq sa ae qa kw ye sy il ps jo lb tr kz uz tw om bh az ge '
    +'gb ie fr de nl be ch at it va es pt gr dk no se fi is pl cz hu ro bg rs hr ua by ru sk lu '
    +'eg ly tn dz ma sd ss et so ke tz ug rw cd ng ne ml gh ci sn cm ao zm zw bw na za mg td mz cg '
    +'us ca mx gt cr cu jm ht pa co ve ec pe bo cl ar br py uy au nz pg fj ki tv ws').split(' ')),
  /* 수출 구조·에너지 — 특징이 뚜렷하거나 경제 규모가 커서 자료로 자주 나오는 나라 */
  eco:new Set(('kr jp cn mn th vn my sg id ph in pk bd ir iq sa ae qa kw il tr kz gb fr de nl ch it es no se is pl ua ru '
    +'eg dz ma et ke cd ng gh ci zm za us ca mx co ve ec pe bo cl ar br py au nz').split(' ')),
  city:new Set(('서울 부산 평양 도쿄 오사카 교토 삿포로 베이징 상하이 홍콩 선전 울란바토르 방콕 하노이 호찌민 싱가포르 쿠알라룸푸르 자카르타 마닐라 '
    +'뭄바이 델리 벵갈루루 바라나시 다카 카트만두 말레 테헤란 바그다드 리야드 메카 두바이 예루살렘 이스탄불 '
    +'런던 파리 브뤼셀 암스테르담 베를린 함부르크 프랑크푸르트 빈 취리히 제네바 로마 바티칸 밀라노 베네치아 마드리드 바르셀로나 리스본 아테네 '
    +'코펜하겐 스톡홀름 오슬로 헬싱키 레이캬비크 모스크바 바르샤바 키이우 '
    +'카이로 카사블랑카 페스 나이로비 라고스 아디스아바바 요하네스버그 케이프타운 킨샤사 '
    +'뉴욕 워싱턴_D.C. 시카고 로스앤젤레스 샌프란시스코 디트로이트 휴스턴 토론토 몬트리올 밴쿠버 멕시코시티 아바나 파나마시티 '
    +'상파울루 리우데자네이루 브라질리아 부에노스아이레스 산티아고 리마 쿠스코 라파스 키토 보고타 '
    +'시드니 멜버른 캔버라 오클랜드 웰링턴').split(' ').map(s=>s.replace('_',' '))),
  /* 기후 맞히기 — 그래프가 교과서에 나오는 모양과 가까운 지점만, 기후 이름별로 */
  clim:{
    '열대 우림':'싱가포르 쿠알라룸푸르 마나우스 벨렘 키상가니 발릭파판 콜롬보 이키토스',
    '사바나':'라고스 다르에스살람 방콕 카노 바마코 브라질리아 몸바사 다윈 리우데자네이루',
    '사막':'카이로 카르툼 라스베이거스 인살라 아스완 앨리스스프링스 안토파가스타 카슈가르',
    '스텝':'울란바토르 비슈케크 다카르 니아메 와가두구',
    '지중해성':'로마 리스본 케이프타운 샌프란시스코 로스앤젤레스 퍼스 라바트 텔아비브',
    '서안 해양성':'런던 파리 더블린 멜버른 오클랜드 웰링턴 베르겐',
    '온대 계절풍':'상하이 도쿄 우한 충칭 하노이 홍콩',
    '냉대':'모스크바 키이우 삿포로 몬트리올 위니펙 하얼빈 이르쿠츠크 야쿠츠크 스톡홀름',
    '툰드라':'누크 우트키아빅',
    '고산':'키토 라파스 쿠스코 보고타 멕시코시티 아디스아바바 라싸'
  }
};
/* 나라 이름 퀴즈의 범위 — 필터키에 w198 이나 terr 가 없으면 주요국만 */
const tsNameKeep=parts=>parts.includes('w198')||parts.includes('terr')?()=>true:i=>TS.c.has(i);
/* 관측소 자료 한 줄 → 교과서 기후 이름. 쾨펜 기호는 화면에 쓰지 않는다 */
const TS_CLIM_OF=(()=>{const m={};for(const k in TS.clim)TS.clim[k].split(' ').forEach(n=>{m[n]=k;});return m;})();
function tsClim(kop,name,lat,lon){
  if(TS_CLIM_OF[name])return TS_CLIM_OF[name];
  const k=String(kop||''),low=lat!=null&&Math.abs(lat)<24;
  /* 저위도의 서늘한 곳은 해발이 높은 곳이다 */
  if(low&&(k==='ET'||/^C.[bc]/.test(k)))return '고산';
  if(k==='Af'||k==='Am')return '열대 우림';
  if(k[0]==='A')return '사바나';
  if(k.startsWith('BW'))return '사막';
  if(k.startsWith('BS'))return '스텝';
  if(/^Cs/.test(k))return '지중해성';
  if(/^Cf[bc]/.test(k))return '서안 해양성';
  if(k[0]==='C')return lon>65&&lon<150&&lat>0?'온대 계절풍':k[1]==='w'?'온대 겨울 건조':'온난 습윤';
  if(k[0]==='D')return '냉대';
  if(k==='EF')return '빙설';
  return k[0]==='E'?'툰드라':'';
}
