"""SQLite 저장소. 게임 수가 수백 개 수준이라 ORM 없이 stdlib만 쓴다."""
import sqlite3
import threading
import time
from contextlib import contextmanager

from .config import DB_PATH

_lock = threading.Lock()

SCHEMA = """
CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    era TEXT NOT NULL,
    era_auto INTEGER DEFAULT 0,       -- 1이면 자동 분류 결과를 그대로 사용
    kind TEXT NOT NULL,               -- 'link' | 'html'
    url TEXT DEFAULT '',              -- link: 외부 주소 / html: /games/<id>/index.html
    author TEXT DEFAULT '',
    status TEXT DEFAULT 'processing', -- processing | ready | failed
    error TEXT DEFAULT '',
    thumb_version INTEGER DEFAULT 0,  -- 캐시 무효화용
    custom_thumb INTEGER DEFAULT 0,   -- 1이면 교사가 올린 표지를 유지 (자동 재생성 안 함)
    embeddable INTEGER DEFAULT 1,     -- 0이면 iframe 차단 → 새 창으로 연다
    plays INTEGER DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    created_at REAL NOT NULL,
    updated_at REAL NOT NULL
);
"""


@contextmanager
def conn():
    with _lock:
        c = sqlite3.connect(DB_PATH, timeout=10)
        c.row_factory = sqlite3.Row
        try:
            yield c
            c.commit()
        finally:
            c.close()


def init():
    with conn() as c:
        c.executescript(SCHEMA)


def insert_game(**g):
    now = time.time()
    g.setdefault("created_at", now)
    g["updated_at"] = now
    cols = ", ".join(g.keys())
    qs = ", ".join("?" for _ in g)
    with conn() as c:
        c.execute(f"INSERT INTO games ({cols}) VALUES ({qs})", list(g.values()))


def update_game(game_id: str, **fields):
    if not fields:
        return
    fields["updated_at"] = time.time()
    sets = ", ".join(f"{k} = ?" for k in fields)
    with conn() as c:
        c.execute(f"UPDATE games SET {sets} WHERE id = ?", [*fields.values(), game_id])


def get_game(game_id: str):
    with conn() as c:
        r = c.execute("SELECT * FROM games WHERE id = ?", (game_id,)).fetchone()
        return dict(r) if r else None


def list_games(era: str | None = None, status: str | None = None):
    q = "SELECT * FROM games"
    where, args = [], []
    if era:
        where.append("era = ?"); args.append(era)
    if status:
        where.append("status = ?"); args.append(status)
    if where:
        q += " WHERE " + " AND ".join(where)
    q += " ORDER BY sort_order DESC, created_at DESC"
    with conn() as c:
        return [dict(r) for r in c.execute(q, args).fetchall()]


def delete_game(game_id: str):
    with conn() as c:
        c.execute("DELETE FROM games WHERE id = ?", (game_id,))


def bump_plays(game_id: str):
    with conn() as c:
        c.execute("UPDATE games SET plays = plays + 1 WHERE id = ?", (game_id,))
