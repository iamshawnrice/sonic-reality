#!/usr/bin/env python3
"""Serve the repo root over HTTP on a free port (avoids 'Address already in use')."""
import http.server
import os
import socketserver
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL_FILE = os.path.join(ROOT, "serve-url.txt")


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)


def main():
    try:
        with socketserver.TCPServer(("127.0.0.1", 0), Handler) as httpd:
            port = httpd.server_address[1]
            url = f"http://127.0.0.1:{port}/"
            with open(URL_FILE, "w", encoding="ascii") as f:
                f.write(url + "\n")
            print(f"Serving {ROOT}", flush=True)
            print(f"Open: {url}", flush=True)
            print(f"(URL also saved in {URL_FILE})", flush=True)
            print("Ctrl+C to stop.", flush=True)
            try:
                httpd.serve_forever()
            except KeyboardInterrupt:
                print("\nStopped.", flush=True)
    finally:
        try:
            os.remove(URL_FILE)
        except OSError:
            pass
    sys.exit(0)


if __name__ == "__main__":
    main()
