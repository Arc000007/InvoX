import os
import unittest
from unittest.mock import patch

import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient
with patch.dict(os.environ, JWT_SECRET_KEY="test-only"):
    from routes import sarvam


class LanguageTests(unittest.TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(sarvam.router)
        self.client = TestClient(app)
        self.data = dict(amount=50000, rate=12.5, days=90, language="hi-IN", action="listen")
        sarvam.calls.clear()
        import tempfile
        from services.usage import cache
        cache.clear()
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        env = patch.dict(os.environ, SARVAM_MODE="live", SARVAM_LEDGER=tmp.name+"/test.db", SARVAM_API_KEY="mock")
        env.start()
        self.addCleanup(env.stop)
        post = patch.object(httpx.AsyncClient, "post")
        self.post = post.start()
        self.addCleanup(post.stop)

    def reply(self, **fields):
        return httpx.Response(200, json=fields, request=httpx.Request("POST", "https://example.org"))

    def test_listen(self):
        self.post.side_effect = [self.reply(translated_text="नमस्ते"), self.reply(audios=["YQ=="])]
        response = self.client.post("/api/sarvam/terms", json=self.data)
        self.assertEqual(response.json(), {"text": "नमस्ते", "audio": "YQ=="})
        first, second = self.post.call_args_list
        self.assertIn("12.5", first.kwargs["json"]["input"])
        self.assertEqual(second.kwargs["json"]["text"], "नमस्ते")

    def test_roman(self):
        self.post.side_effect = [self.reply(translated_text="नमस्ते"), self.reply(transliterated_text="namaste")]
        response = self.client.post("/api/sarvam/terms", json=dict(self.data, action="roman"))
        self.assertEqual(response.json()["roman"], "namaste")

    def test_search(self):
        self.post.return_value = self.reply(transcript=" Pune.")
        response = self.client.post("/api/sarvam/search", files={"file": ("x.webm", b"x", "audio/webm")})
        self.assertEqual(response.json(), {"query": "Pune"})

    def test_limits(self):
        for mime, body, status in [("text/plain", b"x", 415), ("audio/wav", bytes(2000001), 413)]:
            res = self.client.post("/api/sarvam/search", files={"file": ("x", body, mime)})
            self.assertEqual(res.status_code, status)
        self.assertEqual(self.client.post("/api/sarvam/terms", json=dict(self.data, days=-1)).status_code, 422)
        self.post.assert_not_called()

    def test_errors(self):
        self.post.return_value = self.reply()
        self.assertEqual(self.client.post("/api/sarvam/terms", json=self.data).status_code, 502)
        os.environ["SARVAM_API_KEY"] = ""
        self.assertEqual(self.client.post("/api/sarvam/terms", json=self.data).json()["offline"], True)

    def test_local_read_without_key(self):
        os.environ["SARVAM_API_KEY"] = ""
        for lang in ("hi-IN", "mr-IN", "ta-IN", "en-IN"):
            response = self.client.post("/api/sarvam/terms", json=dict(self.data, language=lang, action="read"))
            self.assertTrue(response.json()["offline"])
            for value in ["50000", "12.5", "90"]:
                self.assertIn(value, response.json()["text"])
        self.post.assert_not_called()

    def test_disabled_by_default(self):
        os.environ["SARVAM_MODE"]="mock"
        for action in ("listen","roman","read"):
            self.assertTrue(self.client.post("/api/sarvam/terms",json=dict(self.data,action=action)).json()["offline"])
        self.assertTrue(self.client.post("/api/sarvam/onboarding").json()["mock"])
        self.assertTrue(self.client.post("/api/sarvam/search?dictate=true",files={"file":("a.wav",b"x","audio/wav")}).json()["mock"])
        self.assertTrue(self.client.post("/api/sarvam/document",files={"file":("a.pdf",b"%PDF","application/pdf")}).json()["mock"])
        self.post.assert_not_called()

    def test_cache_and_limit(self):
        self.post.return_value=self.reply(translated_text="नमस्ते")
        os.environ["SARVAM_DAILY_LIMIT"]="0.4"
        data=dict(self.data,action="read")
        for _ in range(2):
            self.assertEqual(self.client.post("/api/sarvam/terms",json=data).status_code,200)
        self.assertEqual(self.client.post("/api/sarvam/terms",json=dict(data,days=42)).status_code,429)
        self.post.assert_called_once()

    def test_admin_and_agent(self):
        from types import SimpleNamespace
        user=SimpleNamespace(role="vendor")
        self.client.app.dependency_overrides[sarvam.get_current_user]=lambda:user
        self.assertEqual(self.client.post("/api/sarvam/brief").status_code,403)
        self.assertEqual(self.client.get("/api/sarvam/orgs/test/workspaces/test/apps/test/url").status_code,403)
        self.assertIsNone(self.client.get("/api/sarvam/status").json()["remaining"])

    def test_provider_contracts(self):
        from unittest.mock import MagicMock
        from types import SimpleNamespace
        self.post.side_effect=[self.reply(answers={"support":{"noul":.1}}),
            self.reply(choices=[{"message":{"content":"Example answer"}}]),self.reply(text="Note")]
        db=MagicMock()
        db.return_value.__enter__.return_value.get.return_value=SimpleNamespace(requested_amount=100,max_interest_rate=8,repayment_period_days=90)
        with patch("database.SessionLocal",db):
            response=self.client.post("/api/sarvam/explain",json={"listing":1,"question":"Explain the rate"})
            self.assertEqual(response.json()["text"],"Example answer")
        self.assertEqual(self.client.post("/api/sarvam/search?dictate=true",files={"file":("a.wav",b"x","audio/wav")}).json()["query"],"Note")

    def test_document_client(self):
        from types import SimpleNamespace
        with patch("sarvamai.SarvamAI") as sdk:
            doc=sdk.return_value.doc_ai
            doc.get_status.return_value.status="completed"
            doc.get_results.return_value=SimpleNamespace(result={"total_amount":30})
            res=self.client.post("/api/sarvam/document",files={"file":("a.jpg",b"\xff\xd8test","image/jpeg")})
            self.assertEqual(res.json()["fields"]["total_amount"],30)
            doc.extract.assert_called_once()

    def test_studio_preview(self):
        with patch.dict(os.environ, SARVAM_MODE="mock"):
            self.assertTrue(self.client.post("/api/sarvam/studio").json()["mock"])
            self.post.assert_not_called()

    def test_studio_editor(self):
        import wave, io, base64
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wav:
            wav.setparams((1, 2, 8000, 0, "NONE", ""))
            wav.writeframes(bytes(16000))
        self.post.side_effect = [
            self.reply(audios=[base64.b64encode(buf.getvalue()).decode()]),
            self.reply(data={"job_id":"dub_1", "upload_url":"https://storage.example/example"}),
            self.reply(data={})]
        with patch.object(httpx.AsyncClient, "put", return_value=self.reply()) as put:
            for _ in range(2):
                self.assertEqual(self.client.post("/api/sarvam/studio").json()["job"], "dub_1")
            put.assert_called_once()
            self.assertNotIn("api-subscription-key", put.call_args.kwargs["headers"])
            self.assertEqual(put.call_args.kwargs["content"], buf.getvalue())
        payload = self.post.call_args_list[1].kwargs["json"]
        self.assertTrue(payload["editor_flow"])
        self.assertFalse(payload["voice_cloning"])
        self.assertEqual(self.post.call_count, 3)
        url = "https://example.org/export"
        with patch.object(httpx.AsyncClient, "get", side_effect=[
                self.reply(data={"status":"completed"}),
                self.reply(data={"exports":[{"export_type":"audio","status":"completed","download_url":url}]})]):
            self.assertEqual(self.client.get("/api/sarvam/studio").json()["download"],url)

    def test_studio_bad_source(self):
        self.post.return_value = self.reply(audios=["bad WAV"])
        self.assertEqual(self.client.post("/api/sarvam/studio").status_code, 502)
        self.post.assert_called_once()

    def test_configured_agents(self):
        from types import SimpleNamespace
        from unittest.mock import MagicMock
        self.client.app.dependency_overrides[sarvam.get_current_user] = lambda: SimpleNamespace(role="admin")
        db = MagicMock()
        db.return_value.__enter__.return_value.query.return_value.group_by.return_value.all.return_value = [("open", 3)]
        with patch.dict(os.environ, SARVAM_ORG_ID="o", SARVAM_WORKSPACE_ID="w", SARVAM_APP_ID="a",
                        COWORK_URL="https://example.org/trigger", COWORK_TOKEN="test-token"), patch("database.SessionLocal",db):
            self.post.return_value = self.reply(eventId="event")
            self.assertFalse(self.client.post("/api/sarvam/brief").json()["mock"])
            self.assertEqual(self.post.call_args.kwargs["json"]["listing_counts"], {"open":3})
            with patch.object(httpx.AsyncClient,"get",return_value=self.reply(url="wss://example.org")):
                response = self.client.get("/api/sarvam/orgs/o/workspaces/w/apps/a/url")
                self.assertEqual(response.json()["url"],"wss://example.org")
                self.assertEqual(response.headers["cache-control"],"no-store")

    def test_hosted_voice_requires_private_code(self):
        path = "/api/sarvam/orgs/o/workspaces/w/apps/a/url"
        with patch.dict(os.environ, RENDER="true", SARVAM_MODE="mock", SARVAM_ORG_ID="o",
                        SARVAM_WORKSPACE_ID="w", SARVAM_APP_ID="a", SARVAM_VOICE_KEY="private",
                        INVOX_VOICE_CODE=""), patch.object(httpx.AsyncClient, "get",
                        return_value=self.reply(url="wss://example.org")) as sign:
            self.assertEqual(self.client.get(path).status_code, 403)
            os.environ["INVOX_VOICE_CODE"] = "x"*32
            self.assertEqual(self.client.get(path).status_code, 403)
            self.assertEqual(self.client.get(path, headers={"X-Voice-Code":"wrong"}).status_code, 403)
            sign.assert_not_called()
            result = self.client.get(path, headers={"X-Voice-Code":"x"*32})
            self.assertEqual(result.status_code, 200)
            self.assertEqual(sign.call_args.kwargs["headers"]["X-API-Key"], "private")
            self.assertNotIn("private", result.text)
