import json
import os
import re
import time
import requests


class AIConfigurationError(Exception):
    pass


class AIProviderError(Exception):
    def __init__(self, message, status_code=502):
        super().__init__(message)
        self.status_code = status_code


PROVIDER_DEFAULTS = {
    "grok": {
        "base_url": "https://api.x.ai/v1",
        "default_chat": "grok-3-mini",
        "default_vision": "grok-2-vision-1212",
    },
    "openai": {
        "base_url": "https://api.openai.com/v1",
        "default_chat": "gpt-4o-mini",
        "default_vision": "gpt-4o",
    },
    "groq": {
        "base_url": "https://api.groq.com/openai/v1",
        "default_chat": "llama-3.3-70b-versatile",
        "default_vision": "meta-llama/llama-4-scout-17b-16e-instruct",
    },
    "openrouter": {
        "base_url": "https://openrouter.ai/api/v1",
        "default_chat": "x-ai/grok-3-mini",
        "default_vision": "google/gemini-2.0-flash-001",
    },
    "gemini": {
        "base_url": "https://generativelanguage.googleapis.com/v1beta",
        "default_chat": "gemini-2.5-flash",
        "default_vision": "gemini-2.5-flash",
    },
}

_MODEL_CACHE = {}
CACHE_TTL_SECONDS = 300


def _is_vision_model_id(provider: str, model_id: str) -> bool:
    mid = (model_id or "").lower()
    if provider == "grok":
        return any(tag in mid for tag in ("vision", "grok-4", "grok-2-vision"))
    if provider == "openai":
        return any(tag in mid for tag in ("gpt-4o", "gpt-4.1", "gpt-4-turbo", "o1", "o3", "vision"))
    if provider == "groq":
        return any(tag in mid for tag in ("vision", "llama-4-scout", "llama-4-maverick"))
    if provider == "gemini":
        return "gemini" in mid and "embedding" not in mid
    if provider == "openrouter":
        return any(tag in mid for tag in ("vision", "gpt-4o", "gemini", "grok-2-vision", "grok-4", "claude-3"))
    return "vision" in mid


def resolve_ai_settings(user_settings: dict = None, task: str = "chat") -> dict:
    """
    Resolves provider, api_key, base_url, and preferred model from user settings
    (if overridden by the user) or backend .env variables.
    """
    us = user_settings or {}

    if task == "vision":
        vision_key = (us.get("vision_api_key") or os.getenv("VISION_API_KEY") or "").strip()
        vision_provider = (us.get("vision_provider") or os.getenv("VISION_PROVIDER") or "").strip().lower()
        if vision_key and vision_provider:
            defaults = PROVIDER_DEFAULTS.get(vision_provider, PROVIDER_DEFAULTS["grok"])
            return {
                "provider": vision_provider,
                "api_key": vision_key,
                "base_url": (us.get("vision_base_url") or os.getenv("VISION_BASE_URL") or defaults["base_url"]).rstrip("/"),
                "model": (us.get("vision_model") or os.getenv("VISION_MODEL") or "").strip(),
            }

    provider = (us.get("ai_provider") or os.getenv("AI_PROVIDER") or "grok").strip().lower()
    defaults = PROVIDER_DEFAULTS.get(provider, PROVIDER_DEFAULTS["grok"])
    api_key = (us.get("ai_api_key") or os.getenv("AI_API_KEY") or "").strip()
    base_url = (us.get("ai_base_url") or os.getenv("AI_BASE_URL") or defaults["base_url"]).rstrip("/")

    if task == "vision":
        model = (us.get("ai_vision_model") or os.getenv("AI_VISION_MODEL") or "").strip()
    else:
        model = (us.get("ai_chat_model") or os.getenv("AI_CHAT_MODEL") or "").strip()

    return {
        "provider": provider,
        "api_key": api_key,
        "base_url": base_url,
        "model": model,
    }


def inspect_provider_capabilities(provider: str, api_key: str, base_url: str) -> dict:
    """
    Queries the provider's /models endpoint to inspect available models and
    determine which models support text chat vs image vision inputs.
    """
    if not api_key:
        return {
            "ok": False,
            "provider": provider,
            "error": "No API key configured.",
            "models": [],
            "chat_models": [],
            "vision_models": [],
            "supports_vision": False,
        }

    cache_key = f"{provider}:{base_url}:{api_key[:12]}"
    cached = _MODEL_CACHE.get(cache_key)
    if cached and (time.time() - cached["ts"] < CACHE_TTL_SECONDS):
        return cached["data"]

    headers = {"User-Agent": "TITANS-AgriTech/1.0"}
    try:
        if provider == "gemini":
            url = f"{base_url}/models?key={api_key}"
            resp = requests.get(url, headers=headers, timeout=12)
            if not resp.ok:
                err_msg = _extract_error_message(resp)
                return {
                    "ok": False,
                    "provider": provider,
                    "error": err_msg,
                    "models": [],
                    "chat_models": [],
                    "vision_models": [],
                    "supports_vision": False,
                }
            payload = resp.json()
            all_models = [
                m["name"].replace("models/", "")
                for m in payload.get("models", [])
                if "generateContent" in m.get("supportedGenerationMethods", [])
            ]
        else:
            headers["Authorization"] = f"Bearer {api_key}"
            resp = requests.get(f"{base_url}/models", headers=headers, timeout=12)
            if not resp.ok:
                err_msg = _extract_error_message(resp)
                return {
                    "ok": False,
                    "provider": provider,
                    "error": err_msg,
                    "models": [],
                    "chat_models": [],
                    "vision_models": [],
                    "supports_vision": False,
                }
            payload = resp.json()
            all_models = [m.get("id") for m in payload.get("data", []) if m.get("id")]

        vision_models = [m for m in all_models if _is_vision_model_id(provider, m)]
        chat_models = [
            m for m in all_models
            if "embed" not in m.lower() and "tts" not in m.lower() and "whisper" not in m.lower()
        ]

        result = {
            "ok": True,
            "provider": provider,
            "error": None,
            "models": all_models,
            "chat_models": chat_models,
            "vision_models": vision_models,
            "supports_vision": len(vision_models) > 0,
        }
        _MODEL_CACHE[cache_key] = {"ts": time.time(), "data": result}
        return result
    except requests.RequestException as exc:
        return {
            "ok": False,
            "provider": provider,
            "error": f"Network error contacting {provider}: {exc}",
            "models": [],
            "chat_models": [],
            "vision_models": [],
            "supports_vision": False,
        }


def _extract_error_message(resp: requests.Response) -> str:
    try:
        data = resp.json()
        if isinstance(data, dict):
            if isinstance(data.get("error"), dict):
                return data["error"].get("message") or json.dumps(data["error"])
            return data.get("error") or data.get("message") or resp.text[:300]
    except Exception:
        pass
    return f"HTTP {resp.status_code}: {resp.text[:250]}"


def _pick_model(cfg: dict, task: str) -> str:
    """
    Selects an explicit model if configured, or inspects available models first.
    Ensures we do not blindly assume a non-vision model supports images.
    """
    provider = cfg["provider"]
    api_key = cfg["api_key"]
    base_url = cfg["base_url"]

    if not api_key:
        raise AIConfigurationError(
            "AI API key is not configured. Please add a valid API key in backend/.env or Settings."
        )

    caps = inspect_provider_capabilities(provider, api_key, base_url)
    if not caps["ok"]:
        raise AIProviderError(
            f"AI provider ({provider}) rejected capability check: {caps['error']}. "
            "Please verify your API key in backend/.env or Settings.",
            status_code=502,
        )

    explicit = cfg.get("model")
    if task == "vision":
        if explicit:
            if not _is_vision_model_id(provider, explicit) and explicit not in caps["vision_models"]:
                raise AIConfigurationError(
                    f"Configured model '{explicit}' on '{provider}' does not appear to support image inputs. "
                    f"Available vision models: {', '.join(caps['vision_models']) or 'none'}."
                )
            return explicit
        if caps["vision_models"]:
            # Prefer newer/stronger vision models if present
            for preferred in ("grok-4", "grok-2-vision-1212", "grok-2-vision", "gpt-4o", "gemini-2.5-flash", "gemini-2.0-flash"):
                for m in caps["vision_models"]:
                    if preferred in m.lower():
                        return m
            return caps["vision_models"][0]
        raise AIConfigurationError(
            f"The selected {provider} account has no vision-capable models available ({', '.join(caps['models'])}). "
            "Please configure a compatible vision AI model via VISION_PROVIDER / VISION_API_KEY in backend/.env or Settings."
        )

    # Chat task
    if explicit:
        return explicit
    if caps["chat_models"]:
        for preferred in ("grok-3-mini", "grok-3", "grok-4", "grok-2", "gpt-4o-mini", "gemini-2.5-flash", "llama-3.3-70b"):
            for m in caps["chat_models"]:
                if preferred in m.lower():
                    return m
        return caps["chat_models"][0]
    return PROVIDER_DEFAULTS.get(provider, PROVIDER_DEFAULTS["grok"])["default_chat"]


def _call_chat_completion(cfg: dict, model: str, messages: list, temperature: float = 0.4, max_tokens: int = 1600) -> str:
    provider = cfg["provider"]
    api_key = cfg["api_key"]
    base_url = cfg["base_url"]

    if provider == "gemini":
        return _call_gemini(base_url, api_key, model, messages, temperature, max_tokens)

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "User-Agent": "TITANS-AgriTech/1.0",
    }
    payload = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": max_tokens,
    }
    try:
        resp = requests.post(f"{base_url}/chat/completions", headers=headers, json=payload, timeout=60)
    except requests.RequestException as exc:
        raise AIProviderError(f"Failed to connect to {provider} API: {exc}", status_code=502)

    if not resp.ok:
        raise AIProviderError(f"{provider} API error: {_extract_error_message(resp)}", status_code=502)

    data = resp.json()
    choices = data.get("choices") or []
    if not choices:
        raise AIProviderError(f"{provider} returned no completion choices.", status_code=502)
    return choices[0].get("message", {}).get("content", "")


def _call_gemini(base_url: str, api_key: str, model: str, messages: list, temperature: float, max_tokens: int) -> str:
    system_texts = []
    contents = []
    for msg in messages:
        role = msg["role"]
        content = msg["content"]
        if role == "system":
            if isinstance(content, str):
                system_texts.append(content)
            continue
        gem_role = "model" if role == "assistant" else "user"
        parts = []
        if isinstance(content, str):
            parts.append({"text": content})
        elif isinstance(content, list):
            for item in content:
                if item.get("type") == "text":
                    parts.append({"text": item["text"]})
                elif item.get("type") == "image_url":
                    url = item["image_url"]["url"]
                    if url.startswith("data:"):
                        header, b64 = url.split(",", 1)
                        mime = header.split(";")[0].replace("data:", "")
                        parts.append({"inlineData": {"mimeType": mime, "data": b64}})
        contents.append({"role": gem_role, "parts": parts})

    payload = {
        "contents": contents,
        "generationConfig": {
            "temperature": temperature,
            "maxOutputTokens": max_tokens,
        },
    }
    if system_texts:
        payload["systemInstruction"] = {"parts": [{"text": "\n\n".join(system_texts)}]}

    url = f"{base_url}/models/{model}:generateContent?key={api_key}"
    try:
        resp = requests.post(url, json=payload, timeout=60)
    except requests.RequestException as exc:
        raise AIProviderError(f"Failed to connect to Gemini API: {exc}", status_code=502)

    if not resp.ok:
        raise AIProviderError(f"Gemini API error: {_extract_error_message(resp)}", status_code=502)

    data = resp.json()
    candidates = data.get("candidates") or []
    if not candidates:
        raise AIProviderError("Gemini returned no candidate response.", status_code=502)
    parts = candidates[0].get("content", {}).get("parts", [])
    return "".join(p.get("text", "") for p in parts)


def _parse_json_object(raw_text: str) -> dict:
    cleaned = (raw_text or "").strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1)
    else:
        brace_match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if brace_match:
            cleaned = brace_match.group(0)
    return json.loads(cleaned)


def _ensure_list(val) -> list:
    if isinstance(val, list):
        return [str(v).strip() for v in val if str(v).strip()]
    if isinstance(val, str) and val.strip():
        return [val.strip()]
    return []


def analyze_crop_image(image_data_uri: str, crop_hint: str = "", user_settings: dict = None) -> dict:
    """
    Sends the actual uploaded crop image to a verified vision-capable AI model
    and returns structured plant disease analysis. Never fabricates results.
    """
    cfg = resolve_ai_settings(user_settings=user_settings, task="vision")
    model = _pick_model(cfg, task="vision")

    hint_text = f"User crop hint (verify visually, do not blindly trust): {crop_hint}." if crop_hint else "No crop hint provided."

    prompt = (
        "You are an expert plant pathologist and agronomist for TITANS Smart Agriculture.\n"
        f"{hint_text}\n"
        "Carefully inspect the attached image and return ONLY a valid JSON object (no markdown outside JSON) with these exact keys:\n"
        "{\n"
        '  "is_plant": boolean (true ONLY if the image shows a real plant, crop, leaf, stem, root, fruit, vegetable, flower, or seed; false if not a plant),\n'
        '  "crop_name": string (common crop name, or "Unknown Plant", or "Not a Plant"),\n'
        '  "plant_species": string (scientific Latin species name if identifiable, else "Unknown"),\n'
        '  "health_status": string (one of: "Healthy", "Diseased", "Uncertain", "Not a Plant"),\n'
        '  "confidence_score": number (0 to 100),\n'
        '  "uncertainty_note": string (explicitly note any image blur, poor lighting, look-alike conditions, or uncertainty; empty string if confident),\n'
        '  "disease_name": string ("None (Healthy)" if healthy, "N/A" if not a plant, or specific disease/pest/deficiency name),\n'
        '  "severity": string (one of: "None", "Low", "Moderate", "High", "Critical", "Unknown"),\n'
        '  "visible_symptoms": [string, ...],\n'
        '  "possible_causes": [string, ...],\n'
        '  "treatment": [string, ...],\n'
        '  "organic_remedies": [string, ...],\n'
        '  "prevention_methods": [string, ...],\n'
        '  "fertilizer_suggestions": [string, ...],\n'
        '  "irrigation_suggestions": [string, ...],\n'
        '  "summary": string (clear 2-4 sentence diagnostic summary for the farmer)\n'
        "}\n"
        "Rules:\n"
        "1. If the image is NOT a plant/crop, set is_plant=false, health_status='Not a Plant', severity='None', and explain politely in summary.\n"
        "2. If the image is blurry, too dark, partial, or ambiguous, set health_status='Uncertain' or lower confidence_score below 70 and clearly explain the uncertainty in uncertainty_note.\n"
        "3. Never guess with fake certainty. Be scientifically accurate and practical."
    )

    messages = [
        {
            "role": "user",
            "content": [
                {"type": "text", "text": prompt},
                {"type": "image_url", "image_url": {"url": image_data_uri, "detail": "high"}},
            ],
        }
    ]

    raw_response = _call_chat_completion(cfg, model, messages, temperature=0.2, max_tokens=1600)
    try:
        parsed = _parse_json_object(raw_response)
    except Exception:
        raise AIProviderError("Vision AI returned an unreadable non-JSON response. Please try again.", status_code=502)

    is_plant = bool(parsed.get("is_plant", True))
    health_status = parsed.get("health_status", "Uncertain")
    if not is_plant:
        health_status = "Not a Plant"
    elif health_status not in ("Healthy", "Diseased", "Uncertain", "Not a Plant"):
        health_status = "Uncertain"

    try:
        confidence = round(max(0.0, min(100.0, float(parsed.get("confidence_score", 50)))), 2)
    except Exception:
        confidence = 50.0

    uncertainty_note = str(parsed.get("uncertainty_note") or "").strip()
    if is_plant and confidence < 70 and not uncertainty_note:
        uncertainty_note = (
            f"Moderate/low visual confidence ({confidence}%). Please capture a sharper, well-lit close-up of the affected leaf or stem."
        )

    severity = parsed.get("severity", "Unknown")
    if severity not in ("None", "Low", "Moderate", "High", "Critical", "Unknown"):
        severity = "Unknown"

    return {
        "is_plant": is_plant,
        "crop_name": str(parsed.get("crop_name") or ("Not a Plant" if not is_plant else "Unknown Plant"))[:120],
        "plant_species": str(parsed.get("plant_species") or "Unknown")[:160],
        "health_status": health_status,
        "confidence_score": confidence,
        "uncertainty_note": uncertainty_note,
        "disease_name": str(parsed.get("disease_name") or ("N/A" if not is_plant else "Uncertain"))[:180],
        "severity": severity,
        "visible_symptoms": _ensure_list(parsed.get("visible_symptoms")),
        "possible_causes": _ensure_list(parsed.get("possible_causes")),
        "treatment": _ensure_list(parsed.get("treatment")),
        "organic_remedies": _ensure_list(parsed.get("organic_remedies")),
        "prevention_methods": _ensure_list(parsed.get("prevention_methods")),
        "fertilizer_suggestions": _ensure_list(parsed.get("fertilizer_suggestions")),
        "irrigation_suggestions": _ensure_list(parsed.get("irrigation_suggestions")),
        "summary": str(parsed.get("summary") or "").strip(),
        "ai_provider": cfg["provider"],
        "ai_model": model,
        "raw_ai_response": raw_response,
    }


def generate_chat_reply(
    history_messages: list,
    mode: str = "general",
    detection_context: dict = None,
    recent_detections: list = None,
    user_settings: dict = None,
) -> dict:
    """
    Generates a response from Grok (or configured chat provider) for either:
    - mode == 'general': TITANS AI general-purpose chatbot (agriculture + math, science, coding, engineering, everyday topics)
    - mode == 'assistant': TITANS Agronomic AI Assistant grounded in the user's disease detection reports
    """
    cfg = resolve_ai_settings(user_settings=user_settings, task="chat")
    model = _pick_model(cfg, task="chat")

    if mode == "assistant":
        context_blocks = []
        if detection_context:
            context_blocks.append(
                "PRIMARY SELECTED CROP DETECTION REPORT:\n"
                + json.dumps(
                    {
                        "id": detection_context.get("id"),
                        "crop_name": detection_context.get("crop_name"),
                        "plant_species": detection_context.get("plant_species"),
                        "health_status": detection_context.get("health_status"),
                        "confidence_score": float(detection_context["confidence_score"])
                        if detection_context.get("confidence_score") is not None
                        else None,
                        "uncertainty_note": detection_context.get("uncertainty_note"),
                        "disease_name": detection_context.get("disease_name"),
                        "severity": detection_context.get("severity"),
                        "visible_symptoms": detection_context.get("visible_symptoms"),
                        "possible_causes": detection_context.get("possible_causes"),
                        "treatment": detection_context.get("treatment"),
                        "organic_remedies": detection_context.get("organic_remedies"),
                        "prevention_methods": detection_context.get("prevention_methods"),
                        "fertilizer_suggestions": detection_context.get("fertilizer_suggestions"),
                        "irrigation_suggestions": detection_context.get("irrigation_suggestions"),
                        "summary": detection_context.get("summary"),
                    },
                    indent=2,
                )
            )
        if recent_detections:
            brief_recent = [
                {
                    "id": d.get("id"),
                    "crop_name": d.get("crop_name"),
                    "health_status": d.get("health_status"),
                    "disease_name": d.get("disease_name"),
                    "created_at": str(d.get("created_at")),
                }
                for d in recent_detections[:5]
            ]
            context_blocks.append("RECENT USER SCANS SUMMARY:\n" + json.dumps(brief_recent, indent=2))

        system_prompt = (
            "You are the TITANS Smart Agriculture AI Assistant—a practical, empathetic agronomy specialist. "
            "Your role is to explain crop disease analysis reports in plain language, answer follow-up questions about "
            "the user's uploaded crop images, suggest actionable conventional and organic farming methods, explain "
            "treatment dosages/safety precautions, and give step-by-step follow-up schedules. "
            "Always reference the user's real detection data below when relevant, and never invent lab results that aren't in the report.\n\n"
            + ("\n\n".join(context_blocks) if context_blocks else "No prior scan is attached yet; ask if they want to select a scan or describe their crop.")
        )
    else:
        system_prompt = (
            "You are TITANS AI, the intelligent assistant of the TITANS Smart Agriculture platform ('One Intelligence. Every Crop. Smarter Farming.'). "
            "You are a capable general-purpose AI assistant: answer both agricultural questions (crop diseases, fertilizers, irrigation, soil science, "
            "organic farming, agritech) AND general questions across mathematics, science, programming, engineering, education, technology, and everyday life. "
            "Provide clear, structured, accurate answers using clean formatting."
        )

    messages = [{"role": "system", "content": system_prompt}]
    for m in history_messages[-16:]:
        messages.append({"role": m["role"], "content": m["content"]})

    reply_text = _call_chat_completion(cfg, model, messages, temperature=0.5, max_tokens=1600)
    return {
        "content": reply_text,
        "ai_provider": cfg["provider"],
        "ai_model": model,
    }
