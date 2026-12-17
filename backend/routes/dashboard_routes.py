import csv
import io
import json
from flask import Blueprint, Response, g, jsonify, request
from models.db import query_all, query_one
from routes.detection_routes import serialize_detection
from utils.auth import token_required

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api")


@dashboard_bp.get("/dashboard/summary")
@token_required
def dashboard_summary():
    uid = g.current_user["id"]

    counts = query_one(
        """
        SELECT
            COUNT(*) AS total_scans,
            SUM(CASE WHEN health_status = 'Healthy' THEN 1 ELSE 0 END) AS healthy_crops,
            SUM(CASE WHEN health_status = 'Diseased' THEN 1 ELSE 0 END) AS diseased_crops,
            SUM(CASE WHEN health_status IN ('Uncertain', 'Not a Plant') THEN 1 ELSE 0 END) AS other_scans,
            COUNT(DISTINCT CASE WHEN is_plant = 1 AND crop_name NOT IN ('Unknown', 'Unknown Plant', 'Not a Plant') THEN crop_name END) AS total_identified_crops
        FROM crop_detections
        WHERE user_id = %s
        """,
        (uid,),
    ) or {}

    recent_rows = query_all(
        "SELECT * FROM crop_detections WHERE user_id = %s ORDER BY created_at DESC LIMIT 6",
        (uid,),
    )

    crop_stats = query_all(
        """
        SELECT
            crop_name AS name,
            COUNT(*) AS total,
            SUM(CASE WHEN health_status = 'Healthy' THEN 1 ELSE 0 END) AS healthy,
            SUM(CASE WHEN health_status = 'Diseased' THEN 1 ELSE 0 END) AS diseased
        FROM crop_detections
        WHERE user_id = %s AND is_plant = 1
        GROUP BY crop_name
        ORDER BY total DESC
        LIMIT 8
        """,
        (uid,),
    )

    disease_stats = query_all(
        """
        SELECT
            COALESCE(NULLIF(disease_name, ''), 'Unspecified') AS name,
            COUNT(*) AS count
        FROM crop_detections
        WHERE user_id = %s AND health_status = 'Diseased'
        GROUP BY disease_name
        ORDER BY count DESC
        LIMIT 8
        """,
        (uid,),
    )

    trend_rows = query_all(
        """
        SELECT
            DATE_FORMAT(created_at, '%%Y-%%m-%%d') AS date,
            COUNT(*) AS total,
            SUM(CASE WHEN health_status = 'Healthy' THEN 1 ELSE 0 END) AS healthy,
            SUM(CASE WHEN health_status = 'Diseased' THEN 1 ELSE 0 END) AS diseased
        FROM crop_detections
        WHERE user_id = %s
        GROUP BY DATE_FORMAT(created_at, '%%Y-%%m-%%d')
        ORDER BY date ASC
        LIMIT 14
        """,
        (uid,),
    )

    recent_chats = query_all(
        """
        SELECT id, mode, title, updated_at
        FROM chat_conversations
        WHERE user_id = %s
        ORDER BY updated_at DESC
        LIMIT 5
        """,
        (uid,),
    )

    activity = []
    for r in recent_rows[:5]:
        activity.append({
            "type": "scan",
            "id": r["id"],
            "title": f"Scanned {r['crop_name']}",
            "subtitle": f"{r['health_status']} • {r['disease_name'] or 'No disease'}",
            "timestamp": r["created_at"].isoformat() if r.get("created_at") else None,
        })
    for c in recent_chats:
        activity.append({
            "type": "chat",
            "id": c["id"],
            "mode": c["mode"],
            "title": c["title"],
            "subtitle": "AI Assistant" if c["mode"] == "assistant" else "TITANS AI Chat",
            "timestamp": c["updated_at"].isoformat() if c.get("updated_at") else None,
        })
    activity.sort(key=lambda x: x["timestamp"] or "", reverse=True)

    return jsonify({
        "metrics": {
            "total_scans": int(counts.get("total_scans") or 0),
            "healthy_crops": int(counts.get("healthy_crops") or 0),
            "diseased_crops": int(counts.get("diseased_crops") or 0),
            "other_scans": int(counts.get("other_scans") or 0),
            "total_identified_crops": int(counts.get("total_identified_crops") or 0),
        },
        "recent_detections": [serialize_detection(r) for r in recent_rows],
        "crop_statistics": [
            {
                "name": r["name"],
                "total": int(r["total"]),
                "healthy": int(r["healthy"] or 0),
                "diseased": int(r["diseased"] or 0),
            }
            for r in crop_stats
        ],
        "disease_statistics": [
            {"name": r["name"], "count": int(r["count"])} for r in disease_stats
        ],
        "scan_trend": [
            {
                "date": r["date"],
                "total": int(r["total"]),
                "healthy": int(r["healthy"] or 0),
                "diseased": int(r["diseased"] or 0),
            }
            for r in trend_rows
        ],
        "recent_activity": activity[:8],
    }), 200


@dashboard_bp.get("/reports")
@token_required
def list_reports():
    uid = g.current_user["id"]
    rows = query_all(
        "SELECT * FROM crop_detections WHERE user_id = %s ORDER BY created_at DESC",
        (uid,),
    )
    reports = [serialize_detection(r) for r in rows]
    return jsonify({"reports": reports}), 200


@dashboard_bp.get("/reports/export")
@token_required
def export_all_reports_csv():
    uid = g.current_user["id"]
    rows = query_all(
        "SELECT * FROM crop_detections WHERE user_id = %s ORDER BY created_at DESC",
        (uid,),
    )
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Report ID",
        "Date",
        "Crop Name",
        "Species",
        "Health Status",
        "Disease Name",
        "Severity",
        "Confidence (%)",
        "Summary",
        "AI Model",
    ])
    for r in rows:
        writer.writerow([
            r["id"],
            r["created_at"].isoformat() if r.get("created_at") else "",
            r.get("crop_name", ""),
            r.get("plant_species", ""),
            r.get("health_status", ""),
            r.get("disease_name", ""),
            r.get("severity", ""),
            r.get("confidence_score", ""),
            r.get("summary", ""),
            f"{r.get('ai_provider', '')}/{r.get('ai_model', '')}",
        ])

    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=titans_crop_reports.csv"},
    )
