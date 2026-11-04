# 미역 오락실 — 미디어와 역사수업 실천모임 역사 게임 아케이드

"미역"은 **미디어와 역사수업 실천모임**의 줄임말입니다.

선생님이 **웹 링크** 또는 **HTML/ZIP 파일**로 게임을 올리면, 서버가 게임을 직접 실행해 장면을 캡처하고
오락실 표지(썸네일)를 자동으로 합성해서 **시대별 진열대**에 등록합니다. 엽전·코인 기능은 없습니다.

```
app/
  main.py        FastAPI 라우트 (공개 페이지 · 교사 업로드/관리 · API)
  thumbs.py      Playwright 캡처 → 프레임 선택 → cover.html 합성 → JPG
  eras.py        시대 목록 + 키워드 자동 분류 (여기서 시대·키워드를 고치면 전체에 반영)
  db.py          SQLite (games 테이블 하나)
  auth.py        교사 비밀번호 → 서명 쿠키
  templates/     index · play · teacher · guide(인쇄용) · login · cover(표지 템플릿)
  static/        style.css · app.js · fonts/NotoSansKR.ttf (표지 한글용)
data/            런타임 데이터: arcade.db · games/<id>/ · thumbs/<id>.jpg   (git 제외)
```

## 표지 자동 생성 흐름
1. 등록 즉시 카드에 "표지 만드는 중…" 표시, 백그라운드 스레드에서 Chromium 실행
2. ① 첫 화면 → ② `시작/START/PLAY` 류 버튼 클릭 후 → ③ 3초 더 진행한 화면, 총 3장 캡처
3. 색 분포·대비로 가장 "게임 장면다운" 프레임 선택 (단색 화면 제외, 점수 비슷하면 나중 장면 선호)
4. `templates/cover.html`에 프레임 + 시대 배지 + 제목 + 선생님 이름을 얹어 960×720 JPG로 저장
5. 캡처 실패(로그인 필요, 접속 불가 등) 시 시대 색 기본 표지로 대체하고 교사 화면에 사유 표시
6. 교사 메뉴에서 **표지 다시 만들기** 또는 **직접 이미지 올리기**(이후 자동 덮어쓰기 안 함)

## 로컬 실행
```bash
pip install -r requirements.txt
playwright install chromium        # Chromium 설치 (최초 1회)
uvicorn app.main:app --reload --port 8000
```
- 교사 비밀번호는 환경변수 `TEACHER_PASSWORD`로 지정합니다 (비워두면 로그인 불가). 예) `TEACHER_PASSWORD=비밀번호 uvicorn ...`
- 이미 설치된 Chromium을 쓰려면 `PLAYWRIGHT_CHROMIUM_PATH=/path/to/chrome`

## Render 배포
저장소를 GitHub에 올린 뒤 Render에서 **Blueprint**(render.yaml)로 생성하면 됩니다. Dockerfile이
Playwright 공식 이미지(Chromium·한글 글꼴 포함)를 사용합니다.

| 환경변수 | 설명 | 기본값 |
|---|---|---|
| `TEACHER_PASSWORD` | 교사 로그인 비밀번호 (Render 대시보드에서 입력) | (없음, 필수) |
| `SECRET_KEY` | 쿠키 서명 키 (반드시 변경) | change-me… |
| `SITE_NAME` / `SITE_SUBTITLE` / `SCHOOL_NAME` | 상단·표지에 찍히는 이름 | 미역 오락실 / 미디어와 역사수업 실천모임 · 역사 게임 아케이드 / (없음) |
| `DATA_DIR` | 게임 파일·표지·DB 저장 위치 | ./data |
| `MAX_UPLOAD_MB` | 업로드 최대 크기 | 30 |

- Chromium을 띄우므로 Render **free(512MB)** 에서는 메모리 부족이 날 수 있어 `starter` 플랜을 권장합니다.
- 재배포 후에도 게임이 남으려면 **영구 디스크**(`/var/data`)를 붙여야 합니다. render.yaml에 포함돼 있습니다.

## 주요 URL
| 경로 | 용도 |
|---|---|
| `/` | 학생·교사 공용, 시대별 게임 목록 (`?era=goryeo` 로 필터) |
| `/play/{id}` | 게임 실행 (iframe, 전체화면 버튼, iframe 차단 사이트는 새 창 안내) |
| `/guide` | 선생님용 사용 안내 (인쇄 버튼 포함) |
| `/teacher` | 업로드·수정·시대 변경·표지 재생성·추천·삭제 |
| `/api/games`, `/api/eras`, `/api/classify?title=…` | JSON |
