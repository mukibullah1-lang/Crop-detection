import os
import secrets
from datetime import datetime, timedelta
from flask import Blueprint, g, jsonify, request
from models.db import execute, query_one
from utils.auth import (
    create_access_token,
    hash_password,
    sanitize_user,
    token_required,
    verify_password,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    farm_name = (data.get("farm_name") or "").strip()
    location = (data.get("location") or "").strip()
    role = (data.get("role") or "farmer").strip()[:40]

    if len(full_name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"error": "Please provide a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400

    existing = query_one("SELECT id FROM users WHERE email = %s", (email,))
    if existing:
        return jsonify({"error": "An account with this email already exists."}), 409

    pw_hash = hash_password(password)
    user_id, _ = execute(
        """
        INSERT INTO users (full_name, email, password_hash, role, farm_name, location)
        VALUES (%s, %s, %s, %s, %s, %s)
        """,
        (full_name, email, pw_hash, role or "farmer", farm_name or None, location or None),
    )

    user = query_one("SELECT * FROM users WHERE id = %s", (user_id,))
    token = create_access_token(user["id"], user["email"], remember_me=True)
    return jsonify({"token": token, "user": sanitize_user(user)}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    remember_me = bool(data.get("remember_me", False))

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = query_one("SELECT * FROM users WHERE email = %s", (email,))
    if not user or not verify_password(password, user["password_hash"]):
        return jsonify({"error": "Invalid email or password."}), 401

    token = create_access_token(user["id"], user["email"], remember_me=remember_me)
    return jsonify({"token": token, "user": sanitize_user(user)}), 200


@auth_bp.get("/me")
@token_required
def me():
    return jsonify({"user": sanitize_user(g.current_user)}), 200


@auth_bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    if not email:
        return jsonify({"error": "Please enter your registered email address."}), 400

    user = query_one("SELECT id, email FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({
            "message": "If an account exists for that email, a password reset code has been generated.",
        }), 200

    code = "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(6))
    expires_at = datetime.utcnow() + timedelta(minutes=15)
    execute(
        "UPDATE users SET reset_token = %s, reset_token_expires_at = %s WHERE id = %s",
        (code, expires_at, user["id"]),
    )

    resp = {
        "message": "Password reset code generated (valid for 15 minutes). Enter the code below to set a new password.",
    }
    if os.getenv("FLASK_DEBUG", "false").lower() == "true":
        resp["dev_reset_code"] = code
    return jsonify(resp), 200


@auth_bp.post("/reset-password")
def reset_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    code = (data.get("code") or "").strip().upper()
    new_password = data.get("new_password") or ""

    if not email or not code or len(new_password) < 6:
        return jsonify({"error": "Email, reset code, and a new password (6+ chars) are required."}), 400

    user = query_one("SELECT id, reset_token, reset_token_expires_at FROM users WHERE email = %s", (email,))
    if not user or not user.get("reset_token") or user["reset_token"] != code:
        return jsonify({"error": "Invalid reset code or email."}), 400

    if user["reset_token_expires_at"] and user["reset_token_expires_at"] < datetime.utcnow():
        return jsonify({"error": "Reset code has expired. Please request a new one."}), 400

    execute(
        "UPDATE users SET password_hash = %s, reset_token = NULL, reset_token_expires_at = NULL WHERE id = %s",
        (hash_password(new_password), user["id"]),
    )
    return jsonify({"message": "Password reset successful. You can now log in."}), 200
