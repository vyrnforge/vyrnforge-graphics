"""Run after npm run build and installing Playwright with Chromium."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={'width': 1000, 'height': 800})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'http://127.0.0.1:{server.server_port}/examples/tilemap.html')
        page.wait_for_function("document.querySelector('#stats').textContent.includes('CANVAS')")
        page.select_option('#backend', 'svg')
        page.wait_for_function("document.querySelector('#stats').textContent.includes('SVG')")
        assert page.locator('#stage svg').count() == 1
        assert page.locator('#stage canvas').count() == 0
        assert page.locator('#stage svg image').count() == 1
        page.click('#right')
        assert 'column 8, row 4' in page.locator('#status').inner_text()
        page.click('#edit')
        page.select_option('#backend', 'canvas')
        page.wait_for_function("document.querySelector('#stats').textContent.includes('CANVAS')")
        assert page.locator('#stage canvas').count() == 1
        assert page.locator('#stage svg').count() == 0
        assert not errors, errors
        browser.close()
finally:
    server.shutdown()
    server.server_close()
