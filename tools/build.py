import re, base64, json, sys, os
SRC = os.path.join(os.path.dirname(__file__), '..', 'src')
APP = os.path.join(os.path.dirname(__file__), '..')
REV, DATE = '01', '2026-12-20'
html = open(f'{SRC}/index.html').read()
engine = open(f'{SRC}/engine.js').read()

def rep(s, old, new, count=1):
    assert old in s, old[:70]
    return s.replace(old, new, count)

FONTS = [('Barlow', 400, 'barlow-400'), ('Barlow', 600, 'barlow-600'),
         ('Barlow Condensed', 600, 'barlowcond-600'), ('Barlow Condensed', 700, 'barlowcond-700')]
def fontcss(embed):
    out = []
    for fam, w, f in FONTS:
        url = ('data:font/woff2;base64,' + base64.b64encode(open(f'{APP}/fonts/{f}.woff2', 'rb').read()).decode()) if embed else f'fonts/{f}.woff2'
        out.append(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url({url}) format('woff2')}}")
    return '\n'.join(out)

h = html
h = rep(h, '<title>Lift rigging calculator</title>', f'<title>Lift Rigging Calculator rev. {REV}</title>')
h = re.sub(r'<meta name="claude:search"[^>]*>\n', '', h)
h = re.sub(r'<link rel="preconnect"[^>]*>\n<link href="https://fonts.googleapis.com[^>]*>\n', '@@HEAD@@\n', h)
h = rep(h, '<h1>Lift rigging calculator</h1>', f'<h1>Lift Rigging Calculator <span class="rev">Rev. {REV}</span></h1>')
h = rep(h, 'header h1{font-size:clamp(32px,5vw,48px)}', 'header h1{font-size:clamp(32px,5vw,48px)}.rev{font-size:.45em;background:var(--y);color:#16191d;padding:2px 8px;border-radius:4px;vertical-align:middle;white-space:nowrap}\n.tools{display:flex;gap:8px;flex-wrap:wrap}.tools button{min-height:44px;padding:0 14px;border-radius:6px;border:1px solid #6b737d;background:transparent;color:#fff;font:600 15px Barlow,sans-serif;cursor:pointer}\n@media print{header{border-bottom:3px solid #000}.tools,#preset,.seg,#corners,details{display:none!important}main{display:block}form{margin-bottom:16px}fieldset{break-inside:avoid}.view,table{break-inside:avoid}body{font-size:12px}}')
h = rep(h, '''  <p>Single hook,''', '''  <div class="tools"><button type="button" id="print">Print / save PDF</button><button type="button" id="reset">Reset inputs</button></div>
  <p>Single hook,''')
h = rep(h, '<footer>A planning aid', f'<footer>Lift Rigging Calculator rev. {REV} ({DATE}). A planning aid')
h = re.sub(r'<script type="module">const h=self\.claude\?\.hot.*?</script>\n', '', h, flags=re.S)
extra = '''$('print').addEventListener('click', () => window.print());
$('reset').addEventListener('click', () => { try { localStorage.removeItem('rigcalc'); } catch (e) {} location.reload(); });
'''
h = rep(h, "$('f').addEventListener('input', run);", extra + "$('f').addEventListener('input', run);")
h = rep(h, "try { localStorage.setItem('rigcalc',", "try { localStorage.setItem('rigcalc',")

pwa_head = f'''<meta name="theme-color" content="#2b3138">
<meta name="application-name" content="Lift Rigging Calculator">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Rigging Calc">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/favicon-32.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<style>
{fontcss(False)}
</style>'''
pwa = h.replace('@@HEAD@@', pwa_head)
pwa = rep(pwa, '</body>', '''<script>
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
</script>
</body>''')
open(f'{APP}/index.html', 'w').write(pwa)
open(f'{APP}/engine.js', 'w').write(engine)

ico = base64.b64encode(open(f'{APP}/icons/favicon-32.png', 'rb').read()).decode()
single = h.replace('@@HEAD@@', f'<link rel="icon" href="data:image/png;base64,{ico}">\n<style>\n{fontcss(True)}\n</style>')
single = rep(single, '<script src="engine.js"></script>', '<script>\n' + engine.replace('})(this);', '})(window);') + '\n</script>')
open(f'{APP}/releases/Lift-Rigging-Calculator-rev{REV}.html', 'w').write(single)

json.dump({
  "name": "Lift Rigging Calculator", "short_name": "Rigging Calc", "id": "./", "start_url": "./", "scope": "./",
  "display": "standalone", "orientation": "any", "background_color": "#ffffff", "theme_color": "#2b3138",
  "description": f"Single-hook lift rigging calculator, rev. {REV}: sling angles, tensions, sizes, lengths and shackles.",
  "icons": [{"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]
}, open(f'{APP}/manifest.webmanifest', 'w'), indent=2)

assets = ['./', 'index.html', 'engine.js', 'manifest.webmanifest'] + [f'fonts/{f}.woff2' for *_, f in FONTS] + \
         ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png']
open(f'{APP}/sw.js', 'w').write(f'''// Offline cache for Lift Rigging Calculator. Bump CACHE with each revision.
const CACHE = 'lrc-rev{REV}';
const ASSETS = {json.dumps(assets)};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {{
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, {{ ignoreSearch: true }}).then(r => r || fetch(e.request)));
}});
''')
print('built')
