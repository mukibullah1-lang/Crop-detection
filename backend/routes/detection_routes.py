import json
import os
from flask import Blueprint, g, jsonify, request, send_file
from models.db import execute, query_all, query_one
from services.ai_service import AIConfigurationError, AIProviderError, analyze_crop_image
from services.image_service import get_uploads_root, process_and_save_crop_image
from utils.auth import token_required

detection_bp = Blueprint("detections", __name__, url_prefix="/api/detections")


def _parse_json_field(val):
    if val is None:
        return []
    if isinstance(val, list):
        return val
    try:
        parsed = json.loads(val)
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


def serialize_detection(row: dict) -> dict:
    if not row:
        return None
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "image_filename": row["image_filename"],
        "original_filename": row.get("original_filename"),
        "image_mime": row.get("image_mime"),
        "image_url": f"/api/detections/{row['id']}/image",
        "crop_hint": row.get("crop_hint") or "",
        "is_plant": bool(row.get("is_plant")),
        "crop_name": row.get("crop_name") or "Unknown",
        "plant_species": row.get("plant_species") or "Unknown",
        "health_status": row.get("health_status") or "Uncertain",
        "confidence_score": float(row["confidence_score"]) if row.get("confidence_score") is not None else None,
        "uncertainty_note": row.get("uncertainty_note") or "",
        "disease_name": row.get("disease_name") or "",
        "severity": row.get("severity") or "Unknown",
        "visible_symptoms": _parse_json_field(row.get("visible_symptoms")),
        "possible_causes": _parse_json_field(row.get("possible_causes")),
        "treatment": _parse_json_field(row.get("treatment")),
        "organic_remedies": _parse_json_field(row.get("organic_remedies")),
        "prevention_methods": _parse_json_field(row.get("prevention_methods")),
        "fertilizer_suggestions": _parse_json_field(row.get("fertilizer_suggestions")),
        "irrigation_suggestions": _parse_json_field(row.get("irrigation_suggestions")),
        "summary": row.get("summary") or "",
        "ai_provider": row.get("ai_provider") or "",
        "ai_model": row.get("ai_model") or "",
        "user_notes": row.get("user_notes") or "",
        "created_at": row["created_at"].isoformat() if row.get("created_at") else None,
    }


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


@detection_bp.post("/analyze")
@token_required
def analyze_crop():
    if "image" not in request.files:
        return jsonify({"error": "No image file provided. Please upload a JPG, JPEG, PNG, or WEBP image."}), 400

    file_storage = request.files["image"]
    crop_hint = (request.form.get("crop_hint") or "").strip()[:100]
    user_notes = (request.form.get("user_notes") or "").strip()[:2000]

    try:
        img_info = process_and_save_crop_image(file_storage, g.current_user["id"])
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    saved_disk_path = os.path.join(get_uploads_root(), img_info["stored_filename"])
    user_settings = _get_user_settings(g.current_user)

    try:
        analysis = analyze_crop_image(
            image_data_uri=img_info["data_uri"],
            crop_hint=crop_hint,
            user_settings=user_settings,
        )
    except AIConfigurationError as exc:
        if os.path.exists(saved_disk_path):
            os.remove(saved_disk_path)
        return jsonify({"error": str(exc), "code": "AI_CONFIG_ERROR"}), 400
    except AIProviderError as exc:
        if os.path.exists(saved_disk_path):
            os.remove(saved_disk_path)
        return jsonify({"error": str(exc), "code": "AI_PROVIDER_ERROR"}), exc.status_code

    det_id, _ = execute(
        """
        INSERT INTO crop_detections (
            user_id, image_filename, original_filename, image_mime, crop_hint,
            is_plant, crop_name, plant_species, health_status, confidence_score,
            uncertainty_note, disease_name, severity, visible_symptoms, possible_causes,
            treatment, organic_remedies, prevention_methods, fertilizer_suggestions,
            irrigation_suggestions, summary, ai_provider, ai_model, raw_ai_response, user_notes
        ) VALUES (
            %s, %s, %s, %s, %s,
            %s, %s, %s, %s, %s,
            %s, %s, %s, %s, %s,
            %s, %s, %s, %s,
            %s, %s, %s, %s, %s, %s
        )
        """,
        (
            g.current_user["id"],
            img_info["stored_filename"],
            img_info["original_filename"],
            img_info["mime_type"],
            crop_hint or None,
            1 if analysis["is_plant"] else 0,
            analysis["crop_name"],
            analysis["plant_species"],
            analysis["health_status"],
            analysis["confidence_score"],
            analysis["uncertainty_note"],
            analysis["disease_name"],
            analysis["severity"],
            json.dumps(analysis["visible_symptoms"]),
            json.dumps(analysis["possible_causes"]),
            json.dumps(analysis["treatment"]),
            json.dumps(analysis["organic_remedies"]),
            json.dumps(analysis["prevention_methods"]),
            json.dumps(analysis["fertilizer_suggestions"]),
            json.dumps(analysis["irrigation_suggestions"]),
            analysis["summary"],
            analysis["ai_provider"],
            analysis["ai_model"],
            analysis["raw_ai_response"],
            user_notes or None,
        ),
    )

    row = query_one(
        "SELECT * FROM crop_detections WHERE id = %s AND user_id = %s",
        (det_id, g.current_user["id"]),
    )
    return jsonify({"detection": serialize_detection(row)}), 201


@detection_bp.get("")
@token_required
def list_detections():
    status = (request.args.get("status") or "").strip()
    search = (request.args.get("search") or "").strip()
    limit = min(int(request.args.get("limit", 50)), 200)
    offset = max(int(request.args.get("offset", 0)), 0)

    sql = "SELECT * FROM crop_detections WHERE user_id = %s"
    params = [g.current_user["id"]]

    if status and status != "All":
        sql += " AND health_status = %s"
        params.append(status)

    if search:
        like = f"%{search}%"
        sql += " AND (crop_name LIKE %s OR disease_name LIKE %s OR plant_species LIKE %s OR summary LIKE %s)"
        params.extend([like, like, like, like])

    sql += " ORDER BY created_at DESC LIMIT %s OFFSET %s"
    params.extend([limit, offset])

    rows = query_all(sql, tuple(params))
    return jsonify({"detections": [serialize_detection(r) for r in rows]}), 200


@detection_bp.get("/<int:detection_id>")
@token_required
def get_detection(detection_id):
    row = query_one(
        "SELECT * FROM crop_detections WHERE id = %s AND user_id = %s",
        (detection_id, g.current_user["id"]),
    )
    if not row:
        return jsonify({"error": "Detection record not found."}), 404
    return jsonify({"detection": serialize_detection(row)}), 200


@detection_bp.patch("/<int:detection_id>")
@token_required
def update_detection(detection_id):
    data = request.get_json(silent=True) or {}
    user_notes = (data.get("user_notes") or "").strip()[:2000]
    row = query_one(
        "SELECT id FROM crop_detections WHERE id = %s AND user_id = %s",
        (detection_id, g.current_user["id"]),
    )
    if not row:
        return jsonify({"error": "Detection record not found."}), 404

    execute(
        "UPDATE crop_detections SET user_notes = %s WHERE id = %s AND user_id = %s",
        (user_notes, detection_id, g.current_user["id"]),
    )
    updated = query_one(
        "SELECT * FROM crop_detections WHERE id = %s AND user_id = %s",
        (detection_id, g.current_user["id"]),
    )
    return jsonify({"detection": serialize_detection(updated)}), 200


@detection_bp.delete("/<int:detection_id>")
@token_required
def delete_detection(detection_id):
    row = query_one(
        "SELECT id, image_filename FROM crop_detections WHERE id = %s AND user_id = %s",
        (detection_id, g.current_user["id"]),
    )
    if not row:
        return jsonify({"error": "Detection record not found."}), 404

    execute("DELETE FROM crop_detections WHERE id = %s AND user_id = %s", (detection_id, g.current_user["id"]))

    file_path = os.path.join(get_uploads_root(), row["image_filename"])
    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except OSError:
            pass

    return jsonify({"message": "Detection deleted successfully."}), 200


@detection_bp.get("/<int:detection_id>/image")
@token_required
def get_detection_image(detection_id):
    row = query_one(
        "SELECT image_filename, image_mime FROM crop_detections WHERE id = %s AND user_id = %s",
        (detection_id, g.current_user["id"]),
    )
    if not row:
        return jsonify({"error": "Image not found."}), 404

    uploads_root = get_uploads_root()
    full_path = os.path.abspath(os.path.join(uploads_root, row["image_filename"]))
    if not full_path.startswith(uploads_root) or not os.path.exists(full_path):
        return jsonify({"error": "Image file missing from storage."}), 404

    return send_file(full_path, mimetype=row.get("image_mime") or "image/jpeg")


@detection_bp.post("/<int:detection_id>/feedback")
@token_required
def submit_detection_feedback(detection_id):
    row = query_one(
        "SELECT id FROM crop_detections WHERE id = %s AND user_id = %s",
        (detection_id, g.current_user["id"]),
    )
    if not row:
        return jsonify({"error": "Detection record not found."}), 404

    data = request.get_json(silent=True) or {}
    rating = int(data.get("rating", 5))
    rating = max(1, min(5, rating))
    is_accurate = 1 if data.get("is_accurate", True) else 0
    comment = (data.get("comment") or "").strip()[:1000]

    fb_id, _ = execute(
        """
        INSERT INTO user_feedback (user_id, detection_id, rating, is_accurate, category, comment)
        VALUES (%s, %s, %s, %s, %s, %s)
        """,
        (g.current_user["id"], detection_id, rating, is_accurate, "detection", comment or None),
    )
    return jsonify({"id": fb_id, "message": "Thank you for your feedback."}), 201
