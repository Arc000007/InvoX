"""Dedicated, disposable hackathon entry point. Never import the live app here."""
import os
import secrets
import tempfile
from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.responses import JSONResponse

store = tempfile.TemporaryDirectory(prefix="invox-")
os.environ.update(
    PYTHON_DOTENV_DISABLED="1", SARVAM_MODE="mock", SARVAM_API_KEY="", SARVAM_DISABLED="0",
    SARVAM_LEDGER=store.name+"/usage.db", INVOX_DEMO_DB=store.name+"/sample.db",
    JWT_SECRET_KEY=secrets.token_hex(32), INVOX_PAY_SECRET=secrets.token_hex(32),
    GMAIL_ADDRESS="", GMAIL_APP_PASSWORD="", COWORK_URL="", COWORK_TOKEN="",
)

from database import Base, engine, SessionLocal
from routes import auth, seed, sarvam, dashboard, admin, marketplace, vendor, notifications
from routes import invoice, activity, ai_negotiator, chat
from services.usage import actor, live
from sqlalchemy import text

Base.metadata.create_all(engine)
with SessionLocal() as db:
    seed.seed_demo_data(db)

app = FastAPI(openapi_url=None, redirect_slashes=False)


@app.middleware("http")
async def bounds(request: Request, call_next):
    if request.method == "POST":
        length = request.headers.get("content-length", "")
        if not length.isdecimal() or len(length)>8 or int(length)>5_300_000:
            return JSONResponse({"detail":"Use a small sample file."}, status_code=413)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/health")
def health():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    if live():
        raise HTTPException(503, "Mock isolation failed")
    return {"status":"healthy", "mode":"mock"}


@app.post("/api/seed/demo")
def ready():
    return {"seeded":False, "message":"Sample data already loaded"}


async def authorize(request: Request, user=Depends(auth.get_current_user)):
    if not user.email.endswith("@invox.demo"):
        raise HTTPException(403, "Demo accounts only")
    params = request.path_params
    if user.role != "admin":
        for name, expected in (("vendor_id",user.vendor_id),("lender_id",user.lender_id),("user_id",user.id)):
            if name in params and params[name] != str(expected):
                raise HTTPException(403, "Switch demo accounts to view this dashboard")
        if request.url.path.startswith("/api/admin/"):
            raise HTTPException(403, "Admin only")
    token = actor.set(user.id)
    try:
        yield
    finally:
        actor.reset(token)


# Only expose reviewed read routes, authentication and local language tools.
for module in (auth, dashboard, admin, marketplace, vendor, notifications, invoice,
               activity, ai_negotiator, chat, sarvam):
    for route in module.router.routes:
        public = route.path in ("/api/auth/login", "/api/auth/refresh")
        if module is auth and not public and route.path != "/api/auth/me":
            continue
        if not public and module is not sarvam and route.methods != {"GET"}:
            continue
        app.add_api_route(route.path.rstrip("/"), route.endpoint, methods=list(route.methods),
                          response_model=route.response_model, status_code=route.status_code,
                          dependencies=[] if public else [Depends(authorize)])
