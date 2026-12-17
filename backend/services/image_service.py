import base64
import io
import os
import uuid
from PIL import Image, ImageOps

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}
MAX_IMAGE_BYTES = 15 * 1024 * 1024  # 15 MB upload limit
MAX_DIMENSION = 1600


def get_uploads_root():
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "uploads"))
    os.makedirs(root, exist_ok=True)
    return root


def is_allowed_extension(filename: str) -> bool:
    if not filename or "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in ALLOWED_EXTENSIONS


def process_and_save_crop_image(file_storage, user_id: int) -> dict:
    """
    Validates, optimizes, saves the uploaded crop image to disk,
    and returns metadata + base64 data URI for Vision AI inference.
    """
    original_filename = file_storage.filename or "crop.jpg"
    if not is_allowed_extension(original_filename):
        raise ValueError("Unsupported image format. Please upload JPG, JPEG, PNG, or WEBP.")

    raw_bytes = file_storage.read()
    if not raw_bytes:
        raise ValueError("Uploaded file is empty.")
    if len(raw_bytes) > MAX_IMAGE_BYTES:
        raise ValueError("Image size exceeds 15 MB limit.")

    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img.verify()
        img = Image.open(io.BytesIO(raw_bytes))
        img = ImageOps.exif_transpose(img)
    except Exception:
        raise ValueError("Invalid or corrupted image file.")

    # Convert palette/alpha cleanly for JPEG analysis while preserving readable colors
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    elif img.mode == "RGBA":
        bg = Image.new("RGB", img.size, (255, 255, 255))
        bg.paste(img, mask=img.split()[3])
        img = bg

    # Resize down if larger than MAX_DIMENSION to keep upload & inference fast
    width, height = img.size
    if max(width, height) > MAX_DIMENSION:
        img.thumbnail((MAX_DIMENSION, MAX_DIMENSION), Image.Resampling.LANCZOS)

    ext = original_filename.rsplit(".", 1)[1].lower()
    save_format = "WEBP" if ext == "webp" else ("PNG" if ext == "png" else "JPEG")
    mime_type = f"image/{'jpeg' if save_format == 'JPEG' else save_format.lower()}"

    user_dir = os.path.join(get_uploads_root(), str(user_id))
    os.makedirs(user_dir, exist_ok=True)
    stored_filename = f"{uuid.uuid4().hex}.{ext}"
    stored_path = os.path.join(user_dir, stored_filename)

    save_kwargs = {"optimize": True}
    if save_format in ("JPEG", "WEBP"):
        save_kwargs["quality"] = 88
    img.save(stored_path, format=save_format, **save_kwargs)

    # Create JPEG buffer for Vision API base64 payload (broadest compatibility across Grok/OpenAI/Gemini)
    ai_buf = io.BytesIO()
    img.save(ai_buf, format="JPEG", quality=88, optimize=True)
    b64_data = base64.b64encode(ai_buf.getvalue()).decode("ascii")
    data_uri = f"data:image/jpeg;base64,{b64_data}"

    return {
        "stored_filename": f"{user_id}/{stored_filename}",
        "original_filename": original_filename[:255],
        "mime_type": mime_type,
        "data_uri": data_uri,
        "base64_jpeg": b64_data,
        "width": img.size[0],
        "height": img.size[1],
    }
