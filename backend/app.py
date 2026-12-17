import os
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS

# Load backend/.env before importing modules that read env vars
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

from models.db import check_db_health
from routes.auth_routes import auth_bp
from routes.chat_routes import chat_bp
from routes.dashboard_routes import dashboard_bp
from routes.detection_routes import detection_bp
from routes.knowledge_routes import knowledge_bp
from routes.profile_routes import profile_bp


def create_app():
    app = Flask(__name__)
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "titans-smart-agri-dev-secret-key-2026-secure")
    app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024  # 16 MB

    CORS(
        app,
        resources={r"/api/*": {"origins": ["http://localhost:5173", "http://127.0.0.1:5173", "*"]}},
        supports_credentials=True,
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(detection_bp)
    app.register_blueprint(chat_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(knowledge_bp)
    app.register_blueprint(profile_bp)

    @app.get("/api/health")
    def health():
        db_ok, db_err = check_db_health()
        return jsonify({
            "status": "ok" if db_ok else "degraded",
            "service": "TITANS Backend API",
            "database": "connected" if db_ok else f"error: {db_err}",
            "ai_provider": os.getenv("AI_PROVIDER", "gemini"),
        }), 200 if db_ok else 503

    @app.errorhandler(413)
    def too_large(_err):
        return jsonify({"error": "File is too large. Maximum upload size is 15 MB."}), 413

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "API endpoint not found."}), 404

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "true").lower() == "true"
    app.run(host="0.0.0.0", port=port, debug=debug)
