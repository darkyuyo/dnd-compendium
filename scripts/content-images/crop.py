# usage: crop.py specs.json outdir preview.png
import sys, json, os, pymupdf
specs = json.load(open(sys.argv[1], encoding="utf-8"))
outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
docs = {}
thumbs = []
for s in specs:
    doc = docs.setdefault(s["pdf"], pymupdf.open(s["pdf"]))
    p = doc[s["page"]-1]
    W, H = p.rect.width, p.rect.height
    x0,y0,x1,y1 = s["box"]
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
