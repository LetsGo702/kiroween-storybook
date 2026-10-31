"""Generate site/read.html (quiet reading edition, no JavaScript) from site/js/story.js.
usage: python tools/build_read.py [base_url]"""
import sys, html
from pathlib import Path
from playwright.sync_api import sync_playwright
base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8917/'
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True)
    pg = b.new_page(); pg.goto(base)
    data = pg.evaluate("async () => { const m = await import('./js/story.js'); return { story: m.STORY, title: m.TITLE }; }")
    b.close()
e = html.escape
secs = []
for i, s in enumerate(data['story']):
    paras = ''.join(f'<p>{e(p)}</p>' for p in s['paras'])
    margin = f'<p class="margin">{e(s["margin"])}</p>' if s.get('margin') else ''
    secs.append(f'<section id="spread-{s["id"]}"><h2><span>{i + 1}.</span> {e(s["heading"])}</h2>{paras}<p class="visual">{e(s["visual"])}</p>{margin}</section>')
page = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Last House on the Page (reading edition)</title>
<meta name="description" content="The complete story as quiet pages, without motion.">
<style>
@font-face {{ font-family: 'Literata'; src: url(fonts/Literata-normal.woff2) format('woff2'); font-display: swap; }}
@font-face {{ font-family: 'Literata'; src: url(fonts/Literata-italic.woff2) format('woff2'); font-style: italic; font-display: swap; }}
@font-face {{ font-family: 'Fell SC'; src: url(fonts/IMFellEnglishSC-normal.woff2) format('woff2'); font-display: swap; }}
:root {{ color-scheme: light dark; --bg: #e9d9b5; --fg: #201d25; --muted: #5a4a44; --red: #b64037; }}
@media (prefers-color-scheme: dark) {{ :root:not([data-theme="light"]) {{ --bg: #17131a; --fg: #e9d9b5; --muted: #b8a88a; }} }}
body {{ margin: 0; background: var(--bg); color: var(--fg); font: 19px/1.6 Literata, Georgia, serif; }}
main {{ max-width: 36rem; margin: 0 auto; padding: 3rem 16px 5rem; }}
h1 {{ font: 2.4rem/1 'Fell SC', Georgia, serif; margin: 0 0 .3rem; }}
h1 + p {{ color: var(--muted); font-style: italic; margin-top: .6rem; }}
h2 {{ font: 1.35rem/1.2 'Fell SC', Georgia, serif; margin: 3rem 0 1rem; border-bottom: 1.5px solid var(--red); padding-bottom: .3rem; }}
h2 span {{ color: var(--red); }}
p {{ margin: 0 0 .8em; }}
section p:nth-last-of-type(1) {{ }}
.visual {{ color: var(--muted); font-style: italic; font-size: .92em; border-left: 3px solid var(--red); padding-left: .8rem; }}
.margin {{ font-style: italic; color: var(--red); }}
a {{ color: var(--red); }}
</style></head>
<body><main>
<h1>{e(data["title"][0])}<br>{e(data["title"][1])}</h1>
<p>The reading edition: every page and the ending, with no motion. <a href="index.html">Open the pop-up book</a>.</p>
{''.join(secs)}
<p style="margin-top:3rem"><a href="index.html">Back to the book</a> &middot; <a href="LICENSE.txt">MIT License</a></p>
</main></body></html>
'''
Path('site/read.html').write_text(page, encoding='utf8')
print('wrote site/read.html', len(page))
