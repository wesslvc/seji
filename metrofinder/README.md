# metrofinder 디자인 (SEORISAE UI 1.0)

metrofinder 원본은 이 저장소에 없다. 여기에는 얹을 스타일만 둔다.

1. `seorisae-ui.css`, `metrofinder.css`를 metrofinder 프로젝트의 `public/`에 넣는다.
2. `index.html`의 `</head>` 바로 앞에 넣는다.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/wanteddev/wanted-sans@v1.0.3/packages/wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.min.css">
<link rel="stylesheet" href="/seorisae-ui.css">
<link rel="stylesheet" href="/metrofinder.css">
```

원래 스타일보다 뒤에 와야 한다. 코드는 고치지 않는다.
