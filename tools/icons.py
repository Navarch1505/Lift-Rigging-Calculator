import sys
from PIL import Image, ImageDraw
out = sys.argv[1]
def icon(size, maskable=False):
    S = size * 4
    im = Image.new('RGB', (S, S), (43, 49, 56)); d = ImageDraw.Draw(im)
    m = 0.18 if maskable else 0.08
    def P(x, y): return (S*(m + (1-2*m)*x), S*(m + (1-2*m)*y))
    Y = (245, 196, 0); w = int(S*0.045*(1-2*m)/0.84)
    # hook
    hx, hy = P(0.5, 0.16)
    d.line([P(0.5, 0.02), P(0.5, 0.16)], fill=(236, 238, 241), width=w)
    r = S*0.06*(1-2*m)
    d.arc([hx-r, hy-r*0.2, hx+r, hy+r*1.8], 0, 300, fill=(236, 238, 241), width=w)
    # slings
    for x in (0.1, 0.9):
        d.line([P(0.5, 0.24), P(x, 0.66)], fill=Y, width=w)
    # load
    d.rectangle([P(0.06, 0.66), P(0.94, 0.94)], fill=(201, 206, 213))
    for x in (0.1, 0.9):
        cx, cy = P(x, 0.66); rr = w*1.1
        d.ellipse([cx-rr, cy-rr, cx+rr, cy+rr], fill=Y, outline=(43, 49, 56), width=max(2, w//4))
    # COG mark
    cx, cy = P(0.5, 0.8); rr = S*0.06*(1-2*m)
    d.ellipse([cx-rr, cy-rr, cx+rr, cy+rr], fill=(255, 255, 255), outline=(22, 25, 29), width=max(2, w//4))
    d.pieslice([cx-rr, cy-rr, cx+rr, cy+rr], 270, 360, fill=(22, 25, 29))
    d.pieslice([cx-rr, cy-rr, cx+rr, cy+rr], 90, 180, fill=(22, 25, 29))
    return im.resize((size, size), Image.LANCZOS)
icon(192).save(f'{out}/icon-192.png'); icon(512).save(f'{out}/icon-512.png')
icon(512, True).save(f'{out}/icon-maskable-512.png'); icon(180).save(f'{out}/apple-touch-icon.png'); icon(32).save(f'{out}/favicon-32.png')
