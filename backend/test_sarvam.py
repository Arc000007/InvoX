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
