#!/usr/bin/env python3
"""
Simple HTTP server for BYD Todo List.
Run this script and open http://localhost:8000 in your browser.
"""

import http.server
import socketserver
import webbrowser
import sys
import os

PORT = 8000

class BYDRequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        # Redirect root path to byd-todolist.html
        if self.path == '/':
            self.path = '/byd-todolist.html'
        return http.server.SimpleHTTPRequestHandler.do_GET(self)

    def log_message(self, format, *args):
        # Custom logging to show accessed files
        pass

def main():
    Handler = BYDRequestHandler

    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"Serving BYD Todo List at http://localhost:{PORT}")
        print("Application will open automatically in your browser")
        print("Press Ctrl+C to stop the server")

        # Try to open browser automatically
        try:
            webbrowser.open(f"http://localhost:{PORT}")
        except:
            pass

        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")
            sys.exit(0)

if __name__ == "__main__":
    main()