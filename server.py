"""Local web server and optional server-side Gemini integration for Noticeboard."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError
from pathlib import Path
import json
import os

ROOT = Path(__file__).resolve().parent
MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")
AI_REQUEST_TIMES = []
AI_REQUEST_LIMIT = int(os.environ.get("AI_REQUESTS_PER_MINUTE", "12"))

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_POST(self):
        if self.path != "/api/analyze":
            self.send_error(404)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size > 30000:
                return self.reply(413, {"error": "Notice is too long."})
            payload = json.loads(self.rfile.read(size))
            notice = str(payload.get("notice", ""))[:20000]
            if len(notice.strip()) < 20:
                return self.reply(400, {"error": "Paste a little more of the notice first."})
            key = os.environ.get("GEMINI_API_KEY")
            if not key:
                return self.reply(200, {"mode": "demo"})
            now = __import__("time").time()
            AI_REQUEST_TIMES[:] = [stamp for stamp in AI_REQUEST_TIMES if stamp > now - 60]
            if len(AI_REQUEST_TIMES) >= AI_REQUEST_LIMIT:
                return self.reply(429, {"error": "This demo has reached its short-term request limit. Please try again in a minute."})
            AI_REQUEST_TIMES.append(now)
            prompt = """You help teenagers understand school notices. Extract only facts stated in the notice. Never invent missing details; use 'Not stated in the notice'. Keep language plain, warm, and concise. Do not give medical, legal, or safety guarantees. Return JSON only with exactly these string/array fields: title, summary, when, where, bring, deadline, tasks (array of up to 4 short action strings).\n\nNOTICE:\n""" + notice
            body = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2}}
            req = Request(f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={key}", data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
            with urlopen(req, timeout=25) as response:
                result = json.loads(response.read())
            text = result["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text)
            parsed["mode"] = "ai"
            self.reply(200, parsed)
        except HTTPError as e:
            self.reply(502, {"error": "AI service could not analyze this notice. Check the API key and try again."})
        except (URLError, TimeoutError):
            self.reply(502, {"error": "Could not reach the AI service. Check your connection and try again."})
        except (ValueError, KeyError, IndexError, TypeError):
            self.reply(502, {"error": "The AI response was incomplete. Please try again."})

    def reply(self, code, data):
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    host = os.environ.get("HOST", "127.0.0.1")
    print(f"Noticeboard running at http://{host}:{port}")
    print("AI mode is on." if os.environ.get("GEMINI_API_KEY") else "Demo mode: add GEMINI_API_KEY to enable AI analysis.")
    ThreadingHTTPServer((host, port), Handler).serve_forever()
