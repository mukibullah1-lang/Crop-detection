import os
from datetime import datetime, timedelta, timezone
from functools import wraps
import jwt
from flask import g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash
from models.db import query_one


def get_secret_key():
    return os.getenv("SECRET_KEY", "titans-smart-agri-dev-secret-key-2026-secure")


def hash_password(password: str) -> str:
    return generate_password_hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return check_password_hash(password_hash, password)


def create_access_token(user_id: int, email: str, remember_me: bool = False) -> str:
    days = 14 if remember_me else 1
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "email": email,
        "iat": now,
        "exp": now + timedelta(days=days),
    }
    return jwt.encode(payload, get_secret_key(), algorithm="HS256")


def decode_token(token: str):
    return jwt.decode(token, get_secret_key(), algorithms=["HS256"])


def sanitize_user(user_row: dict) -> dict:
    if not user_row:
        return None
    return {
        "id": user_row["id"],
        "full_name": user_row["full_name"],
        "email": user_row["email"],
        "role": user_row.get("role", "farmer"),
        "farm_name": user_row.get("farm_name") or "",
        "location": user_row.get("location") or "",
        "phone": user_row.get("phone") or "",
        "preferred_language": user_row.get("preferred_language") or "English",
        "bio": user_row.get("bio") or "",
        "created_at": user_row["created_at"].isoformat() if user_row.get("created_at") else None,
    }


def token_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        token = None
        if auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()
        elif request.args.get("token"):
            # Useful for authenticated <img> preview links if needed
            token = request.args.get("token").strip()

        if not token:
            return jsonify({"error": "Authentication required. Please log in."}), 401

        try:
            payload = decode_token(token)
            user_id = int(payload["sub"])
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please log in again."}), 401
        except Exception:
            return jsonify({"error": "Invalid authentication token."}), 401

        try:
            user = query_one("SELECT * FROM users WHERE id = %s", (user_id,))
        except Exception as exc:
            return jsonify({"error": f"Database error verifying session: {exc}"}), 500

        if not user:
            return jsonify({"error": "User account not found."}), 401

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper
