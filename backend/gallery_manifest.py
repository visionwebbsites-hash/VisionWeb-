import base64
import json
import os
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


async def publish_gallery_manifest(media_collection) -> bool:
    token = os.environ.get("GALLERY_MANIFEST_GITHUB_TOKEN", "").strip()
    branch = os.environ.get("GALLERY_MANIFEST_BRANCH", "").strip()
    if not token or not branch:
        return False

    repository = os.environ.get(
        "GALLERY_MANIFEST_REPOSITORY",
        "visionwebbsites-hash/VisionWeb-",
    ).strip()
    path = os.environ.get(
        "GALLERY_MANIFEST_PATH",
        "frontend/public/gallery-manifest.json",
    ).strip()
    if not repository or not path or "/" not in repository:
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
    encoded = base64.b64encode(
        json.dumps(manifest, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ).decode("ascii")
    url = f"https://api.github.com/repos/{repository}/contents/{path}"
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {token}",
        "X-GitHub-Api-Version": "2022-11-28",
    }

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            current = await client.get(url, headers=headers, params={"ref": branch})
            sha = None
            if current.status_code == 200:
                sha = current.json().get("sha")
            elif current.status_code != 404:
                current.raise_for_status()

            payload = {
                "message": "Refresh public gallery manifest",
                "content": encoded,
                "branch": branch,
            }
            if sha:
                payload["sha"] = sha
            response = await client.put(url, headers=headers, json=payload)
            response.raise_for_status()
            return True
    except Exception:
        return False
