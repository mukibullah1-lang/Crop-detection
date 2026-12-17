import json
import os
from flask import Blueprint, g, jsonify, request
from models.db import execute, query_one
from services.ai_service import inspect_provider_capabilities, resolve_ai_settings
from utils.auth import hash_password, sanitize_user, token_required, verify_password

profile_bp = Blueprint("profile", __name__, url_prefix="/api")


def _get_settings_dict(user_row: dict) -> dict:
    raw = user_row.get("settings_json")
    if not raw:
        return {}
    if isinstance(raw, dict):
        return raw
    try:
        return json.loads(raw)
    except Exception:
        return {}


def _mask_key(key: str) -> str:
    if not key:
        return ""
    if len(key) <= 10:
        return "*" * len(key)
    return f"{key[:8]}...{key[-4:]}"


@profile_bp.get("/profile")
@token_required
def get_profile():
    uid = g.current_user["id"]
    stats = query_one(
        """
        SELECT
            (SELECT COUNT(*) FROM crop_detections WHERE user_id = %s) AS total_scans,
            (SELECT COUNT(*) FROM chat_conversations WHERE user_id = %s) AS total_chats
        """,
        (uid, uid),
    ) or {}
    return jsonify({
        "user": sanitize_user(g.current_user),
        "stats": {
            "total_scans": int(stats.get("total_scans") or 0),
            "total_chats": int(stats.get("total_chats") or 0),
        },
    }), 200


@profile_bp.put("/profile")
@token_required
def update_profile():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or g.current_user["full_name"]).strip()[:120]
    farm_name = (data.get("farm_name") or "").strip()[:150]
    location = (data.get("location") or "").strip()[:150]
    phone = (data.get("phone") or "").strip()[:40]
    preferred_language = (data.get("preferred_language") or "English").strip()[:40]
    bio = (data.get("bio") or "").strip()[:1000]

    if len(full_name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400

    execute(
        """
        UPDATE users
        SET full_name = %s, farm_name = %s, location = %s, phone = %s, preferred_language = %s, bio = %s
        WHERE id = %s
        """,
        (full_name, farm_name or None, location or None, phone or None, preferred_language, bio or None, g.current_user["id"]),
    )
    updated = query_one("SELECT * FROM users WHERE id = %s", (g.current_user["id"],))
    return jsonify({"user": sanitize_user(updated), "message": "Profile updated successfully."}), 200


@profile_bp.put("/profile/password")
@token_required
def change_password():
    data = request.get_json(silent=True) or {}
    current_pw = data.get("current_password") or ""
    new_pw = data.get("new_password") or ""

    if not verify_password(current_pw, g.current_user["password_hash"]):
        return jsonify({"error": "Current password is incorrect."}), 400
    if len(new_pw) < 6:
        return jsonify({"error": "New password must be at least 6 characters."}), 400

    execute("UPDATE users SET password_hash = %s WHERE id = %s", (hash_password(new_pw), g.current_user["id"]))
    return jsonify({"message": "Password changed successfully."}), 200


@profile_bp.get("/settings")
@token_required
def get_settings():
    us = _get_settings_dict(g.current_user)
    chat_cfg = resolve_ai_settings(us, task="chat")
    vision_cfg = resolve_ai_settings(us, task="vision")

    return jsonify({
        "preferences": {
            "measurement_units": us.get("measurement_units", "metric"),
            "email_alerts": bool(us.get("email_alerts", True)),
            "disease_severity_alerts": bool(us.get("disease_severity_alerts", True)),
            "auto_compress_images": bool(us.get("auto_compress_images", True)),
            "default_region": us.get("default_region", ""),
        },
        "ai_config": {
            "ai_provider": chat_cfg["provider"],
            "ai_base_url": chat_cfg["base_url"],
            "ai_chat_model": chat_cfg["model"],
            "ai_vision_model": us.get("ai_vision_model") or os.getenv("AI_VISION_MODEL", ""),
            "has_ai_api_key": bool(chat_cfg["api_key"]),
            "ai_api_key_masked": _mask_key(chat_cfg["api_key"]),
            "vision_provider": vision_cfg["provider"],
            "vision_base_url": vision_cfg["base_url"],
            "vision_model": vision_cfg["model"],
            "has_vision_api_key": bool(us.get("vision_api_key") or os.getenv("VISION_API_KEY")),
            "vision_api_key_masked": _mask_key(us.get("vision_api_key") or os.getenv("VISION_API_KEY") or ""),
            "using_custom_override": bool(us.get("ai_api_key") or us.get("vision_api_key")),
        },
    }), 200


@profile_bp.put("/settings")
@token_required
def update_settings():
    data = request.get_json(silent=True) or {}
    existing = _get_settings_dict(g.current_user)

    prefs = data.get("preferences") or {}
    for key in ("measurement_units", "email_alerts", "disease_severity_alerts", "auto_compress_images", "default_region"):
        if key in prefs:
            existing[key] = prefs[key]

    ai_cfg = data.get("ai_config") or {}
    for key in ("ai_provider", "ai_base_url", "ai_chat_model", "ai_vision_model", "vision_provider", "vision_base_url", "vision_model"):
        if key in ai_cfg:
            existing[key] = (ai_cfg[key] or "").strip()

    if ai_cfg.get("ai_api_key"):
        existing["ai_api_key"] = ai_cfg["ai_api_key"].strip()
    if ai_cfg.get("vision_api_key"):
        existing["vision_api_key"] = ai_cfg["vision_api_key"].strip()

    if ai_cfg.get("clear_custom_keys"):
        for k in ("ai_provider", "ai_api_key", "ai_base_url", "ai_chat_model", "ai_vision_model", "vision_provider", "vision_api_key", "vision_base_url", "vision_model"):
            existing.pop(k, None)

    execute(
        "UPDATE users SET settings_json = %s WHERE id = %s",
        (json.dumps(existing), g.current_user["id"]),
    )
    return jsonify({"message": "Settings saved successfully."}), 200


@profile_bp.post("/settings/inspect-ai")
@token_required
def inspect_ai_models():
    us = _get_settings_dict(g.current_user)
    chat_cfg = resolve_ai_settings(us, task="chat")
    vision_cfg = resolve_ai_settings(us, task="vision")

    chat_caps = inspect_provider_capabilities(chat_cfg["provider"], chat_cfg["api_key"], chat_cfg["base_url"])
    if vision_cfg["provider"] == chat_cfg["provider"] and vision_cfg["api_key"] == chat_cfg["api_key"]:
        vision_caps = chat_caps
    else:
        vision_caps = inspect_provider_capabilities(vision_cfg["provider"], vision_cfg["api_key"], vision_cfg["base_url"])

    return jsonify({
        "chat_capabilities": chat_caps,
        "vision_capabilities": vision_caps,
    }), 200
