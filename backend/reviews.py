import json
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

# One ordered document lets MongoDB apply a reorder, edit, or deletion atomically.
# The limit keeps the collection safely below MongoDB's document size limit.
MAX_REVIEWS = 300
REVIEW_SET_ID = "published-reviews-v1"
SEED_REVIEWS = json.loads(Path(__file__).with_name("review_seed.json").read_text(encoding="utf-8"))

class Review(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: Annotated[str, StringConstraints(pattern=r"^[a-zA-Z0-9_-]{1,80}$")]
    name: Annotated[str, StringConstraints(min_length=1, max_length=160, pattern=r"\S")]
    text: Annotated[str, StringConstraints(min_length=1, max_length=4000, pattern=r"\S")]
    rating: Annotated[int, Field(strict=True, ge=1, le=5)]
    visible: Annotated[bool, Field(strict=True)]


class ReviewChanges(BaseModel):
    revision: Annotated[int, Field(strict=True, ge=0)]
    reviews: Annotated[list[Review], Field(max_length=MAX_REVIEWS)]


def review_key(review):
    return tuple(" ".join(review[field].split()).casefold() for field in ("name", "text"))


def public_reviews(reviews):
    return [
        {key: item[key] for key in ("id", "name", "text", "rating")}
        for item in reviews if item["visible"]
    ]


def build_reviews_router(db, get_admin):
    router = APIRouter()

    async def get_review_set():
        existing = await db.reviews.find_one({"_id": REVIEW_SET_ID})
        if existing is not None:
            return existing

        seed = list(SEED_REVIEWS)
        known = {review_key(item) for item in seed}
        cursor = db.testimonials.find({"approved": True}).sort([("created_at", 1), ("_id", 1)])
        async for old in cursor:
            item = {
                "id": f"legacy-{old['_id']}",
                "name": old["name"],
                "text": old["text"],
                "rating": old.get("rating", 5),
                "visible": True,
            }
            key = review_key(item)
            if key not in known:
                seed.append(item)
                known.add(key)

        # A single insert initializes the collection once, even across concurrent
        # requests. An intentionally empty list remains empty on subsequent deploys.
        initial = {"_id": REVIEW_SET_ID, "revision": 0, "reviews": seed}
        try:
            await db.reviews.insert_one(initial)
        except DuplicateKeyError:
            return await db.reviews.find_one({"_id": REVIEW_SET_ID})
        return initial

    @router.get("/reviews")
    async def list_public_reviews(response: Response):
        state = await get_review_set()
        response.headers["Cache-Control"] = "no-store"
        return {"revision": state["revision"], "reviews": public_reviews(state["reviews"])}

    @router.get("/admin/reviews", dependencies=[Depends(get_admin)])
    async def list_admin_reviews(response: Response):
        state = await get_review_set()
        response.headers["Cache-Control"] = "no-store"
        return {"revision": state["revision"], "reviews": state["reviews"]}

    @router.put("/admin/reviews", dependencies=[Depends(get_admin)])
    async def save_admin_reviews(changes: ReviewChanges, response: Response):
        await get_review_set()
        reviews = [item.model_dump() for item in changes.reviews]
        if len({item["id"] for item in reviews}) != len(reviews):
            raise HTTPException(422, "Há avaliações com o mesmo identificador.")
        if len({review_key(item) for item in reviews}) != len(reviews):
            raise HTTPException(422, "Já existe uma avaliação com esse nome e depoimento.")

        state = await db.reviews.find_one_and_update(
            {"_id": REVIEW_SET_ID, "revision": changes.revision},
            {"$set": {"reviews": reviews}, "$inc": {"revision": 1}},
            return_document=ReturnDocument.AFTER,
        )
        if state is None:
            raise HTTPException(409, "As avaliações foram alteradas em outra sessão. Atualize a lista.")
        response.headers["Cache-Control"] = "no-store"
        return {"revision": state["revision"], "reviews": state["reviews"]}

    return router
