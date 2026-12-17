import json
from flask import Blueprint, jsonify, request
from models.db import query_all, query_one
from utils.auth import token_required

knowledge_bp = Blueprint("knowledge", __name__, url_prefix="/api/knowledge")


def _serialize_crop(row: dict) -> dict:
    diseases = row.get("common_diseases")
    if isinstance(diseases, str):
        try:
            diseases = json.loads(diseases)
        except Exception:
            diseases = []
    elif not isinstance(diseases, list):
        diseases = []

    return {
        "id": row["id"],
        "crop_name": row["crop_name"],
        "scientific_name": row["scientific_name"],
        "category": row["category"],
        "climate": row.get("climate") or "",
        "soil_type": row.get("soil_type") or "",
        "water_needs": row.get("water_needs") or "",
        "growing_season": row.get("growing_season") or "",
        "common_diseases": diseases,
        "fertilizer_guide": row.get("fertilizer_guide") or "",
        "irrigation_guide": row.get("irrigation_guide") or "",
        "organic_care": row.get("organic_care") or "",
        "description": row.get("description") or "",
        "image_key": row.get("image_key") or "vegetables",
    }


@knowledge_bp.get("")
@token_required
def list_knowledge():
    category = (request.args.get("category") or "").strip()
    search = (request.args.get("search") or "").strip()

    sql = "SELECT * FROM crop_knowledge WHERE 1=1"
    params = []

    if category and category != "All":
        sql += " AND category = %s"
        params.append(category)

    if search:
        like = f"%{search}%"
        sql += " AND (crop_name LIKE %s OR scientific_name LIKE %s OR description LIKE %s)"
        params.extend([like, like, like])

    sql += " ORDER BY crop_name ASC"
    rows = query_all(sql, tuple(params))
    return jsonify({"crops": [_serialize_crop(r) for r in rows]}), 200


@knowledge_bp.get("/<int:crop_id>")
@token_required
def get_knowledge_item(crop_id):
    row = query_one("SELECT * FROM crop_knowledge WHERE id = %s", (crop_id,))
    if not row:
        return jsonify({"error": "Crop entry not found."}), 404
    return jsonify({"crop": _serialize_crop(row)}), 200
