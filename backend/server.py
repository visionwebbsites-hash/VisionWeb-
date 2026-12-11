from dotenv import load_dotenv
from pathlib import Path
load_dotenv(Path(__file__).parent / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, UploadFile, File, Form
from fastapi.responses import Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import os, io, json, base64, logging, uuid, bcrypt, jwt, asyncio
from datetime import datetime, timezone, timedelta
from PIL import Image
try:
    from .reviews import build_reviews_router
    from .gallery_manifest import publish_gallery_manifest
    from .cloudinary_media import upload_image, delete_image
    from .cloudinary_media import configured as cloudinary_configured
except ImportError:
    # Also support Render services whose Root Directory is backend/.
    from reviews import build_reviews_router
    from gallery_manifest import publish_gallery_manifest
    from cloudinary_media import upload_image, delete_image
    from cloudinary_media import configured as cloudinary_configured

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
configured_db_name = os.environ['DB_NAME']
# Render PR previews inherit production environment variables. Keep all preview
# reads and writes isolated in a separate MongoDB database on the same cluster.
is_render_preview = os.environ.get('IS_PULL_REQUEST', '').strip().lower() == 'true'
preview_db_name = os.environ.get('PREVIEW_DB_NAME', '').strip()
if is_render_preview:
    db_name = preview_db_name or f"{configured_db_name}_preview"
else:
    db_name = configured_db_name
db = client[db_name]
CLOUDINARY_MEDIA_PREFIX = "senhorita-m-preview" if is_render_preview else "senhorita-m"

def cloudinary_media_public_id(category: str, media_id: str) -> str:
    safe_category = str(category or "galeria").strip().replace("/", "-")
    return f"{CLOUDINARY_MEDIA_PREFIX}/{safe_category}/{media_id}"

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"
JWT_HOURS = 12

def get_secret() -> str:
    return os.environ["JWT_SECRET"]

def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()

def verify_password(p: str, h: str) -> bool:
    return bcrypt.checkpw(p.encode(), h.encode())

def create_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_HOURS)}
    return jwt.encode(payload, get_secret(), algorithm=JWT_ALGORITHM)

async def get_admin(request: Request):
    auth = request.headers.get("Authorization", "")
    token = auth[7:] if auth.startswith("Bearer ") else None
    if not token:
        raise HTTPException(401, "Não autenticado")
    try:
        payload = jwt.decode(token, get_secret(), algorithms=[JWT_ALGORITHM])
    except jwt.PyJWTError:
        raise HTTPException(401, "Token inválido ou expirado")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user or user.get("role") != "admin":
        raise HTTPException(401, "Acesso negado")
    return user

# ---------- modelos ----------
class Testimonial(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    text: str
    approved: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class TestimonialCreate(BaseModel):
    name: str
    text: str

class Lead(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    service: Optional[str] = None
    message: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class LeadCreate(BaseModel):
    name: str
    phone: str
    service: Optional[str] = None
    message: Optional[str] = None

class LoginInput(BaseModel):
    email: str
    password: str

class VideoInput(BaseModel):
    category: str
    url: str
    title: Optional[str] = None

class OrderInput(BaseModel):
    ordered_ids: List[str]

class BannerUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    cta_label: Optional[str] = None
    link: Optional[str] = None
    active: Optional[bool] = None

# ---------- público ----------
@api_router.get("/")
async def root():
    return {"message": "Senhorita M — API"}

@api_router.get("/health")
async def health():
    await db.command("ping")
    return {"status": "ok", "database": "ok"}

@api_router.get("/testimonials")
async def list_testimonials():
    items = await db.testimonials.find({"approved": True}, {"_id": 0}).to_list(100)
    return {"testimonials": items}

@api_router.post("/testimonials", response_model=Testimonial)
async def create_testimonial(input: TestimonialCreate):
    obj = Testimonial(**input.model_dump())
    await db.testimonials.insert_one(obj.model_dump())
    return obj

@api_router.post("/leads", response_model=Lead)
async def create_lead(input: LeadCreate):
    obj = Lead(**input.model_dump())
    await db.leads.insert_one(obj.model_dump())
    return obj

@api_router.get("/media")
async def list_media(category: str):
    items = await db.media.find({"category": category}, {"_id": 0, "data": 0}).sort("order", 1).to_list(500)
    for m in items:
        m["url"] = m.get("cloudinary_url") or f"/api/media/file/{m['id']}"
    return Response(
        content=json.dumps({"items": items}, ensure_ascii=False),
        media_type="application/json",
        headers={"Cache-Control": "no-store"},
    )

@api_router.get("/media/file/{media_id}")
async def media_file(media_id: str):
    doc = await db.media.find_one({"id": media_id})
    if not doc:
        raise HTTPException(404, "Mídia não encontrada")
    return Response(content=base64.b64decode(doc["data"]), media_type=doc.get("content_type", "image/jpeg"), headers={"Cache-Control": "public, max-age=31536000, immutable"})

@api_router.get("/videos")
async def list_videos(category: Optional[str] = None):
    q = {"category": category} if category else {}
    items = await db.videos.find(q, {"_id": 0}).to_list(100)
    return {"items": items}

@api_router.get("/banners/active")
async def active_banners():
    items = await db.banners.find({"active": True}, {"_id": 0, "image_data": 0}).sort("created_at", -1).to_list(10)
    for b in items:
        if b.get("has_image"):
            b["image_url"] = f"/api/banners/file/{b['id']}"
    return {"items": items}

@api_router.get("/banners/file/{banner_id}")
async def banner_file(banner_id: str):
    doc = await db.banners.find_one({"id": banner_id})
    if not doc or not doc.get("image_data"):
        raise HTTPException(404, "Imagem não encontrada")
    return Response(content=base64.b64decode(doc["image_data"]), media_type="image/jpeg")

# ---------- auth ----------
@api_router.post("/admin/login")
async def admin_login(input: LoginInput, request: Request):
    email = input.email.strip().lower()
    ident = f"{request.client.host}:{email}"
    att = await db.login_attempts.find_one({"identifier": ident})
    if att and att.get("count", 0) >= 5:
        locked = datetime.fromisoformat(att["last"]).timestamp() > datetime.now(timezone.utc).timestamp() - 900
        if locked:
            raise HTTPException(429, "Muitas tentativas. Aguarde 15 minutos.")
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(input.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": ident},
            {"$inc": {"count": 1}, "$set": {"last": datetime.now(timezone.utc).isoformat()}},
            upsert=True,
        )
        raise HTTPException(401, "E-mail ou senha incorretos")
    await db.login_attempts.delete_one({"identifier": ident})
    return {"token": create_token(user["id"], email), "user": {"email": email, "name": user.get("name", "Admin")}}

@api_router.get("/admin/me")
async def admin_me(admin=Depends(get_admin)):
    return admin

# ---------- admin: mídias ----------
def optimize_image(raw: bytes) -> bytes:
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    w, h = im.size
    scale = min(1.0, 1600 / max(w, h))
    if scale < 1.0:
        im = im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=80, optimize=True, progressive=True)
    return buf.getvalue()

@api_router.post("/admin/media")
async def upload_media(
    file: UploadFile = File(...),
    category: str = Form(...),
    procedure: Optional[str] = Form(None),
    featured: bool = Form(False),
    admin=Depends(get_admin),
):
    raw = optimize_image(await file.read())
    count = await db.media.count_documents({"category": category})
    if featured:
        await db.media.update_many({"category": category}, {"$unset": {"featured": ""}})
    media_id = str(uuid.uuid4())
    try:
        cloudinary_asset = await upload_image(raw, cloudinary_media_public_id(category, media_id))
    except Exception as exc:
        # Keep the existing admin workflow usable if the optional CDN rejects an upload.
        logger.warning("Cloudinary upload failed; keeping MongoDB image fallback (%s)", type(exc).__name__)
        cloudinary_asset = None
    doc = {
        "id": media_id,
        "category": category,
        "procedure": procedure,
        "filename": file.filename,
        "content_type": "image/jpeg",
        "data": base64.b64encode(raw).decode(),
        "order": count,
        "featured": featured,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    if cloudinary_asset:
        doc["cloudinary_url"] = cloudinary_asset["url"]
        doc["cloudinary_public_id"] = cloudinary_asset["public_id"]
    await db.media.insert_one(doc)
    catalog_updated = await publish_gallery_manifest(db.media)
    return {"id": doc["id"], "category": category, "procedure": procedure, "order": count, "url": f"/api/media/file/{doc['id']}", "catalog_updated": catalog_updated}

@api_router.put("/admin/media/{media_id}/file")
async def replace_media(media_id: str, file: UploadFile = File(...), admin=Depends(get_admin)):
    # Validate the new file before changing any stored image. Keep its category and order.
    current = await db.media.find_one({"id": media_id})
    if not current:
        raise HTTPException(404, "Mídia não encontrada")
    try:
        raw = optimize_image(await file.read())
    except (OSError, ValueError):
        raise HTTPException(400, "Arquivo de imagem inválido")
    try:
        cloudinary_asset = await upload_image(
            raw,
            current.get("cloudinary_public_id") or cloudinary_media_public_id(current.get("category", "galeria"), media_id),
        )
    except Exception as exc:
        logger.warning("Cloudinary replacement failed; keeping MongoDB image fallback (%s)", type(exc).__name__)
        cloudinary_asset = None
    update = {
        "data": base64.b64encode(raw).decode(), "filename": file.filename,
        "content_type": "image/jpeg", "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    if cloudinary_asset:
        update["cloudinary_url"] = cloudinary_asset["url"]
        update["cloudinary_public_id"] = cloudinary_asset["public_id"]
    update_query = {"$set": update}
    if not cloudinary_asset:
        # Avoid showing a stale CDN image after a replacement falls back to MongoDB.
        update_query["$unset"] = {"cloudinary_url": "", "cloudinary_public_id": "", "cloudinary_version": "", "cloudinary_bytes": ""}
    result = await db.media.update_one({"id": media_id}, update_query)
    if result.matched_count == 0:
        raise HTTPException(404, "Mídia não encontrada")
    catalog_updated = await publish_gallery_manifest(db.media)
    return {"id": media_id, "url": f"/api/media/file/{media_id}", "catalog_updated": catalog_updated}

@api_router.put("/admin/media/{media_id}/feature")
async def feature_media(media_id: str, admin=Depends(get_admin)):
    media = await db.media.find_one({"id": media_id}, {"_id": 0, "category": 1})
    if not media:
        raise HTTPException(404, "Mídia não encontrada")
    await db.media.update_many({"category": media["category"]}, {"$unset": {"featured": ""}})
    await db.media.update_one({"id": media_id}, {"$set": {"featured": True}})
    catalog_updated = await publish_gallery_manifest(db.media)
    return {"id": media_id, "category": media["category"], "featured": True, "catalog_updated": catalog_updated}


@api_router.delete("/admin/media/{media_id}")
async def delete_media(media_id: str, admin=Depends(get_admin)):
    media = await db.media.find_one({"id": media_id}, {"_id": 0, "cloudinary_public_id": 1})
    res = await db.media.delete_one({"id": media_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Mídia não encontrada")
    cloudinary_deleted = False
    if media and media.get("cloudinary_public_id"):
        try:
            cloudinary_deleted = await delete_image(media["cloudinary_public_id"])
        except Exception:
            cloudinary_deleted = False
    catalog_updated = await publish_gallery_manifest(db.media)
    return {"deleted": True, "catalog_updated": catalog_updated, "cloudinary_deleted": cloudinary_deleted}

@api_router.get("/admin/media/storage-summary")
async def media_storage_summary(admin=Depends(get_admin)):
    docs = await db.media.find({}, {"_id": 0, "data": 1, "category": 1, "cloudinary_url": 1}).to_list(2000)
    summary = {}
    total_bytes = 0
    for doc in docs:
        encoded = doc.get("data", "")
        size = max(0, (len(encoded) * 3 // 4) - encoded.count("="))
        category = str(doc.get("category", ""))
        bucket = summary.setdefault(category, {"count": 0, "bytes": 0, "migrated": 0})
        bucket["count"] += 1
        bucket["bytes"] += size
        bucket["migrated"] += 1 if doc.get("cloudinary_url") else 0
        total_bytes += size
    return {
        "images": len(docs),
        "base64_decoded_bytes": total_bytes,
        "base64_decoded_mib": round(total_bytes / (1024 * 1024), 2),
        "cloudinary_configured": cloudinary_configured(),
        "categories": summary,
    }


@api_router.post("/admin/media/migrate-cloudinary")
async def migrate_media_to_cloudinary(admin=Depends(get_admin)):
    if not cloudinary_configured():
        raise HTTPException(503, "Cloudinary ainda não está configurado")
    if not is_render_preview and os.environ.get("ALLOW_CLOUDINARY_MIGRATION", "").lower() != "true":
        raise HTTPException(403, "Migração desabilitada fora do ambiente Preview")

    # Preview reads production media only as a source and writes all copies
    # and Cloudinary references exclusively into its isolated database.
    source_collection = client[configured_db_name].media if is_render_preview else db.media
    if is_render_preview:
        source_docs = await source_collection.find({}, {"_id": 0}).to_list(2000)
        for source_doc in source_docs:
            await db.media.update_one(
                {"id": source_doc.get("id")},
                {"$setOnInsert": source_doc},
                upsert=True,
            )

    docs = await db.media.find(
        {"cloudinary_url": {"$exists": False}, "data": {"$exists": True}},
        {"_id": 0, "id": 1, "category": 1, "data": 1},
    ).to_list(2000)
    semaphore = asyncio.Semaphore(3)

    async def migrate_one(doc):
        async with semaphore:
            raw = base64.b64decode(doc["data"])
            asset = await upload_image(
                raw,
                cloudinary_media_public_id(doc.get("category", "galeria"), doc["id"]),
            )
            if not asset:
                return False
            result = await db.media.update_one(
                {"id": doc["id"]},
                {"$set": {
                    "cloudinary_url": asset["url"],
                    "cloudinary_public_id": asset["public_id"],
                    "cloudinary_version": asset.get("version"),
                    "cloudinary_bytes": asset.get("bytes"),
                }},
            )
            return result.matched_count == 1

    results = await asyncio.gather(
        *(migrate_one(doc) for doc in docs),
        return_exceptions=True,
    )
    migrated = sum(result is True for result in results)
    failed = len(results) - migrated
    catalog_updated = await publish_gallery_manifest(db.media)
    return {
        "found": len(docs),
        "migrated": migrated,
        "failed": failed,
        "catalog_updated": catalog_updated,
        "source": "production-read-only" if is_render_preview else "current_database",
        "mongodb_originals_preserved": True,
    }

@api_router.put("/admin/media/order")
async def reorder_media(input: OrderInput, admin=Depends(get_admin)):
    for i, mid in enumerate(input.ordered_ids):
        await db.media.update_one({"id": mid}, {"$set": {"order": i}})
    catalog_updated = await publish_gallery_manifest(db.media)
    return {"ok": True, "catalog_updated": catalog_updated}

# ---------- admin: vídeos ----------
@api_router.post("/admin/videos")
async def create_video(input: VideoInput, admin=Depends(get_admin)):
    doc = {"id": str(uuid.uuid4()), **input.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.videos.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/admin/videos/{video_id}")
async def update_video(video_id: str, input: VideoInput, admin=Depends(get_admin)):
    result = await db.videos.update_one({"id": video_id}, {"$set": input.model_dump()})
    if result.matched_count == 0:
        raise HTTPException(404, "Vídeo não encontrado")
    return {"ok": True}

@api_router.delete("/admin/videos/{video_id}")
async def delete_video(video_id: str, admin=Depends(get_admin)):
    res = await db.videos.delete_one({"id": video_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Vídeo não encontrado")
    return {"deleted": True}

# ---------- admin: banners ----------
@api_router.get("/admin/banners")
async def admin_banners(admin=Depends(get_admin)):
    items = await db.banners.find({}, {"_id": 0, "image_data": 0}).sort("created_at", -1).to_list(100)
    for b in items:
        if b.get("has_image"):
            b["image_url"] = f"/api/banners/file/{b['id']}"
    return {"items": items}

@api_router.post("/admin/banners")
async def create_banner(
    title: str = Form(...),
    description: Optional[str] = Form(None),
    cta_label: Optional[str] = Form(None),
    link: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    admin=Depends(get_admin),
):
    doc = {
        "id": str(uuid.uuid4()),
        "title": title,
        "description": description,
        "cta_label": cta_label,
        "link": link,
        "position": "home-topo",
        "active": False,
        "has_image": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    if file is not None:
        doc["image_data"] = base64.b64encode(optimize_image(await file.read())).decode()
        doc["has_image"] = True
    await db.banners.insert_one(doc)
    doc.pop("_id", None)
    doc.pop("image_data", None)
    return doc

@api_router.put("/admin/banners/{banner_id}")
async def update_banner(banner_id: str, input: BannerUpdate, admin=Depends(get_admin)):
    update = {k: v for k, v in input.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(400, "Nada para atualizar")
    await db.banners.update_one({"id": banner_id}, {"$set": update})
    return {"ok": True}

@api_router.delete("/admin/banners/{banner_id}")
async def delete_banner(banner_id: str, admin=Depends(get_admin)):
    res = await db.banners.delete_one({"id": banner_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Banner não encontrado")
    return {"deleted": True}

api_router.include_router(build_reviews_router(db, get_admin))
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[origin.strip().rstrip('/') for origin in os.environ.get('CORS_ORIGINS', '').split(',') if origin.strip() and origin.strip() != '*'],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

ESTETICA_SEED = {
    "estetica-01-drenagem.png": "drenagem-linfatica",
    "estetica-02-modeladora.png": "massagem-modeladora",
    "estetica-03-relaxante.png": "massagem-relaxante",
    "estetica-04-ventosaterapia.png": "ventosaterapia",
    "estetica-05-terapeutica.png": "massagem-terapeutica",
}


async def _migrate_cloudinary_on_startup():
    if os.environ.get("RUN_CLOUDINARY_MIGRATION_ON_STARTUP", "").strip().lower() != "true":
        return
    if is_render_preview or not cloudinary_configured():
        logger.warning("Cloudinary migration skipped: production/configuration check failed")
        return

    limit = max(1, min(int(os.environ.get("CLOUDINARY_MIGRATION_LIMIT", "1")), 2000))
    docs = await db.media.find(
        {"cloudinary_url": {"$exists": False}, "data": {"$exists": True}},
        {"_id": 0, "id": 1, "category": 1, "data": 1},
    ).sort([("category", 1), ("order", 1)]).to_list(limit)
    semaphore = asyncio.Semaphore(3)

    async def migrate_one(doc):
        async with semaphore:
            raw = base64.b64decode(doc["data"])
            asset = await upload_image(
                raw,
                cloudinary_media_public_id(doc.get("category", "galeria"), doc["id"]),
            )
            if not asset:
                return False
            result = await db.media.update_one(
                {"id": doc["id"]},
                {"$set": {
                    "cloudinary_url": asset["url"],
                    "cloudinary_public_id": asset["public_id"],
                    "cloudinary_version": asset.get("version"),
                    "cloudinary_bytes": asset.get("bytes"),
                }},
            )
            return result.matched_count == 1

    results = await asyncio.gather(*(migrate_one(doc) for doc in docs), return_exceptions=True)
    migrated = sum(result is True for result in results)
    failed = len(results) - migrated
    details = [str(result)[:220] for result in results if isinstance(result, BaseException)]
    catalog_updated = await publish_gallery_manifest(db.media)
    if details:
        logger.warning("Cloudinary migration error details: %s", details[:3])
    logger.info(
        "Cloudinary startup migration completed: found=%s migrated=%s failed=%s manifest=%s mongo_originals_preserved=true",
        len(docs), migrated, failed, catalog_updated,
    )

@app.on_event("startup")
async def startup():
    await db.media.create_index([("category", 1), ("order", 1)])
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    email = os.environ.get("ADMIN_EMAIL", "").strip().lower()
    if email:
        existing = await db.users.find_one({"email": email})
        if existing is None:
            await db.users.insert_one({
                "id": str(uuid.uuid4()),
                "email": email,
                "password_hash": hash_password(os.environ["ADMIN_PASSWORD"]),
                "name": "Alexandre",
                "role": "admin",
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
            logger.info("Administrador inicial criado com senha protegida")
    materiais = Path(os.environ.get("MATERIAIS_DIR", str(Path(__file__).resolve().parent.parent / "materiais")))
    if not materiais.is_dir():
        logger.warning("Diretorio de materiais ausente; importacao inicial adiada")
        await _migrate_cloudinary_on_startup()
        return
    imported = {"cabelos": 0, "manicure": 0, "estetica": 0}
    for category in imported:
        last = await db.media.find_one({"category": category}, sort=[("order", -1)])
        next_order = last.get("order", -1) + 1 if last else 0
        for file in sorted((materiais / category).glob("*.png")):
            seed_key = f"materials-v1:{category}:{file.name}"
            # Keep a separate receipt so deleted seed photos stay deleted on restart.
            if await db.seed_imports.find_one({"_id": seed_key}):
                continue
            existing = await db.media.find_one({"category": category, "filename": file.name})
            if existing is None:
                raw = optimize_image(file.read_bytes())
                result = await db.media.update_one({"_id": seed_key}, {"$setOnInsert": {
                    "id": str(uuid.uuid5(uuid.NAMESPACE_URL, seed_key)),
                    "category": category,
                    "procedure": ESTETICA_SEED.get(file.name) if category == "estetica" else None,
                    "filename": file.name,
                    "content_type": "image/jpeg",
                    "data": base64.b64encode(raw).decode(),
                    "order": next_order,
                    "created_at": datetime.now(timezone.utc).isoformat(),
                }}, upsert=True)
                if result.upserted_id is not None:
                    imported[category] += 1
                    next_order += 1
            await db.seed_imports.update_one({"_id": seed_key}, {"$setOnInsert": {
                "imported_at": datetime.now(timezone.utc).isoformat(),
            }}, upsert=True)
    logger.info("Importacao inicial de midias: %s", imported)
    await _migrate_cloudinary_on_startup()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
