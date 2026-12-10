"""No-cache HTTP server for local game development (sends Cache-Control: no-store)."""
import http.server
import socketserver
import sys

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def parse_request(self):
        ok = super().parse_request()
        if ok:
            # Strip conditional cache headers so browsers always receive fresh files instead of 304
            for h in ('If-Modified-Since', 'If-None-Match'):
                if h in self.headers:
                    del self.headers[h]
        return ok


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = False


with ThreadingHTTPServer(('127.0.0.1', port), NoCacheHandler) as httpd:
    print(f'Serving no-cache HTTP on 127.0.0.1 port {port} (http://127.0.0.1:{port}/) ...', flush=True)
    httpd.serve_forever()
