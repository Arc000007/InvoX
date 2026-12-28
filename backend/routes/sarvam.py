"""Opt-in language tools for marketplace listings."""
import os
from services.usage import live, metered
from collections import deque
from time import monotonic
from typing import Literal

import httpx
from fastapi import APIRouter, File, HTTPException, UploadFile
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


async def send(path, field, **kwargs):
    key = os.getenv("SARVAM_API_KEY")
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
                      "gu-IN", "kn-IN", "ml-IN", "pa-IN", "od-IN"]
    action: Literal["read", "listen", "roman"]


@router.post("/terms")
async def terms(data: Terms):
    text = (f"The business requested {data.amount} rupees. "
            f"The maximum annual interest rate is {data.rate} percent. "
            f"The repayment period is {data.days} days.")
    lang = data.language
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
async def search(file: UploadFile = File(...)):
    mime = (file.content_type or "").split(";")[0]
    if mime not in {"audio/webm", "audio/mp4", "audio/wav", "audio/mpeg", "audio/ogg"}:
        raise HTTPException(415, "Unsupported recording format.")
    audio = await file.read(2_000_001)
    if not audio or len(audio) > 2_000_000:
        raise HTTPException(413, "Choose a nonempty recording up to 2 MB.")
    if not live():
        return {"query":"Pune","mock":True}
    query = await request("speech-to-text", "transcript",
                          files={"file": ("search." + mime.split("/")[1], audio, mime)},
                          data={"model": "saaras:v3", "mode": "translate"})
    return {"query": query.strip(" .?!।")}
