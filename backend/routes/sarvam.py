"""Opt-in language tools for marketplace listings."""
import os
import secrets
from services.usage import live, metered
from collections import deque
from time import monotonic
from typing import Literal

import httpx
from fastapi import Header, APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/sarvam", tags=["Sarvam"])
# Shared per worker. Use a central quota before scaling to multiple workers.
calls = deque()


async def request(path, field, **kwargs):
    if not live():
        raise HTTPException(503,"Live language tools require an enabled server key.")
    data = kwargs.get("json", {})
    size = len(data.get("input",data.get("text","")))
    cost = {"translate":size*.002, "transliterate":size*.002, "text-to-speech":size*.003,
            "speech-to-text":.49, "v2/dictate":.50, "v2/systemone":.01, "v2/chat/completions":.1}[path]
    return await metered(path, kwargs, cost, lambda: send(path,field,**kwargs), "files" not in kwargs)


async def send(path, field, *, key=None, **kwargs):
    key = key or os.getenv("SARVAM_API_KEY")
    if not key:
        raise HTTPException(503, "Sarvam is not configured on this server.")
    now = monotonic()
    while calls and calls[0] <= now - 60:
        calls.popleft()
    if len(calls) >= 30:
        raise HTTPException(429, "Language tools are busy. Try again in a minute.")
    calls.append(now)
    try:
        async with httpx.AsyncClient(timeout=25) as client:
            response = await client.post(
                "https://api.sarvam.ai/" + path,
                headers={"api-subscription-key": key}, **kwargs)
            response.raise_for_status()
            result = response.json()[field]
            if field == "choices":
                result = result[0]["message"]["content"]
            if field == "answers":
                return result["support"]["noul"]
            if field == "audios":
                result = result[0] if isinstance(result, list) and result else None
            if not isinstance(result, str) or not result.strip():
                raise ValueError()
            return result.strip()
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        raise HTTPException(502, "Sarvam could not process this request. Try again.") from None


class Terms(BaseModel):
    amount: float = Field(gt=0, le=1e12)
    rate: float = Field(ge=0, le=1000)
    days: int = Field(gt=0, le=36500)
    language: Literal["en-IN", "hi-IN", "mr-IN", "ta-IN", "te-IN", "bn-IN",
                      "gu-IN", "kn-IN", "ml-IN", "pa-IN", "od-IN", "as-IN", "brx-IN", "doi-IN",
                      "ks-IN", "kok-IN", "mai-IN", "mni-IN", "ne-IN", "sa-IN",
                      "sat-IN", "sd-IN", "ur-IN"]
    action: Literal["read", "listen", "roman"]


@router.post("/terms")
async def terms(data: Terms):
    text = (f"The business requested {data.amount} rupees. "
            f"The maximum annual interest rate is {data.rate} percent. "
            f"The repayment period is {data.days} days.")
    lang = data.language
    if data.action != "read" and lang in {
        "as-IN","brx-IN","doi-IN","ks-IN","kok-IN","mai-IN","mni-IN","ne-IN",
        "sa-IN","sat-IN","sd-IN","ur-IN"
    }:
        raise HTTPException(422, "Choose Read for this language.")
    if not live():
        amount, rate, days = str(data.amount).removesuffix(".0"), str(data.rate).removesuffix(".0"), data.days
        templates = {
            "hi-IN": f"व्यवसाय ने ₹{amount} का अनुरोध किया है। अधिकतम वार्षिक ब्याज दर {rate}% है। भुगतान की अवधि {days} दिन है।",
            "mr-IN": f"व्यवसायाने ₹{amount} मागितले आहेत. कमाल वार्षिक व्याजदर {rate}% आहे. परतफेडीची मुदत {days} दिवस आहे.",
            "ta-IN": f"நிறுவனம் ₹{amount} கோரியுள்ளது. அதிகபட்ச ஆண்டு வட்டி விகிதம் {rate}%. திருப்பிச் செலுத்தும் காலம் {days} நாட்கள்.",
            "en-IN": text,
        }
        sample = {"mr-IN":"Vyavasayane", "hi-IN":"Vyavasaay ne", "ta-IN":"Niruvanam"}
        return {"text":templates.get(lang,text), "offline":True,
                "roman":f"{sample.get(lang,'Sample')} • INR {amount} • {rate}% • {days} days" if data.action=="roman" else None,
                "notice":"Audio simulated. Live playback requires a key." if data.action=="listen" else
                         "Local example" if lang in templates else "English fallback. Translation requires live mode."}
    if lang != "en-IN":
        text = await request("translate", "translated_text", json={
            "input": text, "model": "sarvam-translate:v1",
            "source_language_code": "en-IN", "target_language_code": lang})
    result = {"text": text}
    if data.action == "listen":
        result["audio"] = await request("text-to-speech", "audios", json={
            "text": text, "target_language_code": lang, "model": "bulbul:v3",
            "speaker": "shubh", "output_audio_codec": "wav"})
    elif data.action == "roman" and lang != "en-IN":
        result["roman"] = await request("transliterate", "transliterated_text", json={
            "input": text, "source_language_code": lang, "target_language_code": "en-IN"})
    return result


@router.post("/search")
async def search(file: UploadFile = File(...), dictate: bool = False):
    mime = (file.content_type or "").split(";")[0]
    if mime not in {"audio/webm", "audio/mp4", "audio/wav", "audio/mpeg", "audio/ogg"}:
        raise HTTPException(415, "Unsupported recording format.")
    audio = await file.read(2_000_001)
    if not audio or len(audio) > 2_000_000:
        raise HTTPException(413, "Choose a nonempty recording up to 2 MB.")
    from pathlib import Path
    voice_secret = Path("/run/secrets/saaras")
    if not dictate and voice_secret.is_file() and not live():
        async def transcribe():
            return await send("speech-to-text", "transcript", key=voice_secret.read_text().strip(),
                              files={"file": ("query."+mime.split("/")[1],audio,mime)},
                              data={"model":"saaras:v3","mode":"translate"})
        transcript = await metered("saaras-search", None, .49, transcribe, False)
        return {"query":transcript.strip(" .?!।"), "mock":False}
    if not live():
        return {"query":"Please confirm the repayment date." if dictate else "Pune","mock":True}
    if dictate:
        note=await request("v2/dictate","text", files={"file":("note."+mime.split("/")[1],audio,mime)})
        return {"query":note}
    query = await request("speech-to-text", "transcript",
                          files={"file": ("search." + mime.split("/")[1], audio, mime)},
                          data={"model": "saaras:v3", "mode": "translate"})
    return {"query": query.strip(" .?!।")}


class Question(BaseModel):
    question: str = Field(min_length=3,max_length=400)
    listing: int = Field(gt=0)


@router.post("/explain")
async def explain(data: Question):
    from database import SessionLocal
    from models import MarketplaceListing
    with SessionLocal() as db:
        listing=db.get(MarketplaceListing,data.listing)
        if not listing:
            raise HTTPException(404,"Listing unavailable.")
        facts=f"Requested INR {listing.requested_amount:,.2f}, maximum annual rate {listing.max_interest_rate}%, term {listing.repayment_period_days} days."
    if not live():
        return {"mock":True,"text":facts+" The annual rate is for a full year. Check fees and the repayment schedule separately."}
    support=await request("v2/systemone","answers",json={"model":"sarvam-prism","state":data.question,
        "questions":{"support":{"type":"noul","instructions":"Is the user reporting a technical issue or account problem?"}}})
    if support>.75:
        return {"text":"Open Messages for account support. Do not share OTPs or passwords."}
    answer=await request("v2/chat/completions","choices",json={"model":"sarvam-105b","max_tokens":1536,
        "messages":[{"role":"system","content":"Explain only the supplied invoice facts in the user's language. Do not advise, decide credit, invent figures or act. "+facts},
                    {"role":"user","content":data.question}]})
    return {"text":answer}


def extract_invoice(blob, mime):
    import json, time
    from sarvamai import SarvamAI
    client=SarvamAI(api_subscription_key=os.environ["SARVAM_API_KEY"])
    props={name:{"type":"string"} for name in ["invoice_number","invoice_date","buyer_name","due_date"]}
    props["total_amount"]={"type":"number","description":"Invoice total including taxes in INR"}
    suffix={"image/jpeg":"jpg","image/png":"png","application/pdf":"pdf"}[mime]
    job=client.doc_ai.extract(file=[("invoice."+suffix,blob,mime)],
        mode="basic", schema=json.dumps({"type":"object","properties":props}),language="en-IN")
    for _ in range(16):
        state=client.doc_ai.get_status(job_id=job.job_id).status
        if state=="completed":
            result=client.doc_ai.get_results(job_id=job.job_id).result
            if isinstance(result,dict):
                return {name:result.get(name) for name in props}
            break
        if state in ("failed","rejected","partially_completed"):
            break
        time.sleep(4)
    raise ValueError("No complete result")


@router.post("/document")
async def document(file: UploadFile = File(...)):
    import asyncio,io
    blob=await file.read(5_000_001)
    mime=file.content_type
    signatures={"image/png":b"\x89PNG","image/jpeg":b"\xff\xd8","application/pdf":b"%PDF"}
    if not blob or len(blob)>5_000_000 or mime not in signatures or not blob.startswith(signatures[mime]):
        raise HTTPException(422,"Choose a PNG, JPEG or PDF up to 5 MB.")
    if not live():
        return {"mock":True,"fields":{"invoice_number":"SAMPLE-42","buyer_name":"Sample Tools",
            "invoice_date":"2026-12-01","due_date":None,"total_amount":12500}}
    pages=1
    if mime=="application/pdf":
        from pypdf import PdfReader
        try:
            pages=len(PdfReader(io.BytesIO(blob)).pages)
        except Exception:
            raise HTTPException(422,"Cannot read this PDF.") from None
        if not 1<=pages<=3:
            raise HTTPException(422,"Use one to three pages.")
    try:
        fields=await metered("document-ai",blob,2.5*pages,lambda:asyncio.to_thread(extract_invoice,blob,mime))
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(502,"Extraction incomplete. Check Indus jobs before retrying.") from None
    return {"fields":fields,"mock":False}


def agent_key():
    if os.getenv("RENDER") or os.getenv("INVOX_VOICE_CODE"):
        if len(os.getenv("INVOX_VOICE_CODE","")) >= 24 and os.getenv("SARVAM_DISABLED") != "1":
            return os.getenv("SARVAM_VOICE_KEY")
        return None
    if live():
        return os.getenv("SARVAM_VOICE_KEY") or os.environ["SARVAM_API_KEY"]
    if os.getenv("INVOX_LOCAL_AGENT") == "1":
        return os.getenv("SARVAM_VOICE_KEY")
    return None


def agent_config():
    return {k:os.getenv("SARVAM_"+k.upper(),"") for k in ("org_id","workspace_id","app_id")}


@router.get("/orgs/{org}/workspaces/{workspace}/apps/{app}/url")
async def voice_session(org:str,workspace:str,app:str, x_voice_code: str = Header("")):
    from fastapi.responses import JSONResponse
    config=agent_config()
    key=agent_key()
    if not key or not all(config.values()) or [org,workspace,app]!=list(config.values()):
        raise HTTPException(403,"Voice agent not configured")
    code=os.getenv("INVOX_VOICE_CODE")
    if code and not secrets.compare_digest(code.encode(), x_voice_code.encode()):
        raise HTTPException(403,"Voice access code required")
    async def sign():
        async with httpx.AsyncClient(timeout=12) as client:
            response=await client.get(f"https://apps.sarvam.ai/api/app-runtime/orgs/{org}/workspaces/{workspace}/apps/{app}/url",
                params={"interaction_type":"call"}, headers={"X-API-Key":key})
            response.raise_for_status()
            return response.json()
    try:
        data=await metered("voice-agent",None,3.50,sign,False)
        return JSONResponse(data,headers={"Cache-Control":"no-store"})
    except (httpx.HTTPError,ValueError):
        raise HTTPException(502,"Agent session unavailable") from None


from fastapi import Depends
from routes.auth import get_current_user
from services.usage import ledger


@router.get("/status")
def status(user=Depends(get_current_user)):
    enabled=live()
    cfg=agent_config()
    from pathlib import Path
    return {"voice_locked":bool(os.getenv("INVOX_VOICE_CODE")), "voice_search_live":enabled or Path("/run/secrets/saaras").is_file(),"live":enabled,"agent":cfg if all(cfg.values()) and agent_key() else None,
            "cowork":bool(enabled and os.getenv("COWORK_URL") and os.getenv("COWORK_TOKEN")),
            **ledger(admin=user.role=="admin")}


@router.post("/brief")
async def brief(user=Depends(get_current_user)):
    import hashlib,json
    from datetime import datetime,timezone
    from database import SessionLocal
    from models import MarketplaceListing
    from sqlalchemy import func
    if user.role!="admin":
        raise HTTPException(403,"Admin only")
    with SessionLocal() as db:
        counts=dict(db.query(MarketplaceListing.listing_status,func.count()).group_by(MarketplaceListing.listing_status).all())
    event={"day":datetime.now(timezone.utc).date().isoformat(),"listing_counts":counts}
    url=os.getenv("COWORK_URL","")
    token=os.getenv("COWORK_TOKEN")
    if not live() or not url or not token:
        return {"mock":True,**event,"summary":f"Review {counts.get('open',0)} open requests and {counts.get('defaulted',0)} defaulted listings."}
    if not url.startswith("https://"):
        raise HTTPException(503,"Cowork requires an HTTPS trigger.")
    identity=hashlib.sha256(json.dumps(event,sort_keys=True).encode()).hexdigest()
    async def send_event():
        async with httpx.AsyncClient(timeout=12) as client:
            res=await client.post(url,json=event,headers={"Authorization":"Bearer "+token,"Idempotency-Key":identity})
            res.raise_for_status()
            return {"mock":False,**event,"summary":"Accepted. Review the agent run in Cowork."}
    try:
        return await metered("cowork",identity,float(os.getenv("COWORK_RESERVE","5")),send_event)
    except httpx.HTTPError:
        raise HTTPException(502,"Cowork trigger failed. Check the agent deployment.") from None


@router.post("/onboarding")
async def onboarding():
    script="Welcome to InvoX. Open the marketplace, choose a business, and review the amount, annual rate and repayment period. Check the original figures before making an offer."
    if not live():
        return {"mock":True,"text":script}
    audio=await request("text-to-speech","audios",json={"text":script,"target_language_code":"en-IN",
                        "speaker":"shubh","model":"bulbul:v3","output_audio_codec":"wav"})
    return {"mock":False,"text":script,"audio":audio}


# Only the fixed onboarding clip leaves InvoX. No invoice or user audio.
STUDIO_SCRIPT = "Welcome to InvoX. Review the invoice before making an offer."


def studio_job(job=None):
    import sqlite3
    from contextlib import closing
    from services.usage import actor
    with closing(sqlite3.connect(os.getenv("SARVAM_LEDGER", "sarvam.db"))) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS studio(uid INTEGER PRIMARY KEY, job TEXT)")
        if job:
            db.execute("INSERT OR REPLACE INTO studio VALUES (?,?)", (actor.get(), job))
        row = db.execute("SELECT job FROM studio WHERE uid=?", (actor.get(),)).fetchone()
        return row[0] if row else None


def studio_data(response):
    response.raise_for_status()
    return response.json()["data"]


STUDIO_API = "https://api.sarvam.ai/dubbing/jobs"


@router.post("/studio")
async def create_studio():
    import base64, io, math, wave
    from urllib.parse import quote
    if not live():
        return {"mock": True, "job": "DEMO-HI", "stage": "Preview only · no project created",
                "text": "InvoX में आपका स्वागत है। प्रस्ताव देने से पहले इनवॉइस की जाँच करें।"}
    headers = {"api-subscription-key": os.environ["SARVAM_API_KEY"]}
    audio = await request("text-to-speech", "audios", json={
        "text": STUDIO_SCRIPT, "target_language_code": "en-IN", "speaker": "shubh",
        "model": "bulbul:v3", "output_audio_codec": "wav"})
    try:
        clip = base64.b64decode(audio, validate=True)
        with wave.open(io.BytesIO(clip)) as wav:
            seconds = math.ceil(wav.getnframes() / wav.getframerate())
    except (ValueError, EOFError, wave.Error, ZeroDivisionError):
        raise HTTPException(502, "Expected a WAV guide from Bulbul.") from None
    if not 1 <= seconds <= 6:
        raise HTTPException(422, "Guide outside the six-second budget. Dubbing skipped.")

    async def submit():
        async with httpx.AsyncClient(timeout=30) as client:
            data = studio_data(await client.post(STUDIO_API, headers=headers, json={
                "job_name": "InvoX welcome · Hindi", "src_lang": "en-IN",
                "target_langs": ["hi-IN"], "editor_flow": True, "voice_cloning": False,
                "voice_id": "ishita", "num_speakers": 1, "export_options": ["audio"]}))
            job = data["job_id"]
            url = httpx.URL(data["upload_url"])
            if url.scheme != "https" or not url.host or not job:
                raise ValueError()
            # Signed storage requests must never include the subscription key.
            upload = await client.put(url, content=clip, headers={
                "Content-Type": "audio/wav", "x-ms-blob-type": "BlockBlob"})
            upload.raise_for_status()
            started = await client.post(f"{STUDIO_API}/{quote(job,safe='')}/start", headers=headers)
            started.raise_for_status()
            studio_job(job)
            return {"mock": False, "job": job, "stage": "Submitted · check progress shortly"}
    try:
        return await metered("studio-editor", STUDIO_SCRIPT, math.ceil(seconds*80/60*100)/100, submit)
    except (httpx.HTTPError, ValueError, TypeError, KeyError, httpx.InvalidURL):
        raise HTTPException(502, "Could not confirm submission. Check Studio before retrying.") from None


@router.get("/studio")
async def check_studio():
    from urllib.parse import quote
    if not live():
        return await create_studio()
    job = studio_job()
    if not job:
        return {"mock": False, "stage": "No saved job for this account."}
    base = f"{STUDIO_API}/{quote(job,safe='')}"
    try:
        async with httpx.AsyncClient(timeout=12, headers={
                "api-subscription-key": os.environ["SARVAM_API_KEY"]}) as client:
            state = studio_data(await client.get(base + "/live-status"))
            result = {"mock": False, "job": job, "stage": state["status"]}
            if state["status"] == "completed":
                exports = studio_data(await client.get(base + "/export-status"))["exports"]
                result["stage"] = "Ready for review · export audio manually in Content Studio"
                for item in exports:
                    url = item.get("download_url") or ""
                    if (item.get("export_type") == "audio" and item.get("status") == "completed"
                            and not item.get("is_stale") and url.startswith("https://")):
                        result.update(stage="Audio exported", download=url)
                        break
            return result
    except (httpx.HTTPError, ValueError, TypeError, KeyError):
        raise HTTPException(502, "Status unavailable. Check again without resubmitting.") from None
