// 미역 오락실 — Cloudflare Workers 버전
// D1(게임 목록) + R2(게임 파일·표지) + Queues(표지 생성 작업) + Browser Run(캡처)
// 빌드 시 __CSS__, __APPJS__, __FAVICON__, __PLACEHOLDER__ 자리에 정적 파일 내용이 들어간다.

const CSS = "@import url(\"https://cdn.jsdelivr.net/npm/galmuri@latest/dist/galmuri.css\");\n\n/* ============ 미역 오락실 · 레트로 아케이드 ============ */\n:root {\n  --bg: #07051a; --bg2: #110c2e; --bg3: #1a1442;\n  --ink: #f5f2ff; --muted: #a7a0d8; --dim: #6c64a8;\n  --pink: #ff3ea5; --cyan: #2ae8ff; --yellow: #ffe14d; --green: #3dff8f; --red: #ff4d5e; --orange: #ff9d2e;\n  --line: #2d2566; --px: 4px;\n  --font: \"Galmuri11\", \"Galmuri9\", \"Noto Sans KR\", \"Malgun Gothic\", monospace;\n  --font-big: \"Galmuri11\", \"Galmuri14\", \"Noto Sans KR\", monospace;\n}\n* { box-sizing: border-box; }\n[hidden] { display: none !important; }\nhtml { background: var(--bg); }\nbody {\n  margin: 0; min-height: 100vh; color: var(--ink); font-family: var(--font); font-size: 15px; line-height: 1.6;\n  background:\n    radial-gradient(1px 1px at 12% 18%, #fff8 50%, transparent 51%),\n    radial-gradient(1px 1px at 72% 12%, #fff6 50%, transparent 51%),\n    radial-gradient(2px 2px at 35% 62%, #2ae8ff66 50%, transparent 51%),\n    radial-gradient(1px 1px at 88% 44%, #fff7 50%, transparent 51%),\n    radial-gradient(2px 2px at 58% 82%, #ff3ea566 50%, transparent 51%),\n    radial-gradient(1px 1px at 22% 88%, #fff5 50%, transparent 51%),\n    radial-gradient(ellipse at 50% -10%, #3a1d7a 0%, transparent 55%),\n    radial-gradient(ellipse at 100% 100%, #2a0f4a 0%, transparent 50%),\n    var(--bg);\n  background-size: 420px 420px, 380px 380px, 520px 520px, 460px 460px, 600px 600px, 340px 340px, auto, auto, auto;\n  -webkit-font-smoothing: none; font-smooth: never;\n}\n/* CRT 주사선 + 비네팅 */\nbody::before {\n  content: \"\"; position: fixed; inset: 0; pointer-events: none; z-index: 9999;\n  background: repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 1px, transparent 1px 3px);\n  mix-blend-mode: multiply;\n}\nbody::after {\n  content: \"\"; position: fixed; inset: 0; pointer-events: none; z-index: 9998;\n  background: radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,.55) 100%);\n}\na { color: inherit; text-decoration: none; }\nimg { display: block; }\n.wrap { max-width: 1240px; margin: 0 auto; padding: 20px 20px 40px; position: relative; z-index: 1; }\n.muted { color: var(--muted); }\n.small { font-size: 13px; }\n.blink { animation: blink 1.1s steps(1) infinite; }\n@keyframes blink { 50% { opacity: 0; } }\n\n/* ---------- 픽셀 버튼 ---------- */\n.btn {\n  --b: var(--yellow); --t: #1b1030;\n  display: inline-flex; align-items: center; justify-content: center; gap: 8px;\n  font: 700 15px/1 var(--font); letter-spacing: .02em; color: var(--t); background: var(--b);\n  padding: 13px 20px; border: 0; cursor: pointer; position: relative; white-space: nowrap;\n  box-shadow:\n    0 calc(var(--px) * -1) 0 0 #000, 0 var(--px) 0 0 #000, calc(var(--px) * -1) 0 0 0 #000, var(--px) 0 0 0 #000,\n    inset 0 calc(var(--px) * -1) 0 0 rgba(0,0,0,.28), inset 0 var(--px) 0 0 rgba(255,255,255,.45);\n  margin: var(--px);\n  transition: transform .06s;\n}\n.btn:hover { filter: brightness(1.12); }\n.btn:active { transform: translateY(3px); box-shadow: 0 calc(var(--px) * -1) 0 0 #000, 0 var(--px) 0 0 #000, calc(var(--px) * -1) 0 0 0 #000, var(--px) 0 0 0 #000, inset 0 var(--px) 0 0 rgba(0,0,0,.3); }\n.btn:disabled { filter: grayscale(.6) brightness(.8); cursor: wait; }\n.btn.ghost { --b: var(--bg3); --t: var(--ink); }\n.btn.pink { --b: var(--pink); --t: #fff; }\n.btn.cyan { --b: var(--cyan); --t: #06132a; }\n.btn.danger { --b: var(--red); --t: #fff; }\n.btn.small { font-size: 13px; padding: 9px 13px; }\n.btn.big { font-size: 20px; padding: 18px 30px; }\n\n/* ---------- 상단 간판 ---------- */\n.top {\n  position: sticky; top: 0; z-index: 50;\n  display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;\n  padding: 12px 24px 16px; background: linear-gradient(#0d0928, #090620);\n  border-bottom: 4px solid #000;\n}\n.top::after { /* 깜빡이는 전구 줄 */\n  content: \"\"; position: absolute; left: 0; right: 0; bottom: -10px; height: 6px;\n  background: radial-gradient(circle, var(--yellow) 0 2px, transparent 3px) 0 0/18px 6px repeat-x,\n              radial-gradient(circle, var(--pink) 0 2px, transparent 3px) 9px 0/18px 6px repeat-x;\n  animation: bulbs 1s steps(2) infinite; filter: drop-shadow(0 0 4px var(--yellow));\n}\n@keyframes bulbs { 50% { background-position: 9px 0, 0 0; } }\n.brand { display: flex; align-items: center; gap: 14px; }\n.invader { width: 44px; height: 32px; position: relative; flex: none; }\n.invader::before {\n  content: \"\"; position: absolute; left: 0; top: 0; width: 4px; height: 4px; background: transparent;\n  box-shadow: 8px 0px 0 0, 32px 0px 0 0, 12px 4px 0 0, 28px 4px 0 0, 8px 8px 0 0, 12px 8px 0 0, 16px 8px 0 0, 20px 8px 0 0, 24px 8px 0 0, 28px 8px 0 0, 32px 8px 0 0, 4px 12px 0 0, 8px 12px 0 0, 16px 12px 0 0, 20px 12px 0 0, 24px 12px 0 0, 32px 12px 0 0, 36px 12px 0 0, 0px 16px 0 0, 4px 16px 0 0, 8px 16px 0 0, 12px 16px 0 0, 16px 16px 0 0, 20px 16px 0 0, 24px 16px 0 0, 28px 16px 0 0, 32px 16px 0 0, 36px 16px 0 0, 40px 16px 0 0, 0px 20px 0 0, 8px 20px 0 0, 12px 20px 0 0, 16px 20px 0 0, 20px 20px 0 0, 24px 20px 0 0, 28px 20px 0 0, 32px 20px 0 0, 40px 20px 0 0, 0px 24px 0 0, 8px 24px 0 0, 32px 24px 0 0, 40px 24px 0 0, 12px 28px 0 0, 16px 28px 0 0, 24px 28px 0 0, 28px 28px 0 0;\n  color: var(--green); filter: drop-shadow(0 0 6px var(--green));\n  animation: invade 1.2s steps(1) infinite;\n}\n@keyframes invade { 50% { transform: translateY(2px); } }\n.brand-text b {\n  display: block; font: 700 28px/1.05 var(--font-big); letter-spacing: .04em; color: var(--yellow);\n  text-shadow: 2px 2px 0 var(--pink);\n}\n.brand-text small { display: block; margin-top: 4px; font-size: 12px; color: var(--cyan); text-shadow: 0 0 6px #2ae8ff88; letter-spacing: .02em; }\n.nav { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.nav a { font-size: 14px; padding: 8px 12px; color: var(--muted); border: 2px solid transparent; }\n.nav a:hover { color: var(--yellow); border-color: var(--line); }\n.nav a.on { color: #fff; }\n.nav a.pill { color: #1b1030; background: var(--yellow); border: 0; box-shadow: 0 -3px 0 #000, 0 3px 0 #000, -3px 0 0 #000, 3px 0 0 #000; margin: 0 6px; font-weight: 700; }\n.nav a.pill:hover { filter: brightness(1.1); color: #1b1030; }\n\n/* ---------- 메인 히어로 ---------- */\n.hero { display: grid; grid-template-columns: 1.15fr .85fr; gap: 28px; align-items: stretch; margin: 26px 0 8px; }\n.hero-main { position: relative; padding: 34px 32px 120px; background: linear-gradient(180deg, #160f3f 0%, #2a0f4a 62%, #3b0c3d 100%); overflow: hidden;\n  box-shadow: 0 -4px 0 #000, 0 4px 0 #000, -4px 0 0 #000, 4px 0 0 #000, inset 0 0 0 4px #ffffff10; }\n.hero-main::before { /* 레트로 태양 */\n  content: \"\"; position: absolute; right: 8%; bottom: 74px; width: 190px; height: 190px; border-radius: 50%;\n  background: linear-gradient(180deg, var(--yellow) 0%, var(--orange) 45%, var(--pink) 100%);\n  -webkit-mask: repeating-linear-gradient(180deg, #000 0 14px, transparent 14px 20px);\n          mask: repeating-linear-gradient(180deg, #000 0 14px, transparent 14px 20px);\n  filter: drop-shadow(0 0 22px #ff3ea5aa); opacity: .9;\n}\n.hero-main::after { /* 원근 격자 바닥 */\n  content: \"\"; position: absolute; left: -20%; right: -20%; bottom: 0; height: 110px;\n  background:\n    repeating-linear-gradient(90deg, transparent 0 46px, #ff3ea5cc 46px 48px),\n    repeating-linear-gradient(0deg, transparent 0 16px, #ff3ea5aa 16px 18px),\n    linear-gradient(#1a0630, #2c0a3e);\n  transform: perspective(160px) rotateX(55deg); transform-origin: bottom;\n  animation: grid 1.4s linear infinite;\n}\n@keyframes grid { to { background-position: 0 0, 0 18px, 0 0; } }\n.hero-kicker { font-size: 13px; color: var(--cyan); letter-spacing: .25em; position: relative; z-index: 1; }\n.hero h1 { position: relative; z-index: 1; margin: 12px 0 14px; font: 700 52px/1.12 var(--font-big); letter-spacing: .02em; }\n.hero h1 .l1 { display: block; color: #fff; text-shadow: 4px 4px 0 #3b1d8a; }\n.hero h1 .l2 { display: block; color: var(--yellow); text-shadow: 4px 4px 0 var(--pink), 8px 8px 0 #3b1d8a; }\n.hero p { position: relative; z-index: 1; margin: 0; color: #d9d3ff; max-width: 30em; }\n.press { position: relative; z-index: 1; margin-top: 22px; font: 700 18px var(--font); color: var(--yellow); text-shadow: 0 0 10px #ffe14d88; letter-spacing: .12em; }\n.stats { position: relative; z-index: 1; display: flex; gap: 12px; margin-top: 18px; flex-wrap: wrap; }\n.stat { background: #000; padding: 8px 14px; box-shadow: inset 0 0 0 2px #2b2464; }\n.stat small { display: block; font-size: 11px; color: var(--muted); letter-spacing: .15em; }\n.stat b { font: 700 26px/1.1 var(--font); color: var(--green); text-shadow: 0 0 8px #3dff8f88; letter-spacing: .08em; }\n\n/* 하이스코어판 */\n.hiscore { background: #000; padding: 22px 22px 18px; position: relative; display: flex; flex-direction: column;\n  box-shadow: 0 -4px 0 #2b2464, 0 4px 0 #2b2464, -4px 0 0 #2b2464, 4px 0 0 #2b2464, inset 0 0 40px #2ae8ff14; }\n.hiscore h2 { margin: 0 0 4px; text-align: center; font: 700 22px var(--font-big); color: var(--pink); text-shadow: 0 0 10px #ff3ea5aa; letter-spacing: .1em; }\n.hiscore .cap { text-align: center; font-size: 12px; color: var(--muted); margin-bottom: 12px; }\n.hs-row { display: grid; grid-template-columns: 48px 1fr auto; gap: 10px; align-items: baseline; padding: 7px 4px; font-size: 15px; }\n.hs-row + .hs-row { border-top: 2px dashed #1f1a48; }\n.hs-row .rk { font-weight: 700; color: var(--cyan); }\n.hs-row:nth-child(1) .rk { color: var(--yellow); text-shadow: 0 0 8px #ffe14d88; }\n.hs-row:nth-child(2) .rk { color: #e6e6ff; }\n.hs-row:nth-child(3) .rk { color: var(--orange); }\n.hs-row .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.hs-row .nm small { color: var(--dim); margin-left: 6px; }\n.hs-row .sc { color: var(--green); font-weight: 700; letter-spacing: .06em; }\n.hs-row:hover .nm { color: var(--yellow); }\n.hs-foot { margin-top: auto; padding-top: 16px; text-align: center; color: var(--cyan); font-size: 14px; letter-spacing: .15em; }\n.hs-empty { text-align: center; color: var(--dim); padding: 30px 0; line-height: 2; }\n\n/* ---------- 스테이지 선택 ---------- */\n.stage-select { margin: 30px 0 6px; padding: 18px 20px; background: var(--bg2);\n  box-shadow: 0 -4px 0 #000, 0 4px 0 #000, -4px 0 0 #000, 4px 0 0 #000, inset 0 0 0 2px var(--line); }\n.stage-select h2 { margin: 0 0 12px; font: 700 15px var(--font); color: var(--cyan); letter-spacing: .2em; }\n.chip-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 6px 0; }\n.chip-row + .chip-row { border-top: 2px dotted #2a2360; }\n.chip-row .ln { width: 64px; flex: none; font-size: 13px; color: var(--muted); }\n.chip {\n  --c: var(--cyan);\n  display: inline-flex; align-items: center; gap: 8px; cursor: pointer;\n  font: 700 14px var(--font); color: var(--ink); background: #0a0822; padding: 8px 12px 8px 10px; border: 0;\n  box-shadow: 0 -2px 0 #000, 0 2px 0 #000, -2px 0 0 #000, 2px 0 0 #000, inset 0 0 0 2px #2a2360;\n}\n.chip::before { content: \"\"; width: 10px; height: 10px; background: var(--c); box-shadow: 0 0 8px var(--c); }\n.chip span { color: var(--dim); font-weight: 400; }\n.chip:hover { box-shadow: 0 -2px 0 #000, 0 2px 0 #000, -2px 0 0 #000, 2px 0 0 #000, inset 0 0 0 2px var(--c); }\n.chip.active { background: var(--c); color: #fff; text-shadow: 1px 1px 0 #0006; box-shadow: 0 -2px 0 #000, 0 2px 0 #000, -2px 0 0 #000, 2px 0 0 #000, 0 0 16px var(--c); }\n.chip.active::before { background: #fff; }\n.chip.active span { color: #fffc; }\n.chip.all { --c: var(--yellow); }\n.chip.all.active { color: #1b1030; text-shadow: none; }\n.chip.all.active span { color: #1b1030aa; }\n\n/* ---------- 시대 섹션 ---------- */\n.era-section { margin-top: 38px; }\n.era-section h2 { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 0 0 18px; font: 700 26px var(--font-big); }\n.era-section h2 .stg { font-size: 13px; color: #000; background: var(--c); padding: 4px 8px; letter-spacing: .1em; box-shadow: 0 0 12px var(--c); }\n.era-section h2 .nm { color: #fff; text-shadow: 3px 3px 0 color-mix(in srgb, var(--c) 70%, #000); }\n.era-section h2 small { font-size: 13px; color: var(--muted); font-weight: 400; }\n.era-section h2::after { content: \"\"; flex: 1; min-width: 40px; height: 4px; background: repeating-linear-gradient(90deg, var(--c) 0 8px, transparent 8px 14px); opacity: .7; }\n.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 26px; }\n\n/* ---------- 진열대 · 오락기 카드 ---------- */\n.shelf { margin-top: 34px; }\n.shelf-head { --c: var(--yellow); display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 0 0 20px; font: 700 26px var(--font-big); }\n.shelf-head .stg { font-size: 13px; color: #000; background: var(--c); padding: 5px 9px; letter-spacing: .1em; box-shadow: 0 0 12px var(--c); }\n.shelf-head .nm { color: #fff; text-shadow: 3px 3px 0 #000; }\n.shelf-head small { font-size: 13px; color: var(--muted); font-weight: 400; }\n.shelf-head::after { content: \"\"; flex: 1; min-width: 40px; height: 4px; background: repeating-linear-gradient(90deg, var(--c) 0 8px, transparent 8px 14px); opacity: .7; }\n.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 26px 22px; }\n.cab { --c: var(--cyan); display: flex; flex-direction: column; position: relative; background: #120e2c; transition: transform .1s;\n  box-shadow: 0 -4px 0 #000, 0 4px 0 #000, -4px 0 0 #000, 4px 0 0 #000, inset 0 4px 0 var(--c), inset 0 0 0 2px #2a2358; }\n.cab:hover { transform: translateY(-6px); box-shadow: 0 -4px 0 #000, 0 4px 0 #000, -4px 0 0 #000, 4px 0 0 #000, inset 0 4px 0 var(--c), inset 0 0 0 2px var(--c), 0 10px 30px color-mix(in srgb, var(--c) 55%, transparent); }\n.cab-screen { position: relative; margin: 12px 12px 0; aspect-ratio: 4 / 3; background: #000; overflow: hidden; box-shadow: 0 0 0 3px #000; }\n.cab-screen img { width: 100%; height: 100%; object-fit: cover; }\n.cab-press { position: absolute; left: 12px; right: 12px; top: 12px; aspect-ratio: 4 / 3; display: flex; align-items: center; justify-content: center;\n  font: 700 18px var(--font); color: var(--yellow); letter-spacing: .12em; text-shadow: 2px 2px 0 #000, 0 0 12px #ffe14d;\n  background: #000a; opacity: 0; pointer-events: none; }\n.cab:hover .cab-press { opacity: 1; }\n.cab:hover .cab-press { animation: blink .8s steps(1) infinite; }\n.making { position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;\n  background: #000c; color: var(--yellow); font-size: 14px; text-align: center; }\n.spin { width: 28px; height: 28px; background: var(--yellow); animation: spin8 .8s steps(4) infinite; clip-path: polygon(0 0, 40% 0, 40% 40%, 0 40%, 0 60%, 40% 60%, 40% 100%, 60% 100%, 60% 60%, 100% 60%, 100% 40%, 60% 40%, 60% 0, 100% 0, 0 0); }\n@keyframes spin8 { to { transform: rotate(360deg); } }\n.pin-badge { position: absolute; top: 8px; right: 8px; z-index: 2; font: 700 12px var(--font); background: var(--yellow); color: #1b1030; padding: 3px 7px; box-shadow: 2px 2px 0 #000; }\n.cab-panel { padding: 12px 16px 14px; flex: 1; display: flex; flex-direction: column; }\n.cab-era { display: inline-flex; align-items: center; gap: 7px; font-size: 12px; color: color-mix(in srgb, var(--c) 55%, #fff); letter-spacing: .04em; margin-bottom: 6px; }\n.cab-era i { width: 9px; height: 9px; background: var(--c); box-shadow: 0 0 8px var(--c); }\n.cab-panel h3 { margin: 0 0 6px; font: 700 17px/1.4 var(--font); color: #fff; word-break: keep-all; }\n.cab-panel p { margin: 0 0 10px; font-size: 13px; color: var(--muted); line-height: 1.5; }\n.cab-panel .sub { margin-top: auto; padding-top: 8px; display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; color: var(--muted); border-top: 2px dotted #2a2360; }\n.cab-panel .plays { color: var(--green); }\n.cab[hidden] { display: none; }\n\n.empty { margin: 40px auto; max-width: 560px; text-align: center; padding: 40px 24px; background: #000;\n  box-shadow: 0 -4px 0 #2b2464, 0 4px 0 #2b2464, -4px 0 0 #2b2464, 4px 0 0 #2b2464; }\n.empty .big { font: 700 34px var(--font-big); color: var(--pink); text-shadow: 0 0 12px #ff3ea5; letter-spacing: .1em; }\n.empty p { color: var(--muted); }\n\n/* ---------- 플레이 화면 ---------- */\n.play-bar { --c: var(--cyan); display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 16px; margin: 6px 0 16px;\n  background: linear-gradient(180deg, color-mix(in srgb, var(--c) 45%, #110c2e), #110c2e); border-bottom: 4px solid var(--c);\n  box-shadow: 0 -4px 0 #000, -4px 0 0 #000, 4px 0 0 #000, 0 8px 0 #000; }\n.play-bar h1 { margin: 0; font: 700 22px var(--font-big); text-shadow: 3px 3px 0 #000; }\n.play-bar .spacer { flex: 1; }\n.back { font: 700 14px var(--font); color: var(--yellow); }\n.back:hover { text-shadow: 0 0 8px var(--yellow); }\n.era-badge { --c: var(--cyan); display: inline-block; font: 700 12px var(--font); color: #fff; background: var(--c); padding: 3px 8px; letter-spacing: .05em; box-shadow: 2px 2px 0 #000; text-shadow: 1px 1px 0 #0007; }\n.stage { --c: var(--cyan); position: relative; height: calc(100vh - 210px); min-height: 460px; background: #000; padding: 14px; border-radius: 18px;\n  box-shadow: 0 0 0 6px #000, 0 0 0 12px #241d52, 0 0 0 16px #000, 0 0 40px color-mix(in srgb, var(--c) 50%, transparent); }\n.stage iframe { width: 100%; height: 100%; border: 0; background: #fff; border-radius: 8px; }\n.stage:fullscreen { padding: 0; border-radius: 0; }\n.stage:fullscreen iframe { border-radius: 0; }\n.desc { margin: 26px 0 0; padding: 16px 20px; background: #000; color: #e4e0ff;\n  box-shadow: 0 -4px 0 #fff, 0 4px 0 #fff, -4px 0 0 #fff, 4px 0 0 #fff, inset 0 0 0 4px #000, inset 0 0 0 6px #fff4; }\n.blocked { max-width: 640px; margin: 30px auto; text-align: center; padding: 24px; background: #000;\n  box-shadow: 0 -4px 0 #2b2464, 0 4px 0 #2b2464, -4px 0 0 #2b2464, 4px 0 0 #2b2464; }\n.blocked img { width: 100%; margin-bottom: 18px; }\n.blocked p { color: var(--muted); }\n\n/* ---------- RPG 대화창 패널 ---------- */\n.panel { background: #0b0926; padding: 24px 24px 26px; position: relative;\n  box-shadow: 0 -4px 0 #fff, 0 4px 0 #fff, -4px 0 0 #fff, 4px 0 0 #fff, 0 -8px 0 #000, 0 8px 0 #000, -8px 0 0 #000, 8px 0 0 #000,\n              inset 0 0 0 4px #000, inset 0 0 0 6px #ffffff30; margin: 8px; }\n.panel h1 { margin: 0 0 6px; font: 700 22px var(--font-big); color: var(--yellow); text-shadow: 3px 3px 0 #000; }\n.panel h1 small { font-size: 14px; color: var(--muted); }\n.panel.narrow { max-width: 460px; margin: 50px auto; }\n.panel .err { color: #fff; background: var(--red); padding: 8px 12px; box-shadow: 2px 2px 0 #000; }\n.panel-tag { position: absolute; top: -18px; left: 18px; font: 700 12px var(--font); background: var(--pink); color: #fff; padding: 4px 10px; letter-spacing: .15em; box-shadow: 0 0 0 3px #000; }\n.op-head { display: flex; align-items: center; gap: 14px; margin: 18px 0 22px; flex-wrap: wrap; }\n.op-head b { font: 700 30px var(--font-big); color: var(--cyan); text-shadow: 3px 3px 0 #000, 0 0 14px #2ae8ff88; letter-spacing: .06em; }\n.op-head span { color: var(--muted); }\n\nform label { display: block; margin: 14px 0 0; font-size: 13px; color: var(--cyan); letter-spacing: .04em; }\ninput, select, textarea {\n  display: block; width: 100%; margin-top: 6px; padding: 11px 12px; font: 15px var(--font); color: var(--ink);\n  background: #04030f; border: 0; outline: 0; border-radius: 0;\n  box-shadow: inset 0 0 0 2px #3a3280, inset 3px 3px 0 #000;\n}\ninput:focus, select:focus, textarea:focus { box-shadow: inset 0 0 0 2px var(--cyan), 0 0 12px #2ae8ff66; }\ninput::placeholder, textarea::placeholder { color: #5a5394; }\nselect option, select optgroup { background: #0b0926; color: var(--ink); }\nselect optgroup { color: var(--yellow); font-style: normal; }\ninput[type=radio] { display: inline; width: auto; margin: 0 6px 0 0; accent-color: var(--pink); box-shadow: none; }\ninput[type=file] { padding: 9px; font-size: 13px; }\ninput[type=file]::file-selector-button { font: 700 13px var(--font); background: var(--cyan); color: #06132a; border: 0; padding: 7px 12px; margin-right: 10px; cursor: pointer; box-shadow: 2px 2px 0 #000; }\ntextarea { resize: vertical; font-size: 13px; }\n.hint { display: block; margin-top: 6px; font-size: 12px; color: var(--muted); }\n.kind-tabs { display: flex; gap: 10px; margin: 18px 0 2px; }\n.kind-tabs label { margin: 0; flex: 1; display: flex; align-items: center; justify-content: center; padding: 10px; cursor: pointer; color: var(--muted); font-weight: 700;\n  background: #04030f; box-shadow: inset 0 0 0 2px #3a3280; }\n.kind-tabs label:has(input:checked) { color: #1b1030; background: var(--yellow); box-shadow: 0 0 0 2px #000, 0 0 14px #ffe14d66; }\n.kind-tabs input { position: absolute; opacity: 0; pointer-events: none; }\n#submitBtn { width: calc(100% - 8px); margin-top: 22px; font-size: 17px; padding: 16px; }\n\n.teacher-grid { display: grid; grid-template-columns: 400px 1fr; gap: 30px; align-items: start; }\n.manage-list { display: flex; flex-direction: column; gap: 12px; margin-top: 16px; }\n.manage-item { --c: var(--cyan); background: #04030f; box-shadow: inset 0 0 0 2px #2a2360, inset 6px 0 0 var(--c); }\n.manage-item[open] { box-shadow: inset 0 0 0 2px var(--c), inset 6px 0 0 var(--c); }\n.manage-item.fresh { animation: fresh 1s steps(2) 4; }\n@keyframes fresh { 50% { box-shadow: inset 0 0 0 2px var(--yellow), 0 0 18px var(--yellow); } }\n.manage-item summary { display: flex; gap: 14px; align-items: center; padding: 10px 12px 10px 16px; cursor: pointer; list-style: none; }\n.manage-item summary::-webkit-details-marker { display: none; }\n.manage-item summary::after { content: \"▼\"; margin-left: auto; color: var(--dim); font-size: 12px; }\n.manage-item[open] summary::after { content: \"▲\"; color: var(--c); }\n.mini { width: 88px; height: 66px; object-fit: cover; flex: none; box-shadow: 0 0 0 2px #000, 0 0 0 4px #2a2358; }\n.mi-text { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }\n.mi-text b { width: 100%; font-size: 15px; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.tag { font-size: 11px; padding: 2px 6px; color: var(--muted); box-shadow: inset 0 0 0 1px #3a3280; }\n.tag.gold { color: #1b1030; background: var(--yellow); box-shadow: none; }\n.status { font-size: 12px; display: inline-flex; align-items: center; gap: 5px; }\n.status::before { content: \"\"; width: 8px; height: 8px; background: currentColor; box-shadow: 0 0 6px currentColor; }\n.s-processing { color: var(--yellow); }\n.s-processing::before { animation: blink .7s steps(1) infinite; }\n.s-ready { color: var(--green); }\n.s-failed { color: var(--red); }\n.err-inline { width: 100%; color: var(--orange); font-size: 12px; }\n.mi-body { display: grid; grid-template-columns: 300px 1fr; gap: 22px; padding: 6px 18px 18px; border-top: 2px dashed #2a2360; }\n.mi-preview img { width: 100%; box-shadow: 0 0 0 3px #000, 0 0 0 5px #2a2358; margin: 14px 0 12px; }\n.mi-edit label { margin-top: 10px; }\n.row { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; margin-top: 10px; }\n.row form { margin: 0; }\n.danger-row { grid-column: 1 / -1; justify-content: flex-end; border-top: 2px dashed #2a2360; padding-top: 10px; }\n.inline-up label { margin: 0; color: var(--ink); }\n\n/* ---------- 안내서 ---------- */\n.guide { max-width: 900px; margin: 10px auto; }\n.guide-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }\n.guide h1 { font: 700 30px var(--font-big); color: var(--yellow); text-shadow: 3px 3px 0 var(--pink), 6px 6px 0 #000; margin: 10px 0; }\n.guide h2 { font: 700 19px var(--font); color: var(--cyan); margin: 34px 0 10px; padding-bottom: 6px; border-bottom: 4px solid; border-image: repeating-linear-gradient(90deg, var(--cyan) 0 8px, transparent 8px 12px) 4; }\n.guide .lead { font-size: 16px; line-height: 1.8; padding: 18px 20px; background: #000; box-shadow: 0 -4px 0 #fff, 0 4px 0 #fff, -4px 0 0 #fff, 4px 0 0 #fff; margin: 18px 4px; }\n.guide li { margin: 6px 0; line-height: 1.7; }\n.guide b { color: var(--yellow); font-weight: 700; }\n.guide code { color: var(--green); background: #000; padding: 1px 5px; }\n.tbl { width: 100%; border-collapse: collapse; background: #04030f; }\n.tbl th, .tbl td { padding: 10px 12px; text-align: left; vertical-align: top; border: 2px solid #2a2360; }\n.tbl th { background: var(--bg3); color: var(--cyan); }\n.tbl td:first-child { white-space: nowrap; color: #fff; font-weight: 700; }\n.tip { margin: 16px 0; padding: 14px 16px; background: #1d1702; color: #fff3c4; box-shadow: inset 0 0 0 2px var(--yellow); line-height: 1.7; }\n\n/* ---------- GAME OVER ---------- */\n.gameover { text-align: center; margin: 70px auto; max-width: 640px; }\n.gameover .go { font: 700 64px var(--font-big); color: var(--red); text-shadow: 4px 4px 0 #000, 0 0 24px #ff4d5eaa; letter-spacing: .08em; }\n.gameover .code { margin-top: 6px; color: var(--muted); letter-spacing: .3em; }\n.gameover p { margin: 22px 0 26px; font-size: 16px; }\n.gameover .cont { color: var(--yellow); margin-bottom: 14px; letter-spacing: .15em; }\n\n.foot { position: relative; z-index: 1; text-align: center; padding: 34px 20px 40px; color: var(--dim); font-size: 12px; border-top: 4px solid #000; background: #05041280; margin-top: 50px; }\n.foot b { color: var(--pink); }\n\n/* ---------- 반응형 ---------- */\n@media (max-width: 980px) {\n  .hero { grid-template-columns: 1fr; }\n  .teacher-grid { grid-template-columns: 1fr; }\n  .mi-body { grid-template-columns: 1fr; }\n}\n@media (max-width: 640px) {\n  body { font-size: 14px; }\n  .top { position: relative; padding: 10px 12px 14px; gap: 8px; }\n  .nav { gap: 2px; width: 100%; }\n  .nav a.pill { margin: 0 4px; }\n  .hero-main::before { display: none; }\n  .hero-main { padding-bottom: 96px; }\n  .hero-main::after { height: 80px; }\n  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 14px !important; }\n  .cab-screen { margin: 8px 8px 0; }\n  .cab-press { left: 8px; right: 8px; top: 8px; font-size: 13px; }\n  .cab-panel { padding: 10px 10px 10px; }\n  .cab-panel h3 { font-size: 14px; }\n  .cab-era { font-size: 10px; }\n  .cab-panel p { font-size: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }\n  .cab-panel .sub { font-size: 11px; flex-wrap: wrap; }\n  .shelf-head { font-size: 20px; }\n  .brand-text b { font-size: 22px; }\n  .brand-text small { font-size: 10px; }\n  .invader { transform: scale(.8); }\n  .nav a { padding: 6px 8px; font-size: 13px; }\n  .hero-main { padding: 26px 20px 110px; }\n  .hero h1 { font-size: 38px; }\n  .hero-main::before { width: 120px; height: 120px; right: 6%; }\n  .chip-row .ln { width: 100%; }\n  .era-section h2 { font-size: 21px; }\n  .stage { height: 70vh; min-height: 360px; padding: 8px; }\n  .gameover .go { font-size: 44px; }\n}\n@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after { animation: none !important; }\n}\n\n/* ---------- 인쇄(사용 안내) ---------- */\n@media print {\n  body { background: #fff !important; color: #000; font-family: \"Noto Sans KR\", sans-serif; -webkit-font-smoothing: auto; }\n  body::before, body::after, .top, .foot, .no-print { display: none !important; }\n  .guide h1, .guide h2, .guide b { color: #000 !important; text-shadow: none !important; border-image: none; border-bottom: 2px solid #000; }\n  .guide .lead, .tip { background: #fff !important; color: #000 !important; box-shadow: none !important; border: 2px solid #000; }\n  .tbl, .tbl th, .tbl td { background: #fff !important; color: #000 !important; border-color: #000; }\n  .guide code { background: #eee; color: #000; }\n}\n\n\n/* ============ 모션그래픽 (motion.js와 한 쌍 · html.mg 일 때만 동작) ============ */\n@media (prefers-reduced-motion: no-preference) {\n  @view-transition { navigation: auto; }\n}\n/* 쪽 넘김: 브라운관이 켜지듯 */\n.top { view-transition-name: mg-top; }\n::view-transition-old(root) { animation: mg-vt-out .16s steps(3) both; }\n::view-transition-new(root) { animation: mg-vt-in .36s steps(8) both; }\n@keyframes mg-vt-out { to { opacity: 0; filter: brightness(2.4); } }\n@keyframes mg-vt-in { from { clip-path: inset(49% 0 49% 0); filter: brightness(3); } 45% { clip-path: inset(49% 0 49% 0); filter: brightness(3); } to { clip-path: inset(0); filter: none; } }\n/* 고른 게임 표지가 플레이 화면으로 이어진다 */\n::view-transition-group(mg-cover) { animation-duration: .5s; animation-timing-function: steps(10); }\n::view-transition-old(mg-cover), ::view-transition-new(mg-cover) { height: 100%; object-fit: cover; }\n\n/* ---------- 흐르는 별 ---------- */\n.mg-sky { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }\n.mg-sky i { position: absolute; left: 0; right: 0; bottom: 0; will-change: transform; }\n.mg-sky i:nth-child(1) { top: -600px; opacity: .8;\n  background: radial-gradient(1px 1px at 20% 30%, #fff 50%, transparent 51%) 0 0/300px 300px,\n              radial-gradient(1px 1px at 70% 80%, #fffb 50%, transparent 51%) 0 0/200px 200px;\n  animation: mg-drift1 70s linear infinite; }\n.mg-sky i:nth-child(2) { top: -1200px;\n  background: radial-gradient(2px 2px at 40% 60%, #2ae8ffaa 50%, transparent 51%) 0 0/600px 600px,\n              radial-gradient(2px 2px at 85% 15%, #ff3ea5aa 50%, transparent 51%) 0 0/400px 400px,\n              radial-gradient(2px 2px at 10% 90%, #ffe14d99 50%, transparent 51%) 0 0/600px 400px;\n  animation: mg-drift2 60s linear infinite, mg-twinkle 2.2s steps(2) infinite; }\n@keyframes mg-drift1 { to { transform: translateY(600px); } }\n@keyframes mg-drift2 { to { transform: translateY(1200px); } }\n@keyframes mg-twinkle { 50% { opacity: .55; } }\n.mg-sky b { position: absolute; top: 14%; left: -6%; width: 4px; height: 4px; background: #fff; opacity: 0;\n  box-shadow: -4px -2px 0 #fffc, -8px -4px 0 #2ae8ffaa, -12px -6px 0 #2ae8ff66, -16px -8px 0 #2ae8ff33;\n  animation: mg-comet 13s linear 4s infinite; }\n@keyframes mg-comet {\n  0% { opacity: 1; transform: translate(0, 0); animation-timing-function: steps(22); }\n  12% { opacity: 1; transform: translate(80vw, 40vw); }\n  12.1%, 100% { opacity: 0; transform: translate(80vw, 40vw); }\n}\n\n/* ---------- 공통 등장 ---------- */\n@keyframes mg-type { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 -10% 0 0); } }\n@keyframes mg-fadeup { from { opacity: 0; transform: translateY(12px); } }\n@keyframes mg-pop { 0% { opacity: 0; transform: scale(.6); } 70% { opacity: 1; transform: scale(1.08); } }\n@keyframes mg-slide { from { opacity: 0; transform: translateX(28px); } }\n@keyframes mg-crt-on {\n  0%, 35% { transform: scale(1, .02); filter: brightness(6) saturate(0); }\n  70% { transform: scale(1, 1); filter: brightness(2.2); }\n}\n.mg .mg-rv:not(.mg-in) { opacity: 0; }\n.mg .mg-rv.mg-in { animation: mg-fadeup .3s steps(4) backwards; }\n.brand:hover .invader { animation: mg-jump .4s steps(2) infinite; }\n@keyframes mg-jump { 50% { transform: translateY(-5px); } }\n\n/* ---------- 첫 화면 ---------- */\n.mg .hero-kicker { animation: mg-type .8s steps(20) backwards; }\n.mg .hero h1 .mg-ch { display: inline-block; white-space: pre;\n  animation: mg-drop .42s steps(5) calc(var(--i) * 55ms + .25s) backwards; }\n.mg .hero h1 .l2 .mg-ch { animation: mg-drop .42s steps(5) calc(var(--i) * 55ms + .25s) backwards, mg-hop 5s steps(1) calc(var(--i) * 80ms + 2.6s) infinite; }\n@keyframes mg-drop { 0% { opacity: 0; transform: translateY(-46px); } 60% { opacity: 1; transform: translateY(6px); } }\n@keyframes mg-hop { 0% { transform: translateY(0); } 2% { transform: translateY(-6px); } 5%, 100% { transform: translateY(0); } }\n.mg .hero p { animation: mg-fadeup .36s steps(4) 1.05s backwards; }\n.mg .hero .stat { animation: mg-pop .28s steps(3) backwards; }\n.mg .hero .stat:nth-child(1) { animation-delay: 1.25s; }\n.mg .hero .stat:nth-child(2) { animation-delay: 1.4s; }\n.mg .hero-main::before { /* 태양: 격자 지평선 뒤에서 떠오르고 줄무늬가 흐른다 */\n  translate: var(--mx, 0px) var(--my, 0px); transition: translate .3s steps(4);\n  animation: mg-sunrise 1.6s steps(16) .15s backwards, mg-sunstripe 2.2s linear infinite; }\n@keyframes mg-sunrise { from { transform: translateY(170px); } }\n@keyframes mg-sunstripe { to { -webkit-mask-position: 0 20px; mask-position: 0 20px; } }\n\n.mg .hiscore h2 { animation: mg-neon 1.1s steps(1) .2s backwards; }\n@keyframes mg-neon { 0% { opacity: 0; } 12% { opacity: 1; } 20% { opacity: .2; } 30% { opacity: 1; } 46% { opacity: .35; } 54% { opacity: 1; } }\n.hs-row { position: relative; }\n.mg .hs-row { animation: mg-slide .3s steps(4) calc(var(--i, 0) * 90ms + .55s) backwards; }\n.hs-row.mg-sel { background: linear-gradient(90deg, #2ae8ff24, transparent 85%); }\n.hs-row.mg-sel .nm { color: var(--yellow); }\n.hs-row.mg-sel::before { content: \"▶\"; position: absolute; left: -16px; top: 9px; font-size: 11px; color: var(--yellow); text-shadow: 0 0 8px #ffe14d; animation: mg-nudge .5s steps(2) infinite; }\n@keyframes mg-nudge { 50% { transform: translateX(3px); } }\n.mg .hs-row.mg-first .rk { animation: mg-rank 1.6s steps(1) 1.6s infinite; }\n@keyframes mg-rank { 0% { color: var(--yellow); } 25% { color: var(--pink); } 50% { color: var(--cyan); } 75% { color: var(--green); } }\n\n/* ---------- 시대 고르기 → 진열대 ---------- */\n.mg .stage-select:not(.mg-in) .chip { opacity: 0; }\n.mg .stage-select.mg-in .chip { animation: mg-pop .24s steps(3) calc(var(--i, 0) * 40ms) backwards; }\n.mg .stage-select.mg-in .chip.active { animation: mg-pop .24s steps(3) calc(var(--i, 0) * 40ms) backwards, mg-lit 1.2s steps(2) .6s infinite; }\n@keyframes mg-lit { 50% { filter: brightness(1.28); } }\n.chip:active { transform: translateY(2px); }\n.mg .shelf-head::after { animation: mg-march .7s steps(7) infinite; }\n@keyframes mg-march { to { background-position: 14px 0; } }\n.shelf-head .stg.mg-flip { animation: mg-flip .3s steps(4); }\n@keyframes mg-flip { 0% { transform: scaleY(1); } 50% { transform: scaleY(0); filter: brightness(3); } 100% { transform: scaleY(1); } }\n.shelf { position: relative; }\n.shelf.mg-beam::before { content: \"\"; position: absolute; top: 0; bottom: 0; left: 0; width: 4px; z-index: 5; pointer-events: none;\n  background: var(--bc, var(--yellow)); box-shadow: 0 0 18px 4px var(--bc, var(--yellow)); animation: mg-beam .5s steps(18) forwards; }\n@keyframes mg-beam { from { left: 0; opacity: 1; } 99% { opacity: 1; } to { left: 100%; opacity: 0; } }\n\n.mg .cab:not(.mg-in) { opacity: 0; }\n.mg .cab.mg-in { animation: mg-cab-in .36s steps(5) calc(var(--i, 0) * 60ms) backwards; }\n.mg .cab.mg-in .cab-screen img { animation: mg-crt-on .5s steps(8) calc(var(--i, 0) * 60ms + .16s) backwards; }\n@keyframes mg-cab-in { from { opacity: 0; transform: translateY(26px); } }\n.cab-screen img { transition: transform .45s steps(6); }\n.cab:hover .cab-screen img { transform: scale(1.07); }\n.cab-screen::after { content: \"\"; position: absolute; left: 0; right: 0; top: -34%; height: 34%; pointer-events: none; opacity: 0;\n  background: linear-gradient(transparent, #ffffff38, transparent); }\n.cab:hover .cab-screen::after { opacity: 1; animation: mg-sweep 1.2s linear infinite; }\n@keyframes mg-sweep { to { top: 100%; } }\n.cab::before { content: \"\"; position: absolute; top: 0; left: 0; right: 0; height: 4px; pointer-events: none; opacity: 0;\n  background: linear-gradient(90deg, transparent 40%, #fff 50%, transparent 60%) 100% 0/300% 100% no-repeat; }\n.cab:hover::before { opacity: .9; animation: mg-chase .9s steps(14) infinite; }\n@keyframes mg-chase { to { background-position: 0 0; } }\n.cab.mg-go { animation: mg-coin .3s steps(3) !important; }\n@keyframes mg-coin { 0% { filter: brightness(2.6); } 50% { filter: brightness(.8); } }\n.mg-done { animation: mg-done 1s steps(1) 3 !important; outline-offset: 3px; }\n.mg-done img { animation: mg-crt-on .6s steps(8) !important; }\n@keyframes mg-done { 0%, 49% { outline: 3px solid var(--green); } 50%, 100% { outline: 3px solid transparent; } }\n.making { overflow: hidden; }\n.making::before { content: \"\"; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: var(--yellow); box-shadow: 0 0 12px var(--yellow); animation: mg-scan 1.6s steps(24) infinite alternate; }\n@keyframes mg-scan { to { top: calc(100% - 3px); } }\n\n/* ---------- 플레이 화면 ---------- */\n.mg .play-bar { animation: mg-bar-in .32s steps(5) backwards; }\n@keyframes mg-bar-in { from { opacity: 0; transform: translateY(-18px); } }\n.mg .play-bar h1 { animation: mg-type .5s steps(12) .2s backwards; }\n.mg .desc { animation: mg-fadeup .3s steps(4) .5s backwards; }\n.mg-poster { position: absolute; inset: 14px; z-index: 3; border-radius: 8px; overflow: hidden; background: #000; cursor: pointer;\n  display: flex; align-items: center; justify-content: center; }\n.mg-poster .bg { position: absolute; left: -30px; top: -30px; width: calc(100% + 60px); height: calc(100% + 60px); object-fit: cover; filter: blur(22px) brightness(.45) saturate(1.2); }\n.mg-poster .fg { position: relative; max-width: 100%; max-height: 100%; object-fit: contain; animation: mg-breathe 1.2s steps(4) infinite alternate; }\n@keyframes mg-breathe { to { transform: scale(1.03); } }\n.mg-poster::after { content: \"\"; position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(0deg, #0006 0 2px, transparent 2px 4px); }\n.mg-load { position: absolute; left: 0; right: 0; bottom: 22px; z-index: 2; text-align: center; font: 700 16px var(--font); color: var(--yellow); letter-spacing: .2em; text-shadow: 2px 2px 0 #000, 0 0 10px #ffe14d88; }\n.mg-load span { display: flex; gap: 5px; justify-content: center; margin-top: 10px; }\n.mg-load i { width: 12px; height: 12px; background: #000; box-shadow: 0 0 0 2px #000, inset 0 0 0 2px var(--c, var(--cyan)); animation: mg-blk 1.12s steps(1) calc(var(--i, 0) * .14s) infinite; }\n@keyframes mg-blk { 0% { background: var(--c, var(--cyan)); } 55% { background: #000; } }\n.mg-poster.mg-off { pointer-events: none; animation: mg-crt-off .36s steps(7) forwards; }\n@keyframes mg-crt-off { 0% { transform: scale(1, 1); filter: brightness(1); } 55% { transform: scale(1, .012); filter: brightness(5); } 100% { transform: scale(0, .012); filter: brightness(8); } }\n.mg .blocked img { animation: mg-crt-on .6s steps(8) .1s backwards; }\n.mg .blocked .btn.big:not(:active) { animation: mg-bounce 1s steps(2) infinite; }\n@keyframes mg-bounce { 50% { transform: translateY(-3px); } }\n\n/* ---------- 선생님 화면 · 안내 · 오류 ---------- */\n.mg .panel.narrow { animation: mg-pop .3s steps(4) backwards; }\n.mg .panel.narrow:has(.err) { animation: mg-shake .45s steps(8); }\n@keyframes mg-shake { 0%, 100% { transform: translateX(0); } 15%, 55% { transform: translateX(-9px); } 35%, 75% { transform: translateX(9px); } }\n.mg .panel-tag { animation: mg-fadeup .3s steps(3) .25s backwards; }\n.mg .op-head b { animation: mg-type .7s steps(13) backwards; }\n.mg .manage-item:not(.fresh) { animation: mg-slide .28s steps(4) calc(min(var(--i, 0), 12) * 40ms) backwards; }\n.manage-item[open] .mi-body { animation: mg-open .25s steps(4); }\n@keyframes mg-open { from { opacity: 0; transform: translateY(-8px); } }\n#submitBtn:disabled { background-image: repeating-linear-gradient(-45deg, transparent 0 10px, #0003 10px 20px); background-size: 28.28px 100%; animation: mg-stripes .5s linear infinite; }\n@keyframes mg-stripes { to { background-position: 28.28px 0; } }\n.mg .guide h1 { animation: mg-drop .42s steps(5) backwards; }\n.mg .guide .lead { animation: mg-fadeup .36s steps(4) .2s backwards; }\n.mg .gameover .go { animation: mg-drop .5s steps(6) backwards, mg-glitch 2.6s steps(1) 1s infinite; }\n@keyframes mg-glitch { 0%, 100% { transform: none; } 4% { transform: translate(-4px, 2px) skewX(-6deg); } 6% { transform: translate(4px, -2px); } 8% { transform: none; } 52% { transform: translateX(5px) skewX(8deg); } 54% { transform: none; } }\n\n@media (max-width: 640px) {\n  .mg-poster { inset: 8px; }\n  .mg-load { font-size: 13px; bottom: 14px; }\n  .hs-row.mg-sel::before { left: -13px; }\n}\n@media print {\n  .mg .mg-rv, .mg .cab, .mg .stage-select .chip { opacity: 1 !important; }\n  .mg-sky { display: none; }\n}\n";
const APPJS = "// ---- 메인: 시대 버튼으로 진열대 거르기 ----\nconst chips = document.getElementById('eraChips');\nif (chips) {\n  const tag = document.getElementById('shelfTag'), nm = document.getElementById('shelfName'), cnt = document.getElementById('shelfCount');\n  const head = document.querySelector('.shelf-head');\n  chips.addEventListener('click', e => {\n    const b = e.target.closest('.chip'); if (!b) return;\n    chips.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === b));\n    const era = b.dataset.era;\n    let n = 0, name = '';\n    document.querySelectorAll('.cab[data-era]').forEach(c => { const show = !era || c.dataset.era === era; c.hidden = !show; if (show) { n++; name = c.dataset.eraName; } });\n    if (tag) tag.textContent = era ? 'STAGE' : 'ALL GAMES';\n    if (nm) nm.textContent = era ? name : '모든 게임';\n    if (cnt) cnt.textContent = n + '개';\n    if (head) head.style.setProperty('--c', era ? getComputedStyle(b).getPropertyValue('--c') : 'var(--yellow)');\n    history.replaceState(null, '', era ? '?era=' + era : '/');\n    if (e.isTrusted) document.getElementById('shelf')?.scrollIntoView({ behavior: 'smooth', block: 'start' });\n  });\n  const q = new URLSearchParams(location.search).get('era');\n  if (q) chips.querySelector(`[data-era=\"${q}\"]`)?.click();\n}\n\n// ---- 표지 생성 중인 카드 폴링 ----\nfunction pollProcessing() {\n  const items = [...document.querySelectorAll('[data-status=\"processing\"]')];\n  if (!items.length) return;\n  items.forEach(async el => {\n    try {\n      const g = await (await fetch('/api/games/' + el.dataset.id)).json();\n      if (g.status === 'processing') return;\n      el.dataset.status = g.status;\n      el.classList.remove('processing');\n      el.querySelectorAll('img').forEach(img => img.src = `/thumb/${g.id}.jpg?v=${g.thumb_version}&t=${Date.now()}`);\n      el.querySelector('.making')?.remove();\n      const st = el.querySelector('.status');\n      if (st) { st.className = 'status s-' + g.status; st.textContent = g.status === 'ready' ? '준비됨' : '표지 실패'; }\n      if (g.error && el.querySelector('.mi-text') && !el.querySelector('.err-inline')) {\n        const s = document.createElement('small'); s.className = 'err-inline'; s.textContent = g.error; el.querySelector('.mi-text').append(s);\n      }\n    } catch {}\n  });\n  setTimeout(pollProcessing, 3000);\n}\npollProcessing();\n\n// ---- 업로드 폼: 시대 자동 추천, 링크/HTML 전환 ----\nconst form = document.getElementById('uploadForm');\nif (form && window.ERAS) {\n  const norm = s => (s || '').replace(/\\s+/g, '').toLowerCase();\n  const title = document.getElementById('fTitle'), desc = document.getElementById('fDesc');\n  const sel = document.getElementById('fEra'), hint = document.getElementById('eraHint');\n  function suggest() {\n    const t = norm(title.value), d = norm(desc.value);\n    let best = null, bestScore = 0, total = 0;\n    for (const e of ERAS) {\n      if (e.id === 'general') continue;\n      let s = 0;\n      for (const kw of e.keywords) { const k = norm(kw); if (t.includes(k)) s += 3 + k.length * .2; if (d.includes(k)) s += 1 + k.length * .1; }\n      total += s; if (s > bestScore) { bestScore = s; best = e; }\n    }\n    if (!best) { hint.textContent = '제목에 시대·인물 이름을 넣으면 시대를 추천해 드려요.'; hint.style.color = ''; return; }\n    const conf = Math.round(bestScore / total * 100);\n    hint.innerHTML = `추천 시대: <b style=\"color:${best.color}\">${best.name}</b> (신뢰도 ${conf}%) — 다르면 직접 골라 주세요.`;\n    if (sel.value === 'auto') sel.dataset.suggested = best.id;\n  }\n  title.addEventListener('input', suggest); desc.addEventListener('input', suggest);\n\n  form.querySelectorAll('input[name=kind]').forEach(r => r.addEventListener('change', () => {\n    form.querySelectorAll('.kind-pane').forEach(p => p.hidden = p.dataset.kind !== r.value);\n    document.getElementById('fUrl').required = r.value === 'link';\n  }));\n  document.getElementById('fUrl').required = true;\n  form.addEventListener('submit', () => {\n    const b = document.getElementById('submitBtn'); b.disabled = true; b.textContent = '올리는 중…';\n  });\n}\n\n// 방금 올린 항목 펼치기\ndocument.querySelector('.manage-item.fresh')?.setAttribute('open', '');\n";
const MOTIONJS = "// 미역 오락실 · 모션그래픽 (style.css의 .mg 규칙과 한 쌍)\n// 꾸밈이 아니라 화면 흐름에 붙인다: 들어옴 → 시대 고름 → 진열 → 게임 고름 → 불러옴 → 플레이\n(() => {\n  if (window.__mg) return; window.__mg = 1;\n  let RM = false;\n  try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}\n  if (RM) return;\n  const $ = (s, r = document) => r.querySelector(s);\n  const $$ = (s, r = document) => [...r.querySelectorAll(s)];\n  const playId = u => { try { const m = new URL(u, location.href).pathname.match(/^\\/play\\/([^/]+)/); return m && m[1]; } catch { return null; } };\n  const isHome = u => { try { return new URL(u, location.href).pathname === '/'; } catch { return false; } };\n\n  // ---- 쪽 넘김: 고른 표지 ↔ 플레이 화면 ----\n  function coverEl(otherUrl) {\n    if (!otherUrl) return null;\n    if (playId(location.href)) return isHome(otherUrl) ? ($('#stage') || $('.blocked img')) : null;\n    const id = playId(otherUrl);\n    if (!id || !isHome(location.href)) return null;\n    try { return $('.cab[data-id=\"' + CSS.escape(id) + '\"] .cab-screen'); } catch { return null; }\n  }\n  function tag(el, vt) {\n    if (!el) return;\n    el.style.viewTransitionName = 'mg-cover';\n    const clear = () => { el.style.viewTransitionName = ''; };\n    try { vt.finished.then(clear, clear); } catch { setTimeout(clear, 1200); }\n  }\n  addEventListener('pageswap', e => {\n    try { if (e.viewTransition && e.activation) tag(coverEl(e.activation.entry && e.activation.entry.url), e.viewTransition); } catch {}\n  });\n  addEventListener('pagereveal', e => {\n    try {\n      if (!e.viewTransition) return;\n      const a = window.navigation && navigation.activation;\n      const from = a && a.from && a.from.url;\n      if (playId(location.href)) poster();\n      tag(coverEl(from), e.viewTransition);\n    } catch {}\n  });\n  addEventListener('pageshow', e => {\n    if (!e.persisted) return;\n    $$('.mg-go').forEach(c => c.classList.remove('mg-go'));\n    $$('[style*=\"view-transition-name\"]').forEach(c => { c.style.viewTransitionName = ''; });\n  });\n\n  // ---- 플레이 화면: 게임이 뜰 때까지 표지로 NOW LOADING ----\n  function poster() {\n    const st = $('#stage');\n    if (!st || st.__mgp) return;\n    const src = st.dataset.thumb, fr = $('#game');\n    if (!src || !fr) return;\n    st.__mgp = 1;\n    const p = document.createElement('div');\n    p.className = 'mg-poster';\n    p.innerHTML = '<img class=\"bg\" alt=\"\"><img class=\"fg\" alt=\"\"><div class=\"mg-load\"><b>NOW LOADING</b><span>' + '<i></i>'.repeat(8) + '</span></div>';\n    $$('img', p).forEach(i => { i.src = src; });\n    $$('.mg-load i', p).forEach((b, i) => b.style.setProperty('--i', i));\n    st.appendChild(p);\n    const t0 = performance.now();\n    let gone = false;\n    const off = min => {\n      if (gone) return; gone = true;\n      setTimeout(() => { p.classList.add('mg-off'); setTimeout(() => p.remove(), 420); }, Math.max(0, min - (performance.now() - t0)));\n    };\n    fr.addEventListener('load', () => off(900));\n    p.addEventListener('click', () => off(0));\n    setTimeout(() => off(0), 6000);\n  }\n\n  // ---- 숫자 굴리기 ----\n  function roll(el, delay) {\n    const txt = el.textContent.trim();\n    if (!/^\\d+$/.test(txt)) return;\n    const n = +txt, w = txt.length;\n    if (!n) return;\n    const dur = Math.min(1100, 420 + n * 22), t0 = performance.now() + delay;\n    el.textContent = '0'.repeat(w);\n    let fin = false;\n    const end = () => { fin = true; el.textContent = txt; };\n    const f = t => {\n      if (fin) return;\n      const p = Math.min(1, Math.max(0, (t - t0) / dur));\n      el.textContent = String(Math.round(n * (1 - Math.pow(1 - p, 3)))).padStart(w, '0');\n      if (p < 1) requestAnimationFrame(f); else fin = true;\n    };\n    requestAnimationFrame(f);\n    setTimeout(end, delay + dur + 1500);\n  }\n  function scramble(el, final) {\n    const pool = '가나다라마바사아자차카타파하고려조선삼국근대현대';\n    let k = 0; const N = 7;\n    clearInterval(el.__mg);\n    el.__mg = setInterval(() => {\n      k++;\n      if (k >= N) { clearInterval(el.__mg); el.textContent = final; return; }\n      const keep = Math.floor(final.length * k / N);\n      el.textContent = final.slice(0, keep) + [...final.slice(keep)].map(c => (c === ' ' || c === '·') ? c : pool[Math.random() * pool.length | 0]).join('');\n    }, 45);\n  }\n  function reveal(els, cls, onIn) {\n    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add(cls)); return null; }\n    const io = new IntersectionObserver(ents => {\n      const hit = ents.filter(e => e.isIntersecting).map(e => e.target);\n      hit.forEach((t, i) => { t.style.setProperty('--i', Math.min(i, 9)); t.classList.add(cls); io.unobserve(t); onIn && onIn(t); });\n    }, { rootMargin: '0px 0px -6% 0px' });\n    els.forEach(e => io.observe(e));\n    return io;\n  }\n\n  function init() {\n    try { document.documentElement.classList.add('mg'); } catch { return; }\n    const sky = document.createElement('div');\n    sky.className = 'mg-sky'; sky.setAttribute('aria-hidden', 'true'); sky.innerHTML = '<i></i><i></i><b></b>';\n    document.body.prepend(sky);\n    poster();\n\n    // 첫 화면: 제목 글자 떨어뜨리기, 숫자 굴리기, 순위표 커서\n    let ci = 0;\n    $$('.hero h1 .l1, .hero h1 .l2').forEach(line => {\n      const t = line.textContent; line.setAttribute('aria-label', t); line.textContent = '';\n      for (const ch of t) { const s = document.createElement('span'); s.className = 'mg-ch'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', ci++); s.textContent = ch; line.append(s); }\n      ci += 2;\n    });\n    $$('.hero .stat b').forEach((b, i) => roll(b, 1350 + i * 150));\n    const rows = $$('.hiscore .hs-row');\n    rows.forEach((r, i) => { r.style.setProperty('--i', i); const sc = $('.sc', r); if (sc) roll(sc, 700 + i * 90); });\n    if (rows[0]) rows[0].classList.add('mg-first');\n    if (rows.length > 1) {\n      const hi = $('.hiscore'); let k = -1, hover = false;\n      hi.addEventListener('pointerenter', () => { hover = true; rows.forEach(r => r.classList.remove('mg-sel')); });\n      hi.addEventListener('pointerleave', () => { hover = false; });\n      setTimeout(() => setInterval(() => {\n        if (hover || document.hidden) return;\n        k = (k + 1) % rows.length;\n        rows.forEach((r, i) => r.classList.toggle('mg-sel', i === k));\n      }, 1700), 1800);\n    }\n    const hm = $('.hero-main');\n    if (hm && matchMedia('(hover: hover)').matches) {\n      hm.addEventListener('pointermove', e => {\n        const r = hm.getBoundingClientRect();\n        hm.style.setProperty('--mx', (((e.clientX - r.left) / r.width - .5) * -22).toFixed(1) + 'px');\n        hm.style.setProperty('--my', (((e.clientY - r.top) / r.height - .5) * -12).toFixed(1) + 'px');\n      });\n      hm.addEventListener('pointerleave', () => { hm.style.setProperty('--mx', '0px'); hm.style.setProperty('--my', '0px'); });\n    }\n\n    // 시대 고르기 → 진열대\n    const chips = $('#eraChips');\n    if (chips) {\n      $$('.chip', chips).forEach((c, i) => c.style.setProperty('--i', i));\n      reveal([chips], 'mg-in', t => t.style.removeProperty('--i'));\n    }\n    const cabs = $$('.cab');\n    let io = reveal(cabs, 'mg-in');\n    const shelf = $('#shelf');\n    if (chips && shelf) {\n      const tagEl = $('#shelfTag'), nm = $('#shelfName'), cnt = $('#shelfCount');\n      let prev = cabs.length;\n      chips.addEventListener('click', e => {\n        const b = e.target.closest('.chip'); if (!b) return;\n        if (io) { io.disconnect(); io = null; }\n        const vis = cabs.filter(c => !c.hidden);\n        cabs.forEach(c => c.classList.remove('mg-in'));\n        shelf.classList.remove('mg-beam'); if (tagEl) tagEl.classList.remove('mg-flip');\n        void shelf.offsetWidth;\n        vis.forEach((c, i) => { c.style.setProperty('--i', Math.min(i, 11)); });\n        cabs.forEach(c => c.classList.add('mg-in'));\n        shelf.style.setProperty('--bc', b.dataset.era ? getComputedStyle(b).getPropertyValue('--c') : 'var(--yellow)');\n        shelf.classList.add('mg-beam'); if (tagEl) tagEl.classList.add('mg-flip');\n        if (nm) scramble(nm, nm.textContent);\n        if (cnt) {\n          const to = vis.length, from = prev; prev = to; let s = 0; clearInterval(cnt.__mg);\n          cnt.__mg = setInterval(() => { s++; cnt.textContent = Math.round(from + (to - from) * s / 6) + '개'; if (s >= 6) clearInterval(cnt.__mg); }, 40);\n        }\n      });\n      shelf.addEventListener('click', e => { const c = e.target.closest('.cab'); if (c) c.classList.add('mg-go'); });\n    }\n\n    // 선생님 화면: 목록 등장, 표지가 완성되는 순간\n    $$('.manage-item').forEach((m, i) => m.style.setProperty('--i', i));\n    const pend = $$('[data-status=\"processing\"]');\n    if (pend.length && 'MutationObserver' in window) {\n      const mo = new MutationObserver(ms => ms.forEach(m => {\n        const el = m.target;\n        if (m.oldValue === 'processing' && el.dataset.status === 'ready') { el.classList.add('mg-done'); setTimeout(() => el.classList.remove('mg-done'), 3200); }\n      }));\n      pend.forEach(el => mo.observe(el, { attributes: true, attributeFilter: ['data-status'], attributeOldValue: true }));\n    }\n\n    // 사용 안내: 읽어 내려갈 때 단락 등장\n    const gv = $$('.guide h2, .guide .tip, .guide .tbl');\n    gv.forEach(e => e.classList.add('mg-rv'));\n    reveal(gv, 'mg-in');\n  }\n  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();\n})();\n";
const FAVICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 11 8\" shape-rendering=\"crispEdges\"><g fill=\"#3dff8f\"><rect x=\"2\" y=\"0\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"0\" width=\"1\" height=\"1\"/><rect x=\"3\" y=\"1\" width=\"1\" height=\"1\"/><rect x=\"7\" y=\"1\" width=\"1\" height=\"1\"/><rect x=\"2\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"3\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"4\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"5\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"6\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"7\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"1\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"2\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"4\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"5\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"6\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"9\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"0\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"1\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"2\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"3\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"4\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"5\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"6\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"7\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"9\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"10\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"0\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"2\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"3\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"4\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"5\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"6\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"7\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"10\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"0\" y=\"6\" width=\"1\" height=\"1\"/><rect x=\"2\" y=\"6\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"6\" width=\"1\" height=\"1\"/><rect x=\"10\" y=\"6\" width=\"1\" height=\"1\"/><rect x=\"3\" y=\"7\" width=\"1\" height=\"1\"/><rect x=\"4\" y=\"7\" width=\"1\" height=\"1\"/><rect x=\"6\" y=\"7\" width=\"1\" height=\"1\"/><rect x=\"7\" y=\"7\" width=\"1\" height=\"1\"/></g></svg>";
const PLACEHOLDER = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 960 720\"><rect width=\"960\" height=\"720\" fill=\"#07051a\"/><g fill=\"#3dff8f\" transform=\"translate(370 230) scale(20)\" shape-rendering=\"crispEdges\"><rect x=\"2\" y=\"0\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"0\" width=\"1\" height=\"1\"/><rect x=\"3\" y=\"1\" width=\"1\" height=\"1\"/><rect x=\"7\" y=\"1\" width=\"1\" height=\"1\"/><rect x=\"2\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"3\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"4\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"5\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"6\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"7\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"2\" width=\"1\" height=\"1\"/><rect x=\"1\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"2\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"4\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"5\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"6\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"9\" y=\"3\" width=\"1\" height=\"1\"/><rect x=\"0\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"1\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"2\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"3\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"4\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"5\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"6\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"7\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"9\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"10\" y=\"4\" width=\"1\" height=\"1\"/><rect x=\"0\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"2\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"3\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"4\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"5\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"6\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"7\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"10\" y=\"5\" width=\"1\" height=\"1\"/><rect x=\"0\" y=\"6\" width=\"1\" height=\"1\"/><rect x=\"2\" y=\"6\" width=\"1\" height=\"1\"/><rect x=\"8\" y=\"6\" width=\"1\" height=\"1\"/><rect x=\"10\" y=\"6\" width=\"1\" height=\"1\"/><rect x=\"3\" y=\"7\" width=\"1\" height=\"1\"/><rect x=\"4\" y=\"7\" width=\"1\" height=\"1\"/><rect x=\"6\" y=\"7\" width=\"1\" height=\"1\"/><rect x=\"7\" y=\"7\" width=\"1\" height=\"1\"/></g><text x=\"480\" y=\"500\" fill=\"#ffe14d\" font-family=\"monospace\" font-size=\"44\" font-weight=\"700\" text-anchor=\"middle\" letter-spacing=\"8\">LOADING...</text></svg>";

const COOKIE = "teacher_session";
const MAX_AGE = 60 * 60 * 24 * 14; // 2주
const MAX_UPLOAD_MB = 30;
const COVER_W = 960, COVER_H = 720;
const ASSET_V = "retro5";

// ---------------- 시대 ----------------
const ERAS = [
  { id: "prehistory", line: "한국사", name: "선사·고조선", short: "선사", color: "#8d6e63",
    keywords: ["선사", "구석기", "신석기", "청동기", "철기", "고조선", "단군", "위만", "8조법", "빗살무늬", "주먹도끼", "고인돌", "부여", "옥저", "동예", "삼한"] },
  { id: "three-kingdoms", line: "한국사", name: "삼국·가야", short: "삼국", color: "#c62828",
    keywords: ["삼국", "고구려", "백제", "신라", "가야", "광개토", "장수왕", "근초고", "무령왕", "진흥왕", "김유신", "계백", "을지문덕", "살수", "안시성", "연개소문", "화랑", "골품", "첨성대", "금관가야", "대가야", "삼국통일"] },
  { id: "north-south", line: "한국사", name: "남북국 시대", short: "남북국", color: "#ad1457",
    keywords: ["남북국", "통일신라", "발해", "대조영", "장보고", "원효", "의상", "신문왕", "불국사", "석굴암", "해동성국", "청해진", "최치원", "호족", "후삼국", "견훤", "궁예", "삼한일통"] },
  { id: "goryeo", line: "한국사", name: "고려", short: "고려", color: "#2e7d32",
    keywords: ["고려", "왕건", "광종", "노비안검", "성종", "서희", "강감찬", "귀주", "윤관", "별무반", "묘청", "무신", "정중부", "최충헌", "몽골", "삼별초", "공민왕", "신돈", "팔만대장경", "직지", "고려청자", "벽란도", "과거제", "최영", "위화도"] },
  { id: "joseon-early", line: "한국사", name: "조선 전기", short: "조선전기", color: "#1565c0",
    keywords: ["조선 전기", "조선전기", "태조", "이성계", "정도전", "태종", "세종", "훈민정음", "한글", "집현전", "장영실", "측우기", "세조", "성종", "경국대전", "사림", "사화", "연산군", "중종", "조광조", "임진왜란", "이순신", "거북선", "한산도", "명량", "권율", "행주", "곽재우", "의병", "선조", "붕당", "향약", "서원", "이황", "이이"] },
  { id: "joseon-late", line: "한국사", name: "조선 후기", short: "조선후기", color: "#6a1b9a",
    keywords: ["조선 후기", "조선후기", "광해군", "인조", "병자호란", "정묘호란", "효종", "북벌", "숙종", "환국", "영조", "정조", "탕평", "규장각", "수원 화성", "화성", "실학", "정약용", "박지원", "박제가", "유형원", "이익", "대동법", "균역법", "모내기", "세도정치", "홍경래", "임술", "동학", "최제우", "김홍도", "신윤복", "판소리", "진경산수", "정선", "한글소설", "상평통보", "공명첩"] },
  { id: "modern-open", line: "한국사", name: "개항기·대한제국", short: "개항기", color: "#ef6c00",
    keywords: ["개항", "흥선대원군", "대원군", "병인양요", "신미양요", "척화비", "강화도조약", "운요호", "개화", "임오군란", "갑신정변", "김옥균", "동학농민", "전봉준", "갑오개혁", "청일전쟁", "을미사변", "아관파천", "독립협회", "독립신문", "서재필", "대한제국", "광무개혁", "고종", "러일전쟁", "을사늑약", "을사조약", "헤이그", "의병", "안중근", "신민회", "국채보상", "애국계몽"] },
  { id: "colonial", line: "한국사", name: "일제강점기", short: "일제강점기", color: "#37474f",
    keywords: ["일제", "일제강점기", "식민", "국권", "무단통치", "헌병", "토지조사", "3·1", "3.1", "삼일운동", "유관순", "임시정부", "김구", "독립군", "봉오동", "홍범도", "청산리", "김좌진", "의열단", "김원봉", "윤봉길", "이봉창", "신간회", "광주학생", "물산장려", "민족말살", "창씨개명", "징용", "위안부", "한국광복군", "조선어학회", "안창호", "이회영", "신채호"] },
  { id: "contemporary", line: "한국사", name: "현대", short: "현대", color: "#00838f",
    keywords: ["광복", "해방", "8·15", "미군정", "신탁통치", "대한민국 정부", "제헌", "이승만", "6·25", "6.25", "한국전쟁", "인천상륙", "휴전", "4·19", "4.19", "5·16", "5.16", "박정희", "유신", "새마을", "경제개발", "5·18", "5.18", "광주", "전두환", "6월 민주항쟁", "6·29", "민주화", "노태우", "김영삼", "김대중", "IMF", "남북", "통일", "정상회담", "현대사", "산업화", "올림픽"] },
  // 동양사·서양사: 원조 오락실(시간여행 역사)과 같은 구분 — 동양 4개, 서양 5개
  { id: "east-ancient", line: "동양사", name: "동양고대사", short: "동양고대", color: "#a16207",
    keywords: ["동양 고대", "황하", "상나라", "은나라", "주나라", "춘추", "전국시대", "제자백가", "공자", "맹자", "노자", "진시황", "진나라", "한나라", "한 무제", "흉노", "인더스", "아리아인", "마우리아", "아소카", "쿠샨", "굽타", "불교 성립"] },
  { id: "east-medieval", line: "동양사", name: "동양중세사", short: "동양중세", color: "#c2410c",
    keywords: ["동양 중세", "위진남북조", "수나라", "수 양제", "당나라", "당 태종", "측천무후", "송나라", "왕안석", "원나라", "명나라", "몽골제국", "칭기즈", "쿠빌라이", "정화의 원정", "실크로드", "이슬람", "무함마드", "칼리프", "우마이야", "아바스", "델리 술탄", "가마쿠라", "무로마치", "사무라이", "헤이안"] },
  { id: "east-modern", line: "동양사", name: "동양근대사", short: "동양근대", color: "#b91c1c",
    keywords: ["동양 근대", "청나라", "강희제", "건륭제", "아편전쟁", "난징 조약", "태평천국", "양무운동", "변법", "의화단", "신해혁명", "쑨원", "메이지", "에도 막부", "도쿠가와", "무굴", "오스만", "사파비", "세포이"] },
  { id: "east-contemporary", line: "동양사", name: "동양현대사", short: "동양현대", color: "#9d174d",
    keywords: ["동양 현대", "5·4 운동", "국공합작", "대장정", "중일전쟁", "태평양 전쟁", "마오쩌둥", "중화인민공화국", "문화대혁명", "덩샤오핑", "개혁개방", "간디", "인도 독립", "호찌민", "베트남 전쟁"] },
  { id: "west-ancient", line: "서양사", name: "서양고대사", short: "서양고대", color: "#1d4ed8",
    keywords: ["서양 고대", "오리엔트", "메소포타미아", "수메르", "함무라비", "쐐기", "이집트", "피라미드", "파라오", "페르시아", "그리스", "아테네", "스파르타", "폴리스", "알렉산드로스", "헬레니즘", "로마", "카이사르", "포에니", "아우구스투스", "고대 올림픽"] },
  { id: "west-medieval", line: "서양사", name: "서양중세사", short: "서양중세", color: "#4338ca",
    keywords: ["서양 중세", "중세", "비잔티움", "비잔틴", "프랑크", "카롤루스", "봉건", "장원제", "기사도", "십자군", "교황", "카노사", "흑사병", "백년 전쟁", "마그나 카르타", "바이킹", "노르만"] },
  { id: "west-early-modern", line: "서양사", name: "서양근세사", short: "서양근세", color: "#7e22ce",
    keywords: ["서양 근세", "르네상스", "종교개혁", "루터", "대항해", "콜럼버스", "마젤란", "신항로", "절대왕정", "루이 14세", "엘리자베스 1세", "30년 전쟁", "과학혁명", "청교도 혁명", "명예혁명", "계몽사상", "노예무역"] },
  { id: "west-modern", line: "서양사", name: "서양근대사", short: "서양근대", color: "#0e7490",
    keywords: ["서양 근대", "미국 독립", "프랑스 혁명", "나폴레옹", "빈 체제", "산업혁명", "자유주의", "민족주의", "이탈리아 통일", "독일 통일", "비스마르크", "남북 전쟁", "링컨", "제국주의"] },
  { id: "west-contemporary", line: "서양사", name: "서양현대사", short: "서양현대", color: "#0f766e",
    keywords: ["서양 현대", "세계대전", "1차 대전", "2차 대전", "러시아 혁명", "레닌", "스탈린", "대공황", "뉴딜", "파시즘", "무솔리니", "히틀러", "나치", "홀로코스트", "냉전", "베를린 장벽", "쿠바 미사일", "유럽연합", "소련 해체", "탈냉전", "국제연합", "9·11"] },
  { id: "general", line: "기타", name: "통합·기타", short: "통합", color: "#546e7a",
    keywords: ["통사", "통합", "전체", "퀴즈", "연표", "종합", "총정리", "복습", "세계사"] },
];
const ERA_BY_ID = Object.fromEntries(ERAS.map(e => [e.id, e]));
const ERA_LINES = ["한국사", "동양사", "서양사", "기타"];
function eraOptionsHtml(sel) {
  return ERA_LINES.map(l => `<optgroup label="${l}">${ERAS.filter(e => e.line === l).map(e => `<option value="${e.id}" ${e.id === sel ? "selected" : ""}>${e.name}</option>`).join("")}</optgroup>`).join("");
}
const DEFAULT_ERA = "general";
const norm = s => (s || "").replace(/\s+/g, "").toLowerCase();

function classify(title, description = "") {
  const t = norm(title), d = norm(description);
  const scores = {};
  for (const era of ERAS) {
    if (era.id === DEFAULT_ERA) continue;
    let s = 0;
    for (const kw of era.keywords) {
      const k = norm(kw);
      if (k && t.includes(k)) s += 3 + k.length * 0.2;
      if (k && d.includes(k)) s += 1 + k.length * 0.1;
    }
    if (s) scores[era.id] = s;
  }
  const ids = Object.keys(scores);
  if (!ids.length) return [DEFAULT_ERA, 0];
  const best = ids.reduce((a, b) => (scores[b] > scores[a] ? b : a));
  const total = ids.reduce((a, b) => a + scores[b], 0);
  return [best, Math.round((scores[best] / total) * 100) / 100];
}

// ---------------- 공통 ----------------
class HttpError extends Error {
  constructor(status, detail = "", headers = {}) { super(detail); this.status = status; this.detail = detail; this.headers = headers; }
}
const h = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const html = (body, status = 200, headers = {}) =>
  new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", ...headers } });
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8" } });
const redirect = (loc, status = 303, headers = {}) => new Response(null, { status, headers: { Location: loc, ...headers } });
const now = () => Date.now() / 1000;
function newId() {
  const a = "abcdefghijklmnopqrstuvwxyz0123456789";
  const b = crypto.getRandomValues(new Uint8Array(8));
  return [...b].map(x => a[x % a.length]).join("");
}
function site(env) {
  return {
    name: env.SITE_NAME || "미역 오락실",
    subtitle: env.SITE_SUBTITLE || "미디어와 역사수업 실천모임 · 역사 게임 아케이드",
    school: env.SCHOOL_NAME || "",
  };
}
function selfUrl(env, req) {
  return (env.SELF_URL || (req ? new URL(req.url).origin : "")).replace(/\/$/, "");
}

// ---------------- 로그인 (HMAC 서명 쿠키) ----------------
async function hmac(env, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.SECRET_KEY || "change-me"),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function makeToken(env) {
  const exp = Math.floor(now()) + MAX_AGE;
  return `${exp}.${await hmac(env, "teacher:" + exp)}`;
}
function getCookie(req, name) {
  const c = req.headers.get("cookie") || "";
  for (const part of c.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return "";
}
async function isTeacher(req, env) {
  const tok = getCookie(req, COOKIE);
  if (!tok) return false;
  const [exp, sig] = tok.split(".");
  if (!exp || !sig || Number(exp) < now()) return false;
  const good = await hmac(env, "teacher:" + exp);
  if (good.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < good.length; i++) diff |= good.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
async function requireTeacher(req, env) {
  if (!(await isTeacher(req, env))) {
    const p = new URL(req.url).pathname;
    throw new HttpError(303, "", { Location: `/teacher/login?next=${encodeURIComponent(p)}` });
  }
}

// ---------------- D1 ----------------
async function listGames(env) {
  const r = await env.DB.prepare("SELECT * FROM games ORDER BY sort_order DESC, created_at DESC").all();
  return r.results || [];
}
async function getGame(env, id) {
  return await env.DB.prepare("SELECT * FROM games WHERE id = ?").bind(id).first();
}
async function insertGame(env, g) {
  const t = now();
  g.created_at = t; g.updated_at = t;
  const cols = Object.keys(g);
  await env.DB.prepare(`INSERT INTO games (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`)
    .bind(...cols.map(c => g[c])).run();
}
async function updateGame(env, id, fields) {
  fields.updated_at = now();
  const cols = Object.keys(fields);
  await env.DB.prepare(`UPDATE games SET ${cols.map(c => `${c} = ?`).join(", ")} WHERE id = ?`)
    .bind(...cols.map(c => fields[c]), id).run();
}

// ---------------- 레이아웃 (레트로 아케이드) ----------------
function layout(env, { title, teacher, content, scripts = "", bodyClass = "", nav = "" }) {
  const s = site(env);
  const on = k => (nav === k ? ' class="on"' : "");
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(title || s.name)}</title>
<link rel="icon" href="/static/favicon.svg">
<link rel="preconnect" href="https://cdn.jsdelivr.net">
<link rel="stylesheet" href="/static/style.css?v=${ASSET_V}">
<script src="/static/motion.js?v=${ASSET_V}"></script>
</head>
<body class="${h(bodyClass)}">
<header class="top">
  <a class="brand" href="/">
    <span class="invader" aria-hidden="true"></span>
    <span class="brand-text"><b>${h(s.name)}</b><small>${h(s.subtitle)}${s.school ? " · " + h(s.school) : ""}</small></span>
  </a>
  <nav class="nav">
    <a href="/"${on("home")}>게임 고르기</a>
    <a href="/guide"${on("guide")}>사용 안내</a>
    ${teacher
      ? `<a href="/teacher" class="pill">선생님 메뉴</a><a href="/teacher/logout">로그아웃</a>`
      : `<a href="/teacher/login" class="pill">선생님 로그인</a>`}
  </nav>
</header>
<main class="wrap">${content}</main>
<footer class="foot"><b>${h(s.name)}</b> · 미디어와 역사수업 실천모임 선생님들이 만든 역사 게임을 시대별로 모아둔 오락실입니다.</footer>
${scripts}
</body>
</html>`;
}
const pad = (n, w) => String(n).padStart(w, "0");

// ---------------- 페이지 ----------------
async function pageIndex(req, env) {
  const teacher = await isTeacher(req, env);
  const games = await listGames(env);
  const byEra = {};
  for (const g of games) (byEra[g.era] ||= []).push(g);
  const sections = ERAS.filter(e => byEra[e.id]?.length).map(e => [e, byEra[e.id]]);
  const totalPlays = games.reduce((a, g) => a + (g.plays || 0), 0);
  const top = [...games].sort((a, b) => (b.plays || 0) - (a.plays || 0) || b.created_at - a.created_at).slice(0, 5);
  const rank = ["1ST", "2ND", "3RD", "4TH", "5TH"];
  const hs = top.length
    ? top.map((g, i) => `<a class="hs-row" href="/play/${h(g.id)}"><span class="rk">${rank[i]}</span><span class="nm">${h(g.title)}<small>${h((ERA_BY_ID[g.era] || ERA_BY_ID[DEFAULT_ERA]).name)}</small></span><span class="sc">${pad(g.plays || 0, 5)}</span></a>`).join("")
    : `<div class="hs-empty">NO DATA<br>첫 게임을 기다리는 중…</div>`;
  const chipRows = ERA_LINES.map(l => {
    const es = sections.filter(([e]) => e.line === l);
    if (!es.length) return "";
    return `<div class="chip-row"><span class="ln">${l}</span>${es.map(([e, gs]) => `<button class="chip" data-era="${e.id}" style="--c: ${e.color}">${h(e.name)} <span>${gs.length}</span></button>`).join("")}</div>`;
  }).join("");
  let c = `<section class="hero">
  <div class="hero-main">
    <div class="hero-kicker">HISTORY GAME ARCADE</div>
    <h1><span class="l1">시대를 골라</span><span class="l2">바로 플레이!</span></h1>
    <p>선사시대부터 현대까지, 동양사·서양사까지. 선생님들이 만든 역사 게임이 줄지어 기다리고 있어요.</p>
    <div class="press blink">▶ PRESS START</div>
    <div class="stats">
      <div class="stat"><small>GAMES</small><b>${pad(games.length, 3)}</b></div>
      <div class="stat"><small>PLAYS</small><b>${pad(totalPlays, 6)}</b></div>
    </div>
  </div>
  <aside class="hiscore">
    <h2>★ HIGH SCORE ★</h2>
    <div class="cap">많이 플레이한 게임 순위</div>
    ${hs}
    <a class="hs-foot blink" href="#eraChips">▼ SELECT STAGE ▼</a>
  </aside>
</section>`;
  if (sections.length) {
    c += `<section class="stage-select" id="eraChips">
  <h2>SELECT STAGE · 시대 고르기</h2>
  <div class="chip-row"><span class="ln">전체</span><button class="chip all active" data-era="">모든 게임 <span>${games.length}</span></button></div>
  ${chipRows}
</section>`;
  } else {
    c += `<div class="empty">
  <div class="big blink">NO GAMES</div>
  <p>아직 등록된 게임이 없어요.</p>
  ${teacher ? `<a class="btn" href="/teacher">▶ 첫 게임 올리기</a>` : `<a class="btn ghost" href="/teacher/login">선생님 로그인</a>`}
</div>`;
  }
  if (sections.length) {
    const ordered = sections.flatMap(([e, gs]) => gs.map(g => [e, g]));
    c += `<section class="shelf" id="shelf">
  <h2 class="shelf-head"><span class="stg" id="shelfTag">ALL GAMES</span><span class="nm" id="shelfName">모든 게임</span><small id="shelfCount">${ordered.length}개</small></h2>
  <div class="grid">
    ${ordered.map(([e, g]) => `<a class="cab ${h(g.status)}" href="/play/${h(g.id)}" data-id="${h(g.id)}" data-status="${h(g.status)}" data-era="${e.id}" data-era-name="${h(e.name)}" style="--c: ${e.color}">
      <div class="cab-screen">
        <img src="/thumb/${h(g.id)}.jpg?v=${g.thumb_version}" alt="${h(g.title)}" loading="lazy">
        ${g.status === "processing" ? `<div class="making"><span class="spin"></span>표지 만드는 중…</div>` : ""}
        ${g.sort_order ? `<span class="pin-badge">★ 추천</span>` : ""}
      </div>
      <div class="cab-panel">
        <span class="cab-era"><i></i>STAGE ${pad(ERAS.indexOf(e) + 1, 2)} · ${h(e.name)}</span>
        <h3>${h(g.title)}</h3>
        ${g.description ? `<p>${h(g.description)}</p>` : ""}
        <div class="sub">
          <span>${g.author ? `${h(g.author)} 선생님` : ""}</span>
          <span class="plays">▶ ${g.plays}회</span>
        </div>
      </div>
      <div class="cab-press">▶ PRESS START</div>
    </a>`).join("\n    ")}
  </div>
</section>`;
  }
  return html(layout(env, { teacher, content: c, nav: "home", scripts: `<script src="/static/app.js?v=${ASSET_V}"></script>` }));
}

async function pagePlay(req, env, id) {
  const g = await getGame(env, id);
  if (!g) throw new HttpError(404, "게임을 찾을 수 없습니다.");
  await env.DB.prepare("UPDATE games SET plays = plays + 1 WHERE id = ?").bind(id).run();
  const teacher = await isTeacher(req, env);
  const era = ERA_BY_ID[g.era] || ERA_BY_ID[DEFAULT_ERA];
  let c = `<div class="play-bar" style="--c: ${era.color}">
  <a href="/" class="back">◀ 목록</a>
  <span class="era-badge" style="--c: ${era.color}">${h(era.name)}</span>
  <h1>${h(g.title)}</h1>
  ${g.author ? `<span class="muted">${h(g.author)} 선생님</span>` : ""}
  <span class="spacer"></span>
  ${g.kind === "link" ? `<a class="btn small ghost" href="${h(g.url)}" target="_blank" rel="noopener">새 창에서 열기 ↗</a>` : ""}
  <button class="btn small" id="fullBtn">⛶ 전체화면</button>
</div>`;
  if (g.kind === "link" && !g.embeddable) {
    c += `<div class="blocked">
  <img src="/thumb/${h(g.id)}.jpg?v=${g.thumb_version}" alt="">
  <p>이 게임은 외부 사이트 정책상 여기에 바로 띄울 수 없어요. 새 창에서 열어주세요.</p>
  <a class="btn big" href="${h(g.url)}" target="_blank" rel="noopener">▶ 새 창에서 플레이</a>
</div>`;
  } else {
    c += `<div class="stage" id="stage" style="--c: ${era.color}" data-thumb="/thumb/${h(g.id)}.jpg?v=${g.thumb_version}">
  <iframe id="game" src="${h(g.url)}" allow="autoplay; fullscreen; gamepad; pointer-lock" allowfullscreen
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-modals"></iframe>
</div>
${g.description ? `<p class="desc">${h(g.description)}</p>` : ""}`;
  }
  const scripts = `<script>
document.getElementById('fullBtn')?.addEventListener('click', () => {
  const s = document.getElementById('stage');
  if (!s) return;
  (s.requestFullscreen || s.webkitRequestFullscreen).call(s);
  document.getElementById('game').focus();
});
</script>`;
  return html(layout(env, { title: `${g.title} · ${site(env).name}`, teacher, content: c, scripts, bodyClass: "play-page" }));
}

async function pageGuide(req, env) {
  const teacher = await isTeacher(req, env);
  const name = site(env).name;
  const c = `<article class="guide">
  <div class="guide-head">
    <h1>${h(name)} 선생님용 사용 안내</h1>
    <button class="btn small ghost no-print" onclick="window.print()">🖨 인쇄하기</button>
  </div>
  <p class="lead">만든 게임을 <b>웹 링크</b>나 <b>HTML 파일</b>로 올리면, 사이트가 게임을 직접 실행해 장면을 캡처하고 오락실 표지를 자동으로 만들어 시대별 진열대에 올려 둡니다. 엽전·코인 같은 절차는 없습니다. 학생은 접속해서 고르고 바로 플레이합니다.</p>

  <h2>1. 로그인</h2>
  <ol>
    <li>오른쪽 위 <b>선생님 로그인</b>을 누릅니다.</li>
    <li>교사용 비밀번호를 입력합니다. (담당 선생님께 문의)</li>
    <li>로그인은 2주간 유지됩니다. 공용 PC에서는 사용 후 <b>로그아웃</b>해 주세요.</li>
  </ol>

  <h2>2. 게임 올리기</h2>
  <table class="tbl">
    <tr><th>항목</th><th>설명</th></tr>
    <tr><td>게임 제목</td><td>학생이 보는 이름. 시대 자동 분류에도 쓰이니 <b>시대·인물 이름을 넣어</b> 주세요. 예) <i>세종대왕 훈민정음 퀴즈</i></td></tr>
    <tr><td>한 줄 설명</td><td>선택. 카드 아래에 표시됩니다.</td></tr>
    <tr><td>선생님 이름</td><td>선택. 표지와 카드에 "○○ 선생님"으로 표시됩니다.</td></tr>
    <tr><td>시대</td><td>기본값은 <b>자동</b>입니다. 제목·설명의 키워드로 시대를 추천하며, 직접 고를 수도 있습니다. 등록 후 언제든 바꿀 수 있습니다.</td></tr>
    <tr><td>웹 링크</td><td>이미 인터넷에 올라가 있는 게임 주소 (예: GitHub Pages, Netlify, 구글 사이트, Scratch 등).</td></tr>
    <tr><td>HTML 올리기</td><td>단일 <code>.html</code> 파일, 또는 여러 파일이 든 <code>.zip</code>(안에 <code>index.html</code>이 있어야 함). 코드를 직접 붙여넣어도 됩니다.</td></tr>
  </table>

  <h2>3. 표지(썸네일)는 자동으로 만들어집니다</h2>
  <ol>
    <li>등록 직후 카드에 <b>"표지 만드는 중…"</b>이 표시됩니다. 보통 30초~1분 걸립니다.</li>
    <li>사이트가 게임을 열어 <b>첫 화면(타이틀·시작 화면)</b>을 표지로 씁니다. 첫 화면이 로딩 중이거나 비어 있으면 '시작' 버튼을 누른 직후 화면을 씁니다.</li>
    <li>고른 장면에 시대 배지·제목·선생님 이름을 얹어 오락실 표지 모양으로 합성합니다.</li>
    <li>마음에 안 들면 선생님 메뉴에서 <b>표지 다시 만들기</b>를 누르거나, <b>직접 이미지 올리기</b>로 교체하세요. 직접 올린 표지는 자동 생성으로 덮어쓰지 않습니다.</li>
  </ol>
  <div class="tip"><b>표지가 잘 나오게 하는 팁</b> — 게임 첫 화면에 제목이 크게 보이는 타이틀 화면을 두면 그대로 표지가 됩니다. 로딩이 길면 '시작'·'START'·'PLAY' 버튼을 누른 직후 화면이 쓰입니다. 로그인이 필요한 페이지는 캡처가 안 되어 기본 표지가 쓰입니다.</div>

  <h2>4. 관리</h2>
  <ul>
    <li><b>수정</b>: 제목·설명·시대·링크를 고칩니다. 제목이나 시대를 바꾸면 표지 글자도 다시 찍힙니다.</li>
    <li><b>추천</b>: 추천으로 지정한 게임은 섹션 맨 앞에 "추천" 띠를 달고 나옵니다.</li>
    <li><b>삭제</b>: 게임 파일과 표지가 함께 지워집니다. 되돌릴 수 없습니다.</li>
  </ul>

  <h2>5. 자주 묻는 질문</h2>
  <ul>
    <li><b>링크 게임이 화면에 안 뜨고 새 창으로만 열려요.</b> 그 사이트가 다른 사이트 안에 끼워 넣는 것을 막아둔 경우입니다. 사이트가 자동으로 감지해 "새 창에서 플레이" 버튼으로 바꿔 줍니다.</li>
    <li><b>zip을 올렸는데 안 열려요.</b> 압축 안의 <code>index.html</code>이 이미지·스크립트를 <b>상대 경로</b>로 불러오는지 확인하세요. (예: <code>./img/a.png</code>)</li>
    <li><b>시대가 잘못 분류됐어요.</b> 선생님 메뉴 → 수정에서 시대를 바꾸면 됩니다.</li>
  </ul>
</article>`;
  return html(layout(env, { title: `선생님용 사용 안내 · ${name}`, teacher, content: c, bodyClass: "guide-page", nav: "guide" }));
}

function pageLogin(env, next, error = "") {
  const c = `<div class="panel narrow">
  <span class="panel-tag">PLAYER SELECT</span>
  <h1>선생님 확인</h1>
  <p class="muted">게임을 올리고 관리하려면 교사용 비밀번호가 필요해요.</p>
  ${error ? `<p class="err">${h(error)}</p>` : ""}
  <form method="post" action="/teacher/login">
    <input type="hidden" name="next" value="${h(next)}">
    <label>비밀번호 <input type="password" name="password" autofocus required></label>
    <button class="btn" type="submit" style="margin-top:20px">▶ 들어가기</button>
  </form>
</div>`;
  return html(layout(env, { teacher: false, content: c }), error ? 401 : 200);
}

async function pageTeacher(req, env) {
  await requireTeacher(req, env);
  const games = await listGames(env);
  const fresh = new URL(req.url).searchParams.get("new");
  const eraOpts = sel => eraOptionsHtml(sel);
  const items = games.map(g => {
    const era = ERA_BY_ID[g.era] || ERA_BY_ID[DEFAULT_ERA];
    const st = g.status === "processing" ? "표지 만드는 중" : g.status === "failed" ? "표지 실패" : "준비됨";
    return `<details class="manage-item ${fresh === g.id ? "fresh" : ""}" data-id="${h(g.id)}" data-status="${h(g.status)}" style="--c: ${era.color}">
      <summary>
        <img class="mini" src="/thumb/${h(g.id)}.jpg?v=${g.thumb_version}" alt="">
        <div class="mi-text">
          <b>${h(g.title)}</b>
          <span class="era-badge" style="--c: ${era.color}">${h(era.name)}</span>${g.era_auto ? `<span class="tag">자동</span>` : ""}
          ${g.sort_order ? `<span class="tag gold">★ 추천</span>` : ""}
          <span class="status s-${h(g.status)}">${st}</span>
          <span class="tag">▶ ${g.plays}회</span>
          ${g.error ? `<small class="err-inline">${h(g.error)}</small>` : ""}
        </div>
      </summary>
      <div class="mi-body">
        <div class="mi-preview">
          <img src="/thumb/${h(g.id)}.jpg?v=${g.thumb_version}" alt="">
          <div class="row">
            <a class="btn small ghost" href="/play/${h(g.id)}" target="_blank">플레이 ↗</a>
            <form method="post" action="/teacher/games/${h(g.id)}/rebuild"><button class="btn small cyan">표지 다시 만들기</button></form>
            <form method="post" action="/teacher/games/${h(g.id)}/thumb" enctype="multipart/form-data" class="inline-up">
              <label class="btn small ghost">직접 이미지 올리기<input type="file" name="image" accept="image/*" hidden onchange="this.form.submit()"></label>
            </form>
          </div>
        </div>
        <form method="post" action="/teacher/games/${h(g.id)}/edit" class="mi-edit">
          <label>제목 <input name="title" value="${h(g.title)}" required></label>
          <label>설명 <input name="description" value="${h(g.description)}"></label>
          <label>선생님 <input name="author" value="${h(g.author)}"></label>
          <label>시대 <select name="era">${eraOpts(g.era)}</select></label>
          ${g.kind === "link" ? `<label>주소 <input name="url" value="${h(g.url)}"></label>` : `<p class="muted small">HTML 게임 · <a href="${h(g.url)}" target="_blank">${h(g.url)}</a></p>`}
          <div class="row">
            <button class="btn small" type="submit">저장</button>
          </div>
        </form>
        <div class="row danger-row">
          <form method="post" action="/teacher/games/${h(g.id)}/pin"><button class="btn small ghost">${g.sort_order ? "추천 해제" : "★ 추천으로"}</button></form>
          <form method="post" action="/teacher/games/${h(g.id)}/delete" onsubmit="return confirm(${h(JSON.stringify(`『${g.title}』을(를) 삭제할까요? 되돌릴 수 없습니다.`))})"><button class="btn small danger">삭제</button></form>
        </div>
      </div>
    </details>`;
  }).join("\n  ");
  const c = `<div class="op-head"><b>OPERATOR MODE</b><span>선생님 관리 화면 · 게임 넣기와 진열 관리</span></div>
<div class="teacher-grid">
<section class="panel" id="uploadPanel">
  <span class="panel-tag">NEW GAME</span>
  <h1>게임 올리기</h1>
  <p class="muted small">올리면 바로 표지를 만들어 진열대에 올립니다. <a href="/guide" target="_blank" style="color:var(--cyan)">사용 안내 ↗</a></p>
  <form method="post" action="/teacher/upload" enctype="multipart/form-data" id="uploadForm">
    <label>게임 제목 <input name="title" id="fTitle" required placeholder="예) 임진왜란 거북선 슈팅"></label>
    <label>한 줄 설명 <input name="description" id="fDesc" placeholder="예) 한산도 대첩 지식을 묻는 퀴즈형 슈팅"></label>
    <label>선생님 이름 <input name="author" placeholder="예) 김역사"></label>
    <label>시대
      <select name="era" id="fEra">
        <option value="auto">자동 분류 (제목·설명 기준)</option>
        ${eraOptionsHtml("")}
      </select>
      <span class="hint" id="eraHint">제목을 입력하면 시대를 추천해 드려요.</span>
    </label>

    <div class="kind-tabs">
      <label><input type="radio" name="kind" value="link" checked> 웹 링크</label>
      <label><input type="radio" name="kind" value="html"> HTML 올리기</label>
    </div>
    <div class="kind-pane" data-kind="link">
      <label>게임 주소 <input name="url" id="fUrl" placeholder="https://..."></label>
    </div>
    <div class="kind-pane" data-kind="html" hidden>
      <label>HTML 또는 ZIP 파일 <input type="file" name="html_file" accept=".html,.htm,.zip"></label>
      <label>또는 코드 붙여넣기 <textarea name="html_text" rows="6" placeholder="<!doctype html> ..."></textarea></label>
    </div>
    <button class="btn" type="submit" id="submitBtn">▶ 올리기 → 표지 자동 생성</button>
  </form>
</section>

<section class="panel">
  <span class="panel-tag">GAME LIST</span>
  <h1>등록된 게임 <small>${games.length}개</small></h1>
  ${games.length ? "" : `<p class="muted">아직 없습니다. 왼쪽에서 첫 게임을 넣어 주세요.</p>`}
  <div class="manage-list">
  ${items}
  </div>
</section>
</div>`;
  const publicEras = ERAS.map(({ id, name, short, color, keywords }) => ({ id, name, short, color, keywords }));
  const scripts = `<script>window.ERAS = ${JSON.stringify(publicEras).replace(/</g, "\\u003c")};</script>
<script src="/static/app.js?v=${ASSET_V}"></script>`;
  return html(layout(env, { title: `선생님 메뉴 · ${site(env).name}`, teacher: true, content: c, scripts }));
}

function pageError(env, teacher, code, detail) {
  const c = `<div class="gameover">
  <div class="go">GAME OVER</div>
  <div class="code">ERROR ${code}</div>
  <p>${h(detail)}</p>
  <div class="cont blink">CONTINUE?</div>
  <a class="btn" href="javascript:history.back()">◀ 돌아가기</a> <a class="btn ghost" href="/">처음으로</a>
</div>`;
  return html(layout(env, { teacher, content: c }), code);
}

// ---------------- 업로드 ----------------
function safeUrl(u) {
  u = (u || "").trim();
  if (u && !/^https?:\/\//i.test(u)) u = "https://" + u;
  let p;
  try { p = new URL(u); } catch { throw new HttpError(400, "올바른 웹 주소(https://...)가 아닙니다."); }
  if (!["http:", "https:"].includes(p.protocol) || !p.host) throw new HttpError(400, "올바른 웹 주소(https://...)가 아닙니다.");
  return u;
}

const MIME = {
  html: "text/html; charset=utf-8", htm: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8", json: "application/json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif",
  webp: "image/webp", svg: "image/svg+xml", ico: "image/x-icon", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", m4a: "audio/mp4",
  mp4: "video/mp4", webm: "video/webm", woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf", txt: "text/plain; charset=utf-8", md: "text/plain; charset=utf-8",
  wasm: "application/wasm", xml: "application/xml", csv: "text/csv; charset=utf-8", glb: "model/gltf-binary", gltf: "model/gltf+json",
};
const mimeOf = name => MIME[(name.split(".").pop() || "").toLowerCase()] || "application/octet-stream";

// 최소 ZIP 해제기 (저장/deflate 방식 지원)
async function unzip(buf) {
  const u8 = new Uint8Array(buf);
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new HttpError(400, "zip 파일을 읽을 수 없습니다.");
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const out = [];
  const utf8 = new TextDecoder("utf-8"), cp949 = (() => { try { return new TextDecoder("euc-kr"); } catch { return utf8; } })();
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(off, true) !== 0x02014b50) break;
    const flags = dv.getUint16(off + 8, true);
    const method = dv.getUint16(off + 10, true);
    const csize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true), extraLen = dv.getUint16(off + 30, true), cmtLen = dv.getUint16(off + 32, true);
    const lho = dv.getUint32(off + 42, true);
    const nameBytes = u8.subarray(off + 46, off + 46 + nameLen);
    const name = (flags & 0x800) ? utf8.decode(nameBytes) : (() => { try { return new TextDecoder("utf-8", { fatal: true }).decode(nameBytes); } catch { return cp949.decode(nameBytes); } })();
    off += 46 + nameLen + extraLen + cmtLen;
    if (name.endsWith("/")) continue;
    const lNameLen = dv.getUint16(lho + 26, true), lExtraLen = dv.getUint16(lho + 28, true);
    const start = lho + 30 + lNameLen + lExtraLen;
    const raw = u8.slice(start, start + csize);
    let data;
    if (method === 0) data = raw;
    else if (method === 8) {
      const ds = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      data = new Uint8Array(await new Response(ds).arrayBuffer());
    } else continue;
    out.push({ name: name.replace(/\\/g, "/"), data });
  }
  return out;
}

async function saveHtmlGame(env, gid, file, pasted) {
  const prefix = `games/${gid}/`;
  if (file && typeof file === "object" && file.name) {
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) throw new HttpError(400, `파일이 너무 큽니다 (최대 ${MAX_UPLOAD_MB}MB).`);
    const lname = file.name.toLowerCase();
    const buf = await file.arrayBuffer();
    if (lname.endsWith(".zip")) {
      let members = (await unzip(buf)).filter(m => !m.name.includes("__MACOSX") && !m.name.split("/").includes(".."));
      const roots = new Set(members.map(m => m.name.split("/")[0]));
      if (roots.size === 1 && members.every(m => m.name.includes("/"))) {
        const strip = [...roots][0] + "/";
        members = members.map(m => ({ ...m, name: m.name.slice(strip.length) }));
      }
      members = members.filter(m => m.name && !m.name.startsWith("/"));
      const htmls = members.filter(m => /\.html?$/i.test(m.name));
      if (!htmls.length) throw new HttpError(400, "zip 안에 html 파일이 없습니다.");
      for (const m of members) {
        await env.BUCKET.put(prefix + m.name, m.data, { httpMetadata: { contentType: mimeOf(m.name) } });
      }
      if (!members.some(m => m.name === "index.html")) {
        const first = htmls.sort((a, b) => a.name.length - b.name.length)[0];
        if (first.name.includes("/")) {
          // 하위 폴더의 html이면 그쪽으로 이동시키는 index.html을 만든다 (상대 경로 유지)
          const target = first.name.split("/").map(encodeURIComponent).join("/");
          await env.BUCKET.put(prefix + "index.html", `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${target}"><script>location.replace(${JSON.stringify(target)})</script>`, { httpMetadata: { contentType: MIME.html } });
        } else {
          await env.BUCKET.put(prefix + "index.html", first.data, { httpMetadata: { contentType: MIME.html } });
        }
      }
    } else if (/\.html?$/.test(lname)) {
      await env.BUCKET.put(prefix + "index.html", buf, { httpMetadata: { contentType: MIME.html } });
    } else {
      throw new HttpError(400, "html 또는 zip 파일만 올릴 수 있습니다.");
    }
  } else if (pasted && pasted.trim()) {
    await env.BUCKET.put(prefix + "index.html", pasted, { httpMetadata: { contentType: MIME.html } });
  } else {
    throw new HttpError(400, "HTML 파일을 올리거나 코드를 붙여넣어 주세요.");
  }
}

async function deletePrefix(env, prefix) {
  let cursor;
  do {
    const l = await env.BUCKET.list({ prefix, cursor });
    if (l.objects.length) await env.BUCKET.delete(l.objects.map(o => o.key));
    cursor = l.truncated ? l.cursor : undefined;
  } while (cursor);
}

async function startJob(env, id) {
  await updateGame(env, id, { status: "processing", error: "" });
  await env.JOBS.send({ id, at: Date.now() });
}

// ---------------- 표지 만들기 (Browser Run) ----------------
const START_SCRIPT = `(()=>{const RE=/(게임\\s*시작|시작하기|시작|스타트|플레이|도전|입장|출발|start|play|begin|go!?|enter|continue|next)/i;
function vis(e){const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&r.bottom>0&&r.top<innerHeight}
function fire(e,x,y){const r=e.getBoundingClientRect();x=x??r.left+r.width/2;y=y??r.top+r.height/2;for(const t of ['pointerdown','mousedown','pointerup','mouseup','click']){const Ev=t.startsWith('pointer')&&window.PointerEvent?PointerEvent:MouseEvent;e.dispatchEvent(new Ev(t,{bubbles:true,cancelable:true,clientX:x,clientY:y,view:window}))}}
function keys(){for(const [k,c,n] of [['Enter','Enter',13],[' ','Space',32]]){const o={key:k,code:c,keyCode:n,which:n,bubbles:true};for(const t of [document.activeElement||document.body,document,window]){try{t.dispatchEvent(new KeyboardEvent('keydown',o));t.dispatchEvent(new KeyboardEvent('keyup',o))}catch(e){}}}}
function tryClick(){const els=[...document.querySelectorAll('button,[role=button],a,input[type=button],input[type=submit]')];
for(const e of els){const t=(e.innerText||e.value||e.getAttribute('aria-label')||'').trim();if(t&&t.length<40&&RE.test(t)&&vis(e)){fire(e);return true}}
const leaf=[...document.querySelectorAll('div,span,p,h1,h2,h3,h4,li,label,td')].filter(e=>e.children.length===0);
for(const e of leaf){const t=(e.innerText||'').trim();if(t&&t.length<30&&RE.test(t)&&vis(e)){fire(e);return true}}
const x=innerWidth/2,y=innerHeight/2;fire(document.elementFromPoint(x,y)||document.body,x,y);keys();return false}
(window.__CLICKS__||[]).forEach(t=>setTimeout(()=>{try{tryClick()}catch(e){}},t));})();`;

async function browserShot(env, body) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/browser-rendering/screenshot`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.CF_BROWSER_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const ct = r.headers.get("content-type") || "";
  if (!r.ok || !ct.startsWith("image/")) {
    const t = await r.text().catch(() => "");
    let msg = t.slice(0, 200);
    try { const j = JSON.parse(t); msg = (j.errors || []).map(e => e.message).join("; ") || msg; } catch {}
    throw new Error(`캡처 실패(${r.status}) ${msg}`);
  }
  return await r.arrayBuffer();
}

function frameRequest(url, clicks, wait, until = "networkidle2") {
  return {
    url,
    viewport: { width: 1200, height: 900, deviceScaleFactor: 1 }, // 카드와 같은 4:3
    gotoOptions: { waitUntil: until, timeout: 25000 },
    addScriptTag: clicks.length ? [{ content: `window.__CLICKS__=${JSON.stringify(clicks)};` + START_SCRIPT }] : [],
    waitForTimeout: wait,
    setExtraHTTPHeaders: { "Accept-Language": "ko-KR,ko;q=0.9" },
    screenshotOptions: { type: "jpeg", quality: 82 },
  };
}

async function checkEmbeddable(url) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (arcade-thumb)" }, redirect: "follow", signal: AbortSignal.timeout(10000) });
    const xfo = (r.headers.get("x-frame-options") || "").toLowerCase();
    const csp = (r.headers.get("content-security-policy") || "").toLowerCase();
    if (xfo.includes("deny") || xfo.includes("sameorigin")) return false;
    if (csp.includes("frame-ancestors")) {
      const fa = csp.split("frame-ancestors")[1].split(";")[0];
      if (!fa.includes("*")) return false;
    }
  } catch {}
  return true;
}

async function buildThumbnail(env, id) {
  const g = await getGame(env, id);
  if (!g) return;
  const base = selfUrl(env);
  const target = g.kind === "link" ? g.url : base + g.url;
  const fields = {};
  if (g.kind === "link") fields.embeddable = (await checkEmbeddable(g.url)) ? 1 : 0;
  // 1) 두 시점 캡처: 첫 화면(타이틀·시작 화면) / 시작 누른 직후 초반 화면
  //    표지는 첫 화면을 우선 쓰고, 첫 화면이 로딩·빈 화면일 때만 시작 직후 화면을 쓴다.
  const plans = [
    [[], 2500],
    [[2500], 5500],
  ];
  let frames = 0, err = "";
  for (let attempt = 0; attempt < 2 && frames === 0; attempt++) {
    const results = await Promise.allSettled(// 두 번째 시도는 네트워크가 계속 바쁜 게임(음악·실시간 통신)을 위해 load까지만 기다린다
      plans.map(([c, w]) => browserShot(env, frameRequest(target, c, w, attempt ? "load" : "networkidle2"))));
    for (let i = 0; i < results.length; i++) {
      if (results[i].status === "fulfilled") {
        await env.BUCKET.put(`frames/${id}/${frames}.jpg`, results[i].value, { httpMetadata: { contentType: "image/jpeg" } });
        frames++;
      } else err = String(results[i].reason?.message || results[i].reason).slice(0, 200);
    }
    if (!frames) await new Promise(r => setTimeout(r, 1500));
  }
  // 2) 표지 합성: 표지 페이지가 프레임 중 제일 게임 장면다운 것을 골라 그린다
  try {
    const cover = await browserShot(env, {
      url: `${base}/_cover/${id}?n=${frames}&t=${Date.now()}`,
      viewport: { width: COVER_W, height: COVER_H, deviceScaleFactor: 1 },
      gotoOptions: { waitUntil: "networkidle0", timeout: 30000 },
      waitForSelector: { selector: "#ready", timeout: 20000 },
      screenshotOptions: { type: "jpeg", quality: 86, clip: { x: 0, y: 0, width: COVER_W, height: COVER_H } },
    });
    await env.BUCKET.put(`thumbs/${id}.jpg`, cover, { httpMetadata: { contentType: "image/jpeg" } });
  } catch (e) {
    await deletePrefix(env, `frames/${id}/`);
    const latest = await getGame(env, id);
    if (!latest) return;
    fields.status = "failed";
    fields.error = `표지 합성 실패 - ${String(e.message || e)}`.slice(0, 300);
    fields.thumb_version = (latest.thumb_version || 0) + 1;
    return updateGame(env, id, fields);
  }
  await deletePrefix(env, `frames/${id}/`);
  const latest = await getGame(env, id);
  if (!latest) { await env.BUCKET.delete(`thumbs/${id}.jpg`); return; }
  if (latest.custom_thumb) return; // 그 사이 직접 올린 표지가 있으면 덮어쓰지 않음
  fields.status = "ready";
  fields.error = frames ? "" : ("게임 화면을 캡처하지 못해 기본 표지로 만들었습니다. " + err).trim().slice(0, 300);
  fields.thumb_version = (latest.thumb_version || 0) + 1;
  await updateGame(env, id, fields);
}

// 표지 템플릿 (Browser Run이 이 페이지를 찍는다) — 레트로 오락실 포스터
async function pageCover(req, env, id) {
  const g = await getGame(env, id);
  if (!g) throw new HttpError(404, "없음");
  const era = ERA_BY_ID[g.era] || ERA_BY_ID[DEFAULT_ERA];
  const n = Math.min(3, Number(new URL(req.url).searchParams.get("n") || 0));
  const t = Date.now();
  const frames = Array.from({ length: n }, (_, i) => `/_frame/${id}/${i}.jpg?t=${t}`);
  const title = g.title || "";
  const fs = title.length <= 9 ? 54 : title.length <= 14 ? 44 : title.length <= 20 ? 36 : 30;
  const c = era.color;
  return html(`<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri@latest/dist/galmuri.css">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${COVER_W}px; height: ${COVER_H}px; overflow: hidden; background: #07051a; font-family: "Galmuri11", "Noto Sans KR", monospace; -webkit-font-smoothing: none; }
.cover { position: relative; width: ${COVER_W}px; height: ${COVER_H}px; overflow: hidden;
  background:
    radial-gradient(1px 1px at 8% 20%, #fff9 50%, transparent 51%), radial-gradient(1px 1px at 92% 14%, #fff8 50%, transparent 51%),
    radial-gradient(2px 2px at 4% 70%, #fff6 50%, transparent 51%), radial-gradient(2px 2px at 96% 62%, #fff6 50%, transparent 51%),
    radial-gradient(ellipse at 50% 0%, ${c}88 0%, transparent 60%),
    linear-gradient(180deg, #120c34 0%, #07051a 70%); }
.floor { position: absolute; left: -30%; right: -30%; bottom: 0; height: 170px; opacity: .55;
  background: repeating-linear-gradient(90deg, transparent 0 58px, ${c} 58px 61px), repeating-linear-gradient(0deg, transparent 0 20px, ${c} 20px 23px), #0b0620;
  transform: perspective(180px) rotateX(58deg); transform-origin: bottom; }
.marquee { position: absolute; left: 36px; right: 36px; top: 22px; height: 64px; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(180deg, color-mix(in srgb, ${c} 70%, #fff) 0%, ${c} 50%, color-mix(in srgb, ${c} 55%, #000) 100%);
  box-shadow: 0 0 0 5px #000, 0 0 34px ${c}; }
.marquee::before, .marquee::after { content: ""; position: absolute; left: 10px; right: 10px; height: 6px;
  background: radial-gradient(circle, #ffe14d 0 2.5px, transparent 3.5px) 0 0/20px 6px repeat-x; filter: drop-shadow(0 0 4px #ffe14d); }
.marquee::before { top: 5px; } .marquee::after { bottom: 5px; }
.marquee b { font: 700 30px "Galmuri11", monospace; color: #fff; letter-spacing: .14em; text-shadow: 3px 3px 0 #0009; }
.screen { position: absolute; left: 96px; right: 96px; top: 112px; height: 392px; border-radius: 26px / 20px; overflow: hidden; background: #000;
  box-shadow: 0 0 0 8px #000, 0 0 0 18px #241d52, 0 0 0 22px #000, 0 0 60px ${c}66; }
.screen img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: none; filter: saturate(1.15) contrast(1.05); }
.fallback { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 26px;
  background: radial-gradient(ellipse at center, #1c1450, #07051a 75%); }
.inv { width: 4px; height: 4px; transform: scale(3.2); transform-origin: center; color: #3dff8f; box-shadow: 8px 0px 0 0, 32px 0px 0 0, 12px 4px 0 0, 28px 4px 0 0, 8px 8px 0 0, 12px 8px 0 0, 16px 8px 0 0, 20px 8px 0 0, 24px 8px 0 0, 28px 8px 0 0, 32px 8px 0 0, 4px 12px 0 0, 8px 12px 0 0, 16px 12px 0 0, 20px 12px 0 0, 24px 12px 0 0, 32px 12px 0 0, 36px 12px 0 0, 0px 16px 0 0, 4px 16px 0 0, 8px 16px 0 0, 12px 16px 0 0, 16px 16px 0 0, 20px 16px 0 0, 24px 16px 0 0, 28px 16px 0 0, 32px 16px 0 0, 36px 16px 0 0, 40px 16px 0 0, 0px 20px 0 0, 8px 20px 0 0, 12px 20px 0 0, 16px 20px 0 0, 20px 20px 0 0, 24px 20px 0 0, 28px 20px 0 0, 32px 20px 0 0, 40px 20px 0 0, 0px 24px 0 0, 8px 24px 0 0, 32px 24px 0 0, 40px 24px 0 0, 12px 28px 0 0, 16px 28px 0 0, 24px 28px 0 0, 28px 28px 0 0; filter: drop-shadow(0 0 3px #3dff8f); margin: 60px 0 40px -88px; }
.fallback .txt { font: 700 30px "Galmuri11", monospace; color: #ffe14d; letter-spacing: .3em; text-shadow: 3px 3px 0 #000; }
.scan { position: absolute; inset: 0; background: repeating-linear-gradient(0deg, rgba(0,0,0,.25) 0 2px, transparent 2px 4px); pointer-events: none; }
.glare { position: absolute; inset: 0; background: radial-gradient(ellipse at 30% 10%, #ffffff22, transparent 45%), radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.7) 100%); pointer-events: none; }
.bottom { position: absolute; left: 60px; right: 60px; top: 548px; bottom: 26px; display: flex; flex-direction: column; justify-content: center; }
.title { font: 700 ${fs}px/1.18 "Galmuri11", monospace; color: #fff; letter-spacing: .02em; word-break: keep-all;
  text-shadow: 4px 4px 0 ${c}, 8px 8px 0 #000; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.sub { margin-top: 14px; display: flex; align-items: center; gap: 14px; font-size: 19px; color: #2ae8ff; text-shadow: 2px 2px 0 #000; }
.sub .dot { color: #6c64a8; }
.sub .press { margin-left: auto; color: #ffe14d; font-weight: 700; letter-spacing: .12em; text-shadow: 2px 2px 0 #000, 0 0 12px #ffe14d; }
</style></head>
<body><div class="cover">
  <canvas id="full" width="${COVER_W}" height="${COVER_H}" style="position:absolute;inset:0;width:100%;height:100%;display:none;z-index:9"></canvas>
  <div class="floor"></div>
  <div class="marquee"><b>${h(era.name)}</b></div>
  <div class="screen">
    <img id="shot" alt="">
    <div class="fallback" id="fallback"><div class="inv"></div><div class="txt">HISTORY GAME</div></div>
    <div class="scan"></div><div class="glare"></div>
  </div>
  <div class="bottom">
    <div class="title">${h(title)}</div>
    <div class="sub"><span>${h(site(env).name)}</span>${g.author ? `<span class="dot">·</span><span>${h(g.author)} 선생님</span>` : ""}<span class="press">▶ PRESS START</span></div>
  </div>
</div>
<script>
const FRAMES = ${JSON.stringify(frames)};
function smartCrop(img,OW,OH){
  const W=img.naturalWidth,H=img.naturalHeight;
  const w=240,hh=Math.max(1,Math.round(240*H/W));
  const c=document.createElement('canvas');c.width=w;c.height=hh;const x=c.getContext('2d');x.drawImage(img,0,0,w,hh);
  const d=x.getImageData(0,0,w,hh).data;
  const R=[],G=[],B=[];
  for(let yy=0;yy<hh;yy++)for(let xx=0;xx<w;xx++){if(yy<3||yy>=hh-3||xx<3||xx>=w-3){const i=(yy*w+xx)*4;R.push(d[i]);G.push(d[i+1]);B.push(d[i+2]);}}
  const med=a=>{a.sort((p,q)=>p-q);return a[a.length>>1];};
  const br=med(R),bg=med(G),bb=med(B);
  const row=new Array(hh).fill(0),col=new Array(w).fill(0);
  for(let yy=0;yy<hh;yy++)for(let xx=0;xx<w;xx++){const i=(yy*w+xx)*4;
    if(Math.max(Math.abs(d[i]-br),Math.abs(d[i+1]-bg),Math.abs(d[i+2]-bb))>34){row[yy]++;col[xx]++;}}
  const rt=w*0.05,ct=hh*0.05;
  let t=row.findIndex(v=>v>rt),b=hh-1-[...row].reverse().findIndex(v=>v>rt);
  let l=col.findIndex(v=>v>ct),r=w-1-[...col].reverse().findIndex(v=>v>ct);
  let sx=0,sy=0,cw=W,ch=W*OH/OW;
  if(ch>H){ch=H;cw=H*OW/OH;}
  sx=(W-cw)/2;
  if(t>=0&&l>=0&&b>t&&r>l){
    const k=W/w,pad=W*0.03;
    const bx0=l*k,bx1=(r+1)*k,by0=t*k,by1=(b+1)*k,bw=bx1-bx0,bh=by1-by0;
    let nw=Math.max(bw+2*pad,(bh+2*pad)*OW/OH,W*0.55),nh=nw*OH/OW;
    if(nw>W){nw=W;nh=nw*OH/OW;} if(nh>H){nh=H;nw=nh*OW/OH;}
    cw=nw;ch=nh;
    sx=(bx0+bx1)/2-cw/2;
    sy=(bh+2*pad<=ch)?(by0+by1)/2-ch/2:by0-pad;
    sx=Math.max(0,Math.min(W-cw,sx));sy=Math.max(0,Math.min(H-ch,sy));
  }
  return [sx,sy,cw,ch];
}
function load(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src;});}
function score(img){
  const c=document.createElement('canvas');c.width=160;c.height=100;const x=c.getContext('2d');x.drawImage(img,0,0,160,100);
  const d=x.getImageData(0,0,160,100).data;const n=d.length/4;let sd=0;const colors=new Set();
  for(let ch=0;ch<3;ch++){let s=0,s2=0;for(let i=ch;i<d.length;i+=4){s+=d[i];s2+=d[i]*d[i];}const m=s/n;sd+=Math.sqrt(Math.max(0,s2/n-m*m));}
  for(let i=0;i<d.length;i+=4)colors.add((d[i]<<16)|(d[i+1]<<8)|d[i+2]);
  sd/=3; if(sd<6)return -1; return sd+Math.min(colors.size,4000)/40;
}
(async()=>{
  try{
    const imgs=await Promise.all(FRAMES.map(load));
    // 첫 화면(타이틀·시작 화면)을 우선한다. 단색·로딩 화면처럼 정보가 너무 적으면
    // (다음 화면 점수의 45% 미만) 시작 직후 화면으로 넘어간다.
    let scored=imgs.map((im,i)=>im?[score(im),i,im]:null).filter(s=>s&&s[0]>=0);
    if(scored.length){
      let pick=scored[0];
      for(let k=1;k<scored.length;k++){ if(pick[0] < scored[k][0]*0.45) pick=scored[k]; else break; }
      const src=FRAMES[pick[1]];
      // 게임 그림만 꽉 차게: 빈 여백을 잘라내고 4:3으로 맞춰 표지 전체에 그린다
      const im=pick[2];const cv=document.getElementById('full');
      const [sx,sy,cw,ch]=smartCrop(im,cv.width,cv.height);
      cv.getContext('2d').drawImage(im,sx,sy,cw,ch,0,0,cv.width,cv.height);cv.style.display='block';
    }
  }catch(e){}
  try{await document.fonts.ready;}catch(e){}
  await new Promise(r=>setTimeout(r,300));
  const m=document.createElement('i');m.id='ready';document.body.appendChild(m);
})();
</script>
</body></html>`, 200, { "cache-control": "no-store" });
}

// 직접 올린 표지를 960×720으로 맞추는 페이지
async function pageCrop(req, env, id) {
  const t = Date.now();
  return html(`<!doctype html><html><head><meta charset="utf-8"><style>*{margin:0}html,body{width:${COVER_W}px;height:${COVER_H}px;overflow:hidden;background:#000}
img{width:${COVER_W}px;height:${COVER_H}px;object-fit:cover;display:block}</style></head>
<body><img id="im" src="/_custom/${h(id)}?t=${t}" onload="document.body.insertAdjacentHTML('beforeend','<i id=ready></i>')" onerror="document.body.insertAdjacentHTML('beforeend','<i id=ready></i>')"></body></html>`, 200, { "cache-control": "no-store" });
}

// ---------------- 라우터 ----------------
async function serveObject(env, key, fallbackType, cache = "public, max-age=300") {
  const obj = await env.BUCKET.get(key);
  if (!obj) return null;
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  if (!headers.get("content-type")) headers.set("content-type", fallbackType || mimeOf(key));
  headers.set("cache-control", cache);
  headers.set("etag", obj.httpEtag);
  return new Response(obj.body, { headers });
}

async function handle(req, env, ctx) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  let m;

  if (method === "GET" || method === "HEAD") {
    if (path === "/") return pageIndex(req, env);
    if (path === "/guide") return pageGuide(req, env);
    if (path === "/static/style.css") return new Response(CSS, { headers: { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=3600" } });
    if (path === "/static/app.js") return new Response(APPJS, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=3600" } });
    if (path === "/static/motion.js") return new Response(MOTIONJS, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=3600" } });
    if (path === "/static/favicon.svg" || path === "/favicon.ico") return new Response(FAVICON, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" } });
    if (path === "/static/placeholder.svg") return new Response(PLACEHOLDER, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" } });
    if ((m = path.match(/^\/play\/([a-z0-9]+)$/))) return pagePlay(req, env, m[1]);
    if ((m = path.match(/^\/thumb\/([a-z0-9]+)\.jpg$/))) {
      return (await serveObject(env, `thumbs/${m[1]}.jpg`, "image/jpeg", "public, max-age=86400")) || redirect("/static/placeholder.svg", 302);
    }
    if ((m = path.match(/^\/games\/([a-z0-9]+)\/(.*)$/))) {
      let rel = decodeURIComponent(m[2] || "index.html");
      if (!rel || rel.endsWith("/")) rel += "index.html";
      const r = await serveObject(env, `games/${m[1]}/${rel}`, null, "public, max-age=300");
      if (r) return r;
      throw new HttpError(404, "파일을 찾을 수 없습니다.");
    }
    if ((m = path.match(/^\/games\/([a-z0-9]+)$/))) return redirect(`/games/${m[1]}/index.html`, 302);
    if ((m = path.match(/^\/_frame\/([a-z0-9]+)\/(\d)\.jpg$/))) {
      return (await serveObject(env, `frames/${m[1]}/${m[2]}.jpg`, "image/jpeg", "no-store")) || new Response("", { status: 404 });
    }
    if ((m = path.match(/^\/_custom\/([a-z0-9]+)$/))) {
      return (await serveObject(env, `custom/${m[1]}`, "image/jpeg", "no-store")) || new Response("", { status: 404 });
    }
    if ((m = path.match(/^\/_cover\/([a-z0-9]+)$/))) return pageCover(req, env, m[1]);
    if ((m = path.match(/^\/_crop\/([a-z0-9]+)$/))) return pageCrop(req, env, m[1]);
    if (path === "/api/games") return json(await listGames(env));
    if ((m = path.match(/^\/api\/games\/([a-z0-9]+)$/))) {
      const g = await getGame(env, m[1]);
      if (!g) throw new HttpError(404, "Not Found");
      return json(g);
    }
    if (path === "/api/eras") return json(ERAS.map(({ id, name, short, color, keywords }) => ({ id, name, short, color, keywords })));
    if (path === "/api/classify") {
      const [era, conf] = classify(url.searchParams.get("title") || "", url.searchParams.get("description") || "");
      return json({ era, confidence: conf, name: ERA_BY_ID[era].name });
    }
    if (path === "/teacher/login") return pageLogin(env, url.searchParams.get("next") || "/teacher");
    if (path === "/teacher/logout") return redirect("/", 303, { "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
    if (path === "/teacher") return pageTeacher(req, env);
  }

  if (method === "POST") {
    if (path === "/teacher/login") {
      const f = await req.formData();
      const next = String(f.get("next") || "/teacher");
      if (!env.TEACHER_PASSWORD) return pageLogin(env, next, "서버에 TEACHER_PASSWORD가 설정되지 않았습니다. 관리자에게 문의하세요.");
      if (String(f.get("password") || "").trim() !== env.TEACHER_PASSWORD) return pageLogin(env, next, "비밀번호가 맞지 않습니다.");
      return redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/teacher", 303, {
        "Set-Cookie": `${COOKIE}=${await makeToken(env)}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
      });
    }
    if (path === "/teacher/upload") {
      await requireTeacher(req, env);
      const f = await req.formData();
      const title = String(f.get("title") || "").trim();
      const description = String(f.get("description") || "").trim();
      const author = String(f.get("author") || "").trim();
      let era = String(f.get("era") || "auto");
      const kind = String(f.get("kind") || "link") === "html" ? "html" : "link";
      if (!title) throw new HttpError(400, "게임 제목을 입력해 주세요.");
      let eraAuto = 0;
      if (era === "auto" || !ERA_BY_ID[era]) { era = classify(title, description)[0]; eraAuto = 1; }
      const gid = newId();
      let target;
      if (kind === "link") target = safeUrl(String(f.get("url") || ""));
      else { await saveHtmlGame(env, gid, f.get("html_file"), String(f.get("html_text") || "")); target = `/games/${gid}/index.html`; }
      await insertGame(env, { id: gid, title, description, author, era, era_auto: eraAuto, kind, url: target, status: "processing" });
      await env.JOBS.send({ id: gid, at: Date.now() });
      return redirect(`/teacher?new=${gid}`);
    }
    if ((m = path.match(/^\/teacher\/games\/([a-z0-9]+)\/(edit|rebuild|thumb|delete|pin)$/))) {
      await requireTeacher(req, env);
      const [, id, action] = m;
      const g = await getGame(env, id);
      if (!g) { if (action === "delete") return redirect("/teacher"); throw new HttpError(404, "게임을 찾을 수 없습니다."); }
      if (action === "edit") {
        const f = await req.formData();
        const era = String(f.get("era") || "");
        const fields = {
          title: String(f.get("title") || "").trim() || g.title,
          description: String(f.get("description") || "").trim(),
          author: String(f.get("author") || "").trim(),
          era: ERA_BY_ID[era] ? era : g.era,
          era_auto: 0,
        };
        const u = String(f.get("url") || "").trim();
        if (g.kind === "link" && u) fields.url = safeUrl(u);
        await updateGame(env, id, fields);
        if (!g.custom_thumb) await startJob(env, id); // 제목/시대가 바뀌면 표지 글자도 다시 찍는다
      } else if (action === "rebuild") {
        await updateGame(env, id, { custom_thumb: 0 });
        await env.BUCKET.delete(`custom/${id}`);
        await startJob(env, id);
      } else if (action === "thumb") {
        const f = await req.formData();
        const img = f.get("image");
        if (!img || typeof img !== "object" || !String(img.type || "").startsWith("image/")) throw new HttpError(400, "이미지 파일이 아닙니다.");
        if (img.size > 15 * 1024 * 1024) throw new HttpError(400, "이미지가 너무 큽니다 (최대 15MB).");
        await env.BUCKET.put(`custom/${id}`, await img.arrayBuffer(), { httpMetadata: { contentType: img.type } });
        try {
          const shot = await browserShot(env, {
            url: `${selfUrl(env, req)}/_crop/${id}?t=${Date.now()}`,
            viewport: { width: COVER_W, height: COVER_H, deviceScaleFactor: 1 },
            gotoOptions: { waitUntil: "load", timeout: 20000 },
            waitForSelector: { selector: "#ready", timeout: 15000 },
            screenshotOptions: { type: "jpeg", quality: 88, clip: { x: 0, y: 0, width: COVER_W, height: COVER_H } },
          });
          await env.BUCKET.put(`thumbs/${id}.jpg`, shot, { httpMetadata: { contentType: "image/jpeg" } });
        } catch {
          // 맞춤 실패 시 원본 그대로 사용 (카드에서 object-fit으로 잘려 보임)
          const obj = await env.BUCKET.get(`custom/${id}`);
          await env.BUCKET.put(`thumbs/${id}.jpg`, obj.body, { httpMetadata: { contentType: img.type } });
        }
        await updateGame(env, id, { custom_thumb: 1, status: "ready", error: "", thumb_version: (g.thumb_version || 0) + 1 });
      } else if (action === "delete") {
        await env.DB.prepare("DELETE FROM games WHERE id = ?").bind(id).run();
        await deletePrefix(env, `games/${id}/`);
        await deletePrefix(env, `frames/${id}/`);
        await env.BUCKET.delete([`thumbs/${id}.jpg`, `custom/${id}`]);
      } else if (action === "pin") {
        await updateGame(env, id, { sort_order: g.sort_order ? 0 : 1 });
      }
      return redirect("/teacher");
    }
  }
  throw new HttpError(404, "페이지를 찾을 수 없습니다.");
}

export default {
  async fetch(req, env, ctx) {
    try {
      return await handle(req, env, ctx);
    } catch (e) {
      if (e instanceof HttpError) {
        if (e.status === 303) return redirect(e.headers.Location);
        const p = new URL(req.url).pathname;
        if (p.startsWith("/api/")) return json({ error: e.detail }, e.status);
        return pageError(env, await isTeacher(req, env).catch(() => false), e.status, e.detail);
      }
      console.error(e && e.stack || e);
      return pageError(env, false, 500, "서버 오류가 났습니다. 잠시 후 다시 시도해 주세요.");
    }
  },

  async queue(batch, env) {
    for (const msg of batch.messages) {
      const id = msg.body && msg.body.id;
      if (!id) { msg.ack(); continue; }
      try {
        await buildThumbnail(env, id);
      } catch (e) {
        console.error("thumb job failed", id, e && e.stack || e);
        try { await updateGame(env, id, { status: "failed", error: String(e.message || e).slice(0, 300) }); } catch {}
      }
      msg.ack();
    }
  },

  // 혹시 큐가 멈춰 '만드는 중'에 오래 머문 게임은 10분마다 다시 넣는다
  async scheduled(event, env) {
    const stale = await env.DB.prepare("SELECT id FROM games WHERE status = 'processing' AND updated_at < ?").bind(now() - 600).all();
    for (const r of stale.results || []) await startJob(env, r.id);
  },
};
