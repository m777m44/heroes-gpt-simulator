#!/usr/bin/env python3
import http.server
import socketserver
import sys

PORT = 8000
Handler = http.server.SimpleHTTPRequestHandler

try:
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"Server started successfully on http://127.0.0.1:{PORT}")
        print("Press Ctrl+C to stop.")
        httpd.serve_forever()
except PermissionError:
    print(f"Error: Port {PORT} is already in use or permission denied.")
    sys.exit(1)
except OSError as e:
    print(f"Error: {e}")
    sys.exit(1)