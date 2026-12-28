import os
import unittest
from unittest.mock import patch

import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient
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
