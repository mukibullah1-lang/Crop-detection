import json
from flask import Blueprint, g, jsonify, request
from models.db import execute, query_all, query_one
from routes.detection_routes import serialize_detection
from services.ai_service import AIConfigurationError, AIProviderError, generate_chat_reply
from utils.auth import token_required

chat_bp = Blueprint("chat", __name__, url_prefix="/api/chat")


def _get_user_settings(user_row: dict) -> dict:
    raw = user_row.get("settings_json")
    if not raw:
        return {}
    if isinstance(raw, dict):
        return raw
    try:
        return json.loads(raw)
    except Exception:
        return {}


@chat_bp.get("/conversations")
@token_required
def list_conversations():
    mode = (request.args.get("mode") or "general").strip()
    if mode not in ("general", "assistant"):
        mode = "general"

    rows = query_all(
        """
        SELECT c.*,
               (SELECT COUNT(*) FROM chat_messages m WHERE m.conversation_id = c.id) AS message_count
        FROM chat_conversations c
        WHERE c.user_id = %s AND c.mode = %s
        ORDER BY c.updated_at DESC
        """,
        (g.current_user["id"], mode),
    )
    for r in rows:
        r["created_at"] = r["created_at"].isoformat() if r.get("created_at") else None
        r["updated_at"] = r["updated_at"].isoformat() if r.get("updated_at") else None
    return jsonify({"conversations": rows}), 200


@chat_bp.post("/conversations")
@token_required
def create_conversation():
    data = request.get_json(silent=True) or {}
    mode = (data.get("mode") or "general").strip()
    if mode not in ("general", "assistant"):
        mode = "general"

    detection_id = data.get("detection_id")
    if detection_id is not None:
        det = query_one(
            "SELECT id, crop_name, disease_name FROM crop_detections WHERE id = %s AND user_id = %s",
            (detection_id, g.current_user["id"]),
        )
        if not det:
            return jsonify({"error": "Referenced crop detection was not found."}), 404
        default_title = f"{det['crop_name']} - {det['disease_name'] or 'Report Review'}"
    else:
        default_title = "New Assistant Session" if mode == "assistant" else "New TITANS AI Chat"

    title = (data.get("title") or default_title).strip()[:200]
    conv_id, _ = execute(
        "INSERT INTO chat_conversations (user_id, mode, detection_id, title) VALUES (%s, %s, %s, %s)",
        (g.current_user["id"], mode, detection_id, title),
    )
    conv = query_one("SELECT * FROM chat_conversations WHERE id = %s", (conv_id,))
    conv["created_at"] = conv["created_at"].isoformat() if conv.get("created_at") else None
    conv["updated_at"] = conv["updated_at"].isoformat() if conv.get("updated_at") else None
    return jsonify({"conversation": conv}), 201


@chat_bp.get("/conversations/<int:conv_id>/messages")
@token_required
def get_messages(conv_id):
    conv = query_one(
        "SELECT * FROM chat_conversations WHERE id = %s AND user_id = %s",
        (conv_id, g.current_user["id"]),
    )
    if not conv:
        return jsonify({"error": "Conversation not found."}), 404

    msgs = query_all(
        "SELECT id, conversation_id, role, content, ai_provider, ai_model, created_at FROM chat_messages WHERE conversation_id = %s AND user_id = %s ORDER BY created_at ASC, id ASC",
        (conv_id, g.current_user["id"]),
    )
    for m in msgs:
        m["created_at"] = m["created_at"].isoformat() if m.get("created_at") else None

    conv["created_at"] = conv["created_at"].isoformat() if conv.get("created_at") else None
    conv["updated_at"] = conv["updated_at"].isoformat() if conv.get("updated_at") else None
    return jsonify({"conversation": conv, "messages": msgs}), 200


@chat_bp.delete("/conversations/<int:conv_id>")
@token_required
def delete_conversation(conv_id):
    conv = query_one(
        "SELECT id FROM chat_conversations WHERE id = %s AND user_id = %s",
        (conv_id, g.current_user["id"]),
    )
    if not conv:
        return jsonify({"error": "Conversation not found."}), 404

    execute("DELETE FROM chat_conversations WHERE id = %s AND user_id = %s", (conv_id, g.current_user["id"]))
    return jsonify({"message": "Conversation deleted."}), 200


@chat_bp.delete("/conversations/<int:conv_id>/messages")
@token_required
def clear_conversation_messages(conv_id):
    conv = query_one(
        "SELECT id FROM chat_conversations WHERE id = %s AND user_id = %s",
        (conv_id, g.current_user["id"]),
    )
    if not conv:
        return jsonify({"error": "Conversation not found."}), 404

    execute("DELETE FROM chat_messages WHERE conversation_id = %s AND user_id = %s", (conv_id, g.current_user["id"]))
    return jsonify({"message": "Conversation cleared."}), 200


@chat_bp.post("/conversations/<int:conv_id>/messages")
@token_required
def send_message(conv_id):
    conv = query_one(
        "SELECT * FROM chat_conversations WHERE id = %s AND user_id = %s",
        (conv_id, g.current_user["id"]),
    )
    if not conv:
        return jsonify({"error": "Conversation not found."}), 404

    data = request.get_json(silent=True) or {}
    content = (data.get("content") or "").strip()
    detection_id = data.get("detection_id") or conv.get("detection_id")

    if not content:
        return jsonify({"error": "Message content cannot be empty."}), 400

    # If caller attaches a new detection_id in assistant mode, update conversation reference
    if detection_id and detection_id != conv.get("detection_id"):
        det_check = query_one(
            "SELECT id FROM crop_detections WHERE id = %s AND user_id = %s",
            (detection_id, g.current_user["id"]),
        )
        if det_check:
            execute(
                "UPDATE chat_conversations SET detection_id = %s WHERE id = %s AND user_id = %s",
                (detection_id, conv_id, g.current_user["id"]),
            )
        else:
            detection_id = conv.get("detection_id")

    user_msg_id, _ = execute(
        "INSERT INTO chat_messages (conversation_id, user_id, role, content) VALUES (%s, %s, 'user', %s)",
        (conv_id, g.current_user["id"], content),
    )

    history = query_all(
        "SELECT role, content FROM chat_messages WHERE conversation_id = %s AND user_id = %s ORDER BY created_at ASC, id ASC",
        (conv_id, g.current_user["id"]),
    )

    detection_context = None
    recent_detections = None
    if conv["mode"] == "assistant":
        if detection_id:
            det_row = query_one(
                "SELECT * FROM crop_detections WHERE id = %s AND user_id = %s",
                (detection_id, g.current_user["id"]),
            )
            if det_row:
                detection_context = serialize_detection(det_row)
        recent_detections = query_all(
            "SELECT id, crop_name, health_status, disease_name, created_at FROM crop_detections WHERE user_id = %s ORDER BY created_at DESC LIMIT 5",
            (g.current_user["id"],),
        )

    try:
        ai_res = generate_chat_reply(
            history_messages=history,
            mode=conv["mode"],
            detection_context=detection_context,
            recent_detections=recent_detections,
            user_settings=_get_user_settings(g.current_user),
        )
    except AIConfigurationError as exc:
        return jsonify({"error": str(exc), "code": "AI_CONFIG_ERROR"}), 400
    except AIProviderError as exc:
        return jsonify({"error": str(exc), "code": "AI_PROVIDER_ERROR"}), exc.status_code

    asst_msg_id, _ = execute(
        """
        INSERT INTO chat_messages (conversation_id, user_id, role, content, ai_provider, ai_model)
        VALUES (%s, %s, 'assistant', %s, %s, %s)
        """,
        (conv_id, g.current_user["id"], ai_res["content"], ai_res["ai_provider"], ai_res["ai_model"]),
    )

    # Auto-rename generic title from first prompt
    if conv["title"] in ("New TITANS AI Chat", "New Assistant Session", "New Conversation"):
        new_title = content[:60] + ("..." if len(content) > 60 else "")
        execute("UPDATE chat_conversations SET title = %s WHERE id = %s", (new_title, conv_id))

    user_msg = query_one("SELECT * FROM chat_messages WHERE id = %s", (user_msg_id,))
    asst_msg = query_one("SELECT * FROM chat_messages WHERE id = %s", (asst_msg_id,))
    for m in (user_msg, asst_msg):
        m["created_at"] = m["created_at"].isoformat() if m.get("created_at") else None

    return jsonify({
        "user_message": user_msg,
        "assistant_message": asst_msg,
    }), 201
