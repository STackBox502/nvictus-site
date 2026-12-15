"""Local Capture -> Respond -> Convert demo harness (sample data only).

Serves the site from the repo root and stands in for Netlify Forms:
a POST of the discovery-call form is validated, appended to demo/inbox.jsonl
(the local "test inbox / CRM"), and answered with a confirmation page.
Nothing leaves this machine.

Run:  python3 demo/server.py            (default port 8787)
View: http://localhost:8787/
Inbox: GET /demo/inbox  (JSON list of captured sample leads)
"""
import json, os, sys, html, datetime
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import parse_qs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INBOX = os.path.join(ROOT, "demo", "inbox.jsonl")
REQUIRED = ("name", "email")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def do_GET(self):
        if self.path.rstrip("/") == "/demo/inbox":
            rows = []
            if os.path.exists(INBOX):
                with open(INBOX) as f:
                    rows = [json.loads(l) for l in f if l.strip()]
            body = json.dumps(rows, indent=2).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path.startswith("/demo/") and self.path.endswith((".py", ".jsonl")):
            self.send_error(404)
            return
        super().do_GET()

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length).decode("utf-8", "replace")
        data = {k: v[0].strip() for k, v in parse_qs(raw, keep_blank_values=True).items()}
        missing = [k for k in REQUIRED if not data.get(k)]
        if missing or "@" not in data.get("email", ""):
            self._page(400, "Something's missing",
                       f"Please go back and fill in: {', '.join(missing) or 'a valid email'}.")
            return
        record = {
            "received_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "form": data.pop("form-name", ""),
            "path": self.path,
            **data,
        }
        with open(INBOX, "a") as f:
            f.write(json.dumps(record) + "\n")
        self._page(200, "Got it — you're on the list",
                   f"Thanks, {html.escape(data['name'])}. We received your request and will reply to "
                   f"{html.escape(data['email'])} to set up your 20-minute call.")

    def _page(self, code, title, msg):
        body = (f"<!doctype html><meta name=viewport content='width=device-width,initial-scale=1'>"
                f"<title>{html.escape(title)}</title><main style='font-family:system-ui;max-width:32rem;"
                f"margin:4rem auto;padding:0 1.25rem'><h1>{html.escape(title)}</h1><p>{msg}</p>"
                f"<p><a href='/'>Back to the site</a></p><p style='opacity:.6;font-size:.85rem'>"
                f"Local demo — sample data only.</p></main>").encode()
        self.send_response(code)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8787
    print(f"Demo on http://localhost:{port}/  inbox: {INBOX}")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
