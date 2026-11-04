"""자동 표지(썸네일) 파이프라인.

1. Playwright로 게임을 열어 여러 시점의 화면을 캡처한다
   (로딩 직후 → '시작' 버튼 클릭 후 → 조금 더 진행한 뒤).
2. 가장 '게임 장면다운' 프레임을 고른다 (색 분포가 풍부하고 빈 화면이 아닌 것).
3. cover.html 템플릿에 프레임·제목·시대 배지를 얹어 오락실 표지처럼 합성하고
   JPG로 저장한다.
"""
import base64
import io
import re
import time
import urllib.request
from pathlib import Path

from PIL import Image, ImageStat
from jinja2 import Environment, FileSystemLoader

from .config import BASE_DIR, CHROMIUM_PATH, THUMBS_DIR, SITE_NAME
from .eras import ERA_BY_ID, DEFAULT_ERA

COVER_W, COVER_H = 960, 720
VIEWPORT = {"width": 1280, "height": 800}
START_RE = re.compile(r"(게임\s*시작|시작하기|시작|스타트|플레이|도전|입장|출발|start|play|begin|go!?|enter|continue|next)", re.I)

_env = Environment(loader=FileSystemLoader(str(BASE_DIR / "templates")), autoescape=True)
FONT_PATH = BASE_DIR / "static" / "fonts" / "NotoSansKR.ttf"


# ---------- 1. 캡처 ----------
def _launch(p):
    kwargs = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"]}
    if CHROMIUM_PATH:
        kwargs["executable_path"] = CHROMIUM_PATH
    return p.chromium.launch(**kwargs)


def _try_click_start(page) -> bool:
    """'시작' 류 버튼을 찾아 눌러본다. 못 찾으면 캔버스 중앙 클릭 + Enter."""
    candidates = [
        page.get_by_role("button", name=START_RE),
        page.get_by_role("link", name=START_RE),
        page.get_by_text(START_RE),
    ]
    for loc in candidates:
        try:
            n = min(loc.count(), 5)
            for i in range(n):
                el = loc.nth(i)
                if el.is_visible():
                    el.click(timeout=1500)
                    return True
        except Exception:
            continue
    try:
        page.mouse.click(VIEWPORT["width"] / 2, VIEWPORT["height"] / 2)
        page.keyboard.press("Enter")
        page.keyboard.press("Space")
    except Exception:
        pass
    return False


def capture_frames(url: str, timeout_ms: int = 25000) -> list[bytes]:
    from playwright.sync_api import sync_playwright

    frames: list[bytes] = []
    with sync_playwright() as p:
        browser = _launch(p)
        ctx = browser.new_context(viewport=VIEWPORT, device_scale_factor=1, locale="ko-KR")
        page = ctx.new_page()
        try:
            page.goto(url, wait_until="domcontentloaded", timeout=timeout_ms)
            try:
                page.wait_for_load_state("networkidle", timeout=6000)
            except Exception:
                pass
            page.wait_for_timeout(1200)
            frames.append(page.screenshot(type="png"))          # 0: 첫 화면(타이틀)
            _try_click_start(page)
            page.wait_for_timeout(2500)
            frames.append(page.screenshot(type="png"))          # 1: 시작 직후
            _try_click_start(page)                              # 2단계 메뉴(난이도 선택 등) 대비
            page.wait_for_timeout(3000)
            frames.append(page.screenshot(type="png"))          # 2: 조금 진행된 장면
        finally:
            ctx.close()
            browser.close()
    return frames


# ---------- 2. 프레임 선택 ----------
def _score(png: bytes) -> float:
    im = Image.open(io.BytesIO(png)).convert("RGB").resize((160, 100))
    stat = ImageStat.Stat(im)
    stddev = sum(stat.stddev) / 3                      # 밝기 분산 (빈 화면이면 0 근처)
    colors = len(set(im.getdata()))                    # 색 다양성
    if stddev < 6:                                     # 거의 단색 → 실패 프레임
        return -1
    return stddev + min(colors, 4000) / 40


def pick_best(frames: list[bytes]) -> bytes | None:
    scored = [(_score(f), i, f) for i, f in enumerate(frames)]
    scored = [s for s in scored if s[0] >= 0]
    if not scored:
        return None
    # 점수가 비슷하면(±15%) 더 나중 장면(게임 진행 화면)을 선호한다
    best = max(scored, key=lambda s: s[0])
    later = [s for s in scored if s[1] > best[1] and s[0] >= best[0] * 0.85]
    return (later[-1] if later else best)[2]


# ---------- 3. 표지 합성 ----------
def _b64(data: bytes, mime: str) -> str:
    return f"data:{mime};base64," + base64.b64encode(data).decode()


def compose_cover(frame: bytes | None, title: str, era_id: str, author: str, out_path: Path):
    era = ERA_BY_ID.get(era_id, ERA_BY_ID[DEFAULT_ERA])
    shot = None
    if frame:
        im = Image.open(io.BytesIO(frame)).convert("RGB")
        im.thumbnail((1280, 1280))
        buf = io.BytesIO(); im.save(buf, "JPEG", quality=88)
        shot = _b64(buf.getvalue(), "image/jpeg")
    html = _env.get_template("cover.html").render(
        title=title, era=era, author=author, site_name=SITE_NAME, shot=shot,
        font=_b64(FONT_PATH.read_bytes(), "font/ttf"), w=COVER_W, h=COVER_H,
    )
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = _launch(p)
        page = browser.new_page(viewport={"width": COVER_W, "height": COVER_H}, device_scale_factor=1)
        page.set_content(html, wait_until="load")
        page.wait_for_timeout(300)
        png = page.screenshot(type="png", clip={"x": 0, "y": 0, "width": COVER_W, "height": COVER_H})
        browser.close()
    img = Image.open(io.BytesIO(png)).convert("RGB")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path, "JPEG", quality=86, optimize=True)


# ---------- 외부 링크가 iframe을 허용하는지 ----------
def check_embeddable(url: str) -> bool:
    try:
        req = urllib.request.Request(url, method="GET", headers={"User-Agent": "Mozilla/5.0 (arcade-thumb)"})
        with urllib.request.urlopen(req, timeout=10) as r:
            xfo = (r.headers.get("X-Frame-Options") or "").lower()
            csp = (r.headers.get("Content-Security-Policy") or "").lower()
            if "deny" in xfo or "sameorigin" in xfo:
                return False
            if "frame-ancestors" in csp and "*" not in csp.split("frame-ancestors", 1)[1].split(";")[0]:
                return False
    except Exception:
        pass  # 확인 실패 시 일단 iframe 시도
    return True


# ---------- 전체 작업 ----------
def build_thumbnail(game_id: str, target_url: str, title: str, era_id: str, author: str) -> tuple[bool, str]:
    """백그라운드 스레드에서 실행. (성공여부, 오류메시지)"""
    out = THUMBS_DIR / f"{game_id}.jpg"
    frame, err = None, ""
    for attempt in range(2):
        try:
            frame = pick_best(capture_frames(target_url))
            break
        except Exception as e:  # 로딩 실패 등 → 한 번 더
            err = f"{type(e).__name__}: {e}"[:300]
            time.sleep(1.5)
    try:
        compose_cover(frame, title, era_id, author, out)
    except Exception as e:
        return False, f"표지 합성 실패 - {type(e).__name__}: {e}"[:300]
    if frame is None:
        return True, ("게임 화면을 캡처하지 못해 기본 표지로 만들었습니다. " + err).strip()
    return True, ""
