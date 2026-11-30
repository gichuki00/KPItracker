"""Local web server for the KPI Tracker. Run: python serve.py   (Windows: py serve.py)"""
import http.server, socketserver, webbrowser, os, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass          # keep the console quiet
socketserver.TCPServer.allow_reuse_address = True
for port in range(8000, 8011):
    try:
        server = socketserver.TCPServer(("127.0.0.1", port), Handler)
        break
    except OSError:
        continue
else:
    sys.exit("Ports 8000-8010 are all busy. Close other local servers and try again.")
url = f"http://localhost:{port}"
print(f"KPI Tracker is running at {url}\nPress Ctrl+C to stop.")
try: webbrowser.open(url)
except Exception: pass
try: server.serve_forever()
except KeyboardInterrupt: print("\nStopped.")
