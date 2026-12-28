# usage: crop.py specs.json outdir preview.png
# A spec with "plate" (the box of a picture that shows several items on white) is cut out alone:
# the pieces that belong to its neighbours are painted white and the result is centred on a square.
# Specs of the same plate go together; a slug that starts with "_" only marks a neighbour to remove.
# "seeds": boxes that surely belong to the item, when two overlap. "raw": keep the neighbours.
import heapq, sys, json, os, pymupdf
import numpy as np


def split(page, plate, boxes, hints, zoom=3, cell=2):
    """Pixels of a plate and, per cell, the number of the item it belongs to (-1 = paper).

    Cells inside one box only are certain; the rest go to the item they reach
    through the smallest change of colour (seeded watershed).
    """
    W, H = page.rect.width, page.rect.height
    r = pymupdf.Rect(plate[0]*W, plate[1]*H, plate[2]*W, plate[3]*H)
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), clip=r, colorspace=pymupdf.csRGB)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, 3).copy()
    h, w = pix.height // cell, pix.width // cell
    small = a[:h*cell, :w*cell].reshape(h, cell, w, cell, 3).mean((1, 3))
    ink = small.min(2) < 236
    def cells(b):
        return [(b[i] - plate[i % 2]) / (plate[2 + i % 2] - plate[i % 2]) * (w, h)[i % 2] for i in range(4)]
    px = [cells(b) for b in boxes]
    yy, xx = np.mgrid[0:h, 0:w]
    def inside(b, m=0.0):
        return (xx >= b[0]-m) & (xx <= b[2]+m) & (yy >= b[1]-m) & (yy <= b[3]+m)
    own = np.full((h, w), -1)
    seeds = []
    for i, b in enumerate(px):
        only = inside(b) & ink
        for j, c in enumerate(px):
            if j != i:
                only &= ~inside(c, 0.008 * w)
        seeds.append(only)
    for i, b in enumerate(px):
        if seeds[i].sum() < 0.03 * (inside(b) & ink).sum():  # box within another one: trust its centre
            bw, bh = b[2]-b[0], b[3]-b[1]
            seeds[i] = inside([b[0]+.35*bw, b[1]+.35*bh, b[2]-.35*bw, b[3]-.35*bh]) & ink
    for i, m in enumerate(seeds):
        own[m] = i
    for i, hs in enumerate(hints):
        for b in hs:
            own[inside(cells(b)) & ink] = i
    allowed = [inside(b, 2) for b in px]
    dist = np.where(own >= 0, 0.0, np.inf)
    heap = [(0.0, y, x) for y, x in zip(*map(lambda v: v.tolist(), np.nonzero(own >= 0)))]
    heapq.heapify(heap)
    col = small.tolist(); inkl = ink.tolist()
    while heap:
        d, y, x = heapq.heappop(heap)
        if d > dist[y, x]:
            continue
        o = own[y, x]; c = col[y][x]
        for ny, nx in ((y-1, x), (y+1, x), (y, x-1), (y, x+1)):
            if 0 <= ny < h and 0 <= nx < w and allowed[o][ny, nx]:
                e = col[ny][nx]
                nd = d + 0.02 + sum((u-v)**2 for u, v in zip(c, e)) / 9000 + (0 if inkl[ny][nx] else 0.6)
                if nd < dist[ny, nx]:
                    dist[ny, nx] = nd; own[ny, nx] = o; heapq.heappush(heap, (nd, ny, nx))
    return a, own, px, cell


def cut(parts, i, raw=False):
    """Pixmap of item i alone, centred on a white square."""
    a, own, px, cell = parts
    a = a.copy()
    h, w = own.shape
    big = np.repeat(np.repeat((own != i), cell, 0), cell, 1)
    if not raw:
        a[:h*cell, :w*cell][big] = 255
    x0, y0, x1, y1 = [int(round(v * cell)) for v in px[i]]
    a = a[max(0, y0):y1, max(0, x0):x1]
    a[a.min(2) > 240] = 255  # paper texture
    side = int(max(a.shape[:2]) * 1.06)
    out = np.full((side, side, 3), 255, np.uint8)
    oy, ox = (side - a.shape[0]) // 2, (side - a.shape[1]) // 2
    out[oy:oy+a.shape[0], ox:ox+a.shape[1]] = a
    return pymupdf.Pixmap(pymupdf.csRGB, side, side, out.tobytes(), False)


specs = json.load(open(sys.argv[1], encoding="utf-8"))
outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
docs = {}
thumbs = []
plates = {}
for s in specs:
    doc = docs.setdefault(s["pdf"], pymupdf.open(s["pdf"]))
    p = doc[s["page"]-1]
    W, H = p.rect.width, p.rect.height
    x0,y0,x1,y1 = s["box"]
    if "plate" in s:
        key = (s["pdf"], s["page"], tuple(s["plate"]))
        group = [t for t in specs if t.get("plate") == s["plate"] and t["page"] == s["page"] and t["pdf"] == s["pdf"]]
        if key not in plates:
            plates[key] = split(p, s["plate"], [t["box"] for t in group], [t.get("seeds", []) for t in group])
        if s["slug"].startswith("_"):
            continue
        pix = cut(plates[key], group.index(s), s.get("raw", False))
        pix.save(os.path.join(outdir, s["slug"] + ".jpg"), jpg_quality=82)
        thumbs.append(pymupdf.Pixmap(pix, 280, 280))
        continue
    clip = pymupdf.Rect(x0*W, y0*H, x1*W, y1*H)
    target = s.get("width", 900)
    z = target / clip.width
    pix = p.get_pixmap(matrix=pymupdf.Matrix(z,z), clip=clip)
    out = os.path.join(outdir, s["slug"] + ".jpg")
    pix.save(out, jpg_quality=78)
    print(s["slug"], pix.width, pix.height, os.path.getsize(out)//1024, "KB")
    tz = 280 / clip.width
    thumbs.append(p.get_pixmap(matrix=pymupdf.Matrix(tz,tz), clip=clip))
cols = 4; tw = 290
rowsH = []
for r in range(0, len(thumbs), cols):
    rowsH.append(max(t.height for t in thumbs[r:r+cols]) + 10)
sheet = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0,0,cols*tw,sum(rowsH)), False)
sheet.clear_with(80)
y = 0
for r, h in enumerate(rowsH):
    for c, t in enumerate(thumbs[r*cols:(r+1)*cols]):
        t.set_origin(c*tw, y); sheet.copy(t, t.irect)
    y += h
sheet.save(sys.argv[3])
