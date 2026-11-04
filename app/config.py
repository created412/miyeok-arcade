"""환경변수 기반 설정. Render 대시보드에서 값을 바꾸면 그대로 반영된다."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("DATA_DIR", BASE_DIR.parent / "data")).resolve()
GAMES_DIR = DATA_DIR / "games"      # 업로드된 HTML 게임 (게임 id별 폴더)
THUMBS_DIR = DATA_DIR / "thumbs"    # 자동 생성 표지 (게임 id.jpg)
DB_PATH = DATA_DIR / "arcade.db"

SITE_NAME = os.environ.get("SITE_NAME", "미역 오락실")
SITE_SUBTITLE = os.environ.get("SITE_SUBTITLE", "미디어와 역사수업 실천모임 · 역사 게임 아케이드")
SCHOOL_NAME = os.environ.get("SCHOOL_NAME", "")

TEACHER_PASSWORD = os.environ.get("TEACHER_PASSWORD", "")  # 비워두면 로그인 불가. Render 대시보드에서 설정
SECRET_KEY = os.environ.get("SECRET_KEY", "change-me-in-render-dashboard")

# 썸네일 캡처용 Chromium 경로. 비워두면 playwright가 설치한 브라우저를 쓴다.
CHROMIUM_PATH = os.environ.get("PLAYWRIGHT_CHROMIUM_PATH") or None
# 캡처 시 서버 자신에게 접속할 주소 (업로드된 HTML 게임을 열기 위해 사용)
PORT = int(os.environ.get("PORT", "8000"))
SELF_URL = os.environ.get("SELF_URL", f"http://127.0.0.1:{PORT}")

MAX_UPLOAD_MB = int(os.environ.get("MAX_UPLOAD_MB", "30"))

for d in (GAMES_DIR, THUMBS_DIR):
    d.mkdir(parents=True, exist_ok=True)
