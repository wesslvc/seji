/* 시작 — 자료를 다 읽은 뒤 화면을 세운다 */
(function(){
  abThemeInit();
  abIcons();
  if(typeof abAtlasInit==='function')abAtlasInit();
  if(typeof abContInit==='function')abContInit();
  if(typeof abRanksInit==='function')abRanksInit();
  if(typeof abStatInit==='function')abStatInit();
  if(typeof abReviewInit==='function')abReviewInit();
  if(typeof abClimInit==='function')abClimInit();

  window.addEventListener('hashchange',()=>abGo());
  abGo();
})();
