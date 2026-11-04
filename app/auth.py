"""교사용 로그인: 비밀번호 하나로 서명된 쿠키를 발급한다."""
import hmac
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
from fastapi import Request

from .config import SECRET_KEY, TEACHER_PASSWORD

COOKIE = "teacher_session"
MAX_AGE = 60 * 60 * 24 * 14  # 2주
_ser = URLSafeTimedSerializer(SECRET_KEY, salt="teacher")


def configured() -> bool:
    return bool(TEACHER_PASSWORD)


def check_password(pw: str) -> bool:
    if not TEACHER_PASSWORD:
        return False
    return hmac.compare_digest((pw or "").strip(), TEACHER_PASSWORD)


def make_token() -> str:
    return _ser.dumps({"role": "teacher"})


def is_teacher(request: Request) -> bool:
    tok = request.cookies.get(COOKIE)
    if not tok:
        return False
    try:
        data = _ser.loads(tok, max_age=MAX_AGE)
        return data.get("role") == "teacher"
    except (BadSignature, SignatureExpired):
        return False
