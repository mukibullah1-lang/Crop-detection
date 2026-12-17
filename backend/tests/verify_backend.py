import io
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from PIL import Image
from werkzeug.datastructures import FileStorage
import app as titans_app
from services.ai_service import _is_vision_model_id, _parse_json_object
from services.image_service import get_uploads_root, process_and_save_crop_image
from utils.auth import create_access_token, decode_token, hash_password, verify_password


def run_checks():
    client = titans_app.app.test_client()

    # 1. Protected routes must return 401 without token
    for route in (
        "/api/dashboard/summary",
        "/api/detections",
        "/api/chat/conversations",
        "/api/knowledge",
        "/api/profile",
        "/api/settings",
        "/api/reports",
    ):
        resp = client.get(route)
        assert resp.status_code == 401, f"Expected 401 for {route}, got {resp.status_code}"

    # 2. Password hashing & JWT
    pw = hash_password("titans2026")
    assert verify_password("titans2026", pw)
    assert not verify_password("wrongpass", pw)
    tok = create_access_token(42, "farmer@titans.ai", remember_me=True)
    assert decode_token(tok)["sub"] == "42"

    # 3. Image validation & preprocessing
    buf = io.BytesIO()
    Image.new("RGB", (200, 150), (34, 139, 34)).save(buf, format="PNG")
    buf.seek(0)
    fs = FileStorage(stream=buf, filename="crop_leaf.png")
    img_res = process_and_save_crop_image(fs, 9999)
    assert img_res["width"] == 200 and img_res["height"] == 150
    saved = os.path.join(get_uploads_root(), img_res["stored_filename"])
    assert os.path.exists(saved)
    os.remove(saved)
    os.rmdir(os.path.dirname(saved))

    # 4. AI helpers
    assert _is_vision_model_id("grok", "grok-2-vision-1212")
    assert not _is_vision_model_id("grok", "grok-3-mini")
    parsed = _parse_json_object('```json\n{"is_plant": true, "crop_name": "Tomato"}\n```')
    assert parsed["crop_name"] == "Tomato"

    print("ALL BACKEND UNIT & ROUTE PROTECTION CHECKS PASSED")


if __name__ == "__main__":
    run_checks()
