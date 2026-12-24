# Geogl3 운영 메모

통합사회 지리 퀴즈와 자료실. Cloudflare Worker 하나가 화면과 `/api`를 모두 내보낸다.

| 하는 일 | 쓰는 것 |
|---|---|
| 화면 파일 | Worker 정적 자산 (저장소 루트, 제외 목록은 `.assetsignore`) |
| 로그인·점수·위키 | `worker/index.js` + D1 `geogl3` (표 구조는 `migrations/`) |
| 프로필 사진 | R2 `geogl3-avatars` |
| 주소 | `geogl3.seorisae.com` (다른 주소로 오면 이리로 넘긴다) |

## 배포

```
npm ci
npx wrangler d1 migrations apply geogl3 --remote
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler deploy
```

`wrangler.jsonc`의 `GOOGLE_CLIENT_ID`에 클라이언트 ID를 적는다(공개값). 비밀번호는 위 명령으로만 넣고 파일에 적지 않는다.
Google 콘솔의 승인된 리디렉션 URI: `https://geogl3.seorisae.com/api/auth/google/callback`

## 로컬에서 띄우기

```
npx wrangler d1 migrations apply geogl3 --local --persist-to /tmp/g3
npx wrangler dev --local --persist-to /tmp/g3
PERSIST=/tmp/g3 node tools/test-api.mjs     # 빈 DB에서
```

## 첫 화면 지도

`node tools/build-home-map.cjs` 로 `js/home-map.js`를 다시 만든다.

`vercel.json`은 옛 배포(geogl3.xyz)가 이 저장소 변경으로 다시 빌드되지 않게 막는 용도다. 이전이 끝나면 지운다.

## 브랜드 사이트 (`brand/`)

`seorisae.com`에 뜨는 별도 Worker. `cd brand && npx wrangler deploy`.
Preen PDF Worker를 `preenpdf.seorisae.com`으로 먼저 옮긴 다음 배포해야 한다. `/install.sh`는 새 주소에서 받아 그대로 내보낸다.
