/* seorisae.com — 브랜드 사이트.
   Preen PDF는 preenpdf.seorisae.com 으로 옮겼지만, 이미 퍼진 설치 명령
   (curl https://seorisae.com/install.sh | bash)은 그대로 되어야 한다.
   curl 은 -L 없이는 리디렉션을 따라가지 않으므로 넘기지 않고 받아서 내준다. */
const PREEN = 'https://preenpdf.seorisae.com';

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.hostname === 'www.seorisae.com') return Response.redirect('https://seorisae.com' + url.pathname + url.search, 301);
    if (url.pathname === '/install.sh') {
      const r = await fetch(PREEN + '/install.sh');
      return new Response(r.body, { status: r.status, headers: { 'content-type': 'text/x-shellscript; charset=utf-8', 'cache-control': 'no-cache' } });
    }
    const res = await env.ASSETS.fetch(req);
    /* 예전 Preen PDF 사이트의 파일을 직접 가리키던 주소 */
    if (res.status === 404 && /^\/(branding|assets)\//.test(url.pathname)) return Response.redirect(PREEN + url.pathname, 302);
    return res;
  },
};
