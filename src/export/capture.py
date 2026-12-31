"""Optional Playwright Chromium capture. No network requests; use locally installed fonts."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--doctor',action='store_true')
p.add_argument('--browser',default='')
p.add_argument('--input')
p.add_argument('--out')
p.add_argument('--frames',type=int)
p.add_argument('--width',type=int,default=1920)
a=p.parse_args()
with sync_playwright() as pw:
    opts={'headless':True}
    if a.browser:opts['executable_path']=a.browser
    browser=pw.chromium.launch(**opts)
    if a.doctor:
        browser.close()
        print('Chromium launch OK')
    else:
        if not a.input or not a.out or not a.frames or a.frames<1:raise ValueError('Missing capture arguments')
        out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
        page=browser.new_page(viewport={'width':960,'height':540},device_scale_factor=a.width/960)
        page.route('http://**/*',lambda route:route.abort())
        page.route('https://**/*',lambda route:route.abort())
        page.goto(Path(a.input).resolve().as_uri()+'?capture=1',wait_until='load')
        page.wait_for_function('window.VideoAssets && typeof window.VideoAssets.seekFrame === "function"')
        for i in range(a.frames):
            page.evaluate('n=>window.VideoAssets.seekFrame(n).time',i)
            page.evaluate('async()=>{await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode()));}')
            page.locator('#viewport').screenshot(path=str(out/f'frame-{i:06d}.png'),animations='disabled')
        browser.close()
