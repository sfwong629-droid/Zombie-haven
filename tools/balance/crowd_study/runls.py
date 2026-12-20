import sys, runpy
from playwright.async_api._generated import BrowserType
_orig = BrowserType.launch
async def launch(self, *a, **k):
    k.setdefault('executable_path', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    k.setdefault('args', ['--no-sandbox'])
    return await _orig(self, *a, **k)
BrowserType.launch = launch
script = sys.argv[1]; sys.argv = sys.argv[1:]
runpy.run_path(script, run_name='__main__')
