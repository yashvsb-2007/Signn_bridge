from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings
from database import Base, SessionLocal, engine
from routers import auth, dashboard, dictionary, history, translate
from seed import seed_dictionary

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_dictionary(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    description="AI-powered Indian Sign Language (ISL) translation platform API.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.allowed_origin_regex or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(translate.router)
app.include_router(dictionary.router)
app.include_router(history.router)


@app.get("/api/health", tags=["System"])
def health_check() -> dict:
    return {"status": "ok", "service": settings.app_name, "version": "1.0.0"}
