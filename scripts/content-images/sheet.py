# sheet.py specs.json prefix [per_sheet]  -> labelled contact sheets prefix_N.png
import sys, json, pymupdf
specs = json.load(open(sys.argv[1], encoding="utf8")); pre = sys.argv[2]
per = int(sys.argv[3]) if len(sys.argv) > 3 else 40
cols, cw, ch = 8, 190, 210
docs = {}
for s0 in range(0, len(specs), per):
    chunk = specs[s0:s0+per]; rows = (len(chunk)+cols-1)//cols
    out = pymupdf.open(); pg = out.new_page(width=cols*cw, height=rows*ch)
    for k, s in enumerate(chunk):
        d = docs.setdefault(s["pdf"], pymupdf.open(s["pdf"])); p = d[s["page"]-1]
        W, H = p.rect.width, p.rect.height; x0,y0,x1,y1 = s["box"]
        clip = pymupdf.Rect(x0*W, y0*H, x1*W, y1*H)
        z = min(180/clip.width, 180/clip.height)
        pix = p.get_pixmap(matrix=pymupdf.Matrix(z,z), clip=clip)
        cx, cy = (k%cols)*cw, (k//cols)*ch
        pg.insert_image(pymupdf.Rect(cx+5, cy+20, cx+185, cy+200), pixmap=pix, keep_proportion=True)
        pg.insert_text((cx+4, cy+14), f"{s0+k} {s['slug'][:26]}", fontsize=9, color=(0.8,0,0))
    pg.get_pixmap().save(f"{pre}_{s0//per}.png")
print("ok")
