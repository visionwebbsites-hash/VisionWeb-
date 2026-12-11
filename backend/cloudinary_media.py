import hashlib
import os
import time

import httpx


def configured() -> bool:
    return all(
        os.environ.get(name, "").strip()
        for name in (
            "CLOUDINARY_CLOUD_NAME",
            "CLOUDINARY_API_KEY",
            "CLOUDINARY_API_SECRET",
        )
    )


async def upload_image(raw: bytes, public_id: str) -> dict | None:
    if not configured():
        return None

    cloud = os.environ["CLOUDINARY_CLOUD_NAME"].strip()
    api_key = os.environ["CLOUDINARY_API_KEY"].strip()
    api_secret = os.environ["CLOUDINARY_API_SECRET"].strip()
    timestamp = str(int(time.time()))
    # Versioned secure_url responses provide cache freshness; invalidating the CDN
    # on every upload is unnecessary and can be blocked by account-level policies.
    params = {
        "overwrite": "true",
        "public_id": public_id,
        "timestamp": timestamp,
    }
    to_sign = "&".join(f"{key}={params[key]}" for key in sorted(params))
    signature = hashlib.sha1(f"{to_sign}{api_secret}".encode("utf-8")).hexdigest()
    data = {**params, "api_key": api_key, "signature": signature}
    endpoint = f"https://api.cloudinary.com/v1_1/{cloud}/image/upload"

    async with httpx.AsyncClient(timeout=45.0) as client:
        response = await client.post(
            endpoint,
            data=data,
            files={"file": ("gallery.jpg", raw, "image/jpeg")},
        )
        if response.is_error:
            try:
                detail = str(response.json().get("error", {}).get("message", ""))
            except Exception:
                detail = ""
            raise RuntimeError(
                f"Cloudinary upload rejected (HTTP {response.status_code}): {detail[:200]}"
            )
        payload = response.json()
    return {
        "url": payload["secure_url"],
        "public_id": payload["public_id"],
        "version": payload.get("version"),
        "bytes": payload.get("bytes"),
        "width": payload.get("width"),
        "height": payload.get("height"),
    }


async def delete_image(public_id: str) -> bool:
    if not public_id or not configured():
        return False

    cloud = os.environ["CLOUDINARY_CLOUD_NAME"].strip()
    api_key = os.environ["CLOUDINARY_API_KEY"].strip()
    api_secret = os.environ["CLOUDINARY_API_SECRET"].strip()
    timestamp = str(int(time.time()))
    params = {"public_id": public_id, "timestamp": timestamp}
    to_sign = "&".join(f"{key}={params[key]}" for key in sorted(params))
    signature = hashlib.sha1(f"{to_sign}{api_secret}".encode("utf-8")).hexdigest()
    data = {**params, "api_key": api_key, "signature": signature}
    endpoint = f"https://api.cloudinary.com/v1_1/{cloud}/image/destroy"

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.post(endpoint, data=data)
        response.raise_for_status()
        return response.json().get("result") in {"ok", "not found"}
