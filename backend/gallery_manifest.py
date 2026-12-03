import base64
import hashlib
import json
import logging
import os
import time
from datetime import datetime, timezone
from urllib.parse import quote

import httpx


def _public_item(doc: dict) -> dict:
    media_id = str(doc["id"])
    updated_at = doc.get("updated_at")
    url = doc.get("cloudinary_url") or f"/api/media/file/{media_id}"
    if updated_at and url.startswith("/"):
        url = f"{url}?v={quote(str(updated_at), safe='')}"
    item = {
        "id": media_id,
        "category": str(doc["category"]),
        "order": int(doc.get("order", 0)),
        "url": url,
    }
    if doc.get("procedure"):
        item["procedure"] = str(doc["procedure"])
    if doc.get("featured"):
        item["featured"] = True
    if updated_at:
        item["updated_at"] = str(updated_at)
    if str(doc.get("filename", "")).startswith("ilustrativa-ia-"):
        item["illustrative"] = True
    return item


def _cloudinary_signature(params: dict[str, str], api_secret: str) -> str:
    to_sign = "&".join(f"{key}={params[key]}" for key in sorted(params))
    return hashlib.sha1(f"{to_sign}{api_secret}".encode("utf-8")).hexdigest()


async def publish_gallery_manifest(media_collection) -> bool:
    cloud = os.environ.get("CLOUDINARY_CLOUD_NAME", "").strip()
    api_key = os.environ.get("CLOUDINARY_API_KEY", "").strip()
    api_secret = os.environ.get("CLOUDINARY_API_SECRET", "").strip()
    public_id = os.environ.get(
        "CLOUDINARY_GALLERY_MANIFEST_PUBLIC_ID",
        "senhorita-m/gallery-manifest.json",
    ).strip()
    if not cloud or not api_key or not api_secret or not public_id.endswith(".json"):
        return False

    docs = await media_collection.find(
        {},
        {"_id": 0, "data": 0},
    ).sort([("category", 1), ("order", 1)]).to_list(2000)
    categories = {}
    for doc in docs:
        category = str(doc.get("category", "")).strip()
        if not category or not doc.get("id"):
            continue
        categories.setdefault(category, []).append(_public_item(doc))

    manifest = {
        "schemaVersion": 1,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "categories": categories,
    }
    raw = json.dumps(manifest, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    timestamp = str(int(time.time()))
    params = {
        # The manifest is versioned by its upload response and fetched with no-store.
        # CDN invalidation is unnecessary for replacing this raw asset.
        "overwrite": "true",
        "public_id": public_id,
        "timestamp": timestamp,
    }
    data = {
        **params,
        "api_key": api_key,
        "signature": _cloudinary_signature(params, api_secret),
    }
    endpoint = f"https://api.cloudinary.com/v1_1/{cloud}/raw/upload"

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                endpoint,
                data=data,
                files={"file": ("gallery-manifest.json", raw, "application/json")},
            )
            response.raise_for_status()
            return True
    except Exception as exc:
        logging.getLogger(__name__).warning(
            "Cloudinary manifest upload rejected (%s): %s",
            type(exc).__name__, str(exc)[:200],
        )
        return False
