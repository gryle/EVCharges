"""Accounts and sessions. Every other endpoint depends on `CurrentUser`."""

import datetime
import hashlib
import hmac
import secrets
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from sqlalchemy import delete, exists, func, select, update
from sqlalchemy.exc import IntegrityError

from app.config import settings
from app.db import SessionDep
from app.models import CemeBudget, Charge, User, UserSession
from app.schemas import AuthStatus, Credentials, LanguageChoice, PasswordChange, UserOut

router = APIRouter(prefix="/api/auth")

COOKIE = "evcharges_session"
SESSION_LIFETIME = datetime.timedelta(days=30)
# With r=8 and p=5, the parameters recommended by OWASP; each call takes 16 MB.
SCRYPT_COST = 2**14
REGISTRATION_LOCK = 1  # key of the PostgreSQL advisory lock


def scrypt(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(password.encode(), salt=salt, n=SCRYPT_COST, r=8, p=5)


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    return f"{salt.hex()}${scrypt(password, salt).hex()}"


def verify_password(password: str, password_hash: str) -> bool:
    salt, expected = (bytes.fromhex(part) for part in password_hash.split("$"))
    return hmac.compare_digest(scrypt(password, salt), expected)


# Checked when the user does not exist, so that the answer takes the same time.
UNKNOWN_USER_HASH = hash_password(secrets.token_hex())


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def now() -> datetime.datetime:
    return datetime.datetime.now(datetime.UTC)


def find_user(
    session: SessionDep, token: Annotated[str | None, Cookie(alias=COOKIE)] = None
) -> User | None:
    if token is None:
        return None
    return session.scalar(
        select(User)
        .join(UserSession)
        .where(UserSession.token_hash == hash_token(token), UserSession.expires_at > now())
    )


def require_user(user: Annotated[User | None, Depends(find_user)]) -> User:
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "É preciso iniciar sessão")
    return user


CurrentUser = Annotated[User, Depends(require_user)]


def start_session(session: SessionDep, user: User, request: Request, response: Response) -> None:
    """Adds the session and its cookie; the caller commits."""
    session.execute(delete(UserSession).where(UserSession.expires_at <= now()))
    token = secrets.token_urlsafe(32)
    session.add(
        UserSession(
            token_hash=hash_token(token), user_id=user.id, expires_at=now() + SESSION_LIFETIME
        )
    )
    response.set_cookie(
        COOKIE,
        token,
        max_age=int(SESSION_LIFETIME.total_seconds()),
        httponly=True,
        samesite="strict",
        # Set by the HTTPS proxy. Without one, browsers would refuse a Secure cookie.
        secure=request.headers.get("x-forwarded-proto") == "https",
    )


@router.get("/status")
def get_status(session: SessionDep, user: Annotated[User | None, Depends(find_user)]) -> AuthStatus:
    has_users = session.scalar(select(exists().select_from(User)))
    return AuthStatus(
        user=user and UserOut.model_validate(user),
        setup_required=not has_users,
        registration_open=settings.registration_enabled or not has_users,
    )


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(data: Credentials, session: SessionDep, request: Request, response: Response):
    """The first user can always register, and keeps the data from before there were users."""
    # Held until the commit, so that only one registration can be the first.
    session.execute(select(func.pg_advisory_xact_lock(REGISTRATION_LOCK)))
    first = not session.scalar(select(exists().select_from(User)))
    if not first and not settings.registration_enabled:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "O registo de utilizadores está desligado")

    user = User(username=data.username, password_hash=hash_password(data.password))
    session.add(user)
    try:
        session.flush()
    except IntegrityError as error:
        raise HTTPException(status.HTTP_409_CONFLICT, "Este utilizador já existe") from error
    if first:
        for table in (Charge, CemeBudget):
            session.execute(update(table).where(table.user_id.is_(None)).values(user_id=user.id))
    start_session(session, user, request, response)
    session.commit()
    return user


@router.post("/login", response_model=UserOut)
def login(data: Credentials, session: SessionDep, request: Request, response: Response):
    user = session.scalar(select(User).where(User.username == data.username))
    valid = verify_password(data.password, user.password_hash if user else UNKNOWN_USER_HASH)
    if user is None or not valid:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Utilizador ou password errados")
    start_session(session, user, request, response)
    session.commit()
    return user


@router.post("/password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(
    data: PasswordChange,
    session: SessionDep,
    user: CurrentUser,
    request: Request,
    response: Response,
) -> None:
    """Ends every session of the user, and starts a new one for this browser."""
    if not verify_password(data.current_password, user.password_hash):
        # Not a 401, which means that there is no session.
        raise HTTPException(status.HTTP_403_FORBIDDEN, "A password atual está errada")
    user.password_hash = hash_password(data.new_password)
    session.execute(delete(UserSession).where(UserSession.user_id == user.id))
    start_session(session, user, request, response)
    session.commit()


@router.put("/language", status_code=status.HTTP_204_NO_CONTENT)
def change_language(data: LanguageChoice, session: SessionDep, user: CurrentUser) -> None:
    user.language = data.language
    session.commit()


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    session: SessionDep,
    response: Response,
    token: Annotated[str | None, Cookie(alias=COOKIE)] = None,
) -> None:
    if token is not None:
        session.execute(delete(UserSession).where(UserSession.token_hash == hash_token(token)))
        session.commit()
    response.delete_cookie(COOKIE)
