#!/bin/sh
# Anteprima locale del sito: ./serve.sh [porta]   (predefinita: 8000, Ctrl+C per uscire)
set -e
PORT="${1:-8000}"
cd "$(dirname "$0")/site"
echo "The Cracking Reeds -> http://localhost:$PORT  (Ctrl+C per uscire)"
# Cache disattivata: basta ricaricare la pagina per vedere le modifiche
exec python3 -c '
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

class Server(ThreadingHTTPServer):
    request_queue_size = 128  # il browser apre molte connessioni insieme

try:
    Server(("127.0.0.1", int(sys.argv[1])), Handler).serve_forever()
except KeyboardInterrupt:
    pass
' "$PORT"
