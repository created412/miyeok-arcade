// 미역 오락실 — Cloudflare Workers 버전
// D1(게임 목록) + R2(게임 파일·표지) + Queues(표지 생성 작업) + Browser Run(캡처)
// 빌드 시 __CSS__, __APPJS__, __FAVICON__, __PLACEHOLDER__ 자리에 정적 파일 내용이 들어간다.

const CSS = "@import url(\"https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap\");\n:root { --bg: #0b0d17; --panel: #151830; --panel2: #1c2040; --text: #eef0fa; --muted: #9aa0c3; --accent: #ffd54f; --accent2: #ff6ec7; --line: #2a2f55; }\n* { box-sizing: border-box; }\nhtml, body { margin: 0; background: var(--bg); color: var(--text); font-family: \"Noto Sans KR\", \"Pretendard\", \"Malgun Gothic\", system-ui, sans-serif; }\na { color: inherit; text-decoration: none; }\nimg { display: block; }\n.wrap { max-width: 1200px; margin: 0 auto; padding: 16px; }\n.top { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--line); background: rgba(11,13,23,.9); position: sticky; top: 0; z-index: 10; backdrop-filter: blur(8px); }\n.brand { display: flex; align-items: center; gap: 10px; }\n.brand-mark { font-size: 28px; }\n.brand-text { display: flex; flex-direction: column; line-height: 1.1; }\n.brand-text b { font-size: 18px; letter-spacing: .02em; white-space: nowrap; }\n.brand-text small { color: var(--muted); font-size: 12px; }\n.nav { display: flex; gap: 6px 14px; align-items: center; flex-wrap: wrap; font-size: 14px; }\n.nav a.pill { background: var(--accent); color: #1a1500; padding: 6px 12px; border-radius: 999px; font-weight: 700; }\n.muted { color: var(--muted); }\n.foot { text-align: center; color: var(--muted); font-size: 12px; padding: 32px 16px; }\n\n.hero { text-align: center; padding: 24px 0 8px; }\n.hero h1 { font-size: clamp(26px, 5vw, 44px); margin: 0 0 6px; }\n.neon { color: var(--accent); text-shadow: 0 0 18px rgba(255,213,79,.6); }\n.hero p { color: var(--muted); margin: 0 0 18px; }\n.era-chips { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }\n.chip { --c: var(--accent); border: 1px solid var(--line); background: var(--panel); color: var(--text); padding: 8px 14px; border-radius: 999px; cursor: pointer; font: inherit; font-size: 14px; display: flex; gap: 6px; align-items: center; }\n.chip span { background: var(--c); color: #fff; font-size: 11px; padding: 1px 7px; border-radius: 999px; }\n.chip.active { border-color: var(--c); box-shadow: 0 0 0 2px var(--c) inset; background: var(--panel2); }\n\n.era-section { margin-top: 30px; }\n.era-section h2 { display: flex; align-items: center; gap: 10px; font-size: 20px; margin: 0 0 12px; }\n.era-section h2 small { color: var(--muted); font-weight: 400; font-size: 13px; }\n.era-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--c); box-shadow: 0 0 12px var(--c); }\n.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }\n.card { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; transition: transform .15s, box-shadow .15s; display: flex; flex-direction: column; }\n.card:hover { transform: translateY(-4px); box-shadow: 0 14px 30px rgba(0,0,0,.5), 0 0 0 2px var(--c); }\n.cover { position: relative; aspect-ratio: 4/3; background: #0e1020; }\n.cover img { width: 100%; height: 100%; object-fit: cover; }\n.making { position: absolute; inset: 0; display: flex; gap: 10px; align-items: center; justify-content: center; background: rgba(11,13,23,.7); font-size: 14px; color: var(--accent); }\n.spin { width: 18px; height: 18px; border: 3px solid rgba(255,213,79,.3); border-top-color: var(--accent); border-radius: 50%; animation: spin 1s linear infinite; }\n@keyframes spin { to { transform: rotate(360deg); } }\n.pin-badge { position: absolute; top: 10px; right: 10px; background: var(--accent); color: #1a1500; font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 999px; }\n.meta { padding: 12px 14px 14px; }\n.meta h3 { margin: 0 0 4px; font-size: 16px; }\n.meta p { margin: 0 0 6px; font-size: 13px; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }\n.sub { display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); }\n.empty { text-align: center; padding: 60px 0; color: var(--muted); }\n\n.btn { display: inline-block; background: var(--accent); color: #1a1500; border: 0; border-radius: 10px; padding: 11px 18px; font: inherit; font-weight: 700; cursor: pointer; }\n.btn:hover { filter: brightness(1.08); }\n.btn.ghost { background: transparent; color: var(--text); border: 1px solid var(--line); }\n.btn.small { padding: 7px 12px; font-size: 13px; }\n.btn.big { padding: 16px 28px; font-size: 18px; }\n.btn.danger { background: #e53935; color: #fff; }\n.btn:disabled { opacity: .6; cursor: wait; }\n\n.panel { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 22px; }\n.panel.narrow { max-width: 440px; margin: 40px auto; }\n.panel h1 { margin: 0 0 6px; font-size: 22px; }\nlabel { display: block; margin: 12px 0 0; font-size: 14px; color: var(--muted); }\ninput[type=text], input[type=password], input[type=url], input:not([type]), select, textarea { width: 100%; margin-top: 5px; background: var(--bg); border: 1px solid var(--line); color: var(--text); padding: 10px 12px; border-radius: 10px; font: inherit; }\ninput[type=file] { margin-top: 5px; color: var(--muted); }\ntextarea { font-family: ui-monospace, monospace; font-size: 12px; }\nform .btn { margin-top: 16px; }\n.err { color: #ff8a80; }\n.hint { display: block; margin-top: 6px; font-size: 12px; }\n.kind-tabs { display: flex; gap: 18px; margin-top: 16px; }\n.kind-tabs label { display: flex; gap: 6px; align-items: center; margin: 0; color: var(--text); cursor: pointer; }\n\n.teacher-grid { display: grid; grid-template-columns: minmax(300px, 420px) 1fr; gap: 18px; align-items: start; }\n@media (max-width: 860px) { .teacher-grid { grid-template-columns: 1fr; } }\n.manage-list { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; }\n.manage-item { border: 1px solid var(--line); border-radius: 12px; background: var(--bg); }\n.manage-item.fresh { border-color: var(--accent); }\n.manage-item summary { display: flex; gap: 12px; align-items: center; padding: 10px; cursor: pointer; list-style: none; }\n.manage-item summary::-webkit-details-marker { display: none; }\n.mini { width: 88px; aspect-ratio: 4/3; object-fit: cover; border-radius: 8px; background: #000; }\n.mi-text { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 13px; }\n.mi-text b { font-size: 15px; width: 100%; }\n.era-badge { background: var(--c); color: #fff; font-size: 11px; padding: 2px 8px; border-radius: 999px; font-weight: 700; }\n.tag { background: var(--panel2); color: var(--muted); font-size: 11px; padding: 2px 7px; border-radius: 999px; }\n.tag.gold { background: var(--accent); color: #1a1500; }\n.status { font-size: 11px; padding: 2px 8px; border-radius: 999px; background: #223; }\n.status.s-ready { color: #69f0ae; } .status.s-processing { color: var(--accent); } .status.s-failed { color: #ff8a80; }\n.err-inline { width: 100%; color: #ff8a80; font-size: 11px; }\n.mi-body { padding: 0 12px 14px; display: grid; grid-template-columns: 220px 1fr; gap: 16px; }\n@media (max-width: 640px) { .mi-body { grid-template-columns: 1fr; } }\n.mi-preview img { width: 100%; border-radius: 10px; }\n.row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; align-items: center; }\n.row form { margin: 0; } .row .btn { margin-top: 0; }\n.mi-edit label { margin-top: 8px; }\n.danger-row { grid-column: 1 / -1; justify-content: flex-end; border-top: 1px dashed var(--line); padding-top: 10px; }\n.small { font-size: 12px; }\n\n.play-page .wrap { max-width: 1400px; }\n.play-bar { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; }\n.play-bar h1 { font-size: 18px; margin: 0; }\n.play-bar .back { color: var(--muted); }\n.spacer { flex: 1; }\n.stage { background: #000; border-radius: 14px; overflow: hidden; border: 2px solid var(--c); box-shadow: 0 0 30px color-mix(in srgb, var(--c) 40%, transparent); height: calc(100vh - 150px); min-height: 420px; }\n.stage iframe { width: 100%; height: 100%; border: 0; display: block; }\n.stage:fullscreen { border: 0; border-radius: 0; height: 100vh; }\n.desc { color: var(--muted); font-size: 14px; }\n.blocked { text-align: center; padding: 30px; }\n.blocked img { max-width: 480px; width: 100%; margin: 0 auto 16px; border-radius: 14px; }\n\n.guide { max-width: 820px; margin: 0 auto; background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 28px 32px; line-height: 1.7; }\n.guide-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; }\n.guide h1 { font-size: 24px; margin: 0; } .guide h2 { font-size: 18px; margin: 26px 0 8px; color: var(--accent); }\n.guide .lead { color: var(--muted); }\n.tbl { width: 100%; border-collapse: collapse; font-size: 14px; }\n.tbl th, .tbl td { border: 1px solid var(--line); padding: 8px 10px; text-align: left; vertical-align: top; }\n.tbl th { background: var(--panel2); }\n.tip { background: var(--panel2); border-left: 4px solid var(--accent); padding: 10px 14px; border-radius: 8px; font-size: 14px; margin-top: 10px; }\ncode { background: var(--bg); padding: 1px 6px; border-radius: 5px; font-size: 13px; }\n@media print {\n  body { background: #fff; color: #000; } .top, .foot, .no-print { display: none !important; }\n  .guide { border: 0; background: #fff; padding: 0; max-width: none; } .guide h2 { color: #000; }\n  .tbl th { background: #eee; } .tip { background: #f5f5f5; border-color: #000; } code { background: #eee; }\n}\n@media (max-width: 600px) {\n  .top { padding: 10px 12px; }\n  .brand-text small { display: none; }\n  .brand-text b { font-size: 16px; }\n  .nav { font-size: 13px; gap: 4px 10px; justify-content: flex-end; }\n  .nav a.pill { padding: 5px 10px; }\n  .grid { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 10px; }\n  .meta { padding: 8px 10px 10px; } .meta h3 { font-size: 14px; }\n}\n";
const APPJS = "// ---- 메인: 시대 칩 필터 ----\nconst chips = document.getElementById('eraChips');\nif (chips) {\n  chips.addEventListener('click', e => {\n    const b = e.target.closest('.chip'); if (!b) return;\n    chips.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === b));\n    const era = b.dataset.era;\n    document.querySelectorAll('.era-section').forEach(s => s.hidden = era && s.dataset.era !== era);\n    history.replaceState(null, '', era ? '?era=' + era : '/');\n  });\n  const q = new URLSearchParams(location.search).get('era');\n  if (q) chips.querySelector(`[data-era=\"${q}\"]`)?.click();\n}\n\n// ---- 표지 생성 중인 카드 폴링 ----\nfunction pollProcessing() {\n  const items = [...document.querySelectorAll('[data-status=\"processing\"]')];\n  if (!items.length) return;\n  items.forEach(async el => {\n    try {\n      const g = await (await fetch('/api/games/' + el.dataset.id)).json();\n      if (g.status === 'processing') return;\n      el.dataset.status = g.status;\n      el.classList.remove('processing');\n      el.querySelectorAll('img').forEach(img => img.src = `/thumb/${g.id}.jpg?v=${g.thumb_version}&t=${Date.now()}`);\n      el.querySelector('.making')?.remove();\n      const st = el.querySelector('.status');\n      if (st) { st.className = 'status s-' + g.status; st.textContent = g.status === 'ready' ? '준비됨' : '표지 실패'; }\n      if (g.error && el.querySelector('.mi-text') && !el.querySelector('.err-inline')) {\n        const s = document.createElement('small'); s.className = 'err-inline'; s.textContent = g.error; el.querySelector('.mi-text').append(s);\n      }\n    } catch {}\n  });\n  setTimeout(pollProcessing, 3000);\n}\npollProcessing();\n\n// ---- 업로드 폼: 시대 자동 추천, 링크/HTML 전환 ----\nconst form = document.getElementById('uploadForm');\nif (form && window.ERAS) {\n  const norm = s => (s || '').replace(/\\s+/g, '').toLowerCase();\n  const title = document.getElementById('fTitle'), desc = document.getElementById('fDesc');\n  const sel = document.getElementById('fEra'), hint = document.getElementById('eraHint');\n  function suggest() {\n    const t = norm(title.value), d = norm(desc.value);\n    let best = null, bestScore = 0, total = 0;\n    for (const e of ERAS) {\n      if (e.id === 'general') continue;\n      let s = 0;\n      for (const kw of e.keywords) { const k = norm(kw); if (t.includes(k)) s += 3 + k.length * .2; if (d.includes(k)) s += 1 + k.length * .1; }\n      total += s; if (s > bestScore) { bestScore = s; best = e; }\n    }\n    if (!best) { hint.textContent = '제목에 시대·인물 이름을 넣으면 시대를 추천해 드려요.'; hint.style.color = ''; return; }\n    const conf = Math.round(bestScore / total * 100);\n    hint.innerHTML = `추천 시대: <b style=\"color:${best.color}\">${best.name}</b> (신뢰도 ${conf}%) — 다르면 직접 골라 주세요.`;\n    if (sel.value === 'auto') sel.dataset.suggested = best.id;\n  }\n  title.addEventListener('input', suggest); desc.addEventListener('input', suggest);\n\n  form.querySelectorAll('input[name=kind]').forEach(r => r.addEventListener('change', () => {\n    form.querySelectorAll('.kind-pane').forEach(p => p.hidden = p.dataset.kind !== r.value);\n    document.getElementById('fUrl').required = r.value === 'link';\n  }));\n  document.getElementById('fUrl').required = true;\n  form.addEventListener('submit', () => {\n    const b = document.getElementById('submitBtn'); b.disabled = true; b.textContent = '올리는 중…';\n  });\n}\n\n// 방금 올린 항목 펼치기\ndocument.querySelector('.manage-item.fresh')?.setAttribute('open', '');\n";
const FAVICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\"><rect width=\"64\" height=\"64\" rx=\"14\" fill=\"#151830\"/><text x=\"32\" y=\"46\" font-size=\"38\" text-anchor=\"middle\">🕹️</text></svg>\n";
const PLACEHOLDER = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 960 720\"><rect width=\"960\" height=\"720\" fill=\"#151830\"/><text x=\"480\" y=\"390\" font-size=\"120\" text-anchor=\"middle\">🕹️</text></svg>\n";

const COOKIE = "teacher_session";
const MAX_AGE = 60 * 60 * 24 * 14; // 2주
const MAX_UPLOAD_MB = 30;
const COVER_W = 960, COVER_H = 720;

// ---------------- 시대 ----------------
const ERAS = [
  { id: "prehistory", name: "선사·고조선", short: "선사", color: "#8d6e63",
    keywords: ["선사", "구석기", "신석기", "청동기", "철기", "고조선", "단군", "위만", "8조법", "빗살무늬", "주먹도끼", "고인돌", "부여", "옥저", "동예", "삼한"] },
  { id: "three-kingdoms", name: "삼국·가야", short: "삼국", color: "#c62828",
    keywords: ["삼국", "고구려", "백제", "신라", "가야", "광개토", "장수왕", "근초고", "무령왕", "진흥왕", "김유신", "계백", "을지문덕", "살수", "안시성", "연개소문", "화랑", "골품", "첨성대", "금관가야", "대가야", "삼국통일"] },
  { id: "north-south", name: "남북국 시대", short: "남북국", color: "#ad1457",
    keywords: ["남북국", "통일신라", "발해", "대조영", "장보고", "원효", "의상", "신문왕", "불국사", "석굴암", "해동성국", "청해진", "최치원", "호족", "후삼국", "견훤", "궁예", "삼한일통"] },
  { id: "goryeo", name: "고려", short: "고려", color: "#2e7d32",
    keywords: ["고려", "왕건", "광종", "노비안검", "성종", "서희", "강감찬", "귀주", "윤관", "별무반", "묘청", "무신", "정중부", "최충헌", "몽골", "삼별초", "공민왕", "신돈", "팔만대장경", "직지", "고려청자", "벽란도", "과거제", "최영", "위화도"] },
  { id: "joseon-early", name: "조선 전기", short: "조선전기", color: "#1565c0",
    keywords: ["조선 전기", "조선전기", "태조", "이성계", "정도전", "태종", "세종", "훈민정음", "한글", "집현전", "장영실", "측우기", "세조", "성종", "경국대전", "사림", "사화", "연산군", "중종", "조광조", "임진왜란", "이순신", "거북선", "한산도", "명량", "권율", "행주", "곽재우", "의병", "선조", "붕당", "향약", "서원", "이황", "이이"] },
  { id: "joseon-late", name: "조선 후기", short: "조선후기", color: "#6a1b9a",
    keywords: ["조선 후기", "조선후기", "광해군", "인조", "병자호란", "정묘호란", "효종", "북벌", "숙종", "환국", "영조", "정조", "탕평", "규장각", "수원 화성", "화성", "실학", "정약용", "박지원", "박제가", "유형원", "이익", "대동법", "균역법", "모내기", "세도정치", "홍경래", "임술", "동학", "최제우", "김홍도", "신윤복", "판소리", "진경산수", "정선", "한글소설", "상평통보", "공명첩"] },
  { id: "modern-open", name: "개항기·대한제국", short: "개항기", color: "#ef6c00",
    keywords: ["개항", "흥선대원군", "대원군", "병인양요", "신미양요", "척화비", "강화도조약", "운요호", "개화", "임오군란", "갑신정변", "김옥균", "동학농민", "전봉준", "갑오개혁", "청일전쟁", "을미사변", "아관파천", "독립협회", "독립신문", "서재필", "대한제국", "광무개혁", "고종", "러일전쟁", "을사늑약", "을사조약", "헤이그", "의병", "안중근", "신민회", "국채보상", "애국계몽"] },
  { id: "colonial", name: "일제강점기", short: "일제강점기", color: "#37474f",
    keywords: ["일제", "일제강점기", "식민", "국권", "무단통치", "헌병", "토지조사", "3·1", "3.1", "삼일운동", "유관순", "임시정부", "김구", "독립군", "봉오동", "홍범도", "청산리", "김좌진", "의열단", "김원봉", "윤봉길", "이봉창", "신간회", "광주학생", "물산장려", "민족말살", "창씨개명", "징용", "위안부", "한국광복군", "조선어학회", "안창호", "이회영", "신채호"] },
  { id: "contemporary", name: "현대", short: "현대", color: "#00838f",
    keywords: ["광복", "해방", "8·15", "미군정", "신탁통치", "대한민국 정부", "제헌", "이승만", "6·25", "6.25", "한국전쟁", "인천상륙", "휴전", "4·19", "4.19", "5·16", "5.16", "박정희", "유신", "새마을", "경제개발", "5·18", "5.18", "광주", "전두환", "6월 민주항쟁", "6·29", "민주화", "노태우", "김영삼", "김대중", "IMF", "남북", "통일", "정상회담", "현대사", "산업화", "올림픽"] },
  { id: "world-ancient", name: "세계 고대", short: "세계고대", color: "#8c6d1f",
    keywords: ["고대 문명", "메소포타미아", "수메르", "함무라비", "쐐기", "이집트", "피라미드", "파라오", "인더스", "황하", "상나라", "주나라", "춘추", "전국시대", "제자백가", "공자", "진시황", "진나라", "한나라", "한 무제", "페르시아", "그리스", "아테네", "스파르타", "폴리스", "알렉산드로스", "헬레니즘", "로마", "카이사르", "포에니", "아우구스투스", "마우리아", "아소카", "쿠샨", "굽타", "불교 성립", "고대 올림픽"] },
  { id: "world-medieval", name: "세계 중세", short: "세계중세", color: "#4527a0",
    keywords: ["중세", "위진남북조", "수나라", "당나라", "송나라", "원나라", "명나라", "몽골제국", "칭기즈", "쿠빌라이", "이슬람", "무함마드", "칼리프", "아바스", "우마이야", "비잔티움", "비잔틴", "프랑크", "카롤루스", "봉건", "장원제", "십자군", "교황", "카노사", "흑사병", "백년 전쟁", "마그나 카르타", "바이킹", "노르만", "가마쿠라", "사무라이", "정화의 원정", "실크로드"] },
  { id: "world-modern", name: "세계 근대", short: "세계근대", color: "#283593",
    keywords: ["르네상스", "종교개혁", "루터", "대항해", "콜럼버스", "마젤란", "신항로", "절대왕정", "루이 14세", "명예혁명", "청교도 혁명", "계몽사상", "미국 독립", "프랑스 혁명", "나폴레옹", "빈 체제", "산업혁명", "자유주의", "민족주의", "이탈리아 통일", "독일 통일", "비스마르크", "남북 전쟁", "링컨", "제국주의", "청나라", "아편전쟁", "태평천국", "양무운동", "변법", "의화단", "신해혁명", "쑨원", "메이지", "에도 막부", "무굴", "오스만", "사파비", "노예무역"] },
  { id: "world-contemporary", name: "세계 현대", short: "세계현대", color: "#00695c",
    keywords: ["세계대전", "1차 대전", "2차 대전", "러시아 혁명", "레닌", "스탈린", "대공황", "뉴딜", "파시즘", "무솔리니", "히틀러", "나치", "홀로코스트", "태평양 전쟁", "냉전", "베를린 장벽", "쿠바 미사일", "베트남 전쟁", "마오쩌둥", "문화대혁명", "중화인민공화국", "간디", "유럽연합", "소련 해체", "탈냉전", "세계화", "국제연합", "9·11"] },
  { id: "general", name: "통합·기타", short: "통합", color: "#546e7a",
    keywords: ["통사", "통합", "전체", "퀴즈", "연표", "종합", "총정리", "복습", "세계사"] },
];
const ERA_BY_ID = Object.fromEntries(ERAS.map(e => [e.id, e]));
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

// ---------------- 레이아웃 ----------------
function layout(env, { title, teacher, content, scripts = "", bodyClass = "" }) {
  const s = site(env);
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(title || s.name)}</title>
<link rel="icon" href="/static/favicon.svg">
<link rel="stylesheet" href="/static/style.css?v=2">
</head>
<body class="${h(bodyClass)}">
<header class="top">
  <a class="brand" href="/">
    <span class="brand-mark">🕹️</span>
    <span class="brand-text"><b>${h(s.name)}</b><small>${h(s.subtitle)}${s.school ? " · " + h(s.school) : ""}</small></span>
  </a>
  <nav class="nav">
    <a href="/">게임 고르기</a>
    <a href="/guide">사용 안내</a>
    ${teacher
      ? `<a href="/teacher" class="pill">선생님 메뉴</a>\n      <a href="/teacher/logout" class="muted">로그아웃</a>`
      : `<a href="/teacher/login" class="pill">선생님 로그인</a>`}
  </nav>
</header>
<main class="wrap">${content}</main>
<footer class="foot">${h(s.name)} · 미디어와 역사수업 실천모임 선생님들이 올린 역사 게임을 시대별로 모아둔 공간입니다.</footer>
${scripts}
</body>
</html>`;
}

// ---------------- 페이지 ----------------
async function pageIndex(req, env) {
  const teacher = await isTeacher(req, env);
  const games = await listGames(env);
  const byEra = {};
  for (const g of games) (byEra[g.era] ||= []).push(g);
  const sections = ERAS.filter(e => byEra[e.id]?.length).map(e => [e, byEra[e.id]]);
  let c = `<section class="hero">
  <h1>시대를 골라 <span class="neon">바로 플레이</span></h1>
  <p>선사시대부터 현대까지, 선생님들이 만든 역사 게임 ${games.length}개가 기다리고 있어요.</p>
  <div class="era-chips" id="eraChips">
    <button class="chip active" data-era="">전체</button>
    ${sections.map(([e, gs]) => `<button class="chip" data-era="${e.id}" style="--c: ${e.color}">${h(e.name)} <span>${gs.length}</span></button>`).join("\n    ")}
  </div>
</section>`;
  if (!sections.length) {
    c += `<div class="empty">
  <p>아직 등록된 게임이 없어요.</p>
  ${teacher ? `<a class="btn" href="/teacher">첫 게임 올리기</a>` : `<a class="btn ghost" href="/teacher/login">선생님 로그인</a>`}
</div>`;
  }
  for (const [e, gs] of sections) {
    c += `<section class="era-section" data-era="${e.id}" style="--c: ${e.color}">
  <h2><span class="era-dot"></span>${h(e.name)} <small>${gs.length}개</small></h2>
  <div class="grid">
    ${gs.map(g => `<a class="card ${h(g.status)}" href="/play/${h(g.id)}" data-id="${h(g.id)}" data-status="${h(g.status)}">
      <div class="cover">
        <img src="/thumb/${h(g.id)}.jpg?v=${g.thumb_version}" alt="${h(g.title)}" loading="lazy">
        ${g.status === "processing" ? `<div class="making"><span class="spin"></span>표지 만드는 중…</div>` : ""}
        ${g.sort_order ? `<span class="pin-badge">추천</span>` : ""}
      </div>
      <div class="meta">
        <h3>${h(g.title)}</h3>
        ${g.description ? `<p>${h(g.description)}</p>` : ""}
        <div class="sub">
          ${g.author ? `<span>${h(g.author)} 선생님</span>` : ""}
          <span class="plays">▶ ${g.plays}회</span>
        </div>
      </div>
    </a>`).join("\n    ")}
  </div>
</section>`;
  }
  return html(layout(env, { teacher, content: c, scripts: `<script src="/static/app.js?v=2"></script>` }));
}

async function pagePlay(req, env, id) {
  const g = await getGame(env, id);
  if (!g) throw new HttpError(404, "게임을 찾을 수 없습니다.");
  await env.DB.prepare("UPDATE games SET plays = plays + 1 WHERE id = ?").bind(id).run();
  const teacher = await isTeacher(req, env);
  const era = ERA_BY_ID[g.era] || ERA_BY_ID[DEFAULT_ERA];
  let c = `<div class="play-bar" style="--c: ${era.color}">
  <a href="/" class="back">← 목록</a>
  <span class="era-badge">${h(era.name)}</span>
  <h1>${h(g.title)}</h1>
  ${g.author ? `<span class="muted">${h(g.author)} 선생님</span>` : ""}
  <span class="spacer"></span>
  ${g.kind === "link" ? `<a class="btn small ghost" href="${h(g.url)}" target="_blank" rel="noopener">새 창에서 열기 ↗</a>` : ""}
  <button class="btn small" id="fullBtn">전체화면</button>
</div>`;
  if (g.kind === "link" && !g.embeddable) {
    c += `<div class="blocked">
  <img src="/thumb/${h(g.id)}.jpg?v=${g.thumb_version}" alt="">
  <p>이 게임은 외부 사이트 정책상 여기에 바로 띄울 수 없어요. 새 창에서 열어주세요.</p>
  <a class="btn big" href="${h(g.url)}" target="_blank" rel="noopener">▶ 새 창에서 플레이</a>
</div>`;
  } else {
    c += `<div class="stage" id="stage">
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
    <button class="btn small ghost no-print" onclick="window.print()">🖨 인쇄</button>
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
  return html(layout(env, { title: `선생님용 사용 안내 · ${name}`, teacher, content: c, bodyClass: "guide-page" }));
}

function pageLogin(env, next, error = "") {
  const c = `<div class="panel narrow">
  <h1>선생님 로그인</h1>
  <p class="muted">게임을 올리고 관리하려면 교사용 비밀번호가 필요해요.</p>
  ${error ? `<p class="err">${h(error)}</p>` : ""}
  <form method="post" action="/teacher/login">
    <input type="hidden" name="next" value="${h(next)}">
    <label>비밀번호 <input type="password" name="password" autofocus required></label>
    <button class="btn" type="submit">들어가기</button>
  </form>
</div>`;
  return html(layout(env, { teacher: false, content: c }), error ? 401 : 200);
}

async function pageTeacher(req, env) {
  await requireTeacher(req, env);
  const games = await listGames(env);
  const fresh = new URL(req.url).searchParams.get("new");
  const eraOpts = sel => ERAS.map(e => `<option value="${e.id}" ${e.id === sel ? "selected" : ""}>${h(e.name)}</option>`).join("");
  const items = games.map(g => {
    const era = ERA_BY_ID[g.era] || ERA_BY_ID[DEFAULT_ERA];
    const st = g.status === "processing" ? "표지 만드는 중" : g.status === "failed" ? "표지 실패" : "준비됨";
    return `<details class="manage-item ${fresh === g.id ? "fresh" : ""}" data-id="${h(g.id)}" data-status="${h(g.status)}" style="--c: ${era.color}">
      <summary>
        <img class="mini" src="/thumb/${h(g.id)}.jpg?v=${g.thumb_version}" alt="">
        <div class="mi-text">
          <b>${h(g.title)}</b>
          <span class="era-badge">${h(era.name)}</span>${g.era_auto ? `<span class="tag">자동</span>` : ""}
          ${g.sort_order ? `<span class="tag gold">추천</span>` : ""}
          <span class="status s-${h(g.status)}">${st}</span>
          ${g.error ? `<small class="err-inline">${h(g.error)}</small>` : ""}
        </div>
      </summary>
      <div class="mi-body">
        <div class="mi-preview">
          <img src="/thumb/${h(g.id)}.jpg?v=${g.thumb_version}" alt="">
          <div class="row">
            <a class="btn small ghost" href="/play/${h(g.id)}" target="_blank">플레이 ↗</a>
            <form method="post" action="/teacher/games/${h(g.id)}/rebuild"><button class="btn small">표지 다시 만들기</button></form>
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
          <form method="post" action="/teacher/games/${h(g.id)}/pin"><button class="btn small ghost">${g.sort_order ? "추천 해제" : "추천으로"}</button></form>
          <form method="post" action="/teacher/games/${h(g.id)}/delete" onsubmit="return confirm(${h(JSON.stringify(`『${g.title}』을(를) 삭제할까요? 되돌릴 수 없습니다.`))})"><button class="btn small danger">삭제</button></form>
        </div>
      </div>
    </details>`;
  }).join("\n  ");
  const c = `<div class="teacher-grid">
<section class="panel" id="uploadPanel">
  <h1>게임 올리기</h1>
  <p class="muted">올리면 바로 표지를 만들어 진열대에 올립니다. <a href="/guide" target="_blank">사용 안내 ↗</a></p>
  <form method="post" action="/teacher/upload" enctype="multipart/form-data" id="uploadForm">
    <label>게임 제목 <input name="title" id="fTitle" required placeholder="예) 임진왜란 거북선 슈팅"></label>
    <label>한 줄 설명 <input name="description" id="fDesc" placeholder="예) 한산도 대첩 지식을 묻는 퀴즈형 슈팅"></label>
    <label>선생님 이름 <input name="author" placeholder="예) 김역사"></label>
    <label>시대
      <select name="era" id="fEra">
        <option value="auto">자동 분류 (제목·설명 기준)</option>
        ${ERAS.map(e => `<option value="${e.id}">${h(e.name)}</option>`).join("")}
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
    <button class="btn" type="submit" id="submitBtn">올리기 → 표지 자동 생성</button>
  </form>
</section>

<section class="panel">
  <h1>등록된 게임 <small class="muted">${games.length}개</small></h1>
  ${games.length ? "" : `<p class="muted">아직 없습니다.</p>`}
  <div class="manage-list">
  ${items}
  </div>
</section>
</div>`;
  const publicEras = ERAS.map(({ id, name, short, color, keywords }) => ({ id, name, short, color, keywords }));
  const scripts = `<script>window.ERAS = ${JSON.stringify(publicEras).replace(/</g, "\\u003c")};</script>
<script src="/static/app.js?v=2"></script>`;
  return html(layout(env, { title: `선생님 메뉴 · ${site(env).name}`, teacher: true, content: c, scripts }));
}

function pageError(env, teacher, code, detail) {
  const c = `<div class="panel narrow">
  <h1>${code}</h1>
  <p>${h(detail)}</p>
  <a class="btn ghost" href="javascript:history.back()">← 돌아가기</a>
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

function frameRequest(url, clicks, wait) {
  return {
    url,
    viewport: { width: 1280, height: 800, deviceScaleFactor: 1 },
    gotoOptions: { waitUntil: "networkidle2", timeout: 25000 },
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
    const results = await Promise.allSettled(plans.map(([c, w]) => browserShot(env, frameRequest(target, c, w))));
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

// 표지 템플릿 (Browser Run이 이 페이지를 찍는다)
async function pageCover(req, env, id) {
  const g = await getGame(env, id);
  if (!g) throw new HttpError(404, "없음");
  const era = ERA_BY_ID[g.era] || ERA_BY_ID[DEFAULT_ERA];
  const n = Math.min(3, Number(new URL(req.url).searchParams.get("n") || 0));
  const t = Date.now();
  const frames = Array.from({ length: n }, (_, i) => `/_frame/${id}/${i}.jpg?t=${t}`);
  const title = g.title || "";
  const fs = title.length <= 10 ? 58 : title.length <= 16 ? 46 : 36;
  const c = era.color;
  return html(`<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700;900&display=block" rel="stylesheet">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${COVER_W}px; height: ${COVER_H}px; overflow: hidden; background: #0b0d17; font-family: "Noto Sans KR", sans-serif; }
.cover { position: relative; width: ${COVER_W}px; height: ${COVER_H}px; overflow: hidden; background: #0b0d17; }
.bg { position: absolute; inset: -40px; background: linear-gradient(135deg, ${c}, #0b0d17 80%) center/cover; filter: blur(22px) brightness(.45) saturate(1.4); }
.bg::after { content: ""; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 20%, ${c}66, transparent 60%); }
.screen { position: absolute; left: 70px; right: 70px; top: 92px; height: 440px; border-radius: 22px; overflow: hidden;
  border: 6px solid #1c2033; box-shadow: 0 0 0 3px ${c}, 0 30px 60px rgba(0,0,0,.65), 0 0 50px ${c}55; background: #111; }
.screen img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: none; }
.screen .fallback { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 14px;
  background: repeating-linear-gradient(45deg, #171a2b 0 26px, #1d2136 26px 52px); color: #fff; }
.screen .fallback .big { font-size: 110px; }
.screen .fallback .txt { font-size: 26px; letter-spacing: .3em; opacity: .7; }
.scan { position: absolute; inset: 0; background: repeating-linear-gradient(0deg, rgba(0,0,0,.14) 0 2px, transparent 2px 5px); pointer-events: none; }
.vignette { position: absolute; inset: 0; box-shadow: inset 0 0 90px rgba(0,0,0,.65); }
.badge { position: absolute; top: 30px; left: 70px; padding: 9px 20px; border-radius: 999px; background: ${c}; color: #fff;
  font-weight: 700; font-size: 24px; letter-spacing: .04em; box-shadow: 0 6px 20px rgba(0,0,0,.5); border: 2px solid rgba(255,255,255,.65); }
.play { position: absolute; top: 30px; right: 70px; padding: 9px 18px; border-radius: 999px; background: rgba(0,0,0,.6); color: #ffd54f;
  font-weight: 700; font-size: 20px; border: 2px solid #ffd54f; letter-spacing: .08em; }
.bottom { position: absolute; left: 0; right: 0; bottom: 0; padding: 26px 70px 36px; background: linear-gradient(transparent, rgba(5,6,12,.92) 45%); }
.title { color: #fff; font-weight: 900; font-size: ${fs}px; line-height: 1.15;
  text-shadow: 0 4px 18px rgba(0,0,0,.9), 0 0 24px ${c}99; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: keep-all; }
.sub { margin-top: 10px; display: flex; gap: 14px; align-items: center; color: #cfd3e6; font-size: 20px; }
.sub .site { color: ${c}; filter: brightness(1.6); font-weight: 700; }
.sub .dot { opacity: .5; }
</style></head>
<body><div class="cover">
  <div class="bg" id="bg"></div>
  <div class="screen">
    <img id="shot" alt="">
    <div class="fallback" id="fallback"><div class="big">🕹️</div><div class="txt">HISTORY GAME</div></div>
    <div class="scan"></div><div class="vignette"></div>
  </div>
  <div class="badge">${h(era.name)}</div>
  <div class="play">▶ PLAY</div>
  <div class="bottom">
    <div class="title">${h(title)}</div>
    <div class="sub"><span class="site">${h(site(env).name)}</span>${g.author ? `<span class="dot">·</span><span>${h(g.author)} 선생님</span>` : ""}</div>
  </div>
</div>
<script>
const FRAMES = ${JSON.stringify(frames)};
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
      const shot=document.getElementById('shot');shot.src=src;shot.style.display='block';
      document.getElementById('fallback').style.display='none';
      document.getElementById('bg').style.background='url("'+src+'") center/cover';
      await new Promise(r=>shot.complete?r():shot.onload=r);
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
