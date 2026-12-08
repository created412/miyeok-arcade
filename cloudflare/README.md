# 미역 오락실 — Cloudflare 버전 (현재 운영 중)

주소: https://miyeok-arcade.histo5731.workers.dev

상위 폴더의 Python(FastAPI) 버전을 Cloudflare Workers로 옮긴 것입니다. 화면·기능·표지 디자인은 같고 저장소만 바뀌었습니다.

| 역할 | Python 버전 | Cloudflare 버전 |
|---|---|---|
| 게임 목록 DB | SQLite 파일 | D1 `miyeok-arcade-db` (같은 `games` 테이블) |
| 게임 파일·표지 | 디스크 `data/` | R2 `miyeok-arcade` (`games/<id>/…`, `thumbs/<id>.jpg`, `custom/<id>`) |
| 표지 생성 작업 | 백그라운드 스레드 | Queue `miyeok-cover-jobs` + 10분마다 멈춘 작업 재시도(cron) |
| 게임 캡처·표지 합성 | Playwright | Browser Run REST API (`/browser-rendering/screenshot`) |

## 표지 흐름
1. 업로드 → D1에 `processing`으로 저장 → 큐에 작업 등록
2. 큐 작업이 게임을 세 번 동시에 열어 캡처: 첫 화면 / '시작' 버튼 누른 뒤 / 조금 더 진행 (`START_SCRIPT`)
3. `/_cover/<id>` 페이지가 세 장 중 가장 게임 장면다운 것을 캔버스로 골라 표지를 그리고, 그 페이지를 960×720 JPG로 찍어 R2에 저장
4. 직접 올린 표지는 `/_crop/<id>`로 960×720에 맞춰 저장 (자동 생성이 덮어쓰지 않음)

## 배포
`worker.js`는 CSS·app.js·아이콘을 안에 넣은 단일 파일입니다. (`app/static/style.css`를 고쳤다면 worker.js 안의 `CSS` 문자열도 같이 고쳐야 합니다. 폰트는 Google Fonts Noto Sans KR로 바꿨습니다.)

```bash
cd cloudflare
npx wrangler deploy
```
비밀값(TEACHER_PASSWORD, SECRET_KEY, CF_BROWSER_TOKEN)은 이미 등록돼 있어 다시 넣을 필요가 없습니다.

## 고정본 (2026-12-08)
이 폴더의 `worker.js`는 2026-12-08 운영 배포본(Cloudflare 버전 `1a888764`)과 글자 하나까지 같습니다. 태그 `fixed-2026-12-08`이 이 상태를 가리킵니다.

- 디자인(레트로 오락실)과 모션그래픽은 이 상태로 고정입니다. 고칠 때는 이 파일에서 시작하고, 대시보드에서 직접 고쳤다면 같은 내용을 여기에도 올려 주세요. 예전 파일로 배포하면 모션과 표지 방식이 사라집니다.
- 모션은 `worker.js` 안의 `MOTIONJS` 문자열(`/static/motion.js`)과 `CSS` 문자열 끝의 "모션그래픽" 구역이 한 쌍입니다. `html.mg`일 때만 움직이고, 기기의 "동작 줄이기"가 켜져 있으면 꺼집니다.
- CSS나 스크립트를 고치면 `ASSET_V`(지금 `retro5`)를 올려야 방문자 화면에 바로 반영됩니다.
