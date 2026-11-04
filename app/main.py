"""미역 오락실 - 역사 게임 아케이드 (링크/HTML 업로드 + 자동 표지 생성)."""
import io
import re
import secrets
import shutil
import threading
import zipfile
from pathlib import Path
from urllib.parse import urlparse

from fastapi import FastAPI, Request, Form, UploadFile, File, HTTPException
from fastapi.responses import HTMLResponse, RedirectResponse, JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from PIL import Image

from . import db
from .auth import COOKIE, MAX_AGE, check_password, configured, make_token, is_teacher
from .config import (BASE_DIR, GAMES_DIR, THUMBS_DIR, SITE_NAME, SITE_SUBTITLE, SCHOOL_NAME,
                     SELF_URL, MAX_UPLOAD_MB)
from .eras import ERAS, ERA_BY_ID, DEFAULT_ERA, classify, public_eras
from .thumbs import build_thumbnail, check_embeddable

app = FastAPI(title=SITE_NAME)
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")
app.mount("/games", StaticFiles(directory=GAMES_DIR), name="games")
templates = Jinja2Templates(directory=BASE_DIR / "templates")
templates.env.globals.update(SITE_NAME=SITE_NAME, SITE_SUBTITLE=SITE_SUBTITLE, SCHOOL_NAME=SCHOOL_NAME,
                             ERAS=ERAS, ERA_BY_ID=ERA_BY_ID)
db.init()

_jobs: set[str] = set()      # 현재 표지 생성 중인 게임 id
_pending: set[str] = set()   # 생성 중에 수정돼서 끝나면 한 번 더 만들어야 하는 게임 id
_jobs_lock = threading.Lock()


def render(request: Request, name: str, **ctx):
    ctx.update(request=request, teacher=is_teacher(request))
    return templates.TemplateResponse(request, name, ctx)


def require_teacher(request: Request):
    if not is_teacher(request):
        raise HTTPException(status_code=303, headers={"Location": f"/teacher/login?next={request.url.path}"})


def new_id() -> str:
    return secrets.token_urlsafe(6).replace("-", "a").replace("_", "b").lower()


# ---------- 표지 생성 (백그라운드) ----------
def _run_job(gid: str):
    game = db.get_game(gid)          # 항상 최신 제목·시대로 만든다
    if not game:
        return
    target = game["url"] if game["kind"] == "link" else f"{SELF_URL}{game['url']}"
    fields = {}
    if game["kind"] == "link":
        fields["embeddable"] = 1 if check_embeddable(game["url"]) else 0
    ok, msg = build_thumbnail(gid, target, game["title"], game["era"], game["author"])
    fields.update(status="ready" if ok else "failed", error=msg,
                  thumb_version=(game.get("thumb_version") or 0) + 1)
    db.update_game(gid, **fields)


def start_thumbnail_job(game: dict):
    gid = game["id"]
    with _jobs_lock:
        if gid in _jobs:             # 이미 만드는 중 → 끝나면 다시 만들도록 예약
            _pending.add(gid)
            return
        _jobs.add(gid)
    db.update_game(gid, status="processing", error="")

    def work():
        while True:
            try:
                _run_job(gid)
            except Exception as e:
                db.update_game(gid, status="failed", error=f"{type(e).__name__}: {e}"[:300])
            with _jobs_lock:
                if gid in _pending:
                    _pending.discard(gid)
                    continue
                _jobs.discard(gid)
                return

    threading.Thread(target=work, daemon=True).start()


# ---------- 공개 페이지 ----------
@app.get("/", response_class=HTMLResponse)
def index(request: Request, era: str = ""):
    games = db.list_games()
    by_era: dict[str, list] = {e["id"]: [] for e in ERAS}
    for g in games:
        by_era.setdefault(g["era"], []).append(g)
    sections = [(e, by_era.get(e["id"], [])) for e in ERAS if by_era.get(e["id"])]
    return render(request, "index.html", sections=sections, total=len(games), active_era=era)


@app.get("/play/{game_id}", response_class=HTMLResponse)
def play(request: Request, game_id: str):
    g = db.get_game(game_id)
    if not g:
        raise HTTPException(404)
    db.bump_plays(game_id)
    return render(request, "play.html", g=g, era=ERA_BY_ID.get(g["era"], ERA_BY_ID[DEFAULT_ERA]))


@app.get("/guide", response_class=HTMLResponse)
def guide(request: Request):
    return render(request, "guide.html")


@app.get("/thumb/{game_id}.jpg")
def thumb(game_id: str, v: int = 0):
    p = THUMBS_DIR / f"{game_id}.jpg"
    if not p.exists():
        return RedirectResponse("/static/placeholder.svg")
    return FileResponse(p, media_type="image/jpeg", headers={"Cache-Control": "public, max-age=86400"})


@app.get("/api/games")
def api_games():
    return db.list_games()


@app.get("/api/games/{game_id}")
def api_game(game_id: str):
    g = db.get_game(game_id)
    if not g:
        raise HTTPException(404)
    return g


@app.get("/api/eras")
def api_eras():
    return public_eras()


@app.get("/api/classify")
def api_classify(title: str = "", description: str = ""):
    era, conf = classify(title, description)
    return {"era": era, "confidence": conf, "name": ERA_BY_ID[era]["name"]}


# ---------- 교사 로그인 ----------
@app.get("/teacher/login", response_class=HTMLResponse)
def login_form(request: Request, next: str = "/teacher"):
    return render(request, "login.html", next=next, error="")


@app.post("/teacher/login")
def login(request: Request, password: str = Form(""), next: str = Form("/teacher")):
    if not configured():
        return render(request, "login.html", next=next, error="서버에 TEACHER_PASSWORD 환경변수가 설정되지 않았습니다. 관리자에게 문의하세요.")
    if not check_password(password):
        return render(request, "login.html", next=next, error="비밀번호가 맞지 않습니다.")
    resp = RedirectResponse(next if next.startswith("/") else "/teacher", status_code=303)
    resp.set_cookie(COOKIE, make_token(), max_age=MAX_AGE, httponly=True, samesite="lax")
    return resp


@app.get("/teacher/logout")
def logout():
    resp = RedirectResponse("/", status_code=303)
    resp.delete_cookie(COOKIE)
    return resp


# ---------- 교사: 업로드 / 관리 ----------
@app.get("/teacher", response_class=HTMLResponse)
def teacher_home(request: Request):
    require_teacher(request)
    return render(request, "teacher.html", games=db.list_games(), eras_json=public_eras())


def _safe_url(u: str) -> str:
    u = (u or "").strip()
    if u and not re.match(r"^https?://", u, re.I):
        u = "https://" + u
    parsed = urlparse(u)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise HTTPException(400, "올바른 웹 주소(https://...)가 아닙니다.")
    return u


def _save_html_game(gid: str, upload: UploadFile | None, pasted: str) -> None:
    folder = GAMES_DIR / gid
    folder.mkdir(parents=True, exist_ok=True)
    if upload and upload.filename:
        data = upload.file.read()
        if len(data) > MAX_UPLOAD_MB * 1024 * 1024:
            raise HTTPException(400, f"파일이 너무 큽니다 (최대 {MAX_UPLOAD_MB}MB).")
        name = upload.filename.lower()
        if name.endswith(".zip"):
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                members = [m for m in z.infolist() if not m.is_dir()]
                # 상위 폴더 하나로 감싸진 zip은 그 폴더를 벗겨낸다
                roots = {m.filename.split("/")[0] for m in members}
                strip = roots.pop() + "/" if len(roots) == 1 and all("/" in m.filename for m in members) else ""
                for m in members:
                    rel = m.filename[len(strip):] if m.filename.startswith(strip) else m.filename
                    dest = (folder / rel).resolve()
                    if not str(dest).startswith(str(folder.resolve())) or "__MACOSX" in rel:
                        continue
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(z.read(m))
            if not (folder / "index.html").exists():
                htmls = sorted(folder.rglob("*.html"), key=lambda p: len(str(p)))
                if not htmls:
                    shutil.rmtree(folder, ignore_errors=True)
                    raise HTTPException(400, "zip 안에 html 파일이 없습니다.")
                shutil.copy(htmls[0], folder / "index.html")
        elif name.endswith((".html", ".htm")):
            (folder / "index.html").write_bytes(data)
        else:
            shutil.rmtree(folder, ignore_errors=True)
            raise HTTPException(400, "html 또는 zip 파일만 올릴 수 있습니다.")
    elif pasted and pasted.strip():
        (folder / "index.html").write_text(pasted, encoding="utf-8")
    else:
        shutil.rmtree(folder, ignore_errors=True)
        raise HTTPException(400, "HTML 파일을 올리거나 코드를 붙여넣어 주세요.")


@app.post("/teacher/upload")
async def upload(request: Request,
                 title: str = Form(...), description: str = Form(""), author: str = Form(""),
                 era: str = Form("auto"), kind: str = Form("link"), url: str = Form(""),
                 html_text: str = Form(""), html_file: UploadFile | None = File(None)):
    require_teacher(request)
    title = title.strip()
    if not title:
        raise HTTPException(400, "게임 제목을 입력해 주세요.")
    era_auto = 0
    if era == "auto" or era not in ERA_BY_ID:
        era, _ = classify(title, description)
        era_auto = 1
    gid = new_id()
    if kind == "link":
        target = _safe_url(url)
    else:
        _save_html_game(gid, html_file, html_text)
        target = f"/games/{gid}/index.html"
    db.insert_game(id=gid, title=title, description=description.strip(), author=author.strip(),
                   era=era, era_auto=era_auto, kind=kind, url=target, status="processing")
    start_thumbnail_job(db.get_game(gid))
    return RedirectResponse(f"/teacher?new={gid}", status_code=303)


@app.post("/teacher/games/{game_id}/edit")
def edit_game(request: Request, game_id: str, title: str = Form(...), description: str = Form(""),
              author: str = Form(""), era: str = Form(...), url: str = Form("")):
    require_teacher(request)
    g = db.get_game(game_id)
    if not g:
        raise HTTPException(404)
    fields = dict(title=title.strip() or g["title"], description=description.strip(),
                  author=author.strip(), era=era if era in ERA_BY_ID else g["era"], era_auto=0)
    if g["kind"] == "link" and url.strip():
        fields["url"] = _safe_url(url)
    db.update_game(game_id, **fields)
    g = db.get_game(game_id)
    if not g["custom_thumb"]:
        start_thumbnail_job(g)   # 제목/시대가 바뀌면 표지 글자도 다시 찍는다
    return RedirectResponse("/teacher", status_code=303)


@app.post("/teacher/games/{game_id}/rebuild")
def rebuild(request: Request, game_id: str):
    require_teacher(request)
    g = db.get_game(game_id)
    if not g:
        raise HTTPException(404)
    db.update_game(game_id, custom_thumb=0)
    start_thumbnail_job(db.get_game(game_id))
    return RedirectResponse("/teacher", status_code=303)


@app.post("/teacher/games/{game_id}/thumb")
async def custom_thumb(request: Request, game_id: str, image: UploadFile = File(...)):
    """교사가 직접 올린 표지 이미지로 교체 (4:3으로 가운데 맞춤)."""
    require_teacher(request)
    g = db.get_game(game_id)
    if not g:
        raise HTTPException(404)
    try:
        im = Image.open(io.BytesIO(await image.read())).convert("RGB")
    except Exception:
        raise HTTPException(400, "이미지 파일이 아닙니다.")
    w, h = im.size
    tw, th = 960, 720
    scale = max(tw / w, th / h)
    im = im.resize((round(w * scale), round(h * scale)))
    left, top = (im.width - tw) // 2, (im.height - th) // 2
    im.crop((left, top, left + tw, top + th)).save(THUMBS_DIR / f"{game_id}.jpg", "JPEG", quality=88)
    db.update_game(game_id, custom_thumb=1, status="ready", error="",
                   thumb_version=(g["thumb_version"] or 0) + 1)
    return RedirectResponse("/teacher", status_code=303)


@app.post("/teacher/games/{game_id}/delete")
def delete(request: Request, game_id: str):
    require_teacher(request)
    g = db.get_game(game_id)
    if g:
        db.delete_game(game_id)
        shutil.rmtree(GAMES_DIR / game_id, ignore_errors=True)
        (THUMBS_DIR / f"{game_id}.jpg").unlink(missing_ok=True)
    return RedirectResponse("/teacher", status_code=303)


@app.post("/teacher/games/{game_id}/pin")
def pin(request: Request, game_id: str):
    require_teacher(request)
    g = db.get_game(game_id)
    if g:
        db.update_game(game_id, sort_order=0 if g["sort_order"] else 1)
    return RedirectResponse("/teacher", status_code=303)


@app.exception_handler(HTTPException)
async def http_exc(request: Request, exc: HTTPException):
    if exc.status_code == 303:
        return RedirectResponse(exc.headers["Location"], status_code=303)
    if request.url.path.startswith("/api/"):
        return JSONResponse({"error": exc.detail}, status_code=exc.status_code)
    resp = render(request, "error.html", code=exc.status_code, detail=exc.detail)
    resp.status_code = exc.status_code
    return resp
